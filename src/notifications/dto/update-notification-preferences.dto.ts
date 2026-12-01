import { Type } from 'class-transformer';
import {
	ArrayMaxSize,
	ArrayMinSize,
	ArrayUnique,
	IsArray,
	IsBoolean,
	IsIn,
	ValidateNested,
} from 'class-validator';
import { NOTIFICATION_LIMITS, NOTIFICATION_TYPES } from '../notification-type';
import type { NotificationType } from '../notification-type';

/** Một công tắc: `type` là một trong sáu loại, `enabled` phải là boolean thật (chuỗi `"false"` bị từ chối). */
export class NotificationPreferenceItemDto {
	@IsIn([...NOTIFICATION_TYPES], {
		message: `Loại thông báo phải là một trong: ${NOTIFICATION_TYPES.join(', ')}.`,
	})
	type: NotificationType;

	@IsBoolean({ message: 'enabled phải là true hoặc false.' })
	enabled: boolean;
}

/** Khóa nhận dạng để so trùng `type`; chịu được phần tử không phải object (đã bị kiểm lỗi ở chỗ khác, không được ném). */
function typeOf(item: unknown): unknown {
	return typeof item === 'object' && item !== null
		? Reflect.get(item, 'type')
		: item;
}

/**
 * Body của `PATCH /me/notification-preferences` (spec 0021 AC-12): `items` có 1 đến 6 phần tử, mỗi `type` tối đa một lần.
 * Mảng rỗng, quá dài, trùng `type`, `type` lạ và `enabled` sai kiểu đều là 400 `VALIDATION_FAILED`. Việc "loại hợp lệ nhưng
 * không áp dụng cho loại tài khoản của người gọi" là 400 `NOTIFICATION_TYPE_NOT_APPLICABLE`, do Service kiểm sau pipe vì cần
 * biết loại tài khoản. Người dùng không có trong body: một từ lạ như `userId` bị `forbidNonWhitelisted` chặn.
 */
export class UpdateNotificationPreferencesDto {
	@IsArray({ message: 'items phải là một danh sách.' })
	@ArrayMinSize(NOTIFICATION_LIMITS.preferencesMin, {
		message: `items cần ít nhất ${NOTIFICATION_LIMITS.preferencesMin} phần tử.`,
	})
	@ArrayMaxSize(NOTIFICATION_LIMITS.preferencesMax, {
		message: `items tối đa ${NOTIFICATION_LIMITS.preferencesMax} phần tử.`,
	})
	@ArrayUnique(typeOf, {
		message: 'Mỗi loại thông báo chỉ được gửi một lần.',
	})
	@ValidateNested({ each: true })
	@Type(() => NotificationPreferenceItemDto)
	items: NotificationPreferenceItemDto[];
}
