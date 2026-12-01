import { IsOptional } from 'class-validator';
import { IsCalendarDate } from '../../common/time/calendar-date';

/**
 * Query của `GET /orders/statistics` cho admin (spec 0022 AC-1, AC-2). Chỉ kiểm từng trường, y như `StatisticsQueryDto`
 * của `GET /me/statistics`: `from` và `to` tùy chọn, `YYYY-MM-DD`, ngày có thật, năm 2000 đến 2100. Việc điền mặc định
 * cần đồng hồ `now`, còn kiểm `from` không sau `to` và khoảng không quá 366 ngày dựa trên cả hai ngày đã chốt, nên cả ba
 * nằm ở `resolveStatPeriod`, báo ở trường `to`. Tham số lạ (`groupBy`, `status`, `sort`, `days`) là 400
 * `VALIDATION_FAILED` nhờ pipe toàn cục `forbidNonWhitelisted`.
 */
export class OrderStatisticsQueryDto {
	@IsOptional()
	@IsCalendarDate()
	from?: string;

	@IsOptional()
	@IsCalendarDate()
	to?: string;
}
