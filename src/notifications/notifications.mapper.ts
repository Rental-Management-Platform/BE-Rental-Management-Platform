import type {
	NotificationPreferencesResponse,
	NotificationResponse,
} from './dto/notification.response';
import {
	NOTIFICATION_LABELS,
	describeNotification,
} from './notification-messages';
import {
	NOTIFICATION_TYPES_BY_ACCOUNT_TYPE,
	parseNotificationType,
} from './notification-type';
import type { NotificationRow } from './notifications.repository';
import type { AccountType } from '../common/auth/account-type';
import type { NotificationType } from './notification-type';

/**
 * Dòng thông báo sang phản hồi (spec 0021 AC-8, AC-10): chọn từng trường một nên `recipientId` và `data` thô không lọt ra
 * ngoài. `title`, `body`, `target` dựng lúc đọc từ `type` và `data` (AC-19). Dùng chung cho phần tử của danh sách và kết quả
 * của `PATCH .../:id/read`, nên hai chỗ không thể lệch nhau.
 */
export function toNotificationResponse(
	row: NotificationRow,
): NotificationResponse {
	const type = parseNotificationType(row.type);
	const view = describeNotification(type, row.data, row.recipientId);
	return {
		id: row.id,
		type,
		title: view.title,
		body: view.body,
		target: view.target,
		isRead: row.readAt !== null,
		readAt: row.readAt === null ? null : row.readAt.toISOString(),
		createdAt: row.createdAt.toISOString(),
	};
}

/**
 * Màn hình công tắc (spec 0021 AC-12): đủ các loại áp dụng cho loại tài khoản của người gọi, theo thứ tự cố định, mặc định
 * bật. `disabled` là các loại có dòng trong `notification_preferences`. Loại tài khoản không có loại nào áp dụng (tenant được
 * admin cấp quyền) nhận danh sách rỗng.
 */
export function toPreferencesResponse(
	accountType: AccountType,
	disabled: ReadonlySet<NotificationType>,
): NotificationPreferencesResponse {
	return {
		items: NOTIFICATION_TYPES_BY_ACCOUNT_TYPE[accountType].map((type) => ({
			type,
			label: NOTIFICATION_LABELS[type],
			enabled: !disabled.has(type),
		})),
	};
}
