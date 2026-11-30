/**
 * Năm lý do chọn sẵn của báo cáo tin (spec 0019): `listing_reports_reason_check` ở DB chỉ cho đúng năm giá trị này. Dùng
 * chung cho DTO, bộ lọc của admin và test. Nhãn tiếng Việt do FE đặt.
 */
export const LISTING_REPORT_REASONS = [
	'false_info',
	'scam',
	'unavailable',
	'inappropriate',
	'other',
] as const;
export type ListingReportReason = (typeof LISTING_REPORT_REASONS)[number];

/** Ba trạng thái của báo cáo (spec 0019): `listing_reports_status_check` ở DB chỉ cho đúng ba giá trị này. */
export const LISTING_REPORT_STATUSES = [
	'open',
	'resolved',
	'dismissed',
] as const;
export type ListingReportStatus = (typeof LISTING_REPORT_STATUSES)[number];

/**
 * Giới hạn ghi chú của báo cáo (spec 0019 AC-1). Tính theo ký tự Unicode như `MaxLength` của class-validator và
 * `char_length` của PostgreSQL; `listing_reports_note_check` ở migration giữ cùng khoảng.
 */
export const LISTING_REPORT_LIMITS = {
	noteMin: 1,
	noteMax: 500,
} as const;

/** Đổi chuỗi đọc từ DB sang kiểu hẹp. DB có CHECK nên sai ở đây là lỗi hệ thống (500), không phải lỗi của người dùng. */
export function parseListingReportStatus(value: string): ListingReportStatus {
	const found = LISTING_REPORT_STATUSES.find((status) => status === value);
	if (found !== undefined) return found;
	throw new Error(`Trạng thái báo cáo tin không hợp lệ trong DB: ${value}`);
}

export function parseListingReportReason(value: string): ListingReportReason {
	const found = LISTING_REPORT_REASONS.find((reason) => reason === value);
	if (found !== undefined) return found;
	throw new Error(`Lý do báo cáo tin không hợp lệ trong DB: ${value}`);
}
