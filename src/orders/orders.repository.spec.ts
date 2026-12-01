import type { PrismaService } from '../database/prisma.service';
import {
	landlordRevenueQuery,
	OrdersRepository,
	revenueQuery,
	statisticsQuery,
} from './orders.repository';
import type { OrderStatisticsBounds } from './orders.repository';

describe('OrdersRepository.findAdminPage (spec 0010 AC-1 đến AC-5)', () => {
	interface FindManyArgs {
		where: Record<string, unknown>;
		select: Record<string, unknown>;
		orderBy: unknown;
		skip: number;
		take: number;
	}

	function build(
		options: {
			rows?: unknown[];
			total?: number;
			aggregate?: {
				_count: { _all: number };
				_sum: { price: number | null };
			};
		} = {},
	) {
		const findMany = jest.fn(() => Promise.resolve(options.rows ?? []));
		const count = jest.fn(() => Promise.resolve(options.total ?? 0));
		const aggregate = jest.fn(() =>
			Promise.resolve(
				options.aggregate ?? {
					_count: { _all: 0 },
					_sum: { price: null },
				},
			),
		);
		const repository = new OrdersRepository({
			order: { findMany, count, aggregate },
		} as unknown as PrismaService);
		return { repository, findMany, count, aggregate };
	}

	function firstFindManyArgs(findMany: jest.Mock): FindManyArgs {
		return (
			findMany.mock.calls as unknown as unknown[][]
		)[0][0] as FindManyArgs;
	}

	function firstAggregateArgs(aggregate: jest.Mock): {
		where: { AND: unknown[] };
		_count: unknown;
		_sum: unknown;
	} {
		return (aggregate.mock.calls as unknown as unknown[][])[0][0] as {
			where: { AND: unknown[] };
			_count: unknown;
			_sum: unknown;
		};
	}

	it('không lọc gì: where rỗng (mọi chủ trọ, mọi trạng thái), mới nhất trước với khóa phụ id giảm dần', async () => {
		const { repository, findMany, count } = build();
		await repository.findAdminPage({}, 40, 20);
		const args = firstFindManyArgs(findMany);
		expect(args.where).toEqual({});
		expect(args.orderBy).toEqual([{ createdAt: 'desc' }, { id: 'desc' }]);
		expect(args.skip).toBe(40);
		expect(args.take).toBe(20);
		// `total` đếm bằng cùng điều kiện, không có skip hay take.
		expect(count).toHaveBeenCalledWith({ where: {} });
	});

	it('select liệt kê đúng mười một cột của đơn, kỳ gói và ba cột của chủ trọ, không có userId hay cột nào khác của users', async () => {
		const { repository, findMany } = build();
		await repository.findAdminPage({}, 0, 20);
		const { select } = firstFindManyArgs(findMany);
		expect(Object.keys(select).sort()).toEqual([
			'cancelledAt',
			'code',
			'createdAt',
			'durationDays',
			'id',
			'maxListings',
			'paidAt',
			'planId',
			'planName',
			'price',
			'status',
			'subscription',
			'user',
		]);
		expect(select.user).toEqual({
			select: { id: true, name: true, email: true },
		});
		expect(select.subscription).toEqual({
			select: { startsAt: true, endsAt: true },
		});
		expect(select).not.toHaveProperty('userId');
		expect(select).not.toHaveProperty('updatedAt');
	});

	it.each([
		['chỉ trạng thái', { status: 'paid' as const }, { status: 'paid' }],
		[
			'chỉ chủ trọ (khớp orders.user_id)',
			{ landlordId: 'u1' },
			{ userId: 'u1' },
		],
		['chỉ gói', { planId: 'p1' }, { planId: 'p1' }],
		[
			'cả ba cùng lúc',
			{ status: 'cancelled' as const, landlordId: 'u1', planId: 'p1' },
			{ status: 'cancelled', userId: 'u1', planId: 'p1' },
		],
	])(
		'bộ lọc %s nằm trong where của cả ba truy vấn',
		async (_label, filter, expected) => {
			const { repository, findMany, count, aggregate } = build();
			await repository.findAdminPage(filter, 0, 20);
			expect(firstFindManyArgs(findMany).where).toEqual(expected);
			expect(count).toHaveBeenCalledWith({ where: expected });
			expect(firstAggregateArgs(aggregate).where.AND[0]).toEqual(
				expected,
			);
		},
	);

	it('khoảng ngày tạo: cận dưới gồm (gte), cận trên không gồm (lt), cả hai trên cột createdAt', async () => {
		const { repository, findMany } = build();
		const createdFrom = new Date('2026-09-30T17:00:00.000Z');
		const createdBefore = new Date('2026-10-31T17:00:00.000Z');
		await repository.findAdminPage({ createdFrom, createdBefore }, 0, 20);
		expect(firstFindManyArgs(findMany).where).toEqual({
			createdAt: { gte: createdFrom, lt: createdBefore },
		});
	});

	it('chỉ một đầu của khoảng ngày thì chỉ có một vế', async () => {
		const only = new Date('2026-10-31T17:00:00.000Z');
		const first = build();
		await first.repository.findAdminPage({ createdFrom: only }, 0, 20);
		expect(firstFindManyArgs(first.findMany).where).toEqual({
			createdAt: { gte: only },
		});
		const second = build();
		await second.repository.findAdminPage({ createdBefore: only }, 0, 20);
		expect(firstFindManyArgs(second.findMany).where).toEqual({
			createdAt: { lt: only },
		});
	});

	it('summary thêm status = paid bằng AND, không ghi đè bộ lọc status (lọc pending vẫn cho summary bằng 0)', async () => {
		const { repository, aggregate } = build();
		await repository.findAdminPage(
			{ status: 'pending', landlordId: 'u1' },
			0,
			20,
		);
		const args = firstAggregateArgs(aggregate);
		expect(args.where).toEqual({
			AND: [{ status: 'pending', userId: 'u1' }, { status: 'paid' }],
		});
		expect(args._count).toEqual({ _all: true });
		expect(args._sum).toEqual({ price: true });
	});

	it('summary không phụ thuộc trang: aggregate không có skip hay take', async () => {
		const { repository, aggregate } = build();
		await repository.findAdminPage({}, 100, 5);
		const args = firstAggregateArgs(aggregate) as unknown as Record<
			string,
			unknown
		>;
		expect(args).not.toHaveProperty('skip');
		expect(args).not.toHaveProperty('take');
	});

	it('trả đúng hàng, total và summary từ ba truy vấn', async () => {
		const rows = [{ id: 'o1' }];
		const { repository } = build({
			rows,
			total: 57,
			aggregate: { _count: { _all: 30 }, _sum: { price: 5_970_000 } },
		});
		await expect(repository.findAdminPage({}, 0, 20)).resolves.toEqual({
			rows,
			total: 57,
			summary: { paidCount: 30, paidAmount: 5_970_000 },
		});
	});

	it('không có đơn paid: tổng là null thì paidAmount là 0', async () => {
		const { repository } = build({
			aggregate: { _count: { _all: 0 }, _sum: { price: null } },
		});
		const { summary } = await repository.findAdminPage({}, 0, 20);
		expect(summary).toEqual({ paidCount: 0, paidAmount: 0 });
	});

	it('giữ nguyên tổng vượt 2,1 tỷ (không ép về int32)', async () => {
		const { repository } = build({
			aggregate: { _count: { _all: 30 }, _sum: { price: 3_000_000_000 } },
		});
		const { summary } = await repository.findAdminPage({}, 0, 20);
		expect(summary.paidAmount).toBe(3_000_000_000);
	});
});

