import { randomUUID } from 'node:crypto';
import {
	NOTIFICATION_LIMITS,
	NOTIFICATION_TYPES,
	NOTIFICATION_TYPES_BY_ACCOUNT_TYPE,
} from '../../notifications/notification-type';
import { loadAmenitySeed, loadWardSeed } from '../seed-data';
import { SEED_PLANS } from '../seed-plans';
import { amenityNameMap, buildDemoRows } from './demo-build';
import type { DemoPlan, DemoRows } from './demo-build';
import {
	DEMO_NOTIFICATIONS_PER_RECIPIENT,
	DEMO_NOTIFICATION_KEY_PREFIX,
	DEMO_UNREAD_PER_RECIPIENT,
	buildDemoNotifications,
} from './demo-notifications';

const NOW = new Date('2026-12-01T05:00:00.000Z');
const ADMIN_ID = randomUUID();

const plans = new Map<string, DemoPlan>(
	SEED_PLANS.map((plan) => [plan.name, { id: randomUUID(), ...plan }]),
);
const wards = new Map(loadWardSeed().map((ward) => [ward.code, ward]));
const amenityNames = amenityNameMap(loadAmenitySeed());

function build(now: Date = NOW): DemoRows {
	return buildDemoRows(
		{ now, passwordHash: 'hash', adminId: ADMIN_ID, wards, plans },
		amenityNames,
	);
}

type Row = DemoRows['notifications'][number];
const dataOf = (row: Row): Record<string, unknown> =>
	row.data as Record<string, unknown>;
const createdAtOf = (row: Row): Date => row.createdAt as Date;
const readAtOf = (row: Row): Date | null => row.readAt as Date | null;

