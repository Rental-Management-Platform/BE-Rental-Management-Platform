import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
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
import { ModerationReasonDto } from '../moderation/dto/moderation-reason.dto';
import type {
	ModerationListingReportDetailResponse,
	ModerationListingReportResponse,
} from './dto/listing-report.response';
import { ListingReportModerationQueryDto } from './dto/listing-report-moderation-query.dto';
import { ListingReportModerationService } from './listing-report-moderation.service';

/**
 * Admin xem và đóng báo cáo tin (spec 0019 AC-5 đến AC-8). Quyền `report:moderate` chỉ admin giữ. Hai route ghi gắn
 * `@FreshAuth()`: tài khoản admin vừa bị khóa hay mất quyền bị từ chối ngay, không chờ token hết hạn. Không có giới hạn
 * tần suất thêm: chỉ admin gọi, như kiểm duyệt tin và đánh giá (AC-12). Đây là `:id` của BÁO CÁO, khác `:id` của tin ở
 * `POST /listings/:id/reports`. Đóng báo cáo không bao giờ đổi tin: ẩn tin là việc của `POST /moderation/listings/:id/hide`.
 * `new Date()` lấy một lần mỗi request làm lúc đóng (`updated_at`).
 */
@Controller('moderation/listing-reports')
export class ListingReportModerationController {
	constructor(private readonly moderation: ListingReportModerationService) {}

	@Get()
	@RequirePermissions('report:moderate')
	list(
		@Query() query: ListingReportModerationQueryDto,
	): Promise<Page<ModerationListingReportResponse>> {
		return this.moderation.list(query);
	}

	@Get(':id')
	@RequirePermissions('report:moderate')
	get(
		@Param('id', uuidParam()) id: string,
	): Promise<ModerationListingReportDetailResponse> {
		return this.moderation.get(id);
	}

	@Post(':id/resolve')
	@HttpCode(HttpStatus.OK)
	@RequirePermissions('report:moderate')
	@FreshAuth()
	@UseInterceptors(RejectInvalidUuidParam('id'))
	resolve(
		@CurrentUser() actor: RequestUser,
		@Param('id', uuidParam()) id: string,
		@Body() dto: ModerationReasonDto,
	): Promise<ModerationListingReportDetailResponse> {
		return this.moderation.resolve(
			actor.userId,
			id,
			dto.reason,
			new Date(),
		);
	}

	@Post(':id/dismiss')
	@HttpCode(HttpStatus.OK)
	@RequirePermissions('report:moderate')
	@FreshAuth()
	@UseInterceptors(RejectInvalidUuidParam('id'))
	dismiss(
		@CurrentUser() actor: RequestUser,
		@Param('id', uuidParam()) id: string,
		@Body() dto: ModerationReasonDto,
	): Promise<ModerationListingReportDetailResponse> {
		return this.moderation.dismiss(
			actor.userId,
			id,
			dto.reason,
			new Date(),
		);
	}
}
