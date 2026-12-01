import type { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import {
	LISTING_ID,
	OTHER_ID,
	REPORTER_ID,
	REPORT_ID,
	insertedReportRow,
	moderationReportDetailRow,
	moderationReportRow,
	myReportRow,
} from './listing-reports.fixtures';
import { ListingReportsRepository } from './listing-reports.repository';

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

describe('ListingReportsRepository.insertIfNoOpen (spec 0019 AC-1, AC-3)', () => {
	function build(rows: unknown[]) {
		const queryRaw = jest.fn(() => Promise.resolve(rows));
		const repository = new ListingReportsRepository({
			$queryRaw: queryRaw,
		} as unknown as PrismaService);
		return { repository, queryRaw };
	}

	it('một câu INSERT ... ON CONFLICT (listing_id, reporter_id) WHERE status = open DO NOTHING RETURNING vào listing_reports, tin và người báo là tham số', async () => {
		const { repository, queryRaw } = build([insertedReportRow()]);
		await repository.insertIfNoOpen(
			REPORTER_ID,
			LISTING_ID,
			'scam',
			'Đòi cọc trước.',
		);
		expect(queryRaw).toHaveBeenCalledTimes(1);
		const { text, values } = sqlOf(queryRaw);
		expect(text).toContain('INSERT INTO listing_reports');
		expect(text).toContain(
			"ON CONFLICT (listing_id, reporter_id) WHERE status = 'open' DO NOTHING",
		);
		expect(text).toContain('RETURNING');
		expect(values).toEqual([
			LISTING_ID,
			REPORTER_ID,
			'scam',
			'Đòi cọc trước.',
		]);
	});

	it('không đặt id, status, created_at hay updated_at: DB sinh uuidv7(), open và giờ hiện tại', async () => {
		const { repository, queryRaw } = build([insertedReportRow()]);
		await repository.insertIfNoOpen(REPORTER_ID, LISTING_ID, 'scam', null);
		expect(sqlOf(queryRaw).text).toContain(
			'INSERT INTO listing_reports (listing_id, reporter_id, reason, note)',
		);
	});

	it('nối listings trong cùng câu để lấy mã và tiêu đề của tin, không thêm một lần đọc', async () => {
		const { repository, queryRaw } = build([insertedReportRow()]);
		await repository.insertIfNoOpen(REPORTER_ID, LISTING_ID, 'scam', null);
		const { text } = sqlOf(queryRaw);
		expect(text).toContain('JOIN listings l ON l.id = i.listing_id');
		expect(text).toContain('l.code AS "listingCode"');
		expect(text).toContain('l.title AS "listingTitle"');
		expect(queryRaw).toHaveBeenCalledTimes(1);
	});

	it('ghi chú null được truyền xuống như null', async () => {
		const { repository, queryRaw } = build([insertedReportRow()]);
		await repository.insertIfNoOpen(REPORTER_ID, LISTING_ID, 'scam', null);
		expect(sqlOf(queryRaw).values[3]).toBeNull();
	});

	it('người này đã có báo cáo open cho tin (không trả dòng nào) thì trả null', async () => {
		const { repository } = build([]);
		await expect(
			repository.insertIfNoOpen(REPORTER_ID, LISTING_ID, 'scam', null),
		).resolves.toBeNull();
	});

	it('trả đúng dòng của câu lệnh', async () => {
		const row = insertedReportRow();
		const { repository } = build([row]);
		await expect(
			repository.insertIfNoOpen(REPORTER_ID, LISTING_ID, 'scam', 'x'),
		).resolves.toBe(row);
	});

	it('có tx thì chạy câu INSERT trên giao dịch đó, không chạm PrismaService (spec 0021 AC-7)', async () => {
		const { repository, queryRaw: outside } = build([insertedReportRow()]);
		const inside = jest.fn(() => Promise.resolve([insertedReportRow()]));
		await repository.insertIfNoOpen(REPORTER_ID, LISTING_ID, 'scam', null, {
			$queryRaw: inside,
		} as unknown as Prisma.TransactionClient);
		expect(inside).toHaveBeenCalledTimes(1);
		expect(outside).not.toHaveBeenCalled();
	});
});

describe('ListingReportsRepository.findMyPage (spec 0019 AC-4, AC-10)', () => {
	function build(rows: unknown[] = [myReportRow()], total = 1) {
		const findMany = jest.fn(() => Promise.resolve(rows));
		const count = jest.fn(() => Promise.resolve(total));
		const repository = new ListingReportsRepository({
			listingReport: { findMany, count },
		} as unknown as PrismaService);
		return { repository, findMany, count };
	}

	it('không lọc thì điều kiện duy nhất là reporterId của người gọi, cho cả danh sách lẫn total', async () => {
		const { repository, findMany, count } = build();
		await repository.findMyPage(REPORTER_ID, {}, 0, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ where: { reporterId: REPORTER_ID } }),
		);
		expect(count).toHaveBeenCalledWith({
			where: { reporterId: REPORTER_ID },
		});
	});

	it('reporterId luôn có mặt dù có bộ lọc nào: bộ lọc chỉ thu hẹp, không bao giờ đổi người báo (AC-10)', async () => {
		const { repository, findMany, count } = build();
		await repository.findMyPage(
			REPORTER_ID,
			{ status: 'open', listingId: LISTING_ID },
			0,
			20,
		);
		const where = {
			reporterId: REPORTER_ID,
			status: 'open',
			listingId: LISTING_ID,
		};
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ where }),
		);
		expect(count).toHaveBeenCalledWith({ where });
	});

	it('mỗi bộ lọc đứng một mình chỉ thêm đúng điều kiện của nó', async () => {
		const { repository, count } = build();
		await repository.findMyPage(REPORTER_ID, { status: 'resolved' }, 0, 20);
		expect(count).toHaveBeenLastCalledWith({
			where: { reporterId: REPORTER_ID, status: 'resolved' },
		});
		await repository.findMyPage(
			REPORTER_ID,
			{ listingId: LISTING_ID },
			0,
			20,
		);
		expect(count).toHaveBeenLastCalledWith({
			where: { reporterId: REPORTER_ID, listingId: LISTING_ID },
		});
	});

	it('mới nhất trước: created_at giảm dần rồi id giảm dần, phân trang bằng skip và take', async () => {
		const { repository, findMany } = build();
		await repository.findMyPage(REPORTER_ID, {}, 40, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				skip: 40,
				take: 20,
			}),
		);
	});

	it('không áp luật hiển thị công khai: không lọc theo trạng thái hay deletedAt của tin, nên tin đã ẩn hay xóa mềm vẫn hiện', async () => {
		const { repository, findMany } = build();
		await repository.findMyPage(REPORTER_ID, {}, 0, 20);
		const [call] = findMany.mock.calls[0] as unknown as [
			{ where: Record<string, unknown> },
		];
		expect(JSON.stringify(call.where)).not.toMatch(
			/deletedAt|listing":|visible|hidden/,
		);
	});

	it('chỉ chọn bảy cột của báo cáo và id, code, title của tin: không người báo, chủ trọ, trạng thái tin hay mật khẩu (AC-10)', async () => {
		const { repository, findMany } = build();
		await repository.findMyPage(REPORTER_ID, {}, 0, 20);
		const [call] = findMany.mock.calls[0] as unknown as [
			{ select: Record<string, unknown> },
		];
		expect(call.select).toEqual({
			id: true,
			reason: true,
			note: true,
			status: true,
			createdAt: true,
			updatedAt: true,
			listing: { select: { id: true, code: true, title: true } },
		});
		expect(JSON.stringify(call.select)).not.toMatch(
			/reporter|property|landlord|password|phone|email|description/i,
		);
	});

	it('trả dòng và total', async () => {
		const row = myReportRow();
		const { repository } = build([row], 9);
		await expect(
			repository.findMyPage(REPORTER_ID, {}, 0, 20),
		).resolves.toEqual({ rows: [row], total: 9 });
	});
});

