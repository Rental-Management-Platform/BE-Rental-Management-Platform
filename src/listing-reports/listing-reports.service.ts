import { Injectable } from '@nestjs/common';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { RequestUser } from '../common/http/authenticated-request';
import type { Page } from '../common/pagination/pagination';
import { skipOf, toPage } from '../common/pagination/pagination';
import { TransactionRunner } from '../common/persistence/transaction-runner';
import { ListingsRepository } from '../listings/listings.repository';
import type { PublicVisibility } from '../listings/listings.repository';
import { NotificationsWriter } from '../notifications/notifications.writer';
import { SettingsService } from '../settings/settings.service';
import type { CreateListingReportDto } from './dto/create-listing-report.dto';
import type { MyListingReportResponse } from './dto/listing-report.response';
import type { MyListingReportsQueryDto } from './dto/my-listing-reports-query.dto';
import {
	toMyListingReport,
	toMyListingReportItem,
} from './listing-reports.mapper';
import { ListingReportsRepository } from './listing-reports.repository';

/**
 * Người dùng báo cáo một tin có nội dung không phù hợp và xem lại báo cáo của mình (spec 0019). Thứ tự kiểm lỗi của
 * `create` trong Service, sau guard và pipe:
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
		private readonly transactions: TransactionRunner,
		private readonly notifications: NotificationsWriter,
	) {}

	/**
	 * Báo cáo một tin đang hiện công khai (spec 0019 AC-1 đến AC-3). Một câu `INSERT ... ON CONFLICT DO NOTHING
	 * RETURNING`: không trả dòng nào nghĩa là người này đã có báo cáo `open` cho tin, thành 409. Hai lần gọi đồng thời
	 * cùng cặp chỉ một lần thắng nhờ chỉ mục duy nhất một phần. Nếu tin bị ẩn đúng giữa lúc kiểm và lúc ghi thì dòng vẫn
	 * được ghi; vô hại vì admin vẫn thấy báo cáo kèm `listing.status` và người báo thấy nó ở `GET /me/reports`.
	 *
	 * Dòng báo cáo và thông báo `listing_reported` cho mọi admin ghi trong MỘT giao dịch ngắn (spec 0021 AC-5, AC-7):
	 * thông báo chỉ ghi khi dòng thật sự mới được chèn, nên báo trùng (409) không sinh gì; báo lại sau khi admin đã đóng
	 * báo cáo cũ là dòng mới với `id` mới nên sinh thông báo mới. Người báo và ghi chú không đi vào thông báo. 409 ném
	 * SAU giao dịch.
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
		const row = await this.transactions.run(async (tx) => {
			const inserted = await this.repository.insertIfNoOpen(
				user.userId,
				listingId,
				dto.reason,
				dto.note ?? null,
				tx,
			);
			if (inserted !== null) {
				await this.notifications.listingReported(tx, {
					reportId: inserted.id,
					listingId,
					reason: dto.reason,
				});
			}
			return inserted;
		});
		if (row === null)
			throw new AppException(ErrorCode.LISTING_REPORT_ALREADY_OPEN);
		return toMyListingReport(row);
	}

	/**
	 * Báo cáo của chính người gọi, mới nhất trước (spec 0019 AC-4, AC-10). Tập báo cáo chỉ theo `userId` trong token,
	 * không có tham số nào đổi được người báo, nên không ai đọc được báo cáo của người khác; chủ trọ của tin cũng chỉ
	 * thấy báo cáo do chính họ gửi. Không áp luật hiển thị công khai: tin đã ẩn hay xóa mềm vẫn hiện, vì đây là hồ sơ của
	 * người báo, nên không cần `now` hay hạn mức dùng thử. Admin bị chặn (xem `assertNotAdmin`): admin đọc bằng
	 * `GET /moderation/listing-reports`.
	 */
	async listMine(
		user: RequestUser,
		query: MyListingReportsQueryDto,
	): Promise<Page<MyListingReportResponse>> {
		this.assertNotAdmin(user);
		const { rows, total } = await this.repository.findMyPage(
			user.userId,
			{ status: query.status, listingId: query.listingId },
			skipOf(query),
			query.pageSize,
		);
		return toPage(rows.map(toMyListingReportItem), total, query);
	}

	/**
	 * Admin không báo cáo và không có danh sách "của tôi" (spec 0019 AC-2, AC-4: 403 `PERMISSION_DENIED`, không ghi dòng
	 * nào): admin ẩn thẳng được. Quyền của admin tính trong code là `manage` mọi module (`ADMIN_PERMISSIONS`), nên
	 * `report:create` và `report:read` qua được guard quyền; kiểm loại tài khoản ở đây, như đánh giá, `follow`,
	 * `favorites` và chat. Chạy sau kiểm `INVALID_ID` và `VALIDATION_FAILED` của pipe, nên admin gửi id, body hay query
	 * sai nhận 400 chứ không phải 403.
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
