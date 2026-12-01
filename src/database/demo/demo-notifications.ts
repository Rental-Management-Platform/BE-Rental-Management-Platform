import type { Prisma } from '../../generated/prisma/client';
import type { NotificationType } from '../../notifications/notification-type';
import type { DemoRows } from './demo-build';

/**
 * Mọi khóa chống trùng (`dedupe_key`) của thông báo mẫu bắt đầu bằng chuỗi này (spec 0021 AC-20). Admin nhận thông báo
 * mẫu là admin THẬT đầu tiên (bộ demo không có tài khoản admin riêng), nên `seed:demo --reset` không xóa được chúng theo
 * người nhận như với tài khoản demo; nó xóa theo tiền tố này, và không bao giờ đụng thông báo thật của admin vì khóa
 * của `NotificationsWriter` không bao giờ bắt đầu bằng `demo:`.
 */
export const DEMO_NOTIFICATION_KEY_PREFIX = 'demo:';

/** Mỗi người nhận có tối đa chừng này thông báo mẫu (những cái mới nhất), để chuông của FE vừa phải. */
export const DEMO_NOTIFICATIONS_PER_RECIPIENT = 10;

/** Trong số đó, chừng này cái mới nhất chưa đọc; phần còn lại đã đọc (nên chuông có cả hai loại). */
export const DEMO_UNREAD_PER_RECIPIENT = 3;

/** Thông báo đã đọc có `read_at` sau lúc tạo chừng này (không bao giờ muộn hơn lúc chạy). */
const READ_DELAY_MS = 6 * 60 * 60 * 1000;

/** Các dòng của `DemoRows` mà thông báo mẫu được dựng từ. */
export type DemoNotificationSource = Pick<
	DemoRows,
	| 'users'
	| 'properties'
	| 'listings'
	| 'moderationLogs'
	| 'follows'
	| 'reviews'
	| 'listingReviews'
	| 'orders'
>;

interface Candidate {
	readonly recipientId: string;
	readonly type: NotificationType;
	readonly data: Prisma.InputJsonObject;
	readonly key: string;
	readonly at: Date;
}

/** Các trường id và giờ do `buildDemoRows` luôn đặt; kiểu của Prisma để chúng tùy chọn nên phải thu hẹp ở đây. */
function need<T>(value: T | null | undefined, what: string): T {
	if (value === null || value === undefined) {
		throw new Error(`Thông báo mẫu: thiếu ${what}.`);
	}
	return value;
}

function dateOf(value: Date | string | null | undefined, what: string): Date {
	return new Date(need(value, what));
}

/**
 * Dựng thông báo mẫu cho FE (spec 0021 AC-20) từ chính các dòng demo đã có, đúng bản chụp `data` mà
 * `NotificationsWriter` sẽ ghi lúc sự kiện thật xảy ra, nên chuông của FE hiện đúng câu chữ ngay sau khi nạp demo.
 *
 * - Chủ trọ demo nhận bốn loại: `listing_hidden` (mỗi tin demo bị admin ẩn), `new_follower`, `new_review` và
 *   `new_listing_review` (mỗi lượt theo dõi và mỗi đánh giá demo, kể cả đánh giá sau đó bị ẩn: thông báo là bản chụp).
 * - Admin THẬT đầu tiên nhận `order_paid` cho mỗi đơn `paid` của chủ trọ demo. Không có `listing_reported`: bộ demo không
 *   có báo cáo tin mẫu, nên không có `reportId` thật để trỏ tới; FE tạo bằng cách báo cáo một tin.
 * - Người tìm trọ không nhận gì (AC-14).
 *
 * Mỗi người nhận giữ tối đa `DEMO_NOTIFICATIONS_PER_RECIPIENT` thông báo mới nhất, `DEMO_UNREAD_PER_RECIPIENT` cái mới
 * nhất chưa đọc, còn lại đã đọc. `created_at` là giờ của sự kiện nguồn. Hàm thuần và không dùng bộ số ngẫu nhiên của
 * `buildDemoRows`, nên thêm nó vào cuối không đổi dòng nào khác của demo.
 */
