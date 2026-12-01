import { addDays } from '../common/time/app-time-zone';

/**
 * Sáu loại kỳ của `GET /orders/revenue/export` (spec 0020 AC-2, từ 2026-12-01; thay cho `days` 7, 30, 90, 365). Là chuỗi:
 * DTO kiểm bằng danh sách trắng đúng từng ký tự.
 */
export const REVENUE_EXPORT_TYPES = [
	'dayRange',
	'month',
	'quarter',
	'monthRange',
	'year',
	'yearRange',
] as const;
export type RevenueExportType = (typeof REVENUE_EXPORT_TYPES)[number];

export function isRevenueExportType(
	value: unknown,
): value is RevenueExportType {
	return REVENUE_EXPORT_TYPES.some((type) => type === value);
}

/**
 * Lựa chọn kỳ đã qua DTO: mọi tham số là chuỗi đã đúng mẫu, và chỉ các tham số của `type` đã chọn có mặt (bảng "Tham số
 * theo loại kỳ" của spec). Hàm kỳ chỉ đọc đúng các trường của loại đó.
 */
export interface RevenueExportSelection {
	readonly type: RevenueExportType;
	/** `dayRange`: `YYYY-MM-DD`. */
	readonly from?: string;
	readonly to?: string;
	/** `month`: `YYYY-MM`. */
	readonly month?: string;
	/** `quarter` và `year`: `YYYY`; `quarter` là `1` đến `4`. */
	readonly year?: string;
	readonly quarter?: string;
	/** `monthRange`: `YYYY-MM`. */
	readonly fromMonth?: string;
	readonly toMonth?: string;
	/** `yearRange`: `YYYY`. */
	readonly fromYear?: string;
	readonly toYear?: string;
}

/**
 * Kỳ đã chốt: hai ngày lịch giờ Việt Nam `YYYY-MM-DD` tính cả hai đầu, số ngày của kỳ, nhãn kỳ ở ô `A3` (`null` với
 * `dayRange`, vì khi đó `A3` chỉ có hai ngày) và tên file gợi ý (chỉ ký tự ASCII).
 */
export interface RevenueExportPeriod {
	readonly from: string;
	readonly to: string;
	readonly days: number;
	readonly label: string | null;
	readonly fileName: string;
}

/** Tham số thiếu mà DTO lẽ ra đã chặn: là lỗi lập trình nên ném `RangeError`, không đoán giá trị. */
function need(value: string | undefined, name: string): string {
	if (value === undefined) {
		throw new RangeError(`Thiếu tham số ${name} của kỳ.`);
	}
	return value;
}

function pad2(value: number): string {
	return String(value).padStart(2, '0');
}

/**
 * Ngày cuối của tháng `YYYY-MM`: lùi một ngày từ ngày 1 của tháng sau. `addDays` đi theo lịch nên tháng 2 nhuận và tháng
 * 30 hay 31 ngày tự đúng, không có bảng số ngày viết cứng.
 */
function lastDayOfMonth(yearMonth: string): string {
	const year = Number(yearMonth.slice(0, 4));
	const month = Number(yearMonth.slice(5, 7));
	const firstOfNext =
		month === 12 ? `${year + 1}-01-01` : `${year}-${pad2(month + 1)}-01`;
	return addDays(firstOfNext, -1);
}

/** Số ngày lịch từ `from` đến `to` tính cả hai đầu. Chỉ dùng `Date.UTC` nên không có múi giờ nào xen vào. */
function inclusiveDays(from: string, to: string): number {
	const dayNumber = (date: string): number =>
		Date.UTC(
			Number(date.slice(0, 4)),
			Number(date.slice(5, 7)) - 1,
			Number(date.slice(8, 10)),
		);
	return Math.round((dayNumber(to) - dayNumber(from)) / 86_400_000) + 1;
}

const monthLabel = (yearMonth: string): string =>
	`tháng ${yearMonth.slice(5, 7)}/${yearMonth.slice(0, 4)}`;