describe('revenueQuery (spec 0010 AC-6 đến AC-8)', () => {
	const FROM = new Date('2026-09-30T17:00:00.000Z');
	const BEFORE = new Date('2026-10-31T17:00:00.000Z');
	const flat = (text: string): string => text.replace(/\s+/g, ' ');

	it('không có khoảng: không có điều kiện paid_at, chỉ hai tham số là múi giờ và mẫu gom', () => {
		const query = revenueQuery({}, 'month');
		expect(flat(query.text)).not.toContain('o.paid_at >=');
		expect(flat(query.text)).not.toContain('o.paid_at <');
		expect(query.values).toEqual(['Asia/Ho_Chi_Minh', 'YYYY-MM']);
	});

	it('gom theo ngày dùng mẫu YYYY-MM-DD', () => {
		expect(revenueQuery({}, 'day').values).toEqual([
			'Asia/Ho_Chi_Minh',
			'YYYY-MM-DD',
		]);
	});

	it('có khoảng: hai cận đi vào dưới dạng chuỗi ISO có Z, sau múi giờ và mẫu', () => {
		const query = revenueQuery({ from: FROM, before: BEFORE }, 'day');
		expect(query.values).toEqual([
			'Asia/Ho_Chi_Minh',
			'YYYY-MM-DD',
			'2026-09-30T17:00:00.000Z',
			'2026-10-31T17:00:00.000Z',
		]);
		expect(query.values.every((value) => typeof value === 'string')).toBe(
			true,
		);
		expect(flat(query.text)).toContain('o.paid_at >= $3::timestamptz');
		// Cận trên so chặt: ngày kế bắt đầu đúng 00:00 giờ Việt Nam thì không vào.
		expect(flat(query.text)).toContain('o.paid_at < $4::timestamptz');
		expect(flat(query.text)).not.toContain('o.paid_at <=');
	});

	it('chỉ from hoặc chỉ before thì chỉ một vế', () => {
		const onlyFrom = revenueQuery({ from: FROM }, 'month');
		expect(flat(onlyFrom.text)).toContain('o.paid_at >= $3::timestamptz');
		expect(flat(onlyFrom.text)).not.toContain('o.paid_at <');
		const onlyBefore = revenueQuery({ before: BEFORE }, 'month');
		expect(flat(onlyBefore.text)).toContain('o.paid_at < $3::timestamptz');
		expect(flat(onlyBefore.text)).not.toContain('o.paid_at >=');
	});

	it('chỉ tính đơn paid, đổi sang giờ Việt Nam bằng AT TIME ZONE, mẫu gom là tham số chứ không nằm trong câu', () => {
		const text = flat(revenueQuery({}, 'month').text);
		expect(text).toContain("o.status = 'paid'");
		expect(text).toContain('o.paid_at AT TIME ZONE $1::text');
		expect(text).toContain('$2::text');
		expect(text).not.toContain('YYYY');
		expect(text).not.toContain('Asia/Ho_Chi_Minh');
	});

	it('một câu duy nhất có CTE paid và UNION ALL của hai phép gom (theo gói nối plans, theo period)', () => {
		const text = flat(revenueQuery({}, 'month').text);
		expect(text).toContain('WITH paid AS');
		expect(text).toContain('UNION ALL');
		expect(text).toContain('JOIN plans pl ON pl.id = p.plan_id');
		expect(text).toContain('GROUP BY p.plan_id, pl.name');
		expect(text).toContain('GROUP BY period');
	});

	it('cộng SUM(price)::bigint ở cả hai phép gom và không bao giờ ép về int4', () => {
		const text = flat(revenueQuery({}, 'month').text);
		expect(text).toContain('sum(p.price)::bigint');
		expect(text).toContain('sum(price)::bigint');
		expect(text).not.toMatch(/sum\([^)]*\)::(int|int4|integer)\b/i);
	});

	it('cộng price đã chốt trên đơn, không đọc giá hiện tại của gói', () => {
		const text = flat(revenueQuery({}, 'month').text);
		expect(text).not.toContain('pl.price');
		expect(text).toContain('o.price');
	});
});

