import { Controller, Get, Header, Query, StreamableFile } from '@nestjs/common';
import { FreshAuth } from '../common/auth/fresh-auth.decorator';
import { RequirePermissions } from '../common/auth/require-permissions.decorator';
import { AdminOrdersService } from './admin-orders.service';
import type { AdminOrderPage } from './dto/admin-order.response';
import {
	ListAllOrdersQueryDto,
	RevenueQueryDto,
} from './dto/admin-order-queries.dto';
import { RevenueExportQueryDto } from './dto/revenue-export-query.dto';
import type { RevenueResponse } from './dto/revenue.response';
import { XLSX_CONTENT_TYPE } from './revenue-workbook';

/**
 * Đơn mua gói của mọi chủ trọ, thống kê doanh thu và file Excel doanh thu cho admin (spec 0010, spec 0020). Quyền
 * `order:report` chỉ admin giữ. `@FreshAuth()` là BẮT BUỘC, không được bỏ: token chủ trọ cấp trước thay đổi này mang
 * `order:manage`, và `order:manage` giờ bung ra cả `order:report`, nên chỉ quyền đọc lại từ database (chủ trọ chỉ có ba
 * khóa lẻ) giữ các route này ở 403. Phản hồi gom tên và email chủ trọ cùng số tiền họ trả (hoặc số tiền của cả nền
 * tảng) nên không cho cache. Không `@RateLimited` (như `GET /users`).
 *
 * Controller này phải đứng TRƯỚC `OrdersController` trong `OrdersModule`: `GET /orders/:id` có `uuidParam()` nên sẽ
 * bắt chữ `all` và `revenue` thành 400 `INVALID_ID` nếu nó được đăng ký trước.
 */
@Controller('orders')
export class AdminOrdersController {
	constructor(private readonly adminOrders: AdminOrdersService) {}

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
	 * File `.xlsx` doanh thu theo gói của `days` ngày gần nhất (spec 0020). `Content-Type`, `Content-Disposition` và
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
