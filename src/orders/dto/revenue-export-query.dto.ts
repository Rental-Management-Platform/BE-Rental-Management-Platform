import { IsIn, IsOptional } from 'class-validator';
import {
	DEFAULT_REVENUE_EXPORT_DAYS,
	REVENUE_EXPORT_DAYS,
} from '../revenue-export-period';
import type { RevenueExportDays } from '../revenue-export-period';

/**
 * Query của `GET /orders/revenue/export` (spec 0020 AC-2): chỉ `days`, một trong `7`, `30`, `90`, `365`, mặc định `30`.
 * `days` giữ là CHUỖI và kiểm bằng danh sách trắng, không ép sang số trước khi kiểm. Giá trị khác, rỗng, gửi hai lần
 * (thành mảng) hay tham số lạ (`from`, `to`, `groupBy`) là 400 `VALIDATION_FAILED` kèm tên trường.
 */
export class RevenueExportQueryDto {
	@IsOptional()
	@IsIn([...REVENUE_EXPORT_DAYS])
	days: RevenueExportDays = DEFAULT_REVENUE_EXPORT_DAYS;
}
