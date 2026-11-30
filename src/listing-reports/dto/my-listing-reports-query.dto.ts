import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination';
import { LISTING_REPORT_STATUSES } from '../listing-report-status';
import type { ListingReportStatus } from '../listing-report-status';

/**
 * Query của `GET /me/reports` (spec 0019 AC-4): phân trang cộng lọc theo trạng thái và theo tin. Người báo không đưa
 * vào query: tập báo cáo luôn là của người trong token. `status` lạ, `listingId` không phải UUID và tham số lạ (kể cả
 * `reporterId`, `reason`) là 400 `VALIDATION_FAILED`. FE hỏi "mình đã báo tin này chưa" bằng `?listingId=...&status=open`.
 */
export class MyListingReportsQueryDto extends PaginationQueryDto {
	@IsOptional()
	@IsIn([...LISTING_REPORT_STATUSES])
	status?: ListingReportStatus;

	@IsOptional()
	@IsUUID(undefined, { message: 'Phải là mã tin hợp lệ.' })
	listingId?: string;
}
