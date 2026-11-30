import { addDays, localDateOf } from '../common/time/app-time-zone';

/**
 * Bốn kỳ của `GET /orders/revenue/export` (spec 0020 AC-2). Là chuỗi, không phải số: DTO kiểm bằng danh sách trắng đúng
 * từng ký tự, vì ép sang số sẽ cho `3e1`, `0x1E`, `030` và ` 30` lọt qua thành 30.
 */
export const REVENUE_EXPORT_DAYS = ['7', '30', '90', '365'] as const;
export type RevenueExportDays = (typeof REVENUE_EXPORT_DAYS)[number];

/** Kỳ khi không gửi `days`. */
export const DEFAULT_REVENUE_EXPORT_DAYS: RevenueExportDays = '30';

/** Kỳ đã chốt: hai ngày lịch giờ Việt Nam `YYYY-MM-DD`, tính cả hai đầu, và số ngày của kỳ. */
export interface RevenueExportPeriod {
	readonly from: string;
	readonly to: string;
	readonly days: number;
}

/**
 * Kỳ là `days` ngày lịch giờ Việt Nam kết thúc hôm nay (spec 0020 AC-3): `to` là ngày hôm nay của `now` (cả ngày, dù
 * mới qua một phần), `from` là `to` lùi `days - 1` ngày. Hàm thuần: `now` do controller lấy một lần rồi truyền xuống.
 * `days` đã qua danh sách trắng ở DTO; số không nguyên dương là lỗi lập trình nên ném `RangeError`.
 */
export function resolveExportPeriod(
	days: number,
	now: Date,
): RevenueExportPeriod {
	if (!Number.isInteger(days) || days < 1) {
		throw new RangeError(
			`Số ngày phải là số nguyên dương, nhận được ${days}.`,
		);
	}
	const to = localDateOf(now);
	return { from: addDays(to, -(days - 1)), to, days };
}
