import { Workbook } from 'exceljs';
import type { Border, Borders, Cell, Worksheet } from 'exceljs';
import { APP_UTC_OFFSET_MS } from '../common/time/app-time-zone';

/**
 * Dựng file Excel doanh thu theo gói (spec 0020 AC-4, AC-7 đến AC-9). ĐÂY LÀ NƠI DUY NHẤT `import` `exceljs`: hàm thuần
 * nhận dữ liệu đã tính xong, không biết Prisma hay Nest, nên đổi thư viện Excel chỉ sửa file này. File dựng hết trong bộ
 * nhớ rồi mới trả `Buffer`, nên lỗi giữa chừng không bao giờ gửi nửa file.
 */

/** Loại nội dung của file `.xlsx`. */
export const XLSX_CONTENT_TYPE =
	'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const REVENUE_SHEET_NAME = 'Doanh thu';

/** Người tạo và người sửa của file là hằng, không bao giờ là danh tính của admin hay của máy chủ (AC-9). */
export const WORKBOOK_AUTHOR = 'Rental Management Platform';

export const STATUS_SELLING = 'Đang bán';
export const STATUS_DISABLED = 'Đã tắt';

/** Dòng tiêu đề cột; dòng 6 trống. */
export const HEADER_ROW = 7;

/** Dòng gói đầu tiên, ngay dưới dòng tiêu đề cột. */
export const FIRST_PLAN_ROW = 8;

/** Font của cả file (yêu cầu ngày 2026-11-30): Times New Roman cỡ 13 ở mọi ô. */
export const FONT_NAME = 'Times New Roman';
export const FONT_SIZE = 13;

const NUMBER_FORMAT = '#,##0';
const COLUMN_WIDTHS = [34, 14, 16, 22] as const;
const HEADER_FILL = 'FFD9E1F2';

/** Khung đen mảnh quanh từng ô của bảng (yêu cầu ngày 2026-11-30). */
const THIN_BLACK: Partial<Border> = {
	style: 'thin',
	color: { argb: 'FF000000' },
};
const TABLE_BORDER: Partial<Borders> = {
	top: THIN_BLACK,
	left: THIN_BLACK,
	bottom: THIN_BLACK,
	right: THIN_BLACK,
};

/** Một dòng gói: số lượt mua và doanh thu cộng từ giá đã chốt trên từng đơn. */
export interface RevenueWorkbookRow {
	readonly planName: string;
	/** `true` là `Đang bán`, `false` là `Đã tắt`. */
	readonly selling: boolean;
	readonly paidCount: number;
	readonly paidAmount: number;
}

export interface RevenueWorkbookTotals {
	readonly paidCount: number;
	readonly paidAmount: number;
}

/**
 * Kỳ của file: hai ngày lịch giờ Việt Nam `YYYY-MM-DD` tính cả hai đầu, số ngày, và nhãn kỳ (`tháng 11/2026`, `quý 4/2026`,
 * `năm 2026`, hai đầu của khoảng tháng hay năm). `label` vắng hay `null` (loại `dayRange`) thì `A3` chỉ có hai ngày.
 */
export interface RevenueWorkbookPeriod {
	readonly from: string;
	readonly to: string;
	readonly days: number;
	readonly label?: string | null;
}

/**
 * Dữ liệu thuần của file. `rows` đã sắp xếp đúng thứ tự hiển thị; `totals` là tổng của chính các dòng đó (nơi gọi cộng
 * một lần), được ghi vào `C5` và dòng tổng nên hai nơi không thể lệch nhau.
 */
export interface RevenueWorkbookData {
	readonly period: RevenueWorkbookPeriod;
	readonly exportedAt: Date;
	readonly rows: readonly RevenueWorkbookRow[];
	readonly totals: RevenueWorkbookTotals;
}

