import type { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import {
	LANDLORD_ID,
	LISTING_ID,
	ORDER_ID,
	READ,
	REPORT_ID,
	REVIEW_ID,
	TENANT_ID,
	notificationRow,
} from './notifications.fixtures';
import { NotificationsRepository } from './notifications.repository';

interface SqlLike {
	readonly strings: readonly string[];
	readonly values: readonly unknown[];
}

function isSqlLike(value: unknown): value is SqlLike {
	return (
		typeof value === 'object' &&
		value !== null &&
		Array.isArray(Reflect.get(value, 'strings')) &&
		Array.isArray(Reflect.get(value, 'values'))
	);
}

function render(
	strings: readonly string[],
	values: readonly unknown[],
	params: unknown[],
): string {
	let text = '';
	strings.forEach((part, index) => {
		text += part;
		if (index >= values.length) return;
		const value = values[index];
		if (isSqlLike(value)) {
			text += render(value.strings, value.values, params);
		} else {
			params.push(value);
			text += `$${params.length}`;
		}
	});
	return text;
}

/** Gom lời gọi thẻ đầu tiên của một mock (`$queryRaw` hay `$executeRaw`) thành câu SQL có `$1`, `$2` và danh sách giá trị. */
function sqlOf(mock: jest.Mock): { text: string; values: unknown[] } {
	const [strings, ...values] = (mock.mock.calls[0] ?? []) as [
		readonly string[],
		...unknown[],
	];
	const params: unknown[] = [];
	const text = render(strings, values, params);
	return { text: text.replace(/\s+/g, ' ').trim(), values: params };
}

describe('NotificationsRepository.insertListingHidden (spec 0021 AC-1, AC-13, AC-14)', () => {
	function build(changed = 1) {
		const executeRaw = jest.fn(() => Promise.resolve(changed));
		const tx = {
			$executeRaw: executeRaw,
		} as unknown as Prisma.TransactionClient;
		const repository = new NotificationsRepository({} as PrismaService);
		return { repository, tx, executeRaw };
	}

	it('MỘT câu INSERT ... SELECT vào notifications, chạy trên tx được truyền vào, id tin và lý do là tham số', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertListingHidden(LISTING_ID, 'Ảnh sai', tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain(
			'INSERT INTO notifications (recipient_id, type, data, dedupe_key) SELECT',
		);
		expect(values).toEqual(['Ảnh sai', LISTING_ID]);
	});

	it('người nhận là chủ trọ của nhà trọ chứa tin, suy từ listings.property_id (không từ body)', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertListingHidden(LISTING_ID, 'x', tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			'FROM listings l JOIN properties p ON p.id = l.property_id',
		);
		expect(text).toContain('JOIN users u ON u.id = p.landlord_id');
		expect(text).toContain("u.account_type = 'landlord'");
	});

	it('bỏ tài khoản đã xóa mềm (khóa thì vẫn ghi) và bỏ người đã tắt loại listing_hidden', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertListingHidden(LISTING_ID, 'x', tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain('u.deleted_at IS NULL');
		expect(text).not.toContain('status');
		expect(text).toContain(
			"NOT EXISTS ( SELECT 1 FROM notification_preferences np WHERE np.user_id = u.id AND np.type = 'listing_hidden' )",
		);
	});

	it('bản chụp data có id tin, tiêu đề tin và lý do; khóa chống thừa gắn một uuid sinh trong câu (mỗi lần ẩn là một sự kiện)', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertListingHidden(LISTING_ID, 'x', tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			"jsonb_build_object('listingId', l.id, 'listingTitle', l.title, 'reason', $1::text)",
		);
		expect(text).toContain("'listing_hidden:' || uuidv7()::text");
	});

	it('ON CONFLICT (recipient_id, dedupe_key) DO NOTHING: DB chặn thông báo thừa', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertListingHidden(LISTING_ID, 'x', tx);
		expect(sqlOf(executeRaw).text).toContain(
			'ON CONFLICT (recipient_id, dedupe_key) DO NOTHING',
		);
	});

	it('trả số dòng đã ghi (0 khi chủ trọ tắt loại này hay đã xóa mềm)', async () => {
		expect(
			await build(1).repository.insertListingHidden(
				LISTING_ID,
				'x',
				build(1).tx,
			),
		).toBe(1);
		const muted = build(0);
		expect(
			await muted.repository.insertListingHidden(
				LISTING_ID,
				'x',
				muted.tx,
			),
		).toBe(0);
	});

	it('không đọc gì thêm: chỉ một câu lệnh, không $queryRaw hay model nào', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertListingHidden(LISTING_ID, 'x', tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
	});
});