describe('ListingReportsRepository.findModerationPage (spec 0019 AC-5)', () => {
	function build(rows: unknown[] = [moderationReportRow()], total = 1) {
		const findMany = jest.fn(() => Promise.resolve(rows));
		const count = jest.fn(() => Promise.resolve(total));
		const repository = new ListingReportsRepository({
			listingReport: { findMany, count },
		} as unknown as PrismaService);
		return { repository, findMany, count };
	}

	it('không lọc thì không đặt điều kiện nào: mọi trạng thái, mọi người báo, kể cả tin đã ẩn hay xóa mềm', async () => {
		const { repository, findMany, count } = build();
		await repository.findModerationPage({}, 0, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ where: {} }),
		);
		expect(count).toHaveBeenCalledWith({ where: {} });
	});

	it('mới nhất trước: created_at giảm dần rồi id giảm dần, phân trang bằng skip và take', async () => {
		const { repository, findMany } = build();
		await repository.findModerationPage({}, 40, 20);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				skip: 40,
				take: 20,
			}),
		);
	});

	it('bốn bộ lọc kết hợp được, danh sách và total dùng cùng một điều kiện', async () => {
		const { repository, findMany, count } = build();
		await repository.findModerationPage(
			{
				status: 'open',
				reason: 'scam',
				listingId: LISTING_ID,
				reporterId: REPORTER_ID,
			},
			0,
			20,
		);
		const where = {
			status: 'open',
			reason: 'scam',
			listingId: LISTING_ID,
			reporterId: REPORTER_ID,
		};
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({ where }),
		);
		expect(count).toHaveBeenCalledWith({ where });
	});

	it('mỗi bộ lọc đứng một mình chỉ đặt đúng điều kiện của nó', async () => {
		const { repository, count } = build();
		await repository.findModerationPage({ reporterId: OTHER_ID }, 0, 20);
		expect(count).toHaveBeenLastCalledWith({
			where: { reporterId: OTHER_ID },
		});
		await repository.findModerationPage({ status: 'dismissed' }, 0, 20);
		expect(count).toHaveBeenLastCalledWith({
			where: { status: 'dismissed' },
		});
	});

	it('chỉ chọn cột an toàn: người báo id, name, email; chủ trọ id, name; không mật khẩu, mã băm hay số điện thoại; danh sách không đọc mô tả', async () => {
		const { repository, findMany } = build();
		await repository.findModerationPage({}, 0, 20);
		const [call] = findMany.mock.calls[0] as unknown as [
			{ select: Record<string, unknown> },
		];
		expect(call.select.reporter).toEqual({
			select: { id: true, name: true, email: true },
		});
		const listing = call.select.listing as {
			select: Record<string, unknown>;
		};
		expect(listing.select.description).toBeUndefined();
		expect(listing.select.property).toEqual({
			select: { landlord: { select: { id: true, name: true } } },
		});
		expect(JSON.stringify(call.select)).not.toMatch(/password|phone/i);
	});

	it('không lọc tin đã xóa mềm: deletedAt chỉ được chọn, không nằm trong điều kiện', async () => {
		const { repository, findMany } = build();
		await repository.findModerationPage({}, 0, 20);
		const [call] = findMany.mock.calls[0] as unknown as [
			{ where: Record<string, unknown> },
		];
		expect(JSON.stringify(call.where)).not.toContain('deletedAt');
	});

	it('trả dòng và total', async () => {
		const row = moderationReportRow();
		const { repository } = build([row], 9);
		await expect(repository.findModerationPage({}, 0, 20)).resolves.toEqual(
			{
				rows: [row],
				total: 9,
			},
		);
	});
});