/** Phần của kỳ phụ thuộc loại: hai ngày, nhãn và tên file. `days` tính sau, cùng một cách cho mọi loại. */
interface ResolvedDates {
	readonly from: string;
	readonly to: string;
	readonly label: string | null;
	readonly fileName: string;
}

function resolveDates(selection: RevenueExportSelection): ResolvedDates {
	switch (selection.type) {
		case 'dayRange': {
			const from = need(selection.from, 'from');
			const to = need(selection.to, 'to');
			return {
				from,
				to,
				label: null,
				fileName: `doanh-thu-${from}-den-${to}.xlsx`,
			};
		}
		case 'month': {
			const month = need(selection.month, 'month');
			return {
				from: `${month}-01`,
				to: lastDayOfMonth(month),
				label: monthLabel(month),
				fileName: `doanh-thu-thang-${month}.xlsx`,
			};
		}
		case 'quarter': {
			const year = need(selection.year, 'year');
			const quarter = Number(need(selection.quarter, 'quarter'));
			if (!Number.isInteger(quarter) || quarter < 1 || quarter > 4) {
				throw new RangeError(
					`Quý phải từ 1 đến 4, nhận được ${quarter}.`,
				);
			}
			// Quý dương lịch: quý q gồm các tháng 3(q-1)+1 đến 3q.
			const firstMonth = `${year}-${pad2(3 * (quarter - 1) + 1)}`;
			const lastMonth = `${year}-${pad2(3 * quarter)}`;
			return {
				from: `${firstMonth}-01`,
				to: lastDayOfMonth(lastMonth),
				label: `quý ${quarter}/${year}`,
				fileName: `doanh-thu-quy-${year}-Q${quarter}.xlsx`,
			};
		}
		case 'monthRange': {
			const fromMonth = need(selection.fromMonth, 'fromMonth');
			const toMonth = need(selection.toMonth, 'toMonth');
			return {
				from: `${fromMonth}-01`,
				to: lastDayOfMonth(toMonth),
				label: `${monthLabel(fromMonth)} đến ${monthLabel(toMonth)}`,
				fileName: `doanh-thu-thang-${fromMonth}-den-${toMonth}.xlsx`,
			};
		}
		case 'year': {
			const year = need(selection.year, 'year');
			return {
				from: `${year}-01-01`,
				to: `${year}-12-31`,
				label: `năm ${year}`,
				fileName: `doanh-thu-nam-${year}.xlsx`,
			};
		}
		case 'yearRange': {
			const fromYear = need(selection.fromYear, 'fromYear');
			const toYear = need(selection.toYear, 'toYear');
			return {
				from: `${fromYear}-01-01`,
				to: `${toYear}-12-31`,
				label: `năm ${fromYear} đến năm ${toYear}`,
				fileName: `doanh-thu-nam-${fromYear}-den-${toYear}.xlsx`,
			};
		}
	}
}

/**
 * Kỳ của một lần xuất (spec 0020 AC-3, AC-13): đổi sáu loại lựa chọn thành hai ngày lịch giờ Việt Nam tính cả hai đầu
 * kèm số ngày, nhãn và tên file. Hàm thuần theo lịch, KHÔNG dùng đồng hồ của máy chủ: cùng lựa chọn luôn cùng kỳ, nên kỳ
 * đang diễn ra hay ở tương lai đều hợp lệ. Mọi loại chỉ là cách viết hai ngày (`month=2026-11` cho đúng hai ngày của
 * `dayRange` 2026-11-01 đến 2026-11-30). DTO đã chặn lựa chọn sai và kỳ ngược; kỳ ngược lọt tới đây là lỗi lập trình
 * nên ném `RangeError`.
 */
export function resolveExportPeriod(
	selection: RevenueExportSelection,
): RevenueExportPeriod {
	const dates = resolveDates(selection);
	if (dates.to < dates.from) {
		throw new RangeError(
			`Kỳ ngược: ngày cuối ${dates.to} trước ngày đầu ${dates.from}.`,
		);
	}
	return { ...dates, days: inclusiveDays(dates.from, dates.to) };
}