describe('NotificationsRepository.insertOrderPaid (spec 0021 AC-6, AC-13, AC-14)', () => {
	function build(changed = 2) {
		const executeRaw = jest.fn(() => Promise.resolve(changed));
		const tx = {
			$executeRaw: executeRaw,
		} as unknown as Prisma.TransactionClient;
		const repository = new NotificationsRepository({} as PrismaService);
		return { repository, tx, executeRaw };
	}

	it('MỘT câu INSERT ... SELECT, id đơn là tham số duy nhất', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertOrderPaid(ORDER_ID, tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain('INSERT INTO notifications');
		expect(values).toEqual([ORDER_ID]);
	});

	it('người nhận là mọi admin chưa xóa mềm (kể cả đang bị khóa), mỗi admin một dòng', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertOrderPaid(ORDER_ID, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain('CROSS JOIN users a');
		expect(text).toContain("a.account_type = 'admin'");
		expect(text).toContain('a.deleted_at IS NULL');
		expect(text).not.toContain('status');
	});

	it('bỏ admin đã tắt loại order_paid', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertOrderPaid(ORDER_ID, tx);
		expect(sqlOf(executeRaw).text).toContain(
			"NOT EXISTS ( SELECT 1 FROM notification_preferences np WHERE np.user_id = a.id AND np.type = 'order_paid' )",
		);
	});

	it('bản chụp data có mã đơn, chủ trọ, tên gói và giá đã chốt trên đơn; không có email hay số điện thoại', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertOrderPaid(ORDER_ID, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			"jsonb_build_object( 'orderId', o.id, 'orderCode', o.code, 'landlordId', lu.id, 'landlordName', lu.name, 'planName', o.plan_name, 'price', o.price )",
		);
		expect(text).not.toContain('email');
		expect(text).not.toContain('phone');
		expect(text).not.toContain('password');
	});

	it('khóa chống thừa order_paid:<orderId> và ON CONFLICT DO NOTHING: bấm hai lần hay đồng thời vẫn một dòng mỗi admin', async () => {
		const { repository, tx, executeRaw } = build();
		await repository.insertOrderPaid(ORDER_ID, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain("'order_paid:' || o.id::text");
		expect(text).toContain(
			'ON CONFLICT (recipient_id, dedupe_key) DO NOTHING',
		);
	});

	it('trả số dòng đã ghi, bằng số admin nhận', async () => {
		const { repository, tx } = build(3);
		expect(await repository.insertOrderPaid(ORDER_ID, tx)).toBe(3);
	});
});

function buildInsert(changed = 1) {
	const executeRaw = jest.fn(() => Promise.resolve(changed));
	const tx = {
		$executeRaw: executeRaw,
	} as unknown as Prisma.TransactionClient;
	const repository = new NotificationsRepository({} as PrismaService);
	return { repository, tx, executeRaw };
}

describe('NotificationsRepository.insertNewFollower (spec 0021 AC-2, AC-13, AC-14)', () => {
	it('MỘT câu INSERT ... SELECT trên tx được truyền vào; chủ trọ và người theo dõi là hai tham số', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewFollower(LANDLORD_ID, TENANT_ID, tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain(
			'INSERT INTO notifications (recipient_id, type, data, dedupe_key) SELECT',
		);
		expect(values).toEqual([TENANT_ID, LANDLORD_ID]);
	});

	it('data là object rỗng: không tên, không id người theo dõi', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewFollower(LANDLORD_ID, TENANT_ID, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain("'new_follower', '{}'::jsonb");
		expect(text).not.toContain('jsonb_build_object');
		expect(text).not.toContain('name');
		expect(text).not.toContain('email');
	});

	it('khóa chống thừa theo NGƯỜI THEO DÕI, không theo dòng follows: bỏ rồi theo dõi lại vẫn một thông báo', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewFollower(LANDLORD_ID, TENANT_ID, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain("'new_follower:' || $1::text");
		expect(text).not.toContain('follows');
		expect(text).toContain(
			'ON CONFLICT (recipient_id, dedupe_key) DO NOTHING',
		);
	});

	it('người nhận là chủ trọ ở đường dẫn, chưa xóa mềm, chưa tắt loại new_follower', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewFollower(LANDLORD_ID, TENANT_ID, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain('WHERE u.id = $2::uuid');
		expect(text).toContain("u.account_type = 'landlord'");
		expect(text).toContain('u.deleted_at IS NULL');
		expect(text).not.toContain('status');
		expect(text).toContain(
			"NOT EXISTS ( SELECT 1 FROM notification_preferences np WHERE np.user_id = u.id AND np.type = 'new_follower' )",
		);
	});

	it('trả số dòng đã ghi (0 khi tắt loại này hay đã từng báo)', async () => {
		const wrote = buildInsert(1);
		expect(
			await wrote.repository.insertNewFollower(
				LANDLORD_ID,
				TENANT_ID,
				wrote.tx,
			),
		).toBe(1);
		const skipped = buildInsert(0);
		expect(
			await skipped.repository.insertNewFollower(
				LANDLORD_ID,
				TENANT_ID,
				skipped.tx,
			),
		).toBe(0);
	});
});

