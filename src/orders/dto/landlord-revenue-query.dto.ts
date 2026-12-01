import { IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination';
import { IsCalendarDate } from '../../common/time/calendar-date';

/**
 * Query của `GET /orders/revenue/landlords` cho admin (spec 0022 AC-2, AC-7): phân trang (`page` mặc định 1,
 * `pageSize` mặc định 20 và tối đa 50) cộng `from` và `to` tùy chọn. Chỉ kiểm từng trường, y như
 * `OrderStatisticsQueryDto`: `YYYY-MM-DD`, ngày có thật, năm 2000 đến 2100. Việc điền mặc định cần đồng hồ `now`, còn
 * kiểm `from` không sau `to` và khoảng không quá 366 ngày nằm ở `resolveStatPeriod`, báo ở trường `to`. Tham số lạ
 * (`sort`, `landlordId`, `planId`, `status`) là 400 `VALIDATION_FAILED` nhờ pipe toàn cục `forbidNonWhitelisted`.
 */
export class LandlordRevenueQueryDto extends PaginationQueryDto {
	@IsOptional()
	@IsCalendarDate()
	from?: string;

	@IsOptional()
	@IsCalendarDate()
	to?: string;
}
