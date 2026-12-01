import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination';

/**
 * Query của `GET /me/notifications` (spec 0021 AC-8): phân trang chung cộng `unread`, chỉ nhận đúng giá trị `true`.
 * `unread=false`, `unread=1` hay giá trị lạ là 400 `VALIDATION_FAILED`: muốn tất cả thì bỏ tham số. Người nhận không
 * có trong query: tập thông báo luôn là của người trong token, nên `recipientId` hay tham số lạ khác bị `forbidNonWhitelisted`
 * chặn bằng 400 (AC-15).
 */
export class NotificationsQueryDto extends PaginationQueryDto {
	@IsOptional()
	@IsIn(['true'], { message: 'unread chỉ nhận giá trị true.' })
	unread?: 'true';
}
