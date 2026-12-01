import type { Metric } from '../../common/statistics/stat-metric';
import type { OrderLandlord, OrderSummary } from './admin-order.response';
import type { OrderStatisticsPeriodResponse } from './order-statistics.response';

/** Gói của kỳ gói đang chạy tại lúc gọi (spec 0022 AC-11): `name` là tên HIỆN TẠI của gói, không phải tên chốt trên đơn. */
export interface LandlordCurrentPlan {
	readonly id: string;
	readonly name: string;
}

/**
 * Một dòng của bảng xếp hạng (spec 0022 AC-8, AC-10, AC-11, AC-13). `landlord` chỉ có `id`, `name`, `email`.
 * `revenue.value` là tổng `price` các đơn `paid` của chính chủ trọ trong kỳ này, `previous` của kỳ trước. `sharePercent`
 * là `revenue.value` chia `summary.paidAmount`, `null` khi tổng đó bằng 0. `currentPlan` là gói của LÚC GỌI chứ không
 * phải của kỳ đang xem, `null` khi không có kỳ gói nào đang chạy.
 */
export interface LandlordRevenueItem {
	readonly landlord: OrderLandlord;
	readonly paidCount: number;
	readonly revenue: Metric;
	readonly sharePercent: number | null;
	/** `paid_at` lớn nhất của chủ trọ trong kỳ này, chuỗi ISO có `Z`. */
	readonly lastPaidAt: string;
	readonly currentPlan: LandlordCurrentPlan | null;
}

/**
 * Phản hồi của `GET /orders/revenue/landlords` (spec 0022 AC-7, AC-9): một trang của bảng xếp hạng. `total` là số chủ
 * trọ có dòng (không phụ thuộc trang), `summary` là số đơn và tổng tiền của MỌI chủ trọ có dòng.
 */
export interface LandlordRevenuePage {
	readonly period: OrderStatisticsPeriodResponse;
	readonly items: readonly LandlordRevenueItem[];
	readonly total: number;
	readonly page: number;
	readonly pageSize: number;
	readonly summary: OrderSummary;
}