describe('NotificationsRepository.insertNewReview (spec 0021 AC-3, AC-13, AC-14)', () => {
	const input = {
		reviewId: REVIEW_ID,
		authorId: TENANT_ID,
		landlordId: LANDLORD_ID,
		stars: 4,
	};

	it('MỘT câu INSERT ... SELECT trên tx được truyền vào, bốn giá trị đều là tham số', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewReview(input, tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain('INSERT INTO notifications');
		expect(values).toEqual([REVIEW_ID, 4, TENANT_ID, LANDLORD_ID]);
	});

	it('data chỉ có reviewId, authorName và stars: không nhận xét, không id người viết', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			"jsonb_build_object( 'reviewId', $1::uuid, 'authorName', au.name, 'stars', $2::int )",
		);
		expect(text).not.toContain('comment');
		expect(text).not.toContain('email');
		expect(text).not.toContain('phone');
	});

	it('khóa chống thừa new_review:<authorId>: mỗi người viết tối đa một thông báo cho mỗi chủ trọ', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain("'new_review:' || au.id::text");
		expect(text).toContain(
			'ON CONFLICT (recipient_id, dedupe_key) DO NOTHING',
		);
	});

	it('người nhận là chủ trọ được đánh giá, chưa xóa mềm, chưa tắt loại new_review; tên người viết đọc từ users', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain('JOIN users au ON au.id = $3::uuid');
		expect(text).toContain('WHERE u.id = $4::uuid');
		expect(text).toContain("u.account_type = 'landlord'");
		expect(text).toContain('u.deleted_at IS NULL');
		expect(text).toContain(
			"NOT EXISTS ( SELECT 1 FROM notification_preferences np WHERE np.user_id = u.id AND np.type = 'new_review' )",
		);
	});

	it('không đọc bảng reviews hay listing_reviews: bản chụp dựng từ tham số và users', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).not.toContain('reviews');
	});

	it('trả số dòng đã ghi', async () => {
		const { repository, tx } = buildInsert(0);
		expect(await repository.insertNewReview(input, tx)).toBe(0);
	});
});

describe('NotificationsRepository.insertNewListingReview (spec 0021 AC-4, AC-13, AC-14)', () => {
	const input = {
		reviewId: REVIEW_ID,
		authorId: TENANT_ID,
		listingId: LISTING_ID,
		stars: 5,
	};

	it('MỘT câu INSERT ... SELECT trên tx được truyền vào, bốn giá trị đều là tham số', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewListingReview(input, tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain('INSERT INTO notifications');
		expect(values).toEqual([REVIEW_ID, 5, TENANT_ID, LISTING_ID]);
	});

	it('người nhận là chủ trọ của nhà trọ chứa tin, suy từ listings.property_id', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewListingReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			'FROM listings l JOIN properties p ON p.id = l.property_id',
		);
		expect(text).toContain('JOIN users u ON u.id = p.landlord_id');
		expect(text).toContain("u.account_type = 'landlord'");
		expect(text).toContain('u.deleted_at IS NULL');
		expect(text).toContain(
			"NOT EXISTS ( SELECT 1 FROM notification_preferences np WHERE np.user_id = u.id AND np.type = 'new_listing_review' )",
		);
	});

	it('data có id và tiêu đề tin, reviewId, authorName, stars; không nhận xét, không id người viết', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewListingReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			"jsonb_build_object( 'listingId', l.id, 'listingTitle', l.title, 'reviewId', $1::uuid, 'authorName', au.name, 'stars', $2::int )",
		);
		expect(text).not.toContain('comment');
		expect(text).not.toContain('email');
	});

	it('khóa chống thừa theo cặp (tin, người viết): hai phòng của một chủ trọ ra hai thông báo', async () => {
		const { repository, tx, executeRaw } = buildInsert();
		await repository.insertNewListingReview(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			"'new_listing_review:' || l.id::text || ':' || au.id::text",
		);
		expect(text).toContain(
			'ON CONFLICT (recipient_id, dedupe_key) DO NOTHING',
		);
	});

	it('trả số dòng đã ghi', async () => {
		const { repository, tx } = buildInsert(1);
		expect(await repository.insertNewListingReview(input, tx)).toBe(1);
	});
});

