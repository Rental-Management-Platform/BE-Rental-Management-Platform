import {
	Body,
	Controller,
	Get,
	Header,
	Param,
	Post,
	Query,
	UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '../common/auth/current-user.decorator';
import { FreshAuth } from '../common/auth/fresh-auth.decorator';
import { RequirePermissions } from '../common/auth/require-permissions.decorator';
import { uuidParam } from '../common/errors/create-validation-pipe';
import { RejectInvalidUuidParam } from '../common/errors/uuid-param.interceptor';
import type { RequestUser } from '../common/http/authenticated-request';
import type { Page } from '../common/pagination/pagination';
import { RateLimited } from '../common/rate-limit/rate-limited.decorator';
import { CreateListingReportDto } from './dto/create-listing-report.dto';
import type { MyListingReportResponse } from './dto/listing-report.response';
import { MyListingReportsQueryDto } from './dto/my-listing-reports-query.dto';
import { ListingReportsService } from './listing-reports.service';

/**
 * Báo cáo tin của người dùng (spec 0019). `:id` của `POST` là UUID của tin (trường `id` của chi tiết công khai), không
 * phải `slug-mã`: `slug-mã` hay `code` bị 400 `INVALID_ID`. Người báo luôn là người trong token và tin luôn là `:id`,
 * không nhận từ body. Đường dẫn hai đoạn nên không đụng `GET /listings/:slugCode`. Cả hai route trả
 * `Cache-Control: private, no-store` vì nội dung riêng của từng người. `@FreshAuth()` của `POST` đọc lại trạng thái từ
 * DB nên tài khoản vừa bị khóa dừng ngay; `GET /me/reports` theo quyền trong token như mọi route đọc. Mỗi route đếm
 * giới hạn riêng. `new Date()` của `POST` lấy một lần mỗi request cho luật hiển thị công khai của tin; danh sách của
 * người báo không áp luật đó nên không cần đồng hồ.
 */
@Controller()
export class ListingReportsController {
	constructor(private readonly reports: ListingReportsService) {}

	/**
	 * Báo cáo một tin đang hiện công khai (AC-1 đến AC-3): 201 kèm báo cáo vừa ghi. `RejectInvalidUuidParam` bảo đảm
	 * `INVALID_ID` đến trước `VALIDATION_FAILED` khi cả id và body đều sai: Nest giải tham số song song nên thứ tự
	 * khai báo tham số không đủ.
	 */
	@Post('listings/:id/reports')
	@RequirePermissions('report:create')
	@FreshAuth()
	@RateLimited('reportWrite')
	@UseInterceptors(RejectInvalidUuidParam('id'))
	@Header('Cache-Control', 'private, no-store')
	create(
		@CurrentUser() user: RequestUser,
		@Param('id', uuidParam()) id: string,
		@Body() dto: CreateListingReportDto,
	): Promise<MyListingReportResponse> {
		return this.reports.create(user, id, dto, new Date());
	}

	/**
	 * Báo cáo của chính người gọi, mới nhất trước (AC-4, AC-10): 200 `{ items, total, page, pageSize }`. Quyền
	 * `report:read`, nhóm `publicRead` theo IP (AC-12). Admin qua guard quyền nhưng Service chặn bằng 403.
	 */
	@Get('me/reports')
	@RequirePermissions('report:read')
	@RateLimited('publicRead')
	@Header('Cache-Control', 'private, no-store')
	listMine(
		@CurrentUser() user: RequestUser,
		@Query() query: MyListingReportsQueryDto,
	): Promise<Page<MyListingReportResponse>> {
		return this.reports.listMine(user, query);
	}
}
