import type { NotificationTarget } from '../notification-messages';
import type { NotificationType } from '../notification-type';

/**
 * Một thông báo như FE nhận (spec 0021, hình dạng một thông báo): chữ dựng sẵn ở BE, FE chỉ hiện và dùng `target` để
 * chuyển trang. Không có trường `data` thô, không có `recipientId`. Ngày là chuỗi ISO có `Z`.
 */
export interface NotificationResponse {
	readonly id: string;
	readonly type: NotificationType;
	readonly title: string;
	readonly body: string;
	readonly target: NotificationTarget | null;
	readonly isRead: boolean;
	readonly readAt: string | null;
	readonly createdAt: string;
}

/** `GET /me/notifications/unread-count` (spec 0021 AC-9). */
export interface UnreadCountResponse {
	readonly count: number;
}

/** `POST /me/notifications/read-all` (spec 0021 AC-11): số dòng vừa đổi. */
export interface MarkAllReadResponse {
	readonly updated: number;
}

/** Một dòng của màn hình công tắc (spec 0021 AC-12). */
export interface NotificationPreferenceResponse {
	readonly type: NotificationType;
	readonly label: string;
	readonly enabled: boolean;
}

export interface NotificationPreferencesResponse {
	readonly items: readonly NotificationPreferenceResponse[];
}