describe('OrdersRepository.findRevenue (spec 0010 AC-6, AC-7)', () => {
	function build(rows: unknown[]) {
		const $queryRaw = jest.fn(() => Promise.resolve(rows));
		const repository = new OrdersRepository({
			$queryRaw,
		} as unknown as PrismaService);
		return { repository, $queryRaw };
	}

	it('chạy đúng một câu SQL thô cho cả hai phép gom', async () => {
		const { repository, $queryRaw } = build([]);
		await repository.findRevenue({}, 'month');
		expect($queryRaw).toHaveBeenCalledTimes(1);
	});

	it('tách dòng theo loại, đổi bigint sang number, giữ tổng vượt 2,1 tỷ', async () => {
		const { repository } = build([
			{
				kind: 'plan',
				key: 'p1',
				label: 'Nâng cao',
				paidCount: 20,
				paidAmount: 3_980_000n,
			},
			{
				kind: 'plan',
				key: 'p2',
				label: 'Gói lớn',
				paidCount: 30,
				paidAmount: 3_000_000_000n,
			},
			{
				kind: 'period',
				key: '2026-10',
				label: null,
				paidCount: 50,
				paidAmount: 3_003_980_000n,
			},
		]);
		const { byPlan, series } = await repository.findRevenue({}, 'month');
		expect(byPlan).toEqual([
			{
				planId: 'p1',
				planName: 'Nâng cao',
				paidCount: 20,
				paidAmount: 3_980_000,
			},
			{
				planId: 'p2',
				planName: 'Gói lớn',
				paidCount: 30,
				paidAmount: 3_000_000_000,
			},
		]);
		expect(series).toEqual([
			{ period: '2026-10', paidCount: 50, paidAmount: 3_003_980_000 },
		]);
		expect(typeof byPlan[1].paidAmount).toBe('number');
		expect(typeof series[0].paidAmount).toBe('number');
	});

	it('nhận cả paidAmount đã là number', async () => {
		const { repository } = build([
			{
				kind: 'period',
				key: '2026-10-03',
				label: null,
				paidCount: 2,
				paidAmount: 398_000,
			},
		]);
		const { series } = await repository.findRevenue({}, 'day');
		expect(series).toEqual([
			{ period: '2026-10-03', paidCount: 2, paidAmount: 398_000 },
		]);
	});

	it('không có dòng nào: hai mảng rỗng', async () => {
		const { repository } = build([]);
		await expect(repository.findRevenue({}, 'day')).resolves.toEqual({
			byPlan: [],
			series: [],
		});
	});
});

const STATISTICS_BOUNDS: OrderStatisticsBounds = {
	previousStart: '2026-10-02T17:00:00.000Z',
	currentStart: '2026-11-01T17:00:00.000Z',
	end: '2026-12-01T17:00:00.000Z',
};

