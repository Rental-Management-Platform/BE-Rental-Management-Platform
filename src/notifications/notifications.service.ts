import { Injectable } from '@nestjs/common';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { RequestUser } from '../common/http/authenticated-request';
import type { Page } from '../common/pagination/pagination';
import { skipOf, toPage } from '../common/pagination/pagination';
import { TransactionRunner } from '../common/persistence/transaction-runner';
import type {
	MarkAllReadResponse,
	NotificationPreferencesResponse,
	NotificationResponse,
	UnreadCountResponse,
} from './dto/notification.response';
import type { NotificationsQueryDto } from './dto/notifications-query.dto';
import type { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import { NOTIFICATION_TYPES_BY_ACCOUNT_TYPE } from './notification-type';
import {
	toNotificationResponse,
	toPreferencesResponse,
} from './notifications.mapper';
import { NotificationsRepository } from './notifications.repository';

/**
 * Phía đọc của thông báo (spec 0021): danh sách, số chưa đọc, đánh dấu đã đọc và công tắc. Mọi hàm chỉ nhận người gọi từ
 * token: người nhận luôn là `user.userId`, không có tham số nào cho người nhận khác, kể cả admin (AC-15). Không chặn admin
 * hay chủ trọ ở đây vì cả hai đều có thông báo của riêng mình; người tìm trọ bị chặn ở guard quyền (AC-16).
 */
@Injectable()
export class NotificationsService {
	constructor(
		private readonly repository: NotificationsRepository,
		private readonly transactions: TransactionRunner,
	) {}

	/** Thông báo của người gọi, mới nhất trước; `unread=true` chỉ lấy chưa đọc và `total` đếm đúng tập đã lọc (AC-8). */
	async list(
		user: RequestUser,
		query: NotificationsQueryDto,
	): Promise<Page<NotificationResponse>> {
		const { rows, total } = await this.repository.findPage(
			user.userId,
			query.unread === 'true',
			skipOf(query),
			query.pageSize,
		);
		return toPage(rows.map(toNotificationResponse), total, query);
	}

	/** Số chưa đọc chính xác của người gọi, luôn bằng `total` của `list` với `unread=true` (AC-9). */
	async unreadCount(user: RequestUser): Promise<UnreadCountResponse> {
		return { count: await this.repository.countUnread(user.userId) };
	}

	/**
	 * Đánh dấu một thông báo đã đọc (AC-10). Câu `UPDATE` có điều kiện `recipient_id` nên id của người khác và id không có
	 * cùng 404 `NOTIFICATION_NOT_FOUND`, không đổi dòng nào. Gọi lại giữ nguyên `readAt`.
	 */
	async markRead(
		user: RequestUser,
		id: string,
		now: Date,
	): Promise<NotificationResponse> {
		const row = await this.repository.markRead(id, user.userId, now);
		if (row === null) {
			throw new AppException(ErrorCode.NOTIFICATION_NOT_FOUND);
		}
		return toNotificationResponse(row);
	}

	/** Đánh dấu mọi thông báo chưa đọc của người gọi là đã đọc; `updated` là số dòng vừa đổi (AC-11). */
	async markAllRead(
		user: RequestUser,
		now: Date,
	): Promise<MarkAllReadResponse> {
		return { updated: await this.repository.markAllRead(user.userId, now) };
	}

	/** Các loại áp dụng cho loại tài khoản của người gọi, mặc định bật (AC-12). Tenant được cấp quyền nhận danh sách rỗng. */
	async getPreferences(
		user: RequestUser,
	): Promise<NotificationPreferencesResponse> {
		const disabled = await this.repository.findDisabledTypes(user.userId);
		return toPreferencesResponse(user.accountType, disabled);
	}

	/**
	 * Đổi cả bộ công tắc (AC-12). Kiểm TRƯỚC khi ghi: có một `type` không áp dụng cho loại tài khoản của người gọi thì
	 * 400 `NOTIFICATION_TYPE_NOT_APPLICABLE` và không phần tử nào đổi. Rồi một giao dịch cho cả bộ; đọc lại SAU giao dịch.
	 * Tắt một loại chỉ có hiệu lực về sau, không bù thông báo đã lỡ khi bật lại (AC-13).
	 */
	async updatePreferences(
		user: RequestUser,
		dto: UpdateNotificationPreferencesDto,
	): Promise<NotificationPreferencesResponse> {
		const applicable = NOTIFICATION_TYPES_BY_ACCOUNT_TYPE[user.accountType];
		if (dto.items.some((item) => !applicable.includes(item.type))) {
			throw new AppException(ErrorCode.NOTIFICATION_TYPE_NOT_APPLICABLE);
		}
		await this.transactions.run((tx) =>
			this.repository.replacePreferences(user.userId, dto.items, tx),
		);
		return this.getPreferences(user);
	}
}
