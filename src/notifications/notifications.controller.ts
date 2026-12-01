import {
	Body,
	Controller,
	Get,
	Header,
	HttpCode,
	HttpStatus,
	Param,
	Patch,
	Post,
	Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { FreshAuth } from '../common/auth/fresh-auth.decorator';
import { RequirePermissions } from '../common/auth/require-permissions.decorator';
import { uuidParam } from '../common/errors/create-validation-pipe';
import type { RequestUser } from '../common/http/authenticated-request';
import type { Page } from '../common/pagination/pagination';
import { RateLimited } from '../common/rate-limit/rate-limited.decorator';
import type {
	MarkAllReadResponse,
	NotificationPreferencesResponse,
	NotificationResponse,
	UnreadCountResponse,
} from './dto/notification.response';
import { NotificationsQueryDto } from './dto/notifications-query.dto';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { NotificationsService } from './notifications.service';

/**
 * Thông báo của chính người gọi (spec 0021 AC-8 đến AC-12), sáu route cùng tiền tố `me/`. Người nhận luôn là người trong
 * token; không route nào đọc hay đổi thông báo của người khác, kể cả admin. `notification:read` canh ba route `GET` (nhóm
 * `notificationRead`), `notification:update` canh ba route ghi (nhóm `notificationWrite`, mỗi route đếm riêng); ba route ghi
 * có `@FreshAuth()` nên tài khoản vừa bị khóa dừng ngay. Mọi route trả `Cache-Control: private, no-store` vì nội dung riêng
 * và đổi liên tục. `new Date()` của hai route đánh dấu đã đọc lấy MỘT lần mỗi request rồi truyền xuống.
 *
 * Thứ tự khai báo không quan trọng: `unread-count`, `read-all` và `:id/read` khác method hoặc khác số đoạn đường dẫn.
 */
@Controller('me')
export class NotificationsController {
	constructor(private readonly notifications: NotificationsService) {}

	/** Danh sách thông báo, mới nhất trước (AC-8): 200 `{ items, total, page, pageSize }`. */
	@Get('notifications')
	@RequirePermissions('notification:read')
	@RateLimited('notificationRead')
	@Header('Cache-Control', 'private, no-store')
	list(
		@CurrentUser() user: RequestUser,
		@Query() query: NotificationsQueryDto,
	): Promise<Page<NotificationResponse>> {
		return this.notifications.list(user, query);
	}

	/** Số chưa đọc cho cái chuông (AC-9): 200 `{ count }`. Không tham số. */
	@Get('notifications/unread-count')
	@RequirePermissions('notification:read')
	@RateLimited('notificationRead')
	@Header('Cache-Control', 'private, no-store')
	unreadCount(
		@CurrentUser() user: RequestUser,
	): Promise<UnreadCountResponse> {
		return this.notifications.unreadCount(user);
	}

	/** Đánh dấu một thông báo đã đọc (AC-10): 200 kèm thông báo với `isRead: true`. Id của người khác hay không có là 404. */
	@Patch('notifications/:id/read')
	@RequirePermissions('notification:update')
	@FreshAuth()
	@RateLimited('notificationWrite')
	@Header('Cache-Control', 'private, no-store')
	markRead(
		@CurrentUser() user: RequestUser,
		@Param('id', uuidParam()) id: string,
	): Promise<NotificationResponse> {
		return this.notifications.markRead(user, id, new Date());
	}

	/** Đánh dấu mọi thông báo chưa đọc là đã đọc (AC-11): 200 `{ updated }` (mặc định của `POST` là 201 nên đặt 200). */
	@Post('notifications/read-all')
	@HttpCode(HttpStatus.OK)
	@RequirePermissions('notification:update')
	@FreshAuth()
	@RateLimited('notificationWrite')
	@Header('Cache-Control', 'private, no-store')
	markAllRead(
		@CurrentUser() user: RequestUser,
	): Promise<MarkAllReadResponse> {
		return this.notifications.markAllRead(user, new Date());
	}

	/** Công tắc từng loại áp dụng cho loại tài khoản của người gọi (AC-12): 200 `{ items: [{ type, label, enabled }] }`. */
	@Get('notification-preferences')
	@RequirePermissions('notification:read')
	@RateLimited('notificationRead')
	@Header('Cache-Control', 'private, no-store')
	preferences(
		@CurrentUser() user: RequestUser,
	): Promise<NotificationPreferencesResponse> {
		return this.notifications.getPreferences(user);
	}

	/** Đổi cả bộ công tắc trong một giao dịch (AC-12): 200 như `GET`. */
	@Patch('notification-preferences')
	@RequirePermissions('notification:update')
	@FreshAuth()
	@RateLimited('notificationWrite')
	@Header('Cache-Control', 'private, no-store')
	updatePreferences(
		@CurrentUser() user: RequestUser,
		@Body() dto: UpdateNotificationPreferencesDto,
	): Promise<NotificationPreferencesResponse> {
		return this.notifications.updatePreferences(user, dto);
	}
}