describe('statisticsQuery (spec 0022 AC-3 đến AC-5, AC-16)', () => {
	const flat = (text: string): string => text.replace(/\s+/g, ' ');

	it('ba cận đi vào dưới dạng chuỗi ISO có Z, đúng thứ tự, mỗi cận một tham số', () => {
		const query = statisticsQuery(STATISTICS_BOUNDS);
		expect(query.values).toEqual([
			'2026-10-02T17:00:00.000Z',
			'2026-11-01T17:00:00.000Z',
			'2026-12-01T17:00:00.000Z',
		]);
		expect(query.values.every((value) => typeof value === 'string')).toBe(
			true,
		);
		const text = flat(query.text);
		expect(text).toContain('$1::timestamptz AS previous_start');
		expect(text).toContain('$2::timestamptz AS current_start');
		expect(text).toContain('$3::timestamptz AS stop');
		expect(text).not.toContain('$4');
	});

	it('một câu duy nhất, không GROUP BY (luôn ra đúng một dòng), chỉ đọc bảng orders', () => {
		const text = flat(statisticsQuery(STATISTICS_BOUNDS).text);
		expect(text).not.toContain('GROUP BY');
		expect(text).not.toContain('UNION');
		expect(text).toContain('FROM orders o CROSS JOIN bounds b');
		expect(text).not.toMatch(/\b(JOIN (users|plans|subscriptions))\b/i);
		expect(text).not.toMatch(/\b(INSERT|UPDATE|DELETE|FOR UPDATE)\b/);
	});

	it('có đúng tám phép theo điều kiện: bốn cho kỳ này và bốn cho kỳ trước', () => {
		const text = flat(statisticsQuery(STATISTICS_BOUNDS).text);
		expect(text.match(/FILTER \(WHERE/g)).toHaveLength(8);
		for (const alias of [
			'revenueCurrent',
			'revenuePrevious',
			'paidCurrent',
			'paidPrevious',
			'pendingCurrent',
			'pendingPrevious',
			'cancelledCurrent',
			'cancelledPrevious',
		]) {
			expect(text).toContain(`AS "${alias}"`);
		}
	});

	it('đơn paid tính theo paid_at, đơn pending và cancelled tính theo created_at, không chéo nhau', () => {
		const text = flat(statisticsQuery(STATISTICS_BOUNDS).text);
		const filters = text
			.split('FILTER (WHERE ')
			.slice(1)
			.map((part) => part.slice(0, part.indexOf(')')));
		expect(filters).toHaveLength(8);
		for (const condition of filters) {
			if (condition.includes("o.status = 'paid'")) {
				expect(condition).toContain('o.paid_at');
				expect(condition).not.toContain('o.created_at');
			} else {
				expect(condition).toMatch(/o\.status = '(pending|cancelled)'/);
				expect(condition).toContain('o.created_at');
				expect(condition).not.toContain('o.paid_at');
			}
		}
		expect(
			filters.filter((c) => c.includes("o.status = 'paid'")),
		).toHaveLength(4);
		expect(
			filters.filter((c) => c.includes("o.status = 'pending'")),
		).toHaveLength(2);
		expect(
			filters.filter((c) => c.includes("o.status = 'cancelled'")),
		).toHaveLength(2);
	});

	it('kỳ này là [current_start, stop) và kỳ trước là [previous_start, current_start): cận dưới gồm, cận trên so chặt', () => {
		const text = flat(statisticsQuery(STATISTICS_BOUNDS).text);
		expect(text).toContain(
			'o.paid_at >= b.current_start AND o.paid_at < b.stop',
		);
		expect(text).toContain(
			'o.paid_at >= b.previous_start AND o.paid_at < b.current_start',
		);
		expect(text).toContain(
			'o.created_at >= b.current_start AND o.created_at < b.stop',
		);
		expect(text).toContain(
			'o.created_at >= b.previous_start AND o.created_at < b.current_start',
		);
		expect(text).not.toMatch(/<= b\./);
		expect(text).not.toContain('AT TIME ZONE');
	});

	it('WHERE chỉ giữ dòng có thể vào một trong tám phép, trong cửa sổ hai kỳ', () => {
		const text = flat(statisticsQuery(STATISTICS_BOUNDS).text);
		const where = text.slice(text.indexOf('WHERE (o.status'));
		expect(where).toContain(
			"(o.status = 'paid' AND o.paid_at >= b.previous_start AND o.paid_at < b.stop)",
		);
		expect(where).toContain(
			"(o.status IN ('pending', 'cancelled') AND o.created_at >= b.previous_start AND o.created_at < b.stop)",
		);
	});

	it('cộng price đã chốt trên đơn bằng sum(...)::bigint và không bao giờ ép về int4', () => {
		const text = flat(statisticsQuery(STATISTICS_BOUNDS).text);
		expect(text).toContain('coalesce(sum(o.price) FILTER');
		// Mỗi phép cộng là `coalesce(sum(...) FILTER (...), 0)::<kiểu> AS "<tên>"`; mọi kiểu phải là bigint.
		const sums = [
			...text.matchAll(
				/coalesce\(sum\([^)]*\) FILTER \(WHERE [^)]*\), 0\)::(\w+) AS "(\w+)"/g,
			),
		];
		expect(sums.map((match) => match[2])).toEqual([
			'revenueCurrent',
			'revenuePrevious',
		]);
		expect(sums.map((match) => match[1])).toEqual(['bigint', 'bigint']);
		// Chỉ phép đếm được phép là int; không có phép cộng nào nằm ngoài hai phép trên.
		expect(text.match(/sum\(/g)).toHaveLength(2);
		expect(text).not.toMatch(/::(int4|integer)\b/i);
		expect(text).not.toContain('pl.price');
	});
});