/** `YYYY-MM-DD` sang `dd/MM/yyyy` bằng cắt chuỗi, không qua `Date` (không có múi giờ nào xen vào). */
function toDisplayDate(date: string): string {
	return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

/** Thời điểm theo giờ Việt Nam, `dd/MM/yyyy HH:mm`. UTC+7 cố định nên cộng độ lệch rồi đọc như giờ UTC. */
function toDisplayDateTime(instant: Date): string {
	const local = new Date(instant.getTime() + APP_UTC_OFFSET_MS).toISOString();
	return `${toDisplayDate(local.slice(0, 10))} ${local.slice(11, 16)}`;
}

/** Ô số thật (số nguyên, không phải chữ) có định dạng `#,##0`. Số không nguyên an toàn thì ném lỗi thay vì ghi file hỏng. */
function setNumber(cell: Cell, value: number): void {
	if (!Number.isSafeInteger(value)) {
		throw new RangeError(
			`Ô số phải là số nguyên an toàn, nhận được ${value}.`,
		);
	}
	cell.value = value;
	cell.numFmt = NUMBER_FORMAT;
}

/** Ô chữ. Luôn gán chuỗi, không bao giờ đối tượng công thức: tên bắt đầu bằng `=`, `+`, `-`, `@` hiện nguyên văn (AC-8). */
function setText(cell: Cell, value: string): void {
	cell.value = value;
}

/**
 * Dòng kỳ ở `A3` (spec 0020 AC-4). Luôn kết thúc bằng hai ngày thật của kỳ để đối chiếu với màn hình doanh thu:
 * `Kỳ: dd/MM/yyyy đến dd/MM/yyyy (N ngày, giờ Việt Nam)` khi không có nhãn, ngược lại
 * `Kỳ: <nhãn> (dd/MM/yyyy đến dd/MM/yyyy, N ngày, giờ Việt Nam)`.
 */
function periodLine(period: RevenueWorkbookPeriod): string {
	const dates = `${toDisplayDate(period.from)} đến ${toDisplayDate(period.to)}`;
	if (period.label === undefined || period.label === null) {
		return `Kỳ: ${dates} (${period.days} ngày, giờ Việt Nam)`;
	}
	return `Kỳ: ${period.label} (${dates}, ${period.days} ngày, giờ Việt Nam)`;
}

function writeHeader(sheet: Worksheet, data: RevenueWorkbookData): void {
	const { period, exportedAt, totals } = data;
	const title = sheet.getCell('A1');
	setText(title, 'Doanh thu theo gói');
	title.font = { bold: true };
	setText(
		sheet.getCell('A2'),
		'Số liệu từ thanh toán thử, chưa phải tiền thật',
	);
	setText(sheet.getCell('A3'), periodLine(period));
	setText(
		sheet.getCell('A4'),
		`Xuất lúc: ${toDisplayDateTime(exportedAt)} (giờ Việt Nam)`,
	);
	setText(sheet.getCell('A5'), 'Số đơn đã thanh toán trong kỳ');
	setNumber(sheet.getCell('C5'), totals.paidCount);
}

function writeColumnTitles(sheet: Worksheet): void {
	const titles = ['Gói', 'Trạng thái', 'Số lượt mua', 'Doanh thu (đồng)'];
	titles.forEach((title, index) => {
		const cell = sheet.getCell(HEADER_ROW, index + 1);
		setText(cell, title);
		cell.font = { bold: true };
		cell.fill = {
			type: 'pattern',
			pattern: 'solid',
			fgColor: { argb: HEADER_FILL },
		};
		if (index >= 2) cell.alignment = { horizontal: 'right' };
	});
}

function writePlanRows(sheet: Worksheet, rows: readonly RevenueWorkbookRow[]) {
	rows.forEach((row, index) => {
		const line = FIRST_PLAN_ROW + index;
		setText(sheet.getCell(line, 1), row.planName);
		setText(
			sheet.getCell(line, 2),
			row.selling ? STATUS_SELLING : STATUS_DISABLED,
		);
		setNumber(sheet.getCell(line, 3), row.paidCount);
		setNumber(sheet.getCell(line, 4), row.paidAmount);
	});
}

function writeTotalRow(sheet: Worksheet, data: RevenueWorkbookData): void {
	const line = FIRST_PLAN_ROW + data.rows.length;
	setText(sheet.getCell(line, 1), 'Tổng doanh thu');
	setNumber(sheet.getCell(line, 3), data.totals.paidCount);
	setNumber(sheet.getCell(line, 4), data.totals.paidAmount);
	for (const column of [1, 2, 3, 4]) {
		sheet.getCell(line, column).font = { bold: true };
	}
}

/**
 * Khung đen mảnh quanh từng ô của bảng, từ dòng tiêu đề cột đến dòng tổng, đủ bốn cột (kể cả ô B trống của dòng
 * tổng, để khung liền mạch). Khối đầu (dòng 1 đến 5) không có khung.
 */
function drawTableBorder(sheet: Worksheet, lastLine: number): void {
	for (let line = HEADER_ROW; line <= lastLine; line += 1) {
		for (let column = 1; column <= COLUMN_WIDTHS.length; column += 1) {
			sheet.getCell(line, column).border = TABLE_BORDER;
		}
	}
}

/** Ép font Times New Roman cỡ 13 lên mọi ô đã có (kể cả ô trống có khung), giữ nguyên chữ đậm. */
function applyFont(sheet: Worksheet): void {
	sheet.eachRow({ includeEmpty: true }, (row) => {
		row.eachCell({ includeEmpty: true }, (cell) => {
			cell.font = { ...cell.font, name: FONT_NAME, size: FONT_SIZE };
		});
	});
}

export async function buildRevenueWorkbook(
	data: RevenueWorkbookData,
): Promise<Buffer> {
	const workbook = new Workbook();
	workbook.creator = WORKBOOK_AUTHOR;
	workbook.lastModifiedBy = WORKBOOK_AUTHOR;
	workbook.created = data.exportedAt;
	workbook.modified = data.exportedAt;

	const sheet = workbook.addWorksheet(REVENUE_SHEET_NAME);
	COLUMN_WIDTHS.forEach((width, index) => {
		const column = sheet.getColumn(index + 1);
		column.width = width;
		// Font mặc định của cột: ô trống bên dưới hay bên cạnh bảng cũng là Times New Roman 13 khi người dùng gõ thêm.
		column.font = { name: FONT_NAME, size: FONT_SIZE };
	});
	writeHeader(sheet, data);
	writeColumnTitles(sheet);
	writePlanRows(sheet, data.rows);
	writeTotalRow(sheet, data);
	drawTableBorder(sheet, FIRST_PLAN_ROW + data.rows.length);
	applyFont(sheet);

	return Buffer.from(await workbook.xlsx.writeBuffer());
}