describe('ListingReportsRepository.findModerationRow (spec 0019 AC-6)', () => {
	it('tra theo id và chọn thêm listing.description, ngoài các cột của danh sách', async () => {
		const row = moderationReportDetailRow();
		const findUnique = jest.fn(() => Promise.resolve(row));
		const repository = new ListingReportsRepository({
			listingReport: { findUnique },
		} as unknown as PrismaService);
		await expect(repository.findModerationRow(REPORT_ID)).resolves.toBe(
			row,
		);
		const [call] = findUnique.mock.calls[0] as unknown as [
			{
				where: unknown;
				select: { listing: { select: Record<string, unknown> } };
			},
		];
		expect(call.where).toEqual({ id: REPORT_ID });
		expect(call.select.listing.select.description).toBe(true);
	});

	it('không có báo cáo thì trả null', async () => {
		const repository = new ListingReportsRepository({
			listingReport: { findUnique: jest.fn(() => Promise.resolve(null)) },
		} as unknown as PrismaService);
		await expect(
			repository.findModerationRow(REPORT_ID),
		).resolves.toBeNull();
	});
});

describe('ListingReportsRepository.countOpenByListing (spec 0019 AC-5, AC-9)', () => {
	function build(groups: Array<{ listingId: string; count: number }> = []) {
		const groupBy = jest.fn(() =>
			Promise.resolve(
				groups.map((group) => ({
					listingId: group.listingId,
					_count: { _all: group.count },
				})),
			),
		);
		const repository = new ListingReportsRepository({
			listingReport: { groupBy },
		} as unknown as PrismaService);
		return { repository, groupBy };
	}

	it('MỘT truy vấn nhóm theo listing_id chỉ đếm báo cáo open của các tin trong trang', async () => {
		const { repository, groupBy } = build();
		await repository.countOpenByListing([LISTING_ID]);
		expect(groupBy).toHaveBeenCalledTimes(1);
		expect(groupBy).toHaveBeenCalledWith({
			by: ['listingId'],
			where: { status: 'open', listingId: { in: [LISTING_ID] } },
			_count: { _all: true },
		});
	});

	it('không lọc theo người báo: người báo bị khóa vẫn được đếm', async () => {
		const { repository, groupBy } = build();
		await repository.countOpenByListing([LISTING_ID]);
		expect(JSON.stringify(groupBy.mock.calls[0])).not.toMatch(
			/reporter|status":"active|deletedAt/,
		);
	});

	it('không có tin nào thì không truy vấn và trả bản đồ rỗng', async () => {
		const { repository, groupBy } = build();
		const counts = await repository.countOpenByListing([]);
		expect(counts.size).toBe(0);
		expect(groupBy).not.toHaveBeenCalled();
	});

	it('trả số đếm theo từng tin; tin không có báo cáo open vắng trong kết quả', async () => {
		const { repository } = build([{ listingId: LISTING_ID, count: 3 }]);
		const counts = await repository.countOpenByListing([
			LISTING_ID,
			OTHER_ID,
		]);
		expect(counts.get(LISTING_ID)).toBe(3);
		expect(counts.get(OTHER_ID)).toBeUndefined();
	});
});