describe('OrdersRepository.findStatistics (spec 0022 AC-3, AC-4, AC-6)', () => {
	function build(rows: unknown[]) {
		const $queryRaw = jest.fn(() => Promise.resolve(rows));
		const repository = new OrdersRepository({
			$queryRaw,
		} as unknown as PrismaService);
		return { repository, $queryRaw };
	}

	const RAW = {
		revenueCurrent: 5_970_000n,
		revenuePrevious: 4_975_000n,
		paidCurrent: 30,
		paidPrevious: 25,
		pendingCurrent: 4,
		pendingPrevious: 0,
		cancelledCurrent: 6,
		cancelledPrevious: 8,
	};

	it('chạy đúng một câu SQL thô', async () => {
		const { repository, $queryRaw } = build([RAW]);
		await repository.findStatistics(STATISTICS_BOUNDS);
		expect($queryRaw).toHaveBeenCalledTimes(1);
	});

	it('ghép tám số thành bốn cặp value và previous, đổi bigint sang number', async () => {
		const { repository } = build([RAW]);
		const row = await repository.findStatistics(STATISTICS_BOUNDS);
		expect(row).toEqual({
			revenue: { value: 5_970_000, previous: 4_975_000 },
			paidOrders: { value: 30, previous: 25 },
			pendingOrders: { value: 4, previous: 0 },
			cancelledOrders: { value: 6, previous: 8 },
		});
		expect(typeof row.revenue.value).toBe('number');
		expect(typeof row.revenue.previous).toBe('number');
	});

	it('giữ tổng vượt 2,1 tỷ đồng ở cả hai kỳ', async () => {
		const { repository } = build([
			{
				...RAW,
				revenueCurrent: 3_000_000_000n,
				revenuePrevious: 2_147_483_648n,
			},
		]);
		const { revenue } = await repository.findStatistics(STATISTICS_BOUNDS);
		expect(revenue).toEqual({
			value: 3_000_000_000,
			previous: 2_147_483_648,
		});
	});

	it('nhận cả số đã là number', async () => {
		const { repository } = build([
			{ ...RAW, revenueCurrent: 100_000, revenuePrevious: 0 },
		]);
		const { revenue } = await repository.findStatistics(STATISTICS_BOUNDS);
		expect(revenue).toEqual({ value: 100_000, previous: 0 });
	});

	it('truyền đúng ba cận vào câu SQL', async () => {
		const { repository, $queryRaw } = build([RAW]);
		await repository.findStatistics(STATISTICS_BOUNDS);
		const calls = $queryRaw.mock.calls as unknown as [
			{ values: string[] },
		][];
		expect(calls[0][0].values).toEqual([
			'2026-10-02T17:00:00.000Z',
			'2026-11-01T17:00:00.000Z',
			'2026-12-01T17:00:00.000Z',
		]);
	});

	it('kỳ trống: câu SQL vẫn trả một dòng toàn số 0, repository trả 0 chứ không lỗi', async () => {
		const { repository } = build([
			{
				revenueCurrent: 0n,
				revenuePrevious: 0n,
				paidCurrent: 0,
				paidPrevious: 0,
				pendingCurrent: 0,
				pendingPrevious: 0,
				cancelledCurrent: 0,
				cancelledPrevious: 0,
			},
		]);
		await expect(
			repository.findStatistics(STATISTICS_BOUNDS),
		).resolves.toEqual({
			revenue: { value: 0, previous: 0 },
			paidOrders: { value: 0, previous: 0 },
			pendingOrders: { value: 0, previous: 0 },
			cancelledOrders: { value: 0, previous: 0 },
		});
	});

	it('không có dòng nào (không thể xảy ra với câu không GROUP BY) thì ném lỗi, không đoán là 0', async () => {
		const { repository } = build([]);
		await expect(
			repository.findStatistics(STATISTICS_BOUNDS),
		).rejects.toThrow('Câu thống kê đơn không trả dòng nào.');
	});
});

const NOW = new Date('2026-12-01T05:00:00.000Z');

