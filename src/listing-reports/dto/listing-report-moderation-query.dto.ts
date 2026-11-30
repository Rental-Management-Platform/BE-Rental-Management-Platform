import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/pagination/pagination';
import {
	LISTING_REPORT_REASONS,
	LISTING_REPORT_STATUSES,
} from '../listing-report-status';
import type {
	ListingReportReason,
	ListingReportStatus,
} from '../listing-report-status';

/**
 * Query của `GET /moderation/listing-reports` (spec 0019 AC-5): phân trang cộng lọc theo trạng thái, lý do, tin và người
 * báo. Giá trị ngoài biên (`status` hay `reason` lạ, `listingId` hay `reporterId` không phải UUID) và tham số lạ là
 * 400 `VALIDATION_FAILED`.
 */
export class ListingReportModerationQueryDto extends PaginationQueryDto {
	@IsOptional()
	@IsIn([...LISTING_REPORT_STATUSES])
	status?: ListingReportStatus;

	@IsOptional()
	@IsIn([...LISTING_REPORT_REASONS])
	reason?: ListingReportReason;

	@IsOptional()
	@IsUUID(undefined, { message: 'Phải là mã tin hợp lệ.' })
	listingId?: string;

	@IsOptional()
	@IsUUID(undefined, { message: 'Phải là mã người báo hợp lệ.' })
	reporterId?: string;
}
