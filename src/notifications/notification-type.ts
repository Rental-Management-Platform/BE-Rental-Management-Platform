import type { AccountType } from '../common/auth/account-type';

/**
 * Sáu loại thông báo (spec 0021). Danh sách này là nguồn chung của DTO, hai CHECK `notifications_type_check` và
 * `notification_preferences_type_check` ở migration, và test: sửa ở đây thì phải sửa migration.
 */
export const NOTIFICATION_TYPES = [
	'listing_hidden',
	'new_follower',
	'new_review',
	'new_listing_review',
	'listing_reported',
	'order_paid',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export function isNotificationType(value: unknown): value is NotificationType {
	return NOTIFICATION_TYPES.some((type) => type === value);
}

/** Đổi chuỗi đọc từ DB sang kiểu hẹp. DB có CHECK nên sai ở đây là lỗi hệ thống (500), không phải lỗi của người dùng. */
export function parseNotificationType(value: string): NotificationType {
	if (isNotificationType(value)) return value;
	throw new Error(`Loại thông báo không hợp lệ trong DB: ${value}`);
}

/**
 * Loại thông báo áp dụng cho từng loại tài khoản, theo thứ tự hiện ở màn hình công tắc (spec 0021 AC-12). Chủ trọ nhận
 * bốn loại, admin nhận hai loại, người tìm trọ không nhận loại nào (AC-14). `NotificationsWriter` ghi đúng người nhận
 * theo bảng này vì khóa ngoại và CHECK không ép được "người nhận đúng loại tài khoản".
 */
export const NOTIFICATION_TYPES_BY_ACCOUNT_TYPE: Readonly<
	Record<AccountType, readonly NotificationType[]>
> = {
	landlord: [
		'listing_hidden',
		'new_follower',
		'new_review',
		'new_listing_review',
	],
	admin: ['listing_reported', 'order_paid'],
	tenant: [],
};

/** Đích để FE chọn trang khi bấm vào thông báo (spec 0021, bảng đích). BE không biết đường dẫn của FE. */
export const NOTIFICATION_TARGET_KINDS = [
	'listing',
	'landlord',
	'listing_report',
	'order',
] as const;
export type NotificationTargetKind = (typeof NOTIFICATION_TARGET_KINDS)[number];

/** `PATCH /me/notification-preferences` nhận 1 đến 6 phần tử, mỗi loại tối đa một lần (spec 0021 AC-12). */
export const NOTIFICATION_LIMITS = {
	preferencesMin: 1,
	preferencesMax: NOTIFICATION_TYPES.length,
	/** `dedupe_key` dài 1 đến 200 ký tự (CHECK `notifications_dedupe_key_check`). */
	dedupeKeyMax: 200,
} as const;