describe('landlordRevenueQuery (spec 0022 AC-7 đến AC-9, AC-11, AC-16)', () => {
	const flat = (text: string): string => text.replace(/\s+/g, ' ');
	const text = (): string =>
		flat(landlordRevenueQuery(STATISTICS_BOUNDS, NOW, 40, 20).text);

	it('ba cận, now, take và skip đi vào là sáu tham số theo đúng thứ tự, bốn thời điểm là chuỗi ISO có Z', () => {
		const query = landlordRevenueQuery(STATISTICS_BOUNDS, NOW, 40, 20);
		expect(query.values).toEqual([
			'2026-10-02T17:00:00.000Z',
			'2026-11-01T17:00:00.000Z',
			'2026-12-01T17:00:00.000Z',
			'2026-12-01T05:00:00.000Z',
			20,
			40,
		]);
		expect(
			query.values
				.slice(0, 4)
				.every((value) => typeof value === 'string'),
		).toBe(true);
		const sql = flat(query.text);
		expect(sql).toContain('$1::timestamptz AS previous_start');
		expect(sql).toContain('$2::timestamptz AS current_start');
		expect(sql).toContain('$3::timestamptz AS stop');
		expect(sql).toContain('$4::timestamptz AS as_of');
		expect(sql).toContain('LIMIT $5::int OFFSET $6::int');
		expect(sql).not.toContain('$7');
	});

	it('một câu duy nhất, chỉ đọc: không INSERT, UPDATE, DELETE hay khóa dòng', () => {
		expect(text()).not.toMatch(/\b(INSERT|UPDATE|DELETE|FOR UPDATE)\b/);
	});

	it('CTE per gom đơn paid theo user_id trong cửa sổ hai kỳ, giữ nhóm có số đơn kỳ này lớn hơn 0 bằng HAVING', () => {
		const sql = text();
		expect(sql).toContain('GROUP BY o.user_id');
		expect(sql).toContain(
			"WHERE o.status = 'paid' AND o.paid_at >= b.previous_start AND o.paid_at < b.stop",
		);
		expect(sql).toContain(
			'HAVING count(*) FILTER (WHERE o.paid_at >= b.current_start AND o.paid_at < b.stop) > 0',
		);
		expect(sql).not.toContain('o.created_at');
	});

	it('số đơn và max(paid_at) chỉ của kỳ này, tổng tiền của hai kỳ bằng FILTER; kỳ này [current_start, stop) và kỳ trước [previous_start, current_start)', () => {
		const sql = text();
		const current = 'o.paid_at >= b.current_start AND o.paid_at < b.stop';
		const previous =
			'o.paid_at >= b.previous_start AND o.paid_at < b.current_start';
		expect(sql).toContain(
			`(count(*) FILTER (WHERE ${current}))::int AS paid_count`,
		);
		expect(sql).toContain(
			`coalesce(sum(o.price) FILTER (WHERE ${current}), 0)::bigint AS cur_amount`,
		);
		expect(sql).toContain(
			`coalesce(sum(o.price) FILTER (WHERE ${previous}), 0)::bigint AS prev_amount`,
		);
		expect(sql).toContain(
			`max(o.paid_at) FILTER (WHERE ${current}) AS last_paid_at`,
		);
		expect(sql).not.toMatch(/<= b\./);
		// Các cận và phép gom không đụng tới múi giờ; chỉ MỘT chỗ có AT TIME ZONE, là phép dựng chuỗi lastPaidAt ở truy vấn ngoài.
		const grouping = sql.slice(0, sql.indexOf('page AS ('));
		expect(grouping).not.toContain('AT TIME ZONE');
		expect(sql.match(/AT TIME ZONE/g)).toHaveLength(1);
	});

	it('lastPaidAt do chính câu SQL dựng thành chuỗi ISO UTC có Z (không phụ thuộc múi giờ phiên), dòng tổng để NULL::text', () => {
		const sql = text();
		expect(sql).toContain(
			`to_char(pg.last_paid_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "lastPaidAt"`,
		);
		expect(sql).toContain('NULL::text AS "lastPaidAt"');
		expect(sql).not.toContain('NULL::timestamptz');
		// Không trả cột thời điểm thô ra khỏi câu: cột thô đọc qua $queryRaw lệch đúng múi giờ phiên khi phiên không phải UTC.
		expect(sql).not.toMatch(/pg\.last_paid_at AS "lastPaidAt"/);
	});

	it('CTE page đánh rank bằng row_number() theo đúng ba khóa sắp rồi LIMIT và OFFSET', () => {
		const sql = text();
		const order =
			'per.cur_amount DESC, per.paid_count DESC, per.user_id ASC';
		expect(sql).toContain(
			`row_number() OVER (ORDER BY ${order}) AS "rank"`,
		);
		expect(sql).toContain(`FROM per ORDER BY ${order} LIMIT`);
	});

	it('truy vấn ngoài nối users không lọc gì (chủ trọ đã khóa hay xóa mềm vẫn có dòng) và chỉ lấy id, name, email', () => {
		const sql = text();
		expect(sql).toContain('JOIN users u ON u.id = pg.user_id');
		expect(sql).not.toContain('deleted_at');
		expect(sql).not.toMatch(/u\.status/);
		const outer = sql.slice(sql.indexOf("SELECT 'row' AS kind"));
		const userColumns = [...outer.matchAll(/\bu\.(\w+)/g)].map(
			(match) => match[1],
		);
		expect([...new Set(userColumns)].sort()).toEqual([
			'email',
			'id',
			'name',
		]);
		expect(outer).not.toMatch(/phone|password_hash|trial_ends_at/);
	});

	it('gói đang chạy là LEFT JOIN LATERAL với tstzrange(starts_at, ends_at) @> as_of và LIMIT 1, tên gói từ plans', () => {
		const sql = text();
		expect(sql).toContain('LEFT JOIN LATERAL (');
		expect(sql).toContain(
			'WHERE s.user_id = pg.user_id AND tstzrange(s.starts_at, s.ends_at) @> b.as_of LIMIT 1',
		);
		expect(sql).toContain('JOIN orders so ON so.id = s.order_id');
		expect(sql).toContain('JOIN plans pl ON pl.id = so.plan_id');
		expect(sql).toContain('plan.name AS "planName"');
		expect(sql).toContain(') plan ON true');
	});

	it('dòng tổng là UNION ALL của cả per: số nhóm, tổng đơn, tổng tiền; dòng chủ trọ có groupCount là NULL', () => {
		const sql = text();
		expect(sql.match(/UNION ALL/g)).toHaveLength(1);
		const total = sql.slice(sql.indexOf("SELECT 'total' AS kind"));
		expect(total).toContain('FROM per ORDER BY');
		expect(total).toContain('count(*)::int AS "groupCount"');
		expect(total).toContain(
			'coalesce(sum(per.paid_count), 0)::int AS "paidCount"',
		);
		expect(total).toContain(
			'coalesce(sum(per.cur_amount), 0)::bigint AS "currentAmount"',
		);
		expect(sql).toContain('NULL::int AS "groupCount"');
		expect(total).not.toContain('LIMIT');
	});

	it('UNION ALL không bảo đảm thứ tự nên ORDER BY "rank" ở cuối câu, dòng tổng có rank NULL đứng cuối', () => {
		const sql = text();
		expect(sql.endsWith('ORDER BY "rank" ASC NULLS LAST')).toBe(true);
		expect(sql).toContain('NULL::int AS "rank"');
	});

	it('mọi phép cộng tiền là sum(...)::bigint, không bao giờ ép về int4', () => {
		const sql = text();
		// Ba phép cộng tiền: kỳ này, kỳ trước (trên đơn) và tổng của dòng tổng; đều là bigint.
		expect(
			sql.match(/::bigint AS (cur_amount|prev_amount|"currentAmount")/g),
		).toHaveLength(3);
		expect(sql).not.toMatch(
			/sum\([^)]*price[^)]*\)[^,]*, 0\)::(int4|integer|int)\b/i,
		);
		expect(sql).not.toContain('pl.price');
	});
});

