import type { NotificationRow } from './notifications.repository';

/** Dữ liệu dựng sẵn chỉ dùng cho test của module thông báo (cùng khuôn `listing-reports.fixtures.ts`). */
export const ADMIN_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01';
export const LANDLORD_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d77';
export const OTHER_LANDLORD_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d78';
export const TENANT_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02';
export const LISTING_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09';
export const LISTING_TITLE = 'Phòng 20m² gần ĐH Bách Khoa';
export const NOTIFICATION_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21';
export const REPORT_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e31';
export const REVIEW_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e41';
export const ORDER_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e51';
export const CREATED = new Date('2026-12-01T03:10:00.000Z');
export const READ = new Date('2026-12-01T04:00:00.000Z');

/** `data` mẫu của từng loại: đúng hình dạng mà các câu INSERT ... SELECT của Repository dựng ra. */
export const SAMPLE_DATA = {
	listing_hidden: {
		listingId: LISTING_ID,
		listingTitle: LISTING_TITLE,
		reason: 'Ảnh không đúng thực tế.',
	},
	new_follower: {},
	new_review: { reviewId: REVIEW_ID, authorName: 'Nguyễn Thị Hoa', stars: 5 },
	new_listing_review: {
		listingId: LISTING_ID,
		listingTitle: LISTING_TITLE,
		reviewId: REVIEW_ID,
		authorName: 'Nguyễn Thị Hoa',
		stars: 4,
	},
	listing_reported: {
		reportId: REPORT_ID,
		listingId: LISTING_ID,
		listingTitle: LISTING_TITLE,
		landlordId: LANDLORD_ID,
		landlordName: 'Anh Nam',
		reason: 'scam',
	},
	order_paid: {
		orderId: ORDER_ID,
		orderCode: 'k7m2xq9p',
		landlordId: LANDLORD_ID,
		landlordName: 'Anh Nam',
		planName: 'Nâng cao',
		price: 1_500_000,
	},
} as const;

export function notificationRow(
	overrides: Partial<NotificationRow> = {},
): NotificationRow {
	return {
		id: NOTIFICATION_ID,
		recipientId: LANDLORD_ID,
		type: 'listing_hidden',
		data: SAMPLE_DATA.listing_hidden,
		readAt: null,
		createdAt: CREATED,
		...overrides,
	};
}
