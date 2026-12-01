import type { Metric } from '../../common/statistics/stat-metric';

/**
 * Khoảng ngày đã chốt (spec 0022 AC-1, AC-2): ngày lịch giờ Việt Nam `YYYY-MM-DD`, không bao giờ `null`. Cùng sáu
 * trường và cùng nghĩa với `period` của `GET /me/statistics`, nhưng là kiểu riêng của `src/orders/` để module này không
 * phải `import` kiểu phản hồi của module thống kê.
 */
export interface OrderStatisticsPeriodResponse {
	readonly from: string;
	readonly to: string;
	readonly days: number;
	readonly previousFrom: string;
	readonly previousTo: string;
	readonly timeZone: string;
}

/**
 * Phản hồi của `GET /orders/statistics` (spec 0022 AC-1): bốn con số của kỳ này kèm kỳ liền trước. `revenue` và
 * `paidOrders` tính theo NGÀY TRẢ (`paid_at`) của đơn `paid`; `pendingOrders` và `cancelledOrders` tính theo NGÀY TẠO
 * (`created_at`) và trạng thái HIỆN TẠI của đơn (AC-3, AC-4). Chỉ có số đếm và số tiền, không có dữ liệu cá nhân.
 */
export interface OrderStatisticsResponse {
	readonly period: OrderStatisticsPeriodResponse;
	readonly revenue: Metric;
	readonly paidOrders: Metric;
	readonly pendingOrders: Metric;
	readonly cancelledOrders: Metric;
}
