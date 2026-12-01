import { ratePercent, toMetric } from '../common/statistics/stat-metric';
import type { ResolvedStatPeriod } from '../common/statistics/stat-period';
import type {
	AdminOrderResponse,
	OrderSummary,
} from './dto/admin-order.response';
import type { LandlordRevenueItem } from './dto/landlord-revenue.response';
import type { OrderResponse } from './dto/order.response';
import type { OrderStatisticsPeriodResponse } from './dto/order-statistics.response';
import type { OrderStatus } from './order-status';
import type {
	AdminOrderRow,
	LandlordRevenueRow,
	OrderRowShape,
} from './orders.repository';

/**
 * Phần `period` của `GET /orders/statistics` (spec 0022 AC-1): sáu trường của khoảng ngày đã chốt, bỏ danh sách
 * `dates` chỉ dùng để dựng chuỗi theo ngày. Cố ý lặp lại tám dòng của `toPeriodResponse` ở `src/statistics/` thay vì
 * `import` mapper của module đó; khi có người dùng thứ ba thì gộp về `src/common/statistics/`.
 */
export function toOrderStatisticsPeriod(
	period: ResolvedStatPeriod,
): OrderStatisticsPeriodResponse {
	return {
		from: period.from,
		to: period.to,
		days: period.days,
		previousFrom: period.previousFrom,
		previousTo: period.previousTo,
		timeZone: period.timeZone,
	};
}

/**
 * Một dòng của `GET /orders/revenue/landlords` (spec 0022 AC-8, AC-10, AC-11, AC-13). Mapper chọn từng trường nên dù
 * `row` có thêm gì cũng không lọt ra: từ `users` chỉ có `id`, `name`, `email`. `revenue` qua `toMetric` (`changePercent`
 * là `null` khi chủ trọ không trả gì ở kỳ trước). `sharePercent` là `revenue.value` chia tổng tiền của MỌI chủ trọ có
 * dòng (`summary.paidAmount`), một chữ số thập phân, `null` khi tổng đó bằng 0. `lastPaidAt` là chuỗi ISO có `Z`.
 */
export function toLandlordRevenueItem(
	row: LandlordRevenueRow,
	summary: OrderSummary,
): LandlordRevenueItem {
	return {
		landlord: {
			id: row.landlord.id,
			name: row.landlord.name,
			email: row.landlord.email,
		},
		paidCount: row.paidCount,
		revenue: toMetric(row.revenue.value, row.revenue.previous),
		sharePercent: ratePercent(row.revenue.value, summary.paidAmount),
		lastPaidAt: row.lastPaidAt.toISOString(),
		currentPlan:
			row.currentPlan === null
				? null
				: { id: row.currentPlan.id, name: row.currentPlan.name },
	};
}

/**
 * Hình dạng một đơn của mọi API đơn (spec 0004 AC-4). `startsAt` và `endsAt` lấy từ kỳ gói của đơn, `null` khi
 * đơn chưa có kỳ (chưa trả hoặc đã hủy). `status` có `CHECK` ở DB nên ép kiểu hẹp là an toàn.
 */
export function toOrderResponse(order: OrderRowShape): OrderResponse {
	return {
		id: order.id,
		code: order.code,
		planId: order.planId,
		planName: order.planName,
		price: order.price,
		maxListings: order.maxListings,
		durationDays: order.durationDays,
		status: order.status as OrderStatus,
		paidAt: order.paidAt,
		cancelledAt: order.cancelledAt,
		startsAt: order.subscription?.startsAt ?? null,
		endsAt: order.subscription?.endsAt ?? null,
		createdAt: order.createdAt,
	};
}

/**
 * Một dòng của `GET /orders/all` (spec 0010 AC-1, AC-5): mười ba trường của một đơn cộng `landlord`. Mapper chọn
 * từng trường nên dù `row` có thêm gì cũng không lọt ra: từ `users` chỉ có `id`, `name`, `email`.
 */
export function toAdminOrderResponse(row: AdminOrderRow): AdminOrderResponse {
	return {
		...toOrderResponse(row),
		landlord: {
			id: row.user.id,
			name: row.user.name,
			email: row.user.email,
		},
	};
}
