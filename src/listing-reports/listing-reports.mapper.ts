import { toSlug } from '../common/text/to-slug';
import { LISTING_STATUSES } from '../listings/listing-status';
import type { ListingStatus } from '../listings/listing-status';
import type { ReportResolution } from '../moderation/moderation-logs.repository';
import { orNull } from '../reviews/reviews.mapper';
import {
	parseListingReportReason,
	parseListingReportStatus,
} from './listing-report-status';
import type {
	ListingReportResolutionResponse,
	ModerationListingReportDetailResponse,
	ModerationListingReportResponse,
	MyListingReportResponse,
} from './dto/listing-report.response';
import type {
	InsertedListingReportRow,
	ModerationListingReportDetailRow,
	ModerationListingReportRow,
	MyListingReportRow,
} from './listing-reports.repository';

/** Ba thứ mỗi phần tử của admin cần mà không nằm trong dòng báo cáo, đọc một lần cho cả trang (spec 0019 AC-5). */
export interface ModerationReportContext {
	/** Số báo cáo `open` của chính tin này, của mọi người báo. */
	readonly openReportCount: number;
	/** Lý do ẩn gần nhất của tin; chỉ dùng khi tin đang `hidden_by_admin`. */
	readonly moderationReason: string | null;
	/** Kết quả đóng gần nhất; chỉ dùng khi báo cáo không còn `open`. */
	readonly resolution: ReportResolution | null;
}

/** Đổi chuỗi đọc từ DB sang kiểu hẹp; `CHECK` ở DB nên sai ở đây là lỗi hệ thống (500). Đọc, không sửa `src/listings/`. */
function parseListingStatus(value: string): ListingStatus {
	const found = LISTING_STATUSES.find((status) => status === value);
	if (found !== undefined) return found;
	throw new Error(`Trạng thái tin không hợp lệ trong DB: ${value}`);
}

/** Các trường một báo cáo của người báo cần, đã gom về một dạng dù đến từ câu INSERT hay từ trang đọc. */
interface MyReportFields {
	readonly id: string;
	readonly reason: string;
	readonly note: string | null;
	readonly status: string;
	readonly createdAt: Date;
	readonly updatedAt: Date;
	readonly listing: {
		readonly id: string;
		readonly code: string;
		readonly title: string;
	};
}

/**
 * Chọn từng trường một (không trải `fields` ra) nên dòng đọc có thêm cột nào cũng không lọt ra phản hồi của người báo
 * (spec 0019 AC-10). `slug` tính lúc đọc bằng `toSlug(title)`.
 */
function buildMyListingReport(fields: MyReportFields): MyListingReportResponse {
	return {
		id: fields.id,
		reason: parseListingReportReason(fields.reason),
		note: fields.note,
		status: parseListingReportStatus(fields.status),
		listing: {
			id: fields.listing.id,
			code: fields.listing.code,
			slug: toSlug(fields.listing.title),
			title: fields.listing.title,
		},
		createdAt: fields.createdAt,
		updatedAt: fields.updatedAt,
	};
}

/**
 * Báo cáo của chính người báo (spec 0019 AC-1): dựng từ dòng vừa chèn cộng mã và tiêu đề của tin. Không có người báo,
 * `resolution` hay thông tin chủ trọ.
 */
export function toMyListingReport(
	row: InsertedListingReportRow,
): MyListingReportResponse {
	return buildMyListingReport({
		id: row.id,
		reason: row.reason,
		note: row.note,
		status: row.status,
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
		listing: {
			id: row.listingId,
			code: row.listingCode,
			title: row.listingTitle,
		},
	});
}

/**
 * Phần tử của `GET /me/reports` (spec 0019 AC-4, AC-10): đúng hình dạng của kết quả `POST`. `updatedAt` của báo cáo đã
 * đóng là lúc admin đóng (do câu `UPDATE` đặt). Không có người báo, `resolution`, ghi chú hay tên của admin, thông tin
 * chủ trọ: dòng đọc không chứa chúng.
 */
export function toMyListingReportItem(
	row: MyListingReportRow,
): MyListingReportResponse {
	return buildMyListingReport(row);
}

/** `resolution` chỉ có khi báo cáo đã đóng (và có dòng log đóng): `null` khi còn `open`, kể cả khi truyền vào kết quả cũ. */
function toResolution(
	status: ModerationListingReportResponse['status'],
	resolution: ReportResolution | null,
): ListingReportResolutionResponse | null {
	if (status === 'open' || resolution === null) return null;
	return {
		reason: resolution.reason,
		resolvedBy: {
			id: resolution.resolvedBy.id,
			name: orNull(resolution.resolvedBy.name),
		},
		resolvedAt: resolution.resolvedAt,
	};
}

/**
 * Phần tử của admin (spec 0019 AC-5): người báo kèm email, tin kèm trạng thái, `isDeleted`, lý do ẩn và chủ trọ, số
 * báo cáo `open` của tin và kết quả đóng. `moderationReason` chỉ có khi tin đang `hidden_by_admin` (và có dòng log); còn
 * lại luôn `null`, kể cả khi lý do truyền vào là chữ của một lần ẩn cũ. Tên đi qua cùng ánh xạ tên (`orNull`) với đánh
 * giá. Không có mật khẩu, mã băm hay số điện thoại: Repository không bao giờ chọn những cột đó.
 */
export function toModerationListingReport(
	row: ModerationListingReportRow,
	context: ModerationReportContext,
): ModerationListingReportResponse {
	const status = parseListingReportStatus(row.status);
	const listingStatus = parseListingStatus(row.listing.status);
	return {
		id: row.id,
		reason: parseListingReportReason(row.reason),
		note: row.note,
		status,
		reporter: {
			id: row.reporter.id,
			name: orNull(row.reporter.name),
			email: row.reporter.email,
		},
		listing: {
			id: row.listing.id,
			code: row.listing.code,
			slug: toSlug(row.listing.title),
			title: row.listing.title,
			status: listingStatus,
			isDeleted: row.listing.deletedAt !== null,
			moderationReason:
				listingStatus === 'hidden_by_admin'
					? context.moderationReason
					: null,
			updatedAt: row.listing.updatedAt,
			landlord: {
				id: row.listing.property.landlord.id,
				name: orNull(row.listing.property.landlord.name),
			},
		},
		openReportCount: context.openReportCount,
		resolution: toResolution(status, context.resolution),
		createdAt: row.createdAt,
		updatedAt: row.updatedAt,
	};
}

/** Chi tiết, `resolve` và `dismiss` (spec 0019 AC-6, AC-7): phần tử của danh sách cộng `listing.description`. */
export function toModerationListingReportDetail(
	row: ModerationListingReportDetailRow,
	context: ModerationReportContext,
): ModerationListingReportDetailResponse {
	const base = toModerationListingReport(row, context);
	return {
		...base,
		listing: { ...base.listing, description: row.listing.description },
	};
}
