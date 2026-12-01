import { Injectable } from '@nestjs/common';
import type { PeriodPair } from '../common/statistics/stat-metric';
import { APP_TIME_ZONE, toSqlTimestamp } from '../common/time/app-time-zone';
import { PrismaService } from '../database/prisma.service';
import { Prisma } from '../generated/prisma/client';
import type { OrderSummary } from './dto/admin-order.response';
import type { RevenueByPlan, RevenuePeriod } from './dto/revenue.response';
import { OrderCodeTakenError } from './order-code';
import type { OrderStatus, RevenueGroupBy } from './order-status';

/** Kỳ gói của đơn `paid` đi kèm mọi lần đọc đơn (`null` khi đơn chưa trả hoặc đã hủy). */
const periodInclude = {
	subscription: { select: { startsAt: true, endsAt: true } },
} satisfies Prisma.OrderInclude;

export type OrderWithPeriod = Prisma.OrderGetPayload<{
	include: typeof periodInclude;
}>;

/** Một đơn kèm kỳ gói mà không cần `userId` và `updatedAt`: đủ để dựng `OrderResponse` (cả đọc đầy đủ lẫn `select`). */
export type OrderRowShape = Omit<OrderWithPeriod, 'userId' | 'updatedAt'>;

/**
 * Cột của danh sách admin (spec 0010 AC-5): đúng cột của một đơn, kỳ gói, và ba cột `id`, `name`, `email` của chủ trọ.
 * `select` liệt kê từng cột nên `phone`, `passwordHash`, `trialEndsAt` không bao giờ được đọc ra khỏi database.
 */