describe('ListingReportsRepository.findStatus', () => {
	it('trả trạng thái hiện tại, hoặc null nếu không có báo cáo', async () => {
		const findUnique = jest
			.fn()
			.mockResolvedValueOnce({ status: 'resolved' })
			.mockResolvedValueOnce(null);
		const repository = new ListingReportsRepository({
			listingReport: { findUnique },
		} as unknown as PrismaService);
		await expect(repository.findStatus(REPORT_ID)).resolves.toBe(
			'resolved',
		);
		await expect(repository.findStatus(REPORT_ID)).resolves.toBeNull();
		expect(findUnique).toHaveBeenCalledWith({
			where: { id: REPORT_ID },
			select: { status: true },
		});
	});
});

describe('ListingReportsRepository.close (spec 0019 AC-7, AC-8)', () => {
	const NOW = new Date('2026-11-30T04:05:00.000Z');

	function build(changed = 1) {
		const executeRaw = jest.fn(() => Promise.resolve(changed));
		const repository = new ListingReportsRepository({
			$executeRaw: executeRaw,
		} as unknown as PrismaService);
		return { repository, executeRaw };
	}

	it('MỘT câu UPDATE có điều kiện status = open nằm TRONG câu, đặt status mới và updated_at', async () => {
		const { repository, executeRaw } = build();
		await repository.close(REPORT_ID, 'resolved', NOW);
		const { text, values } = sqlOf(executeRaw);
		expect(text).toContain('UPDATE listing_reports SET status =');
		expect(text).toContain('updated_at =');
		expect(text).toContain("AND status = 'open'");
		expect(text).toContain('WHERE id =');
		expect(values[0]).toBe('resolved');
		expect(values[2]).toBe(REPORT_ID);
	});

	it('updated_at là now của controller dưới dạng chuỗi ISO có Z, không truyền Date vào SQL thô', async () => {
		const { repository, executeRaw } = build();
		await repository.close(REPORT_ID, 'dismissed', NOW);
		const { values } = sqlOf(executeRaw);
		expect(values[1]).toBe('2026-11-30T04:05:00.000Z');
		expect(values.some((value) => value instanceof Date)).toBe(false);
	});

	it('không chạm bảng listings: đóng báo cáo không đổi tin', async () => {
		const { repository, executeRaw } = build();
		await repository.close(REPORT_ID, 'resolved', NOW);
		expect(sqlOf(executeRaw).text).not.toContain('listings');
	});

	it('đổi đúng một dòng thì true; không đổi dòng nào (đã đóng hoặc không có) thì false', async () => {
		await expect(
			build(1).repository.close(REPORT_ID, 'resolved', NOW),
		).resolves.toBe(true);
		await expect(
			build(0).repository.close(REPORT_ID, 'resolved', NOW),
		).resolves.toBe(false);
	});

	it('chạy trên giao dịch được truyền vào, không phải kết nối chung', async () => {
		const txExecute = jest.fn(() => Promise.resolve(1));
		const { repository, executeRaw } = build();
		await repository.close(REPORT_ID, 'resolved', NOW, {
			$executeRaw: txExecute,
		} as never);
		expect(txExecute).toHaveBeenCalledTimes(1);
		expect(executeRaw).not.toHaveBeenCalled();
	});
});
