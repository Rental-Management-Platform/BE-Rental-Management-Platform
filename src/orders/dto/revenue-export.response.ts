/**
 * Kết quả của `AdminOrdersService.revenueExport` (spec 0020 AC-1): các byte của file `.xlsx` đã dựng xong và tên file
 * gợi ý theo loại kỳ, ví dụ `doanh-thu-quy-2026-Q4.xlsx` (chỉ ký tự ASCII). Controller chuyển nó thành `StreamableFile`.
 */
export interface RevenueExportFile {
	readonly buffer: Buffer;
	readonly fileName: string;
}