describe('OrdersRepository.findRevenueByLandlord (spec 0022 AC-7 đến AC-9, AC-11)', () => {
	function build(rows: unknown[]) {
		const $queryRaw = jest.fn(() => Promise.resolve(rows));
		const repository = new OrdersRepository({
			$queryRaw,
		} as unknown as PrismaService);
		return { repository, $queryRaw };
	}

	const PAID_AT = new Date('2026-11-28T03:00:00.000Z');

	const ROW = {
		kind: 'row',
		rank: 1,
		landlordId: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
		landlordName: 'Nguyễn Văn Nam',
		landlordEmail: 'nam@example.com',
		paidCount: 3,
		currentAmount: 597_000n,
		previousAmount: 398_000n,
		// Câu SQL trả chuỗi ISO UTC có Z (không phải Date); Repository đổi sang Date.
		lastPaidAt: PAID_AT.toISOString(),
		planId: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02',
		planName: 'Nâng cao',
		groupCount: null,
	};

	const TOTAL = {
		kind: 'total',
		rank: null,
		landlordId: null,
		landlordName: null,
		landlordEmail: null,
		paidCount: 30,
		currentAmount: 5_970_000n,
		previousAmount: null,
		lastPaidAt: null,
		planId: null,
		planName: null,
		groupCount: 12,
	};

	const run = (rows: unknown[], skip = 0, take = 20) =>
		build(rows).repository.findRevenueByLandlord(
			STATISTICS_BOUNDS,
			NOW,
			skip,
			take,
		);

	it('chạy đúng một câu SQL thô và truyền đúng bốn thời điểm, take, skip', async () => {
		const { repository, $queryRaw } = build([ROW, TOTAL]);
		await repository.findRevenueByLandlord(STATISTICS_BOUNDS, NOW, 40, 20);
		expect($queryRaw).toHaveBeenCalledTimes(1);
		const calls = $queryRaw.mock.calls as unknown as [
			{ values: unknown[] },
		][];
		expect(calls[0][0].values).toEqual([
			'2026-10-02T17:00:00.000Z',
			'2026-11-01T17:00:00.000Z',
			'2026-12-01T17:00:00.000Z',
			'2026-12-01T05:00:00.000Z',
			20,
			40,
		]);
	});

	it('tách dòng chủ trọ khỏi dòng tổng: rows chỉ có chủ trọ, total là số nhóm, summary là tổng đơn và tổng tiền', async () => {
		const result = await run([ROW, TOTAL]);
		expect(result.rows).toHaveLength(1);
		expect(result.total).toBe(12);
		expect(result.summary).toEqual({
			paidCount: 30,
			paidAmount: 5_970_000,
		});
	});

	it('đổi bigint sang number ở tiền của dòng và của tổng, và dựng landlord, revenue, currentPlan, lastPaidAt', async () => {
		const result = await run([ROW, TOTAL]);
		expect(result.rows[0]).toEqual({
			landlord: {
				id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
				name: 'Nguyễn Văn Nam',
				email: 'nam@example.com',
			},
			paidCount: 3,
			revenue: { value: 597_000, previous: 398_000 },
			lastPaidAt: PAID_AT,
			currentPlan: {
				id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02',
				name: 'Nâng cao',
			},
		});
		expect(typeof result.rows[0].revenue.value).toBe('number');
		expect(typeof result.summary.paidAmount).toBe('number');
	});

	it('giữ tổng vượt 2,1 tỷ đồng ở dòng, ở kỳ trước và ở summary', async () => {
		const result = await run([
			{
				...ROW,
				currentAmount: 3_000_000_000n,
				previousAmount: 2_147_483_648n,
			},
			{ ...TOTAL, currentAmount: 3_000_000_000n },
		]);
		expect(result.rows[0].revenue).toEqual({
			value: 3_000_000_000,
			previous: 2_147_483_648,
		});
		expect(result.summary.paidAmount).toBe(3_000_000_000);
	});

	it('nhận cả số đã là number', async () => {
		const result = await run([
			{ ...ROW, currentAmount: 100_000, previousAmount: 0 },
			{ ...TOTAL, currentAmount: 100_000 },
		]);
		expect(result.rows[0].revenue).toEqual({ value: 100_000, previous: 0 });
		expect(result.summary.paidAmount).toBe(100_000);
	});

	it('currentPlan là null khi cột gói NULL (đang dùng thử, hết kỳ hay kỳ nối tiếp chưa bắt đầu)', async () => {
		const result = await run([
			{ ...ROW, planId: null, planName: null },
			TOTAL,
		]);
		expect(result.rows[0].currentPlan).toBeNull();
	});

	it('name của chủ trọ có thể là null', async () => {
		const result = await run([{ ...ROW, landlordName: null }, TOTAL]);
		expect(result.rows[0].landlord.name).toBeNull();
	});

	it('lastPaidAt: chuỗi ISO UTC của câu SQL thành đúng Date, giữ nguyên mili giây', async () => {
		const result = await run([
			{ ...ROW, lastPaidAt: '2026-10-31T17:00:00.123Z' },
			{ ...ROW, landlordId: 'b', lastPaidAt: '2026-11-01T16:59:59.999Z' },
			TOTAL,
		]);
		expect(result.rows[0].lastPaidAt).toBeInstanceOf(Date);
		expect(result.rows[0].lastPaidAt.toISOString()).toBe(
			'2026-10-31T17:00:00.123Z',
		);
		expect(result.rows[1].lastPaidAt.getTime()).toBe(
			Date.parse('2026-11-01T16:59:59.999Z'),
		);
	});

	it('giữ nguyên thứ tự câu SQL trả về', async () => {
		const result = await run([
			{ ...ROW, rank: 1, landlordId: 'a' },
			{ ...ROW, rank: 2, landlordId: 'b' },
			{ ...ROW, rank: 3, landlordId: 'c' },
			TOTAL,
		]);
		expect(result.rows.map((row) => row.landlord.id)).toEqual([
			'a',
			'b',
			'c',
		]);
	});

	it('trang quá cuối: không có dòng chủ trọ nhưng total và summary vẫn đúng', async () => {
		const result = await run([TOTAL], 100, 20);
		expect(result.rows).toEqual([]);
		expect(result.total).toBe(12);
		expect(result.summary).toEqual({
			paidCount: 30,
			paidAmount: 5_970_000,
		});
	});

	it('kỳ trống: dòng tổng toàn 0, repository trả mảng rỗng, total 0 và summary 0 chứ không lỗi', async () => {
		const result = await run([
			{ ...TOTAL, paidCount: 0, currentAmount: 0n, groupCount: 0 },
		]);
		expect(result).toEqual({
			rows: [],
			total: 0,
			summary: { paidCount: 0, paidAmount: 0 },
		});
	});

	it('không có dòng tổng (không thể xảy ra với câu này) thì ném lỗi, không đoán là 0', async () => {
		await expect(run([ROW])).rejects.toThrow(
			'Câu xếp hạng doanh thu không trả dòng tổng.',
		);
		await expect(run([])).rejects.toThrow(
			'Câu xếp hạng doanh thu không trả dòng tổng.',
		);
	});

	it.each(['landlordId', 'landlordEmail', 'lastPaidAt'])(
		'dòng chủ trọ thiếu %s thì ném lỗi, không bỏ qua im lặng',
		async (column) => {
			await expect(
				run([{ ...ROW, [column]: null }, TOTAL]),
			).rejects.toThrow('Dòng xếp hạng chủ trọ thiếu cột bắt buộc.');
		},
	);
});