describe('demo-notifications: thông báo mẫu cho chủ trọ demo và admin (spec 0021 AC-20)', () => {
	const rows = build();
	const notifications = rows.notifications;
	const accountTypeOf = new Map(
		rows.users.map((user) => [user.id as string, user.accountType]),
	);
	const listingOwner = new Map(
		rows.listings.map((listing) => [
			listing.id as string,
			rows.properties.find(
				(property) => property.id === listing.propertyId,
			)?.landlordId as string,
		]),
	);
	const byType = (type: string): Row[] =>
		notifications.filter((row) => row.type === type);

	it('có thông báo cho cả chủ trọ demo lẫn admin, và cả loại chưa đọc lẫn đã đọc', () => {
		expect(notifications.length).toBeGreaterThan(0);
		expect(notifications.some((row) => row.recipientId === ADMIN_ID)).toBe(
			true,
		);
		expect(
			notifications.some(
				(row) => accountTypeOf.get(row.recipientId) === 'landlord',
			),
		).toBe(true);
		expect(notifications.some((row) => readAtOf(row) === null)).toBe(true);
		expect(notifications.some((row) => readAtOf(row) !== null)).toBe(true);
	});

	it('người nhận chỉ là chủ trọ demo hoặc admin truyền vào, không bao giờ người tìm trọ (AC-14)', () => {
		for (const row of notifications) {
			const accountType =
				row.recipientId === ADMIN_ID
					? 'admin'
					: accountTypeOf.get(row.recipientId);
			expect(['landlord', 'admin']).toContain(accountType);
		}
	});

	it('mỗi loại chỉ tới đúng loại tài khoản áp dụng (chủ trọ bốn loại, admin một loại ở bộ demo)', () => {
		for (const row of notifications) {
			const accountType =
				row.recipientId === ADMIN_ID
					? 'admin'
					: (accountTypeOf.get(row.recipientId) as 'landlord');
			expect(NOTIFICATION_TYPES_BY_ACCOUNT_TYPE[accountType]).toContain(
				row.type,
			);
			expect(NOTIFICATION_TYPES).toContain(row.type);
		}
		// Bộ demo không có báo cáo tin mẫu nên không có `reportId` thật để trỏ tới.
		expect(byType('listing_reported')).toHaveLength(0);
		for (const type of [
			'listing_hidden',
			'new_follower',
			'new_review',
			'new_listing_review',
		]) {
			expect(byType(type).length).toBeGreaterThan(0);
		}
		expect(byType('order_paid').length).toBeGreaterThan(0);
		expect(
			byType('order_paid').every((row) => row.recipientId === ADMIN_ID),
		).toBe(true);
	});

	it('khóa chống trùng: bắt đầu bằng demo:, duy nhất theo (người nhận, khóa), dài 1 đến 200 ký tự', () => {
		const seen = new Set<string>();
		for (const row of notifications) {
			expect(row.dedupeKey.startsWith(DEMO_NOTIFICATION_KEY_PREFIX)).toBe(
				true,
			);
			expect(row.dedupeKey.length).toBeGreaterThanOrEqual(1);
			expect(row.dedupeKey.length).toBeLessThanOrEqual(
				NOTIFICATION_LIMITS.dedupeKeyMax,
			);
			const unique = `${row.recipientId}|${row.dedupeKey}`;
			expect(seen.has(unique)).toBe(false);
			seen.add(unique);
		}
	});

	it('mỗi người nhận có tối đa 10 thông báo, tối đa 3 cái chưa đọc và đó là những cái MỚI NHẤT', () => {
		const groups = new Map<string, Row[]>();
		for (const row of notifications) {
			groups.set(row.recipientId, [
				...(groups.get(row.recipientId) ?? []),
				row,
			]);
		}
		for (const list of groups.values()) {
			expect(list.length).toBeLessThanOrEqual(
				DEMO_NOTIFICATIONS_PER_RECIPIENT,
			);
			const unread = list.filter((row) => readAtOf(row) === null);
			const read = list.filter((row) => readAtOf(row) !== null);
			expect(unread.length).toBeLessThanOrEqual(
				DEMO_UNREAD_PER_RECIPIENT,
			);
			expect(unread.length).toBe(
				Math.min(DEMO_UNREAD_PER_RECIPIENT, list.length),
			);
			for (const newer of unread) {
				for (const older of read) {
					expect(createdAtOf(newer).getTime()).toBeGreaterThanOrEqual(
						createdAtOf(older).getTime(),
					);
				}
			}
		}
	});

	it('thời gian hợp lệ: tạo trước lúc chạy, đã đọc thì đọc sau lúc tạo và không muộn hơn lúc chạy', () => {
		for (const row of notifications) {
			const created = createdAtOf(row);
			expect(created.getTime()).toBeLessThan(NOW.getTime());
			const readAt = readAtOf(row);
			if (readAt !== null) {
				expect(readAt.getTime()).toBeGreaterThanOrEqual(
					created.getTime(),
				);
				expect(readAt.getTime()).toBeLessThanOrEqual(NOW.getTime());
			}
		}
	});

	it('listing_hidden: người nhận là chủ trọ của tin, data có đúng ba khóa với lý do thật và tiêu đề tin', () => {
		const hidden = byType('listing_hidden');
		for (const row of hidden) {
			const data = dataOf(row);
			expect(Object.keys(data).sort()).toEqual([
				'listingId',
				'listingTitle',
				'reason',
			]);
			const listingId = data.listingId as string;
			expect(row.recipientId).toBe(listingOwner.get(listingId));
			const listing = rows.listings.find((item) => item.id === listingId);
			expect(listing?.status).toBe('hidden_by_admin');
			expect(data.listingTitle).toBe(listing?.title);
			const log = rows.moderationLogs.find(
				(item) =>
					item.targetId === listingId &&
					item.action === 'hide_listing',
			);
			expect(data.reason).toBe(log?.reason);
		}
		const hiddenListings = rows.moderationLogs.filter(
			(item) => item.action === 'hide_listing',
		).length;
		expect(hiddenListings).toBeGreaterThan(0);
		// Mỗi tin bị ẩn có thể bị cắt bởi giới hạn mười thông báo mới nhất, nhưng không bao giờ có thừa.
		expect(hidden.length).toBeLessThanOrEqual(hiddenListings);
	});

	it('new_follower: data rỗng (không tên, không id người theo dõi), người nhận là chủ trọ được theo dõi', () => {
		for (const row of byType('new_follower')) {
			expect(dataOf(row)).toEqual({});
			const follow = rows.follows.find(
				(item) =>
					item.landlordId === row.recipientId &&
					row.dedupeKey ===
						`${DEMO_NOTIFICATION_KEY_PREFIX}new_follower:${item.userId}`,
			);
			expect(follow).toBeDefined();
			expect(createdAtOf(row).getTime()).toBe(
				new Date(follow?.createdAt as Date).getTime(),
			);
		}
	});

	it('new_review: data có đúng ba khóa, không nhận xét, tên người viết và số sao khớp đánh giá; người nhận là chủ trọ được đánh giá', () => {
		for (const row of byType('new_review')) {
			const data = dataOf(row);
			expect(Object.keys(data).sort()).toEqual([
				'authorName',
				'reviewId',
				'stars',
			]);
			const review = rows.reviews.find(
				(item) => item.id === data.reviewId,
			);
			expect(review).toBeDefined();
			expect(row.recipientId).toBe(review?.landlordId);
			expect(data.stars).toBe(review?.stars);
			const author = rows.users.find(
				(user) => user.id === review?.authorId,
			);
			expect(data.authorName).toBe(author?.name ?? null);
			// Đánh giá demo có thể không có nhận xét (`null`); khi có thì nhận xét không được lọt vào thông báo.
			if (typeof review?.comment === 'string') {
				expect(JSON.stringify(data)).not.toContain(review.comment);
			}
			expect(JSON.stringify(data)).not.toContain(
				review?.authorId as string,
			);
		}
	});

	it('new_listing_review: data có đúng năm khóa, người nhận là chủ trọ của tin, bản chụp tiêu đề tin', () => {
		for (const row of byType('new_listing_review')) {
			const data = dataOf(row);
			expect(Object.keys(data).sort()).toEqual([
				'authorName',
				'listingId',
				'listingTitle',
				'reviewId',
				'stars',
			]);
			const review = rows.listingReviews.find(
				(item) => item.id === data.reviewId,
			);
			expect(review).toBeDefined();
			expect(data.listingId).toBe(review?.listingId);
			expect(row.recipientId).toBe(
				listingOwner.get(review?.listingId as string),
			);
			expect(data.stars).toBe(review?.stars);
			const listing = rows.listings.find(
				(item) => item.id === review?.listingId,
			);
			expect(data.listingTitle).toBe(listing?.title);
			if (typeof review?.comment === 'string') {
				expect(JSON.stringify(data)).not.toContain(review.comment);
			}
			expect(JSON.stringify(data)).not.toContain(
				review?.authorId as string,
			);
		}
	});

	it('order_paid: chỉ đơn đã paid, data có đúng sáu khóa chốt trên đơn, không email hay số điện thoại', () => {
		for (const row of byType('order_paid')) {
			const data = dataOf(row);
			expect(Object.keys(data).sort()).toEqual([
				'landlordId',
				'landlordName',
				'orderCode',
				'orderId',
				'planName',
				'price',
			]);
			const order = rows.orders.find((item) => item.id === data.orderId);
			expect(order?.status).toBe('paid');
			expect(data.orderCode).toBe(order?.code);
			expect(data.landlordId).toBe(order?.userId);
			expect(data.planName).toBe(order?.planName);
			expect(data.price).toBe(order?.price);
			const text = JSON.stringify(data);
			expect(text).not.toContain('@');
			expect(text).not.toContain('phone');
		}
	});

	it('hàm thuần: gọi hai lần với cùng dòng ra cùng kết quả và không đổi dòng nguồn', () => {
		const before = JSON.stringify(rows.follows);
		const first = buildDemoNotifications(rows, ADMIN_ID, NOW);
		const second = buildDemoNotifications(rows, ADMIN_ID, NOW);
		expect(second).toEqual(first);
		expect(first).toEqual(notifications);
		expect(JSON.stringify(rows.follows)).toBe(before);
	});

	it('đơn chưa paid hay đã hủy không sinh thông báo; admin không nhận thông báo loại của chủ trọ', () => {
		const paid = rows.orders.filter(
			(order) => order.status === 'paid',
		).length;
		expect(byType('order_paid').length).toBeLessThanOrEqual(
			Math.min(paid, DEMO_NOTIFICATIONS_PER_RECIPIENT),
		);
		for (const row of notifications.filter(
			(item) => item.recipientId === ADMIN_ID,
		)) {
			expect(row.type).toBe('order_paid');
		}
	});
});