const adminSelect = {
	id: true,
	code: true,
	planId: true,
	planName: true,
	price: true,
	maxListings: true,
	durationDays: true,
	status: true,
	paidAt: true,
	cancelledAt: true,
	createdAt: true,
	subscription: { select: { startsAt: true, endsAt: true } },
	user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.OrderSelect;

export type AdminOrderRow = Prisma.OrderGetPayload<{
	select: typeof adminSelect;
}>;

/** Bộ lọc của `GET /orders/all`; mọi bộ lọc đều tùy chọn và có mặt thì phải thỏa cả. */
export interface AdminOrderFilter {
	readonly status?: OrderStatus;
	/** Khớp `orders.user_id`. */
	readonly landlordId?: string;
	readonly planId?: string;
	/** Gồm: `created_at >= createdFrom`. */
	readonly createdFrom?: Date;
	/** Không gồm: `created_at < createdBefore`. */
	readonly createdBefore?: Date;
}

function adminWhere(filter: AdminOrderFilter): Prisma.OrderWhereInput {
	const created: Prisma.DateTimeFilter = {
		...(filter.createdFrom === undefined
			? {}
			: { gte: filter.createdFrom }),
		...(filter.createdBefore === undefined
			? {}
			: { lt: filter.createdBefore }),
	};
	return {
		...(filter.status === undefined ? {} : { status: filter.status }),
		...(filter.landlordId === undefined
			? {}
			: { userId: filter.landlordId }),
		...(filter.planId === undefined ? {} : { planId: filter.planId }),
		...(Object.keys(created).length === 0 ? {} : { createdAt: created }),
	};
}

/** Khoảng thời điểm `paid_at` của thống kê: `from` gồm, `before` không gồm; thiếu phía nào là không chặn phía đó. */
export interface RevenueRange {
	readonly from?: Date;
	readonly before?: Date;
}

/** Hai kiểu dòng của câu thống kê: gom theo gói hoặc gom theo ngày hay tháng. */
export interface RevenueRows {
	readonly byPlan: RevenueByPlan[];
	readonly series: RevenuePeriod[];
}

interface RevenueRawRow {
	readonly kind: 'plan' | 'period';
	readonly key: string;
	readonly label: string | null;
	readonly paidCount: number;
	/** `SUM(...)::bigint`: Prisma trả `bigint` cho cột int8, nên đổi sang `number` ở `findRevenue`. */
	readonly paidAmount: bigint | number;
}

/** Mẫu `to_char` của từng cách gom. Đây là danh sách trắng: mẫu không bao giờ đến từ chuỗi người dùng. */
const PERIOD_FORMATS: Readonly<Record<RevenueGroupBy, string>> = {
	day: 'YYYY-MM-DD',
	month: 'YYYY-MM',
};

/**
 * Một câu SQL cho cả hai phép gom (spec 0010 AC-6 đến AC-8): CTE `paid` chọn các đơn `paid` có `paid_at` trong
 * khoảng, rồi `UNION ALL` gom theo gói (nối `plans` lấy tên hiện tại) và gom theo `period`. Cùng một câu nên cùng một
 * ảnh chụp dữ liệu, ba con số tổng luôn bằng nhau dù có thanh toán đang diễn ra. `period` đổi sang giờ Việt Nam bằng
 * `AT TIME ZONE`, không phụ thuộc múi giờ phiên của database. Cận ngày đi vào dưới dạng chuỗi ISO có `Z` (bài học múi
 * giờ của tham số `Date`); múi giờ và mẫu định dạng là tham số ràng buộc. `SUM(...)::bigint` không bao giờ ép về
 * `int4`: tổng vượt 2,1 tỷ đồng vẫn đúng.
 */
export function revenueQuery(
	range: RevenueRange,
	groupBy: RevenueGroupBy,
): Prisma.Sql {
	const lower =
		range.from === undefined
			? Prisma.empty
			: Prisma.sql`AND o.paid_at >= ${toSqlTimestamp(range.from)}::timestamptz`;
	const upper =
		range.before === undefined
			? Prisma.empty
			: Prisma.sql`AND o.paid_at < ${toSqlTimestamp(range.before)}::timestamptz`;
	return Prisma.sql`
		WITH paid AS (
			SELECT o.plan_id, o.price,
			       to_char(o.paid_at AT TIME ZONE ${APP_TIME_ZONE}::text, ${PERIOD_FORMATS[groupBy]}::text) AS period
			FROM orders o
			WHERE o.status = 'paid' ${lower} ${upper}
		)
		SELECT 'plan' AS kind, p.plan_id::text AS key, pl.name AS label,
		       count(*)::int AS "paidCount", sum(p.price)::bigint AS "paidAmount"
		FROM paid p JOIN plans pl ON pl.id = p.plan_id
		GROUP BY p.plan_id, pl.name
		UNION ALL
		SELECT 'period' AS kind, period AS key, NULL AS label,
		       count(*)::int AS "paidCount", sum(price)::bigint AS "paidAmount"
		FROM paid
		GROUP BY period`;
}

/**
 * Ba cận thời điểm của `GET /orders/statistics` (spec 0022 AC-5), đều là chuỗi ISO có `Z` vì `Date` truyền thẳng vào SQL
 * thô bị hiểu theo múi giờ phiên (xem `toSqlTimestamp`): `previousStart` là 00:00 giờ Việt Nam của `previousFrom`,
 * `currentStart` là 00:00 của `from`, `end` là 00:00 của ngày sau `to`. Kỳ trước là `[previousStart, currentStart)`,
 * kỳ này là `[currentStart, end)`: so chặt `<` ở cận trên nên không chồng và không hở.
 */
export interface OrderStatisticsBounds {
	readonly previousStart: string;
	readonly currentStart: string;
	readonly end: string;
}

/** Bốn con số của `GET /orders/statistics`, mỗi số có giá trị của kỳ này (`value`) và của kỳ trước (`previous`). */
export interface OrderStatisticsRow {
	/** Tổng `price` (đồng) các đơn `paid` có `paid_at` trong kỳ. */
	readonly revenue: PeriodPair;
	/** Số đơn `paid` có `paid_at` trong kỳ. */
	readonly paidOrders: PeriodPair;
	/** Số đơn có `created_at` trong kỳ mà trạng thái HIỆN TẠI là `pending`. */
	readonly pendingOrders: PeriodPair;
	/** Số đơn có `created_at` trong kỳ mà trạng thái HIỆN TẠI là `cancelled`. */
	readonly cancelledOrders: PeriodPair;
}

interface StatisticsRawRow {
	/** `coalesce(sum(...), 0)::bigint`: Prisma trả `bigint` cho cột int8, nên đổi sang `number` ở `findStatistics`. */
	readonly revenueCurrent: bigint | number;
	readonly revenuePrevious: bigint | number;
	readonly paidCurrent: number;
	readonly paidPrevious: number;
	readonly pendingCurrent: number;
	readonly pendingPrevious: number;
	readonly cancelledCurrent: number;
	readonly cancelledPrevious: number;
}

/**
 * Một câu SQL cho cả tám con số (spec 0022 AC-3 đến AC-5, AC-16): không có `GROUP BY` nên luôn ra đúng một dòng, kể cả
 * khi không có đơn nào. Cùng một câu nên cùng một ảnh chụp dữ liệu. `revenue` và `paidOrders` lấy đơn `paid` theo
 * `paid_at` (giá `price` đã chốt trên đơn, không đọc giá hiện tại của gói); `pendingOrders` và `cancelledOrders` lấy đơn
 * có trạng thái hiện tại tương ứng theo `created_at`, không bao giờ theo `paid_at`. `WHERE` chỉ giữ các dòng có thể
 * vào một trong tám phép (đơn `paid` có `paid_at`, hoặc đơn `pending` hay `cancelled` có `created_at`, trong cửa sổ
 * hai kỳ). Ba cận vào qua CTE `bounds` nên chỉ là ba tham số ràng buộc, mỗi cận một lần; so chặt `<` ở cận trên.
 * `sum(...)::bigint` không bao giờ ép về `int4`: tổng vượt 2,1 tỷ đồng vẫn đúng.
 */
export function statisticsQuery(bounds: OrderStatisticsBounds): Prisma.Sql {
	return Prisma.sql`
		WITH bounds AS (
			SELECT ${bounds.previousStart}::timestamptz AS previous_start,
			       ${bounds.currentStart}::timestamptz AS current_start,
			       ${bounds.end}::timestamptz AS stop
		)
		SELECT
			coalesce(sum(o.price) FILTER (WHERE o.status = 'paid' AND o.paid_at >= b.current_start AND o.paid_at < b.stop), 0)::bigint AS "revenueCurrent",
			coalesce(sum(o.price) FILTER (WHERE o.status = 'paid' AND o.paid_at >= b.previous_start AND o.paid_at < b.current_start), 0)::bigint AS "revenuePrevious",
			(count(*) FILTER (WHERE o.status = 'paid' AND o.paid_at >= b.current_start AND o.paid_at < b.stop))::int AS "paidCurrent",
			(count(*) FILTER (WHERE o.status = 'paid' AND o.paid_at >= b.previous_start AND o.paid_at < b.current_start))::int AS "paidPrevious",
			(count(*) FILTER (WHERE o.status = 'pending' AND o.created_at >= b.current_start AND o.created_at < b.stop))::int AS "pendingCurrent",
			(count(*) FILTER (WHERE o.status = 'pending' AND o.created_at >= b.previous_start AND o.created_at < b.current_start))::int AS "pendingPrevious",
			(count(*) FILTER (WHERE o.status = 'cancelled' AND o.created_at >= b.current_start AND o.created_at < b.stop))::int AS "cancelledCurrent",
			(count(*) FILTER (WHERE o.status = 'cancelled' AND o.created_at >= b.previous_start AND o.created_at < b.current_start))::int AS "cancelledPrevious"
		FROM orders o CROSS JOIN bounds b
		WHERE (o.status = 'paid' AND o.paid_at >= b.previous_start AND o.paid_at < b.stop)
		   OR (o.status IN ('pending', 'cancelled') AND o.created_at >= b.previous_start AND o.created_at < b.stop)`;
}

/** Một chủ trọ của bảng xếp hạng doanh thu (spec 0022 AC-8): chỉ ba cột `id`, `name`, `email` của `users`. */
export interface LandlordRevenueRow {
	readonly landlord: {
		readonly id: string;
		readonly name: string | null;
		readonly email: string;
	};
	/** Số đơn `paid` của chủ trọ có `paid_at` trong kỳ này; luôn lớn hơn 0 (câu SQL giữ nhóm bằng `HAVING`). */
	readonly paidCount: number;
	/** Tổng `price` (đồng) các đơn `paid` của chủ trọ: `value` ở kỳ này, `previous` ở kỳ trước (0 khi không có đơn). */
	readonly revenue: PeriodPair;
	/** `paid_at` lớn nhất của chủ trọ trong kỳ này. */
	readonly lastPaidAt: Date;
	/** Gói của kỳ gói đang chạy tại `now` (tên hiện tại của gói); `null` khi không có kỳ nào đang chạy. */
	readonly currentPlan: { readonly id: string; readonly name: string } | null;
}

/** Một trang của bảng xếp hạng cùng `total` và `summary` của cả bảng (mọi chủ trọ có dòng), từ cùng một câu SQL. */
export interface LandlordRevenueData {
	readonly rows: LandlordRevenueRow[];
	/** Số chủ trọ có dòng, không phụ thuộc trang. */
	readonly total: number;
	readonly summary: OrderSummary;
}

/**
 * Một dòng thô của câu xếp hạng: `kind = 'row'` là một chủ trọ của trang, `kind = 'total'` là dòng tổng duy nhất của cả
 * bảng. Dòng tổng chỉ có `groupCount`, `paidCount` và `currentAmount`; mọi cột khác là `NULL`. Ngược lại dòng chủ trọ
 * có `groupCount` là `NULL`.
 */
interface LandlordRevenueRawRow {
	readonly kind: 'row' | 'total';
	readonly rank: number | null;
	readonly landlordId: string | null;
	readonly landlordName: string | null;
	readonly landlordEmail: string | null;
	readonly paidCount: number;
	/** `bigint`: Prisma trả `bigint` cho cột int8, nên đổi sang `number` ở `findRevenueByLandlord`. */
	readonly currentAmount: bigint | number;
	readonly previousAmount: bigint | number | null;
	/**
	 * Chuỗi ISO UTC có `Z` do chính câu SQL dựng (`to_char(... AT TIME ZONE 'UTC', ...)`), KHÔNG phải cột `timestamptz`:
	 * cột thời điểm đọc qua `$queryRaw` bị đọc sai (lệch đúng múi giờ phiên) khi phiên của database không phải UTC, mà kết
	 * quả của route này không được phụ thuộc múi giờ phiên (spec 0022 AC-5). `findRevenueByLandlord` đổi sang `Date`.
	 */
	readonly lastPaidAt: string | null;
	readonly planId: string | null;
	readonly planName: string | null;
	readonly groupCount: number | null;
}

/**
 * Một câu SQL cho cả trang xếp hạng và dòng tổng (spec 0022 AC-7 đến AC-9, AC-11, AC-16), nên mọi số trong một phản hồi
 * cùng một ảnh chụp dữ liệu, kể cả khi có thanh toán đang diễn ra:
 * - CTE `bounds` giữ bốn tham số thời điểm (ba cận của hai kỳ và `now`), mỗi giá trị một lần, đều là chuỗi ISO có `Z`;
 * - CTE `per` gom đơn `paid` có `paid_at` trong cửa sổ hai kỳ theo `user_id`: số đơn và `max(paid_at)` chỉ của kỳ này,
 *   tổng tiền của kỳ này và của kỳ trước bằng `FILTER`; `HAVING` giữ nhóm có số đơn kỳ này lớn hơn 0 nên chủ trọ chỉ
 *   trả ở kỳ trước không có dòng;
 * - CTE `page` đánh `rank` bằng `row_number()` theo đúng ba khóa sắp (tiền giảm dần, số đơn giảm dần, `user_id` tăng
 *   dần) rồi `LIMIT` và `OFFSET`;
 * - truy vấn ngoài nối `users` (kể cả chủ trọ đã khóa hay xóa mềm: không lọc) và một `LEFT JOIN LATERAL` lấy gói của kỳ
 *   gói đang chạy tại `now` (`LIMIT 1`, cùng cách viết `tstzrange(...) @> now` như `publicListingFrom`) chỉ cho các dòng
 *   của trang, rồi `UNION ALL` một dòng tổng của CẢ `per` (số nhóm, tổng đơn, tổng tiền).
 * `UNION ALL` không bảo đảm thứ tự nên `ORDER BY "rank"` ở cuối; dòng tổng có `rank` là `NULL` và đứng cuối.
 * `lastPaidAt` đi ra dưới dạng chuỗi ISO UTC có `Z` do SQL dựng, không phải cột `timestamptz` (xem `LandlordRevenueRawRow`).
 * `sum(...)::bigint` không bao giờ ép về `int4`: tổng vượt 2,1 tỷ đồng vẫn đúng. `skip` và `take` đi vào là tham số.
 */
export function landlordRevenueQuery(
	bounds: OrderStatisticsBounds,
	now: Date,
	skip: number,
	take: number,
): Prisma.Sql {
	return Prisma.sql`
		WITH bounds AS (
			SELECT ${bounds.previousStart}::timestamptz AS previous_start,
			       ${bounds.currentStart}::timestamptz AS current_start,
			       ${bounds.end}::timestamptz AS stop,
			       ${toSqlTimestamp(now)}::timestamptz AS as_of
		),
		per AS (
			SELECT o.user_id,
			       (count(*) FILTER (WHERE o.paid_at >= b.current_start AND o.paid_at < b.stop))::int AS paid_count,
			       coalesce(sum(o.price) FILTER (WHERE o.paid_at >= b.current_start AND o.paid_at < b.stop), 0)::bigint AS cur_amount,
			       coalesce(sum(o.price) FILTER (WHERE o.paid_at >= b.previous_start AND o.paid_at < b.current_start), 0)::bigint AS prev_amount,
			       max(o.paid_at) FILTER (WHERE o.paid_at >= b.current_start AND o.paid_at < b.stop) AS last_paid_at
			FROM orders o CROSS JOIN bounds b
			WHERE o.status = 'paid' AND o.paid_at >= b.previous_start AND o.paid_at < b.stop
			GROUP BY o.user_id
			HAVING count(*) FILTER (WHERE o.paid_at >= b.current_start AND o.paid_at < b.stop) > 0
		),
		page AS (
			SELECT per.user_id, per.paid_count, per.cur_amount, per.prev_amount, per.last_paid_at,
			       row_number() OVER (ORDER BY per.cur_amount DESC, per.paid_count DESC, per.user_id ASC) AS "rank"
			FROM per
			ORDER BY per.cur_amount DESC, per.paid_count DESC, per.user_id ASC
			LIMIT ${take}::int OFFSET ${skip}::int
		)
		SELECT 'row' AS kind, pg."rank"::int AS "rank",
		       u.id::text AS "landlordId", u.name AS "landlordName", u.email AS "landlordEmail",
		       pg.paid_count AS "paidCount", pg.cur_amount AS "currentAmount", pg.prev_amount AS "previousAmount",
		       to_char(pg.last_paid_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "lastPaidAt",
		       plan.id::text AS "planId", plan.name AS "planName",
		       NULL::int AS "groupCount"
		FROM page pg
		JOIN users u ON u.id = pg.user_id
		CROSS JOIN bounds b
		LEFT JOIN LATERAL (
			SELECT pl.id, pl.name FROM subscriptions s
			JOIN orders so ON so.id = s.order_id
			JOIN plans pl ON pl.id = so.plan_id
			WHERE s.user_id = pg.user_id AND tstzrange(s.starts_at, s.ends_at) @> b.as_of
			LIMIT 1
		) plan ON true
		UNION ALL
		SELECT 'total' AS kind, NULL::int AS "rank",
		       NULL::text AS "landlordId", NULL::text AS "landlordName", NULL::text AS "landlordEmail",
		       coalesce(sum(per.paid_count), 0)::int AS "paidCount", coalesce(sum(per.cur_amount), 0)::bigint AS "currentAmount",
		       NULL::bigint AS "previousAmount", NULL::text AS "lastPaidAt",
		       NULL::text AS "planId", NULL::text AS "planName",
		       count(*)::int AS "groupCount"
		FROM per
		ORDER BY "rank" ASC NULLS LAST`;
}

/** Mới nhất trước; `id` (uuidv7) phá thế hòa nên thứ tự luôn xác định. */
const NEWEST_FIRST = [
	{ createdAt: 'desc' },
	{ id: 'desc' },
] satisfies Prisma.OrderOrderByWithRelationInput[];

/** Đơn mới: bốn trường bản chốt (`planName`, `price`, `maxListings`, `durationDays`) không bao giờ đổi về sau. */
export interface NewOrder {
	readonly code: string;
	readonly userId: string;
	readonly planId: string;
	readonly planName: string;
	readonly price: number;
	readonly maxListings: number;
	readonly durationDays: number;
}

/** Dòng đơn đã khóa bằng `FOR UPDATE`: đủ để kiểm chủ sở hữu, trạng thái và dựng kỳ gói. */
export interface LockedOrder {
	readonly id: string;
	readonly userId: string;
	readonly planId: string;
	readonly durationDays: number;
	readonly status: string;
}

/** Nơi duy nhất của module đơn chạm bảng `orders` (spec 0004, spec 0005). */
@Injectable()
export class OrdersRepository {
	constructor(private readonly prisma: PrismaService) {}

	/**
	 * Chèn đơn `pending`. Trùng `code` thì ném `OrderCodeTakenError` (Prisma `P2002`) để Service sinh mã khác và
	 * thử lại bằng một giao dịch mới. Chỉ mục duy nhất một phần `orders_user_pending_unique` cũng ra `P2002`, nhưng
	 * chỉ xảy ra khi người gọi bỏ sót khóa dòng `users` và hủy đơn chờ cũ; khi đó các lần thử lại cũng thất bại và
	 * Service báo lỗi hệ thống, không im lặng.
	 */
	async create(
		input: NewOrder,
		tx: Prisma.TransactionClient,
	): Promise<string> {
		try {
			const { id } = await tx.order.create({
				data: { ...input },
				select: { id: true },
			});
			return id;
		} catch (error: unknown) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === 'P2002'
			) {
				throw new OrderCodeTakenError({ cause: error });
			}
			throw error;
		}
	}

	/** Hủy đơn `pending` của chủ trọ (nếu có) vì họ vừa tạo đơn mới; `cancelled_at` là `now`. */
	async cancelPendingOfUser(
		userId: string,
		now: Date,
		tx: Prisma.TransactionClient,
	): Promise<void> {
		await tx.order.updateMany({
			where: { userId, status: 'pending' },
			data: { status: 'cancelled', cancelledAt: now },
		});
	}

	/**
	 * Khóa dòng đơn bằng `SELECT ... FOR UPDATE` và trả các cột cần để quyết định, hoặc `null` khi không có đơn.
	 * Thanh toán và hủy cùng khóa dòng này nên tuần tự với nhau và với việc tạo đơn mới của cùng chủ trọ.
	 */
	async lockById(
		id: string,
		tx: Prisma.TransactionClient,
	): Promise<LockedOrder | null> {
		const rows = await tx.$queryRaw<LockedOrder[]>`
      SELECT id, user_id AS "userId", plan_id AS "planId",
             duration_days AS "durationDays", status
      FROM orders
      WHERE id = ${id}::uuid
      FOR UPDATE`;
		return rows[0] ?? null;
	}

	/** `pending` sang `paid`, `paid_at` là `now`. Trả `false` khi đơn không còn `pending`. */
	async markPaid(
		id: string,
		now: Date,
		tx: Prisma.TransactionClient,
	): Promise<boolean> {
		return this.transition(id, 'paid', { paidAt: now }, tx);
	}

	/** `pending` sang `cancelled`, `cancelled_at` là `now`. Trả `false` khi đơn không còn `pending`. */
	async markCancelled(
		id: string,
		now: Date,
		tx: Prisma.TransactionClient,
	): Promise<boolean> {
		return this.transition(id, 'cancelled', { cancelledAt: now }, tx);
	}

	private async transition(
		id: string,
		to: OrderStatus,
		stamp: { paidAt: Date } | { cancelledAt: Date },
		tx: Prisma.TransactionClient,
	): Promise<boolean> {
		const result = await tx.order.updateMany({
			where: { id, status: 'pending' },
			data: { status: to, ...stamp },
		});
		return result.count === 1;
	}

	/** Một đơn kèm kỳ gói, hoặc `null`. Đọc bằng kết nối thường, sau khi giao dịch ghi đã xong. */
	findById(id: string): Promise<OrderWithPeriod | null> {
		return this.prisma.order.findUnique({
			where: { id },
			include: periodInclude,
		});
	}

	/** Một trang đơn của chủ trọ, mới nhất trước, lọc `status` nếu có; kèm tổng số cùng điều kiện. */
	async findOwnPage(
		userId: string,
		status: OrderStatus | undefined,
		skip: number,
		take: number,
	): Promise<{ rows: OrderWithPeriod[]; total: number }> {
		const where: Prisma.OrderWhereInput = {
			userId,
			...(status === undefined ? {} : { status }),
		};
		const [rows, total] = await Promise.all([
			this.prisma.order.findMany({
				where,
				include: periodInclude,
				orderBy: NEWEST_FIRST,
				skip,
				take,
			}),
			this.prisma.order.count({ where }),
		]);
		return { rows, total };
	}

	/**
	 * Một trang đơn của MỌI chủ trọ cho admin (spec 0010 AC-1 đến AC-5), mới nhất trước. Ba truy vấn cùng `where` chạy
	 * song song: các dòng, `total`, và `summary` (số đơn `paid` cùng tổng `price` của đúng tập lọc). `summary` thêm
	 * `status = 'paid'` bằng `AND` chứ không ghi đè `status`, nên lọc `status=pending` cho `summary` bằng 0.
	 */
	async findAdminPage(
		filter: AdminOrderFilter,
		skip: number,
		take: number,
	): Promise<{
		rows: AdminOrderRow[];
		total: number;
		summary: OrderSummary;
	}> {
		const where = adminWhere(filter);
		const [rows, total, paid] = await Promise.all([
			this.prisma.order.findMany({
				where,
				select: adminSelect,
				orderBy: NEWEST_FIRST,
				skip,
				take,
			}),
			this.prisma.order.count({ where }),
			this.prisma.order.aggregate({
				where: { AND: [where, { status: 'paid' }] },
				_count: { _all: true },
				_sum: { price: true },
			}),
		]);
		return {
			rows,
			total,
			summary: {
				paidCount: paid._count._all,
				paidAmount: paid._sum.price ?? 0,
			},
		};
	}

	/**
	 * Thống kê doanh thu của các đơn `paid` có `paid_at` trong khoảng (spec 0010 AC-6 đến AC-8), từ MỘT câu SQL (xem
	 * `revenueQuery`). Trả các dòng chưa sắp xếp; Service sắp xếp và cộng tổng. `paidAmount` đổi từ `bigint` sang
	 * `number` bằng `Number()` (an toàn: tổng đồng của một demo xa dưới 2^53).
	 */
	async findRevenue(
		range: RevenueRange,
		groupBy: RevenueGroupBy,
	): Promise<RevenueRows> {
		const raw = await this.prisma.$queryRaw<RevenueRawRow[]>(
			revenueQuery(range, groupBy),
		);
		const byPlan: RevenueByPlan[] = [];
		const series: RevenuePeriod[] = [];
		for (const row of raw) {
			const paidAmount = Number(row.paidAmount);
			if (row.kind === 'plan') {
				byPlan.push({
					planId: row.key,
					planName: row.label ?? '',
					paidCount: row.paidCount,
					paidAmount,
				});
			} else {
				series.push({
					period: row.key,
					paidCount: row.paidCount,
					paidAmount,
				});
			}
		}
		return { byPlan, series };
	}

	/**
	 * Bốn con số của `GET /orders/statistics` cùng số của kỳ trước (spec 0022 AC-3, AC-4), từ MỘT câu SQL (xem
	 * `statisticsQuery`). Câu không có `GROUP BY` nên luôn có đúng một dòng; không có thì lỗi, không đoán là 0. Tiền đổi từ
	 * `bigint` sang `number` bằng `Number()` (an toàn: tổng đồng của một demo xa dưới 2^53). Chỉ đọc: không ghi, không khóa dòng.
	 */
	async findStatistics(
		bounds: OrderStatisticsBounds,
	): Promise<OrderStatisticsRow> {
		const rows = await this.prisma.$queryRaw<StatisticsRawRow[]>(
			statisticsQuery(bounds),
		);
		const row = rows[0];
		if (row === undefined) {
			throw new Error('Câu thống kê đơn không trả dòng nào.');
		}
		return {
			revenue: {
				value: Number(row.revenueCurrent),
				previous: Number(row.revenuePrevious),
			},
			paidOrders: { value: row.paidCurrent, previous: row.paidPrevious },
			pendingOrders: {
				value: row.pendingCurrent,
				previous: row.pendingPrevious,
			},
			cancelledOrders: {
				value: row.cancelledCurrent,
				previous: row.cancelledPrevious,
			},
		};
	}

	/**
	 * Một trang của bảng xếp hạng doanh thu theo chủ trọ cùng `total` và `summary` của cả bảng (spec 0022 AC-7 đến AC-9,
	 * AC-11), từ MỘT câu SQL (xem `landlordRevenueQuery`). Tách dòng chủ trọ khỏi dòng tổng bằng `kind`; dòng tổng luôn
	 * có đúng một dòng, kể cả khi không có chủ trọ nào (khi đó mọi số là 0), nên thiếu nó là lỗi, không đoán là 0. Tiền đổi
	 * từ `bigint` sang `number` bằng `Number()` (an toàn: tổng đồng của một demo xa dưới 2^53). `now` chỉ dùng để chọn kỳ gói
	 * đang chạy. Chỉ đọc: không ghi, không khóa dòng.
	 */
	async findRevenueByLandlord(
		bounds: OrderStatisticsBounds,
		now: Date,
		skip: number,
		take: number,
	): Promise<LandlordRevenueData> {
		const raw = await this.prisma.$queryRaw<LandlordRevenueRawRow[]>(
			landlordRevenueQuery(bounds, now, skip, take),
		);
		const rows: LandlordRevenueRow[] = [];
		let totalRow: LandlordRevenueRawRow | undefined;
		for (const row of raw) {
			if (row.kind === 'total') {
				totalRow = row;
				continue;
			}
			if (
				row.landlordId === null ||
				row.landlordEmail === null ||
				row.lastPaidAt === null
			) {
				throw new Error('Dòng xếp hạng chủ trọ thiếu cột bắt buộc.');
			}
			rows.push({
				landlord: {
					id: row.landlordId,
					name: row.landlordName,
					email: row.landlordEmail,
				},
				paidCount: row.paidCount,
				revenue: {
					value: Number(row.currentAmount),
					previous: Number(row.previousAmount ?? 0),
				},
				lastPaidAt: new Date(row.lastPaidAt),
				currentPlan:
					row.planId === null || row.planName === null
						? null
						: { id: row.planId, name: row.planName },
			});
		}
		if (totalRow === undefined) {
			throw new Error('Câu xếp hạng doanh thu không trả dòng tổng.');
		}
		return {
			rows,
			total: totalRow.groupCount ?? 0,
			summary: {
				paidCount: totalRow.paidCount,
				paidAmount: Number(totalRow.currentAmount),
			},
		};
	}
}