describe('NotificationsRepository.insertListingReported (spec 0021 AC-5, AC-13, AC-14, AC-15)', () => {
	const input = {
		reportId: REPORT_ID,
		listingId: LISTING_ID,
		reason: 'scam',
	};

	it('MỘT câu INSERT ... SELECT trên tx được truyền vào, id báo cáo, mã lý do và id tin là tham số', async () => {
		const { repository, tx, executeRaw } = buildInsert(2);
		await repository.insertListingReported(input, tx);
		expect(executeRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain('INSERT INTO notifications');
		expect(values).toEqual([REPORT_ID, 'scam', REPORT_ID, LISTING_ID]);
	});

	it('người nhận là mọi admin chưa xóa mềm (kể cả đang bị khóa), mỗi admin một dòng, bỏ admin đã tắt loại', async () => {
		const { repository, tx, executeRaw } = buildInsert(2);
		await repository.insertListingReported(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain('CROSS JOIN users a');
		expect(text).toContain("a.account_type = 'admin'");
		expect(text).toContain('a.deleted_at IS NULL');
		expect(text).not.toContain('status');
		expect(text).toContain(
			"NOT EXISTS ( SELECT 1 FROM notification_preferences np WHERE np.user_id = a.id AND np.type = 'listing_reported' )",
		);
	});

	it('data có reportId, tin, chủ trọ của tin và mã lý do; KHÔNG có người báo, ghi chú, email hay số điện thoại', async () => {
		const { repository, tx, executeRaw } = buildInsert(2);
		await repository.insertListingReported(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			"jsonb_build_object( 'reportId', $1::uuid, 'listingId', l.id, 'listingTitle', l.title, 'landlordId', lu.id, 'landlordName', lu.name, 'reason', $2::text )",
		);
		expect(text).not.toContain('reporter');
		expect(text).not.toContain('note');
		expect(text).not.toContain('email');
		expect(text).not.toContain('phone');
		expect(text).not.toContain('listing_reports');
	});

	it('chủ trọ của tin suy từ nhà trọ chứa tin, không từ body', async () => {
		const { repository, tx, executeRaw } = buildInsert(2);
		await repository.insertListingReported(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain(
			'FROM listings l JOIN properties p ON p.id = l.property_id JOIN users lu ON lu.id = p.landlord_id',
		);
	});

	it('khóa chống thừa listing_reported:<reportId>: báo lại sau khi đóng là báo cáo mới nên có khóa mới', async () => {
		const { repository, tx, executeRaw } = buildInsert(2);
		await repository.insertListingReported(input, tx);
		const { text } = sqlOf(executeRaw);
		expect(text).toContain("'listing_reported:' || $3::text");
		expect(text).toContain(
			'ON CONFLICT (recipient_id, dedupe_key) DO NOTHING',
		);
	});

	it('trả số dòng đã ghi, bằng số admin nhận', async () => {
		const { repository, tx } = buildInsert(3);
		expect(await repository.insertListingReported(input, tx)).toBe(3);
	});
});

describe('NotificationsRepository.findPage và countUnread (spec 0021 AC-8, AC-9, AC-15)', () => {
	function build(rows: unknown[] = [notificationRow()], total = 41) {
		const findMany = jest.fn(() => Promise.resolve(rows));
		const count = jest.fn(() => Promise.resolve(total));
		const repository = new NotificationsRepository({
			notification: { findMany, count },
		} as unknown as PrismaService);
		return { repository, findMany, count };
	}

	it('recipientId của token luôn là điều kiện, danh sách và total dùng cùng một điều kiện', async () => {
		const { repository, findMany, count } = build();
		await repository.findPage(LANDLORD_ID, false, 40, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ where: { recipientId: LANDLORD_ID } }),
		);
		expect(count).toHaveBeenCalledWith({
			where: { recipientId: LANDLORD_ID },
		});
	});

	it('unread thêm readAt null vào CẢ danh sách lẫn total', async () => {
		const { repository, findMany, count } = build();
		await repository.findPage(LANDLORD_ID, true, 0, 20);
		const where = { recipientId: LANDLORD_ID, readAt: null };
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ where }),
		);
		expect(count).toHaveBeenCalledWith({ where });
	});

	it('mới nhất trước: createdAt giảm dần rồi id giảm dần, đúng chỉ mục danh sách', async () => {
		const { repository, findMany } = build();
		await repository.findPage(LANDLORD_ID, false, 0, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
			}),
		);
	});

	it('skip và take đi thẳng xuống Prisma, trả { rows, total }', async () => {
		const { repository, findMany } = build([notificationRow()], 41);
		const page = await repository.findPage(LANDLORD_ID, false, 40, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ skip: 40, take: 20 }),
		);
		expect(page.total).toBe(41);
		expect(page.rows).toHaveLength(1);
	});

	it('chỉ chọn sáu cột cần: không có cột nào khác của dòng', async () => {
		const { repository, findMany } = build();
		await repository.findPage(LANDLORD_ID, false, 0, 20);
		const call = findMany.mock.calls[0] as unknown as [
			{ select: Record<string, boolean> },
		];
		expect(Object.keys(call[0].select).sort()).toEqual(
			['createdAt', 'data', 'id', 'readAt', 'recipientId', 'type'].sort(),
		);
	});

	it('countUnread đếm đúng điều kiện của total khi unread: recipientId và readAt null, số chính xác không cắt trần', async () => {
		const { repository, count } = build([], 123_456);
		expect(await repository.countUnread(LANDLORD_ID)).toBe(123_456);
		expect(count).toHaveBeenCalledWith({
			where: { recipientId: LANDLORD_ID, readAt: null },
		});
	});
});