export function buildDemoNotifications(
	source: DemoNotificationSource,
	adminId: string,
	now: Date,
): Prisma.NotificationCreateManyInput[] {
	const nameOf = new Map<string, string | null>(
		source.users.map((user) => [
			need(user.id, 'id tài khoản'),
			user.name ?? null,
		]),
	);
	const landlordOfProperty = new Map<string, string>(
		source.properties.map((property) => [
			need(property.id, 'id nhà trọ'),
			property.landlordId,
		]),
	);
	const listingOf = new Map<string, { title: string; landlordId: string }>();
	for (const listing of source.listings) {
		const landlordId = need(
			landlordOfProperty.get(listing.propertyId),
			`chủ trọ của nhà trọ ${listing.propertyId}`,
		);
		listingOf.set(need(listing.id, 'id tin'), {
			title: listing.title,
			landlordId,
		});
	}
	const listingFor = (listingId: string) =>
		need(listingOf.get(listingId), `tin ${listingId}`);

	const candidates: Candidate[] = [];

	for (const log of source.moderationLogs) {
		if (log.targetType !== 'listing' || log.action !== 'hide_listing')
			continue;
		const listing = listingFor(log.targetId);
		const at = dateOf(log.createdAt, 'giờ ẩn tin');
		candidates.push({
			recipientId: listing.landlordId,
			type: 'listing_hidden',
			data: {
				listingId: log.targetId,
				listingTitle: listing.title,
				reason: need(log.reason, 'lý do ẩn tin'),
			},
			key: `${DEMO_NOTIFICATION_KEY_PREFIX}listing_hidden:${log.targetId}:${at.getTime()}`,
			at,
		});
	}

	for (const follow of source.follows) {
		candidates.push({
			recipientId: follow.landlordId,
			type: 'new_follower',
			data: {},
			key: `${DEMO_NOTIFICATION_KEY_PREFIX}new_follower:${follow.userId}`,
			at: dateOf(follow.createdAt, 'giờ theo dõi'),
		});
	}

	for (const review of source.reviews) {
		candidates.push({
			recipientId: review.landlordId,
			type: 'new_review',
			data: {
				reviewId: need(review.id, 'id đánh giá'),
				authorName: nameOf.get(review.authorId) ?? null,
				stars: review.stars,
			},
			key: `${DEMO_NOTIFICATION_KEY_PREFIX}new_review:${review.authorId}`,
			at: dateOf(review.createdAt, 'giờ đánh giá'),
		});
	}

	for (const review of source.listingReviews) {
		const listing = listingFor(review.listingId);
		candidates.push({
			recipientId: listing.landlordId,
			type: 'new_listing_review',
			data: {
				listingId: review.listingId,
				listingTitle: listing.title,
				reviewId: need(review.id, 'id đánh giá phòng'),
				authorName: nameOf.get(review.authorId) ?? null,
				stars: review.stars,
			},
			key: `${DEMO_NOTIFICATION_KEY_PREFIX}new_listing_review:${review.listingId}:${review.authorId}`,
			at: dateOf(review.createdAt, 'giờ đánh giá phòng'),
		});
	}

	for (const order of source.orders) {
		if (order.status !== 'paid') continue;
		const orderId = need(order.id, 'id đơn');
		candidates.push({
			recipientId: adminId,
			type: 'order_paid',
			data: {
				orderId,
				orderCode: order.code,
				landlordId: order.userId,
				landlordName: nameOf.get(order.userId) ?? null,
				planName: order.planName,
				price: order.price,
			},
			key: `${DEMO_NOTIFICATION_KEY_PREFIX}order_paid:${orderId}`,
			at: dateOf(order.paidAt, 'giờ thanh toán'),
		});
	}

	const byRecipient = new Map<string, Candidate[]>();
	for (const candidate of candidates) {
		const list = byRecipient.get(candidate.recipientId) ?? [];
		list.push(candidate);
		byRecipient.set(candidate.recipientId, list);
	}

	const rows: Prisma.NotificationCreateManyInput[] = [];
	for (const [recipientId, list] of byRecipient) {
		// Mới nhất trước; cùng giờ thì theo khóa để thứ tự cố định.
		list.sort(
			(a, b) =>
				b.at.getTime() - a.at.getTime() ||
				(a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
		);
		list.slice(0, DEMO_NOTIFICATIONS_PER_RECIPIENT).forEach(
			(item, index) => {
				rows.push({
					recipientId,
					type: item.type,
					data: item.data,
					dedupeKey: item.key,
					readAt:
						index < DEMO_UNREAD_PER_RECIPIENT
							? null
							: new Date(
									Math.min(
										now.getTime(),
										item.at.getTime() + READ_DELAY_MS,
									),
								),
					createdAt: item.at,
				});
			},
		);
	}
	return rows;
}
