import { Injectable } from '@nestjs/common';
import { skipOf, toPage } from '../common/pagination/pagination';
import { toMetric } from '../common/statistics/stat-metric';
import {
	resolveStatPeriod,
	type ResolvedStatPeriod,
} from '../common/statistics/stat-period';
import {
	startOfDay,
	startOfNextDay,
	toSqlTimestamp,
} from '../common/time/app-time-zone';
import type { LandlordRevenueQueryDto } from './dto/landlord-revenue-query.dto';
import type { LandlordRevenuePage } from './dto/landlord-revenue.response';
import type { OrderStatisticsQueryDto } from './dto/order-statistics-query.dto';
import type { OrderStatisticsResponse } from './dto/order-statistics.response';
import {
	toLandlordRevenueItem,
	toOrderStatisticsPeriod,
} from './orders.mapper';
import {
	OrdersRepository,
	type OrderStatisticsBounds,
} from './orders.repository';

/**
 * Ba cận thời điểm cho SQL của một kỳ đã chốt: 00:00 giờ Việt Nam của `previousFrom`, của `from` và của ngày sau `to`,
 * đều là chuỗi ISO có `Z` (không truyền `Date` vào SQL thô). Hai route dùng chung nên cùng một định nghĩa "một ngày".
 */
function boundsOf(period: ResolvedStatPeriod): OrderStatisticsBounds {
	return {
		previousStart: toSqlTimestamp(startOfDay(period.previousFrom)),
		currentStart: toSqlTimestamp(startOfDay(period.from)),
		end: toSqlTimestamp(startOfNextDay(period.to)),
	};
}

/**
 * Thống kê đơn mua gói của admin (spec 0022). Tách khỏi `AdminOrdersService` (danh sách, doanh thu, file Excel) để
 * service đó giữ nguyên; cả hai dùng chung `OrdersRepository`, nơi duy nhất chạm bảng `orders`. Chỉ đọc: không ghi,
 * không khóa dòng.
 */
@Injectable()
export class AdminOrderStatisticsService {
	constructor(private readonly repository: OrdersRepository) {}

	/**
	 * Bảng xếp hạng chủ trọ theo doanh thu của một khoảng ngày, một trang, kèm `total` và `summary` của cả bảng (spec
	 * 0022 AC-7 đến AC-11, AC-16). Khoảng ngày và ba cận giống hệt `statistics`; `now` (một đồng hồ mỗi request, do
	 * controller truyền xuống) còn dùng để chọn gói đang chạy. `resolveStatPeriod` ném 400 ở trường `to` TRƯỚC mọi lần
	 * đọc dữ liệu. Các dòng, `total` và `summary` đến từ MỘT câu SQL nên cùng một ảnh chụp; `sharePercent` chia cho
	 * `summary.paidAmount` đó. Trang quá cuối vẫn trả `total` và `summary` đúng với `items` rỗng.
	 */
	async revenueByLandlord(
		query: LandlordRevenueQueryDto,
		now: Date,
	): Promise<LandlordRevenuePage> {
		const period = resolveStatPeriod(query, now);
		const { rows, total, summary } =
			await this.repository.findRevenueByLandlord(
				boundsOf(period),
				now,
				skipOf(query),
				query.pageSize,
			);
		return {
			period: toOrderStatisticsPeriod(period),
			...toPage(
				rows.map((row) => toLandlordRevenueItem(row, summary)),
				total,
				query,
			),
			summary,
		};
	}

	/**
	 * Bốn con số của kỳ này kèm kỳ liền trước cùng độ dài (spec 0022 AC-1 đến AC-6). `resolveStatPeriod` chốt khoảng ngày
	 * giờ Việt Nam từ `now` (một đồng hồ mỗi request, do controller truyền xuống) và ném 400 ở trường `to` TRƯỚC mọi lần
	 * đọc dữ liệu. Ba cận cho SQL là 00:00 giờ Việt Nam của `previousFrom`, của `from` và của ngày sau `to`. `revenue` và
	 * `paidOrders` là đơn `paid` theo ngày trả, `pendingOrders` và `cancelledOrders` là đơn theo ngày tạo và trạng thái
	 * hiện tại; cả bốn đến từ MỘT câu SQL nên cùng một ảnh chụp dữ liệu. `changePercent` là `null` khi kỳ trước bằng 0.
	 */
	async statistics(
		query: OrderStatisticsQueryDto,
		now: Date,
	): Promise<OrderStatisticsResponse> {
		const period = resolveStatPeriod(query, now);
		const row = await this.repository.findStatistics(boundsOf(period));
		return {
			period: toOrderStatisticsPeriod(period),
			revenue: toMetric(row.revenue.value, row.revenue.previous),
			paidOrders: toMetric(row.paidOrders.value, row.paidOrders.previous),
			pendingOrders: toMetric(
				row.pendingOrders.value,
				row.pendingOrders.previous,
			),
			cancelledOrders: toMetric(
				row.cancelledOrders.value,
				row.cancelledOrders.previous,
			),
		};
	}
}
