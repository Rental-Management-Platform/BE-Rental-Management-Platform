import type { ListingStatus } from '../../listings/listing-status';
import type {
	ListingReportReason,
	ListingReportStatus,
} from '../listing-report-status';

/**
 * Báo cáo của chính người báo (spec 0019 AC-1, AC-4): kết quả của `POST /listings/:id/reports` và phần tử của
 * `GET /me/reports`. Không có người báo, `resolution`, ghi chú của admin hay thông tin chủ trọ: người báo chỉ thấy trạng
 * thái. `listing.slug` tính lúc đọc bằng `toSlug(title)`.
 */
export interface MyListingReportResponse {
	readonly id: string;
	readonly reason: ListingReportReason;
	readonly note: string | null;
	readonly status: ListingReportStatus;
	readonly listing: {
		readonly id: string;
		readonly code: string;
		readonly slug: string;
		readonly title: string;
	};
	readonly createdAt: Date;
	readonly updatedAt: Date;
}

/** Kết quả đóng báo cáo, chỉ có ở hai route đọc của admin (spec 0019 AC-5, AC-10). */
export interface ListingReportResolutionResponse {
	readonly reason: string;
	readonly resolvedBy: { readonly id: string; readonly name: string | null };
	readonly resolvedAt: Date;
}

/**
 * Phần tử của admin (spec 0019 AC-5): danh sách. Có người báo kèm email, tin kèm trạng thái, cờ xóa mềm, lý do ẩn gần
 * nhất và chủ trọ, số báo cáo `open` của chính tin đó và kết quả đóng. Không mật khẩu, mã băm hay số điện thoại.
 */
export interface ModerationListingReportResponse {
	readonly id: string;
	readonly reason: ListingReportReason;
	readonly note: string | null;
	readonly status: ListingReportStatus;
	readonly reporter: {
		readonly id: string;
		readonly name: string | null;
		readonly email: string;
	};
	readonly listing: {
		readonly id: string;
		readonly code: string;
		readonly slug: string;
		readonly title: string;
		readonly status: ListingStatus;
		readonly isDeleted: boolean;
		/** Lý do admin ẩn gần nhất khi tin đang `hidden_by_admin`; còn lại `null`. */
		readonly moderationReason: string | null;
		readonly updatedAt: Date;
		readonly landlord: {
			readonly id: string;
			readonly name: string | null;
		};
	};
	/** Số báo cáo `open` của chính tin này, của mọi người báo, tính cả dòng này nếu nó còn `open`. */
	readonly openReportCount: number;
	/** `null` khi báo cáo còn `open`. */
	readonly resolution: ListingReportResolutionResponse | null;
	readonly createdAt: Date;
	readonly updatedAt: Date;
}

/** Chi tiết, `resolve` và `dismiss` của admin (spec 0019 AC-6, AC-7): phần tử của danh sách cộng `listing.description`. */
export interface ModerationListingReportDetailResponse extends ModerationListingReportResponse {
	readonly listing: ModerationListingReportResponse['listing'] & {
		readonly description: string;
	};
}
