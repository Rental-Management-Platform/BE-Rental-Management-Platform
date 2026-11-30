import { Injectable } from '@nestjs/common';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { RequestUser } from '../common/http/authenticated-request';
import { ListingsRepository } from '../listings/listings.repository';
import type { PublicVisibility } from '../listings/listings.repository';
import { SettingsService } from '../settings/settings.service';
import type { CreateListingReportDto } from './dto/create-listing-report.dto';
import type { MyListingReportResponse } from './dto/listing-report.response';
import { toMyListingReport } from './listing-reports.mapper';
import { ListingReportsRepository } from './listing-reports.repository';

/**
 * Người dùng báo cáo một tin có nội dung không phù hợp (spec 0019). Thứ tự kiểm lỗi trong Service, sau guard và pipe:
 * loại tài khoản admin (403 `PERMISSION_DENIED`) trước; rồi tin đang hiện công khai (404 `LISTING_NOT_FOUND`, một lần
 * `isPubliclyVisible`, cùng cách `favorites` và đánh giá phòng); rồi chủ trọ của tin (409 `CANNOT_REPORT_OWN_LISTING`);
 * rồi ghi (409 `LISTING_REPORT_ALREADY_OPEN` nếu trùng). Người báo luôn là người trong token, tin luôn là `:id`, không
 * bao giờ từ body. `now` là đồng hồ ứng dụng do controller lấy một lần mỗi request, dùng cho luật hiển thị công khai.
 * Báo cáo không bao giờ đổi bảng `listings`.
 */
@Injectable()
export class ListingReportsService {
	constructor(
		private readonly repository: ListingReportsRepository,
		private readonly listings: ListingsRepository,
		private readonly settings: SettingsService,
	) {}

	/**
	 * Báo cáo một tin đang hiện công khai (spec 0019 AC-1 đến AC-3). Một câu `INSERT ... ON CONFLICT DO NOTHING
	 * RETURNING`: không trả dòng nào nghĩa là người này đã có báo cáo `open` cho tin, thành 409. Không cần giao dịch: hai
	 * lần gọi đồng thời cùng cặp chỉ một lần thắng nhờ chỉ mục duy nhất một phần. Nếu tin bị ẩn đúng giữa lúc kiểm và
	 * lúc ghi thì dòng vẫn được ghi; vô hại vì admin vẫn thấy báo cáo kèm `listing.status` và người báo thấy nó ở
	 * `GET /me/reports`.
	 */
	async create(
		user: RequestUser,
		listingId: string,
		dto: CreateListingReportDto,
		now: Date,
	): Promise<MyListingReportResponse> {
		this.assertNotAdmin(user);
		await this.assertPubliclyVisible(listingId, now);
		await this.assertNotOwnListing(user.userId, listingId);
		const row = await this.repository.insertIfNoOpen(
			user.userId,
			listingId,
			dto.reason,
			dto.note ?? null,
		);
		if (row === null)
			throw new AppException(ErrorCode.LISTING_REPORT_ALREADY_OPEN);
		return toMyListingReport(row);
	}

	/**
	 * Admin không báo cáo (spec 0019 AC-2: 403 `PERMISSION_DENIED`, không ghi dòng nào): admin ẩn thẳng được. Quyền của
	 * admin tính trong code là `manage` mọi module (`ADMIN_PERMISSIONS`), nên `report:create` và `report:read` qua được
	 * guard quyền; kiểm loại tài khoản ở đây, như đánh giá, `follow`, `favorites` và chat. Chạy sau kiểm `INVALID_ID` và
	 * `VALIDATION_FAILED` của pipe, nên admin gửi id hay body sai nhận 400 chứ không phải 403.
	 */
	private assertNotAdmin(user: RequestUser): void {
		if (user.accountType === 'admin')
			throw new AppException(ErrorCode.PERMISSION_DENIED);
	}

	/**
	 * Tin có đang hiện công khai không, đúng điều kiện của chi tiết công khai (`isPubliclyVisible`, cùng `now` và hạn mức
	 * dùng thử): không thì 404 `LISTING_NOT_FOUND` như chi tiết tin, để không ai dò được tin đang ẩn hay đã xóa.
	 */
	private async assertPubliclyVisible(
		listingId: string,
		now: Date,
	): Promise<void> {
		const visibility: PublicVisibility = {
			now,
			trialListingLimit: await this.settings.getValue(
				'trial_listing_limit',
			),
		};
		const visible = await this.listings.isPubliclyVisible(
			listingId,
			visibility,
		);
		if (!visible) throw new AppException(ErrorCode.LISTING_NOT_FOUND);
	}

	/**
	 * Người gọi là chủ trọ của tin (chủ của nhà trọ chứa tin) thì 409 `CANNOT_REPORT_OWN_LISTING`. Tin đã được kiểm hiện
	 * công khai ngay trước đó; nếu tin biến mất đúng giữa hai câu thì không còn chủ để so, thành 404 như tin không hiện.
	 */
	private async assertNotOwnListing(
		userId: string,
		listingId: string,
	): Promise<void> {
		const landlordId = await this.listings.findLandlordIdOf(listingId);
		if (landlordId === null)
			throw new AppException(ErrorCode.LISTING_NOT_FOUND);
		if (landlordId === userId)
			throw new AppException(ErrorCode.CANNOT_REPORT_OWN_LISTING);
	}
}