describe('NotificationsRepository.markRead và markAllRead (spec 0021 AC-10, AC-11)', () => {
	const NOW = new Date('2026-12-01T05:00:00.000Z');

	it('markRead: MỘT câu UPDATE ... COALESCE(read_at, now) có điều kiện id VÀ recipient_id, RETURNING dòng', async () => {
		const queryRaw = jest.fn(() =>
			Promise.resolve([notificationRow({ readAt: NOW })]),
		);
		const repository = new NotificationsRepository({
			$queryRaw: queryRaw,
		} as unknown as PrismaService);
		const row = await repository.markRead('id-1', LANDLORD_ID, NOW);
		expect(queryRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(queryRaw);
		expect(text).toContain(
			'UPDATE notifications SET read_at = COALESCE(read_at, $1::timestamptz)',
		);
		expect(text).toContain(
			'WHERE id = $2::uuid AND recipient_id = $3::uuid',
		);
		expect(text).toContain('RETURNING');
		expect(values).toEqual([
			'2026-12-01T05:00:00.000Z',
			'id-1',
			LANDLORD_ID,
		]);
		expect(row?.readAt).toEqual(NOW);
	});

	it('markRead: now đi vào SQL dưới dạng chuỗi ISO có Z, không phải Date', async () => {
		const queryRaw = jest.fn(() => Promise.resolve([]));
		const repository = new NotificationsRepository({
			$queryRaw: queryRaw,
		} as unknown as PrismaService);
		await repository.markRead('id-1', LANDLORD_ID, NOW);
		const [value] = sqlOf(queryRaw).values;
		expect(typeof value).toBe('string');
		expect(value).toMatch(/Z$/);
	});

	it('markRead: không dòng nào (id của người khác hay không có) thì null', async () => {
		const repository = new NotificationsRepository({
			$queryRaw: jest.fn(() => Promise.resolve([])),
		} as unknown as PrismaService);
		expect(await repository.markRead('x', LANDLORD_ID, NOW)).toBeNull();
	});

	it('markAllRead: MỘT câu UPDATE chỉ cho dòng chưa đọc của đúng người nhận, trả số dòng đổi', async () => {
		const executeRaw = jest.fn(() => Promise.resolve(7));
		const repository = new NotificationsRepository({
			$executeRaw: executeRaw,
		} as unknown as PrismaService);
		expect(await repository.markAllRead(LANDLORD_ID, NOW)).toBe(7);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain(
			'UPDATE notifications SET read_at = $1::timestamptz',
		);
		expect(text).toContain(
			'WHERE recipient_id = $2::uuid AND read_at IS NULL',
		);
		expect(values).toEqual(['2026-12-01T05:00:00.000Z', LANDLORD_ID]);
	});

	it('markAllRead: gọi lại khi không còn dòng chưa đọc thì 0', async () => {
		const repository = new NotificationsRepository({
			$executeRaw: jest.fn(() => Promise.resolve(0)),
		} as unknown as PrismaService);
		expect(await repository.markAllRead(LANDLORD_ID, READ)).toBe(0);
	});
});

describe('NotificationsRepository: công tắc (spec 0021 AC-12, AC-13)', () => {
	it('findDisabledTypes: đọc các dòng của đúng người, chỉ giữ loại hợp lệ', async () => {
		const findMany = jest.fn(() =>
			Promise.resolve([
				{ type: 'new_follower' },
				{ type: 'order_paid' },
				{ type: 'sms' },
			]),
		);
		const repository = new NotificationsRepository({
			notificationPreference: { findMany },
		} as unknown as PrismaService);
		const disabled = await repository.findDisabledTypes(LANDLORD_ID);
		expect(findMany).toHaveBeenCalledWith({
			where: { userId: LANDLORD_ID },
			select: { type: true },
		});
		expect([...disabled].sort()).toEqual(['new_follower', 'order_paid']);
	});

	function txWith() {
		const createMany = jest.fn(() => Promise.resolve({ count: 0 }));
		const deleteMany = jest.fn(() => Promise.resolve({ count: 0 }));
		const tx = {
			notificationPreference: { createMany, deleteMany },
		} as unknown as Prisma.TransactionClient;
		return { tx, createMany, deleteMany };
	}

	it('enabled false chèn dòng với skipDuplicates (ON CONFLICT DO NOTHING), enabled true xóa dòng, trên tx được truyền vào', async () => {
		const repository = new NotificationsRepository({} as PrismaService);
		const { tx, createMany, deleteMany } = txWith();
		await repository.replacePreferences(
			LANDLORD_ID,
			[
				{ type: 'new_follower', enabled: false },
				{ type: 'new_review', enabled: false },
				{ type: 'listing_hidden', enabled: true },
			],
			tx,
		);
		expect(createMany).toHaveBeenCalledWith({
			data: [
				{ userId: LANDLORD_ID, type: 'new_follower' },
				{ userId: LANDLORD_ID, type: 'new_review' },
			],
			skipDuplicates: true,
		});
		expect(deleteMany).toHaveBeenCalledWith({
			where: { userId: LANDLORD_ID, type: { in: ['listing_hidden'] } },
		});
	});

	it('không có phần tử tắt thì không chèn, không có phần tử bật thì không xóa', async () => {
		const repository = new NotificationsRepository({} as PrismaService);
		const onlyOn = txWith();
		await repository.replacePreferences(
			LANDLORD_ID,
			[{ type: 'new_follower', enabled: true }],
			onlyOn.tx,
		);
		expect(onlyOn.createMany).not.toHaveBeenCalled();
		expect(onlyOn.deleteMany).toHaveBeenCalledTimes(1);

		const onlyOff = txWith();
		await repository.replacePreferences(
			LANDLORD_ID,
			[{ type: 'new_follower', enabled: false }],
			onlyOff.tx,
		);
		expect(onlyOff.createMany).toHaveBeenCalledTimes(1);
		expect(onlyOff.deleteMany).not.toHaveBeenCalled();
	});

	it('chèn trước rồi mới xóa, tuần tự (không Promise.all trên một kết nối trong giao dịch)', async () => {
		const repository = new NotificationsRepository({} as PrismaService);
		const { tx, createMany, deleteMany } = txWith();
		await repository.replacePreferences(
			LANDLORD_ID,
			[
				{ type: 'new_follower', enabled: false },
				{ type: 'new_review', enabled: true },
			],
			tx,
		);
		expect(createMany.mock.invocationCallOrder[0]).toBeLessThan(
			deleteMany.mock.invocationCallOrder[0] ?? 0,
		);
	});
});
