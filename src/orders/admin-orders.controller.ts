import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { FreshAuth } from '../common/auth/fresh-auth.decorator';
import { RequirePermissions } from '../common/auth/require-permissions.decorator';
import { AdminOrderStatisticsService } from './admin-order-statistics.service';
import { AdminOrdersService } from './admin-orders.service';
import type { AdminOrderPage } from './dto/admin-order.response';
import {
	ListAllOrdersQueryDto,
	RevenueQueryDto,
} from './dto/admin-order-queries.dto';
import { LandlordRevenueQueryDto } from './dto/landlord-revenue-query.dto';
import type { LandlordRevenuePage } from './dto/landlord-revenue.response';
import { OrderStatisticsQueryDto } from './dto/order-statistics-query.dto';
import type { OrderStatisticsResponse } from './dto/order-statistics.response';
import { RevenueExportQueryDto } from './dto/revenue-export-query.dto';
import type { RevenueResponse } from './dto/revenue.response';
import { XLSX_CONTENT_TYPE } from './revenue-workbook';

/**
 * Đơn mua gói của mọi chủ trọ, thống kê doanh thu, file Excel doanh thu, thống kê bốn con số kèm kỳ trước và bảng xếp
 * hạng chủ trọ theo doanh thu cho admin (spec 0010, spec 0020, spec 0022). Quyền `order:report` chỉ admin giữ. `@FreshAuth()` là BẮT BUỘC, không được bỏ: token
 * chủ trọ cấp trước thay đổi này mang `order:manage`, và `order:manage` giờ bung ra cả `order:report`, nên chỉ quyền đọc
 * lại từ database (chủ trọ chỉ có ba khóa lẻ) giữ các route này ở 403. Phản hồi gom tên và email chủ trọ cùng số tiền
 * họ trả (hoặc số tiền của cả nền tảng) nên không cho cache. Không `@RateLimited` (như `GET /users`).
 *
 * Controller này phải đứng TRƯỚC `OrdersController` trong `OrdersModule`: `GET /orders/:id` có `uuidParam()` nên sẽ
 * bắt chữ `all`, `revenue` và `statistics` thành 400 `INVALID_ID` nếu nó được đăng ký trước.
 */
@Controller('orders')
export class AdminOrdersController {
	constructor(
		private readonly adminOrders: AdminOrdersService,
		private readonly adminStatistics: AdminOrderStatisticsService,
	) {}

	@Get('all')
	@RequirePermissions('order:report')
	@FreshAuth()
	@Header('Cache-Control', 'private, no-store')
	listAll(@Query() query: ListAllOrdersQueryDto): Promise<AdminOrderPage> {
		return this.adminOrders.listAll(query);
	}

	@Get('revenue')
	@RequirePermissions('order:report')
	@FreshAuth()
	@Header('Cache-Control', 'private, no-store')
	revenue(@Query() query: RevenueQueryDto): Promise<RevenueResponse> {
		return this.adminOrders.revenue(query);
	}

	/**
	 * Bốn con số (doanh thu, đơn đã trả, đơn chờ, đơn hủy) của một khoảng ngày kèm kỳ liền trước (spec 0022 AC-1). `now`
	 * lấy một lần ở đây rồi truyền xuống Service (một đồng hồ mỗi request).
	 */
	@Get('statistics')
	@RequirePermissions('order:report')
	@FreshAuth()
	@Header('Cache-Control', 'private, no-store')
	statistics(
		@Query() query: OrderStatisticsQueryDto,
	): Promise<OrderStatisticsResponse> {
		return this.adminStatistics.statistics(query, new Date());
	}

	/**
	 * Bảng xếp hạng chủ trọ theo doanh thu của một khoảng ngày, có phân trang (spec 0022 AC-7). `now` lấy một lần ở đây
	 * rồi truyền xuống Service (một đồng hồ mỗi request): Service dùng nó cho khoảng ngày mặc định và cho gói đang chạy.
	 * Đường dẫn hai đoạn nên không bao giờ khớp `GET /orders/:id`.
	 */
	@Get('revenue/landlords')
	@RequirePermissions('order:report')
	@FreshAuth()
	@Header('Cache-Control', 'private, no-store')
	revenueByLandlord(
		@Query() query: LandlordRevenueQueryDto,
	): Promise<LandlordRevenuePage> {
		return this.adminStatistics.revenueByLandlord(query, new Date());
	}

	/**
	 * File `.xlsx` doanh thu theo gói của một kỳ chọn bằng `type` (khoảng ngày, tháng, quý, khoảng tháng, năm, khoảng
	 * năm; spec 0020, `days` đã bỏ từ 2026-12-01). `Content-Type`, `Content-Disposition` và
	 * `Content-Length` chỉ đi qua tùy chọn của `StreamableFile`, SAU khi file đã dựng xong, KHÔNG qua `@Header`:
	 * `@Header` đặt header cả khi handler ném lỗi và `res.json` của lỗi giữ nguyên `Content-Type` đã có, nên lỗi 400
	 * sẽ mang nhãn xlsx (cùng bài học của `MediaController`). `Cache-Control` đi qua `@Header` vì đúng cả với lỗi.
	 * `now` lấy một lần ở đây rồi truyền xuống Service và hàm dựng file.
	 */
	@Get('revenue/export')
	@RequirePermissions('order:report')
	@FreshAuth()
	@Header('Cache-Control', 'private, no-store')
	async revenueExport(
		@Query() query: RevenueExportQueryDto,
	): Promise<StreamableFile> {
		const { buffer, fileName } = await this.adminOrders.revenueExport(
			query,
			new Date(),
		);
		return new StreamableFile(buffer, {
			type: XLSX_CONTENT_TYPE,
			disposition: `attachment; filename="${fileName}"`,
			length: buffer.length,
		});
	}
}
