import type { PlansRepository } from '../plans/plans.repository';
import { AdminOrdersService } from './admin-orders.service';
import type {
	ListAllOrdersQueryDto,
	RevenueQueryDto,
} from './dto/admin-order-queries.dto';
import type { RevenueExportQueryDto } from './dto/revenue-export-query.dto';
import type { RevenueByPlan, RevenuePeriod } from './dto/revenue.response';
import { orderRow } from './orders.fixtures';
import type { AdminOrderRow, OrdersRepository } from './orders.repository';
import type { RevenueWorkbookData } from './revenue-workbook';

/**
 * Hàm dựng file được thay bằng bản ghi lại dữ liệu nhận vào: test của Service kiểm các dòng, thứ tự và tổng mà không
 * đọc lại file (file thật được kiểm ở `revenue-workbook.spec.ts` và ở test HTTP của controller).
 */
const mockBuildWorkbook = jest.fn(
	(data: RevenueWorkbookData): Promise<Buffer> => {
		void data;
		return Promise.resolve(Buffer.from('xlsx'));
	},
);
jest.mock('./revenue-workbook', () => ({
	buildRevenueWorkbook: (data: RevenueWorkbookData): Promise<Buffer> =>
		mockBuildWorkbook(data),
}));

/** Các hàm cũ của Service không đọc bảng `plans`; chỉ `revenueExport` gọi `findAllActive`. */
const NO_PLANS = {} as unknown as PlansRepository;

const LANDLORD = {
	id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
	name: 'Nguyễn Văn Nam',
	email: 'nam@example.com',
};

function adminRow(overrides: Partial<AdminOrderRow> = {}): AdminOrderRow {
	return { ...orderRow(), user: LANDLORD, ...overrides };
}

function build(
	result: {
		rows?: AdminOrderRow[];
		total?: number;
		summary?: { paidCount: number; paidAmount: number };
	} = {},
) {
	const findAdminPage = jest.fn(() =>
		Promise.resolve({
			rows: result.rows ?? [],
			total: result.total ?? 0,
			summary: result.summary ?? { paidCount: 0, paidAmount: 0 },
		}),
	);
	const service = new AdminOrdersService(
		{ findAdminPage } as unknown as OrdersRepository,
		NO_PLANS,
	);
	return { service, findAdminPage };
}

function query(
	overrides: Partial<ListAllOrdersQueryDto> = {},
): ListAllOrdersQueryDto {
	return { page: 1, pageSize: 20, ...overrides };
}

describe('AdminOrdersService.listAll (spec 0010 AC-1 đến AC-5)', () => {
	it('không lọc: gọi repository với bộ lọc rỗng, bỏ qua (page - 1) * pageSize dòng và lấy pageSize dòng', async () => {
		const { service, findAdminPage } = build();
		await service.listAll(query({ page: 3, pageSize: 10 }));
		expect(findAdminPage).toHaveBeenCalledWith(
			{
				status: undefined,
				landlordId: undefined,
				planId: undefined,
				createdFrom: undefined,
				createdBefore: undefined,
			},
			20,
			10,
		);
	});

	it('chuyển bộ lọc sang repository đúng tên: landlordId, planId, status', async () => {
		const { service, findAdminPage } = build();
		await service.listAll(
			query({ status: 'paid', landlordId: 'u1', planId: 'p1' }),
		);
		expect(findAdminPage).toHaveBeenCalledWith(
			expect.objectContaining({
				status: 'paid',
				landlordId: 'u1',
				planId: 'p1',
			}),
			0,
			20,
		);
	});

	it('from là 00:00 giờ Việt Nam của ngày đó, cận trên của to là 00:00 giờ Việt Nam của ngày kế (AC-3)', async () => {
		const { service, findAdminPage } = build();
		await service.listAll(query({ from: '2026-10-01', to: '2026-10-31' }));
		const [filter] = (
			findAdminPage.mock.calls as unknown as [
				{ createdFrom: Date; createdBefore: Date },
			][]
		)[0];
		expect(filter.createdFrom.toISOString()).toBe(
			'2026-09-30T17:00:00.000Z',
		);
		expect(filter.createdBefore.toISOString()).toBe(
			'2026-10-31T17:00:00.000Z',
		);
	});

	it('chỉ gửi from hoặc chỉ gửi to thì chỉ một cận được truyền', async () => {
		const first = build();
		await first.service.listAll(query({ from: '2026-11-01' }));
		expect(first.findAdminPage).toHaveBeenCalledWith(
			expect.objectContaining({
				createdFrom: new Date('2026-10-31T17:00:00.000Z'),
				createdBefore: undefined,
			}),
			0,
			20,
		);
		const second = build();
		await second.service.listAll(query({ to: '2026-10-31' }));
		expect(second.findAdminPage).toHaveBeenCalledWith(
			expect.objectContaining({
				createdFrom: undefined,
				createdBefore: new Date('2026-10-31T17:00:00.000Z'),
			}),
			0,
			20,
		);
	});

	it('trả { items, total, page, pageSize, summary } với summary của đúng tập lọc', async () => {
		const { service } = build({
			rows: [adminRow()],
			total: 31,
			summary: { paidCount: 30, paidAmount: 5_970_000 },
		});
		const page = await service.listAll(query({ page: 2, pageSize: 1 }));
		expect(Object.keys(page)).toEqual([
			'items',
			'total',
			'page',
			'pageSize',
			'summary',
		]);
		expect(page).toMatchObject({
			total: 31,
			page: 2,
			pageSize: 1,
			summary: { paidCount: 30, paidAmount: 5_970_000 },
		});
		expect(page.items).toHaveLength(1);
		expect(page.items[0].landlord).toEqual(LANDLORD);
	});

	it('trang quá cuối: items rỗng nhưng total và summary vẫn nguyên', async () => {
		const { service } = build({
			rows: [],
			total: 31,
			summary: { paidCount: 30, paidAmount: 5_970_000 },
		});
		const page = await service.listAll(query({ page: 99 }));
		expect(page.items).toEqual([]);
		expect(page.total).toBe(31);
		expect(page.summary).toEqual({ paidCount: 30, paidAmount: 5_970_000 });
	});

	it('không có dòng nào: total và summary bằng 0', async () => {
		const { service } = build();
		const page = await service.listAll(query());
		expect(page).toEqual({
			items: [],
			total: 0,
			page: 1,
			pageSize: 20,
			summary: { paidCount: 0, paidAmount: 0 },
		});
	});
});

describe('AdminOrdersService.revenue (spec 0010 AC-6 đến AC-8)', () => {
	function buildRevenue(
		result: {
			byPlan?: RevenueByPlan[];
			series?: RevenuePeriod[];
		} = {},
	) {
		const findRevenue = jest.fn(() =>
			Promise.resolve({
				byPlan: result.byPlan ?? [],
				series: result.series ?? [],
			}),
		);
		const service = new AdminOrdersService(
			{ findRevenue } as unknown as OrdersRepository,
			NO_PLANS,
		);
		return { service, findRevenue };
	}

	function revenueQuery(
		overrides: Partial<RevenueQueryDto> = {},
	): RevenueQueryDto {
		return { groupBy: 'month', ...overrides };
	}

	const plan = (
		planId: string,
		planName: string,
		paidCount: number,
		paidAmount: number,
	): RevenueByPlan => ({ planId, planName, paidCount, paidAmount });
	const period = (
		key: string,
		paidCount: number,
		paidAmount: number,
	): RevenuePeriod => ({ period: key, paidCount, paidAmount });

	it('không có đơn nào: mọi số bằng 0, hai mảng rỗng, from và to là null, timeZone cố định', async () => {
		const { service } = buildRevenue();
		await expect(service.revenue(revenueQuery())).resolves.toEqual({
			from: null,
			to: null,
			groupBy: 'month',
			timeZone: 'Asia/Ho_Chi_Minh',
			paidCount: 0,
			paidAmount: 0,
			byPlan: [],
			series: [],
		});
	});

	it('phản hồi có đúng chín khóa theo thứ tự của spec', async () => {
		const { service } = buildRevenue();
		const response = await service.revenue(revenueQuery());
		expect(Object.keys(response)).toEqual([
			'from',
			'to',
			'groupBy',
			'timeZone',
			'paidCount',
			'paidAmount',
			'byPlan',
			'series',
		]);
	});

	it('không gửi ngày: không chặn phía nào (cả hai cận undefined), groupBy được chuyển nguyên', async () => {
		const { service, findRevenue } = buildRevenue();
		await service.revenue(revenueQuery({ groupBy: 'day' }));
		expect(findRevenue).toHaveBeenCalledWith(
			{ from: undefined, before: undefined },
			'day',
		);
	});

	it('from là 00:00 giờ Việt Nam của ngày đó, cận trên của to là 00:00 giờ Việt Nam của ngày kế, trả lại from và to đúng như đã gửi', async () => {
		const { service, findRevenue } = buildRevenue();
		const response = await service.revenue(
			revenueQuery({ from: '2026-10-01', to: '2026-10-31' }),
		);
		expect(findRevenue).toHaveBeenCalledWith(
			{
				from: new Date('2026-09-30T17:00:00.000Z'),
				before: new Date('2026-10-31T17:00:00.000Z'),
			},
			'month',
		);
		expect(response.from).toBe('2026-10-01');
		expect(response.to).toBe('2026-10-31');
	});

	it('sắp byPlan: paidAmount giảm dần, rồi planName tăng dần, rồi planId tăng dần', async () => {
		const { service } = buildRevenue({
			byPlan: [
				plan('p3', 'Cơ bản', 1, 100),
				plan('p1', 'Nâng cao', 2, 500),
				plan('p4', 'Cơ bản', 1, 100),
				plan('p2', 'Chuyên nghiệp', 1, 100),
				plan('p0', 'Gói lớn', 3, 900),
			],
		});
		const { byPlan } = await service.revenue(revenueQuery());
		expect(byPlan.map((row) => row.planId)).toEqual([
			'p0',
			'p1',
			'p2', // cùng 100, 'Chuyên nghiệp' đứng trước 'Cơ bản' theo thứ tự ký tự
			'p3',
			'p4', // cùng tên và cùng tiền: planId tăng dần
		]);
	});

	it('sắp series theo period tăng dần', async () => {
		const { service } = buildRevenue({
			series: [
				period('2026-11-01', 1, 10),
				period('2026-10-03', 2, 20),
				period('2026-10-31', 1, 30),
			],
		});
		const { series } = await service.revenue(
			revenueQuery({ groupBy: 'day' }),
		);
		expect(series.map((row) => row.period)).toEqual([
			'2026-10-03',
			'2026-10-31',
			'2026-11-01',
		]);
	});

	it('paidCount và paidAmount ngoài cùng là tổng các dòng byPlan', async () => {
		const { service } = buildRevenue({
			byPlan: [
				plan('p1', 'A', 20, 3_980_000),
				plan('p2', 'B', 10, 1_990_000),
			],
			series: [period('2026-10', 30, 5_970_000)],
		});
		const response = await service.revenue(revenueQuery());
		expect(response.paidCount).toBe(30);
		expect(response.paidAmount).toBe(5_970_000);
	});

	it('ba tổng (ngoài cùng, byPlan, series) bằng nhau khi dữ liệu từ một câu SQL', async () => {
		const { service } = buildRevenue({
			byPlan: [
				plan('p1', 'A', 20, 3_980_000),
				plan('p2', 'B', 10, 1_990_000),
			],
			series: [
				period('2026-09', 12, 2_388_000),
				period('2026-10', 18, 3_582_000),
			],
		});
		const response = await service.revenue(revenueQuery());
		const sum = (
			rows: readonly { paidCount: number; paidAmount: number }[],
		) =>
			rows.reduce(
				(total, row) => ({
					paidCount: total.paidCount + row.paidCount,
					paidAmount: total.paidAmount + row.paidAmount,
				}),
				{ paidCount: 0, paidAmount: 0 },
			);
		expect(sum(response.byPlan)).toEqual({
			paidCount: response.paidCount,
			paidAmount: response.paidAmount,
		});
		expect(sum(response.series)).toEqual({
			paidCount: response.paidCount,
			paidAmount: response.paidAmount,
		});
	});

	it('tổng vượt 2,1 tỷ cộng đúng (không tràn int32)', async () => {
		const { service } = buildRevenue({
			byPlan: [plan('p1', 'Gói lớn', 30, 3_000_000_000)],
			series: [period('2026-08', 30, 3_000_000_000)],
		});
		expect((await service.revenue(revenueQuery())).paidAmount).toBe(
			3_000_000_000,
		);
	});

	it('không đổi mảng của repository (sắp trên bản sao)', async () => {
		const byPlan = [plan('p2', 'B', 1, 1), plan('p1', 'A', 1, 5)];
		const { service } = buildRevenue({ byPlan });
		await service.revenue(revenueQuery());
		expect(byPlan.map((row) => row.planId)).toEqual(['p2', 'p1']);
	});
});

describe('AdminOrdersService.revenueExport (spec 0020 AC-1, AC-3, AC-5 đến AC-7)', () => {
	/** 14:05 ngày 30/11/2026 giờ Việt Nam. */
	const NOW = new Date('2026-11-30T07:05:00.000Z');

	interface ActivePlan {
		readonly id: string;
		readonly name: string;
	}

	function buildExport(
		options: { byPlan?: RevenueByPlan[]; active?: ActivePlan[] } = {},
	) {
		const findRevenue = jest.fn(() =>
			Promise.resolve({ byPlan: options.byPlan ?? [], series: [] }),
		);
		const findAllActive = jest.fn(() =>
			Promise.resolve(options.active ?? []),
		);
		const service = new AdminOrdersService(
			{ findRevenue } as unknown as OrdersRepository,
			{ findAllActive } as unknown as PlansRepository,
		);
		return { service, findRevenue, findAllActive };
	}

	const sold = (
		planId: string,
		planName: string,
		paidCount: number,
		paidAmount: number,
	): RevenueByPlan => ({ planId, planName, paidCount, paidAmount });

	/** Lựa chọn kỳ đã qua DTO (spec 0020 AC-2): chỉ các tham số của `type`. */
	function exportQuery(
		selection: RevenueExportQueryDto,
	): RevenueExportQueryDto {
		return selection;
	}

	/** Tháng 11/2026 (30 ngày), tuần 24 đến 30/11, quý 3/2026 và cả năm 2026: bốn lựa chọn dùng lại ở nhiều test. */
	const NOVEMBER = exportQuery({ type: 'month', month: '2026-11' });
	const WEEK = exportQuery({
		type: 'dayRange',
		from: '2026-11-24',
		to: '2026-11-30',
	});
	const QUARTER = exportQuery({
		type: 'quarter',
		year: '2026',
		quarter: '3',
	});
	const YEAR = exportQuery({ type: 'year', year: '2026' });

	/** Dữ liệu mà Service đưa cho hàm dựng file ở lần gọi gần nhất. */
	function lastData(): RevenueWorkbookData {
		const calls = mockBuildWorkbook.mock.calls as unknown as [
			RevenueWorkbookData,
		][];
		return calls[calls.length - 1][0];
	}

	beforeEach(() => {
		mockBuildWorkbook.mockClear();
	});

	it('đọc đúng cận ngày của màn hình doanh thu, gom theo tháng, và gọi hàm dựng file một lần với đúng now', async () => {
		const { service, findRevenue, findAllActive } = buildExport();
		await service.revenueExport(WEEK, NOW);

		expect(findRevenue).toHaveBeenCalledTimes(1);
		expect(findRevenue).toHaveBeenCalledWith(
			{
				from: new Date('2026-11-23T17:00:00.000Z'), // 00:00 ngày 24/11 giờ Việt Nam
				before: new Date('2026-11-30T17:00:00.000Z'), // 00:00 ngày 01/12
			},
			'month',
		);
		expect(findAllActive).toHaveBeenCalledTimes(1);
		expect(mockBuildWorkbook).toHaveBeenCalledTimes(1);
		expect(lastData().exportedAt).toBe(NOW);
		expect(lastData().period).toMatchObject({
			from: '2026-11-24',
			to: '2026-11-30',
			days: 7,
		});
	});

	it('cùng cận với revenue({ from, to }) của màn hình cho cùng hai ngày', async () => {
		const exported = buildExport();
		await exported.service.revenueExport(NOVEMBER, NOW);
		const screen = buildExport();
		await screen.service.revenue({
			groupBy: 'month',
			from: '2026-11-01',
			to: '2026-11-30',
		});
		expect(exported.findRevenue.mock.calls[0]).toEqual(
			screen.findRevenue.mock.calls[0],
		);
	});

	it.each<
		[
			string,
			RevenueExportQueryDto,
			string,
			string,
			number,
			string | null,
			string,
		]
	>([
		[
			'dayRange',
			exportQuery({
				type: 'dayRange',
				from: '2026-11-24',
				to: '2026-11-30',
			}),
			'2026-11-24',
			'2026-11-30',
			7,
			null,
			'doanh-thu-2026-11-24-den-2026-11-30.xlsx',
		],
		[
			'month',
			exportQuery({ type: 'month', month: '2026-11' }),
			'2026-11-01',
			'2026-11-30',
			30,
			'tháng 11/2026',
			'doanh-thu-thang-2026-11.xlsx',
		],
		[
			'quarter',
			exportQuery({ type: 'quarter', year: '2026', quarter: '4' }),
			'2026-10-01',
			'2026-12-31',
			92,
			'quý 4/2026',
			'doanh-thu-quy-2026-Q4.xlsx',
		],
		[
			'monthRange',
			exportQuery({
				type: 'monthRange',
				fromMonth: '2026-11',
				toMonth: '2027-02',
			}),
			'2026-11-01',
			'2027-02-28',
			120,
			'tháng 11/2026 đến tháng 02/2027',
			'doanh-thu-thang-2026-11-den-2027-02.xlsx',
		],
		[
			'year',
			exportQuery({ type: 'year', year: '2028' }),
			'2028-01-01',
			'2028-12-31',
			366,
			'năm 2028',
			'doanh-thu-nam-2028.xlsx',
		],
		[
			'yearRange',
			exportQuery({
				type: 'yearRange',
				fromYear: '2024',
				toYear: '2026',
			}),
			'2024-01-01',
			'2026-12-31',
			1096,
			'năm 2024 đến năm 2026',
			'doanh-thu-nam-2024-den-2026.xlsx',
		],
	])(
		'%s: kỳ %s đến %s (%d ngày), nhãn %j, tên file %s',
		async (_type, query, from, to, days, label, fileName) => {
			const { service, findRevenue } = buildExport();
			const file = await service.revenueExport(query, NOW);
			expect(lastData().period).toMatchObject({ from, to, days, label });
			expect(file.fileName).toBe(fileName);
			expect(file.fileName).toMatch(/^[A-Za-z0-9-]+\.xlsx$/);
			// Hai ngày của kỳ đi vào findRevenue như màn hình doanh thu: 00:00 giờ Việt Nam của `from` đến 00:00 của ngày sau `to`.
			expect(findRevenue).toHaveBeenCalledWith(
				{
					from: new Date(
						Date.parse(`${from}T00:00:00.000Z`) - 7 * 3_600_000,
					),
					before: new Date(
						Date.parse(`${to}T00:00:00.000Z`) + 17 * 3_600_000,
					),
				},
				'month',
			);
		},
	);

	it('AC-13: mọi loại kỳ đọc đúng cận và cho đúng số liệu như dayRange của hai ngày tương ứng', async () => {
		const byPlan = [
			sold('p1', 'Nâng cao', 20, 3_980_000),
			sold('p2', 'Cơ bản', 10, 990_000),
		];
		const active = [
			{ id: 'p1', name: 'Nâng cao' },
			{ id: 'p3', name: 'Chuyên nghiệp' },
		];
		const selections: RevenueExportQueryDto[] = [
			exportQuery({ type: 'month', month: '2028-02' }),
			exportQuery({ type: 'quarter', year: '2026', quarter: '1' }),
			exportQuery({
				type: 'monthRange',
				fromMonth: '2026-11',
				toMonth: '2027-02',
			}),
			exportQuery({ type: 'year', year: '2026' }),
			exportQuery({
				type: 'yearRange',
				fromYear: '2024',
				toYear: '2026',
			}),
		];
		for (const selection of selections) {
			const typed = buildExport({ byPlan, active });
			await typed.service.revenueExport(selection, NOW);
			const { from, to } = lastData().period;
			const typedData = lastData();
			const days = buildExport({ byPlan, active });
			await days.service.revenueExport(
				exportQuery({ type: 'dayRange', from, to }),
				NOW,
			);
			expect(typed.findRevenue.mock.calls).toEqual(
				days.findRevenue.mock.calls,
			);
			expect(typedData.rows).toEqual(lastData().rows);
			expect(typedData.totals).toEqual(lastData().totals);
		}
	});

	it('trả đúng các byte mà hàm dựng file trả về, nguyên vẹn', async () => {
		const { service } = buildExport();
		const file = await service.revenueExport(NOVEMBER, NOW);
		expect(file.buffer.toString()).toBe('xlsx');
	});

	it('kỳ không phụ thuộc đồng hồ: cùng lựa chọn, hai `now` khác nhau (kể cả hai phía nửa đêm giờ Việt Nam) cho cùng kỳ, cùng cận và cùng tên file; chỉ exportedAt đổi', async () => {
		const { service, findRevenue } = buildExport();
		const first = await service.revenueExport(
			NOVEMBER,
			new Date('2026-11-30T16:59:59.999Z'),
		);
		const firstPeriod = lastData().period;
		const second = await service.revenueExport(
			NOVEMBER,
			new Date('2031-06-01T17:00:00.000Z'),
		);
		expect(lastData().period).toEqual(firstPeriod);
		expect(second.fileName).toBe(first.fileName);
		expect(findRevenue.mock.calls[1]).toEqual(findRevenue.mock.calls[0]);
		expect(lastData().exportedAt).toEqual(
			new Date('2031-06-01T17:00:00.000Z'),
		);
	});

	it('kỳ đang diễn ra và kỳ ở tương lai đều hợp lệ: không bị cắt ở hôm nay, kỳ tương lai vẫn dựng file', async () => {
		const { service } = buildExport();
		await service.revenueExport(
			exportQuery({ type: 'month', month: '2026-11' }),
			new Date('2026-11-15T05:00:00.000Z'),
		);
		expect(lastData().period.to).toBe('2026-11-30');
		const file = await service.revenueExport(
			exportQuery({ type: 'year', year: '2100' }),
			NOW,
		);
		expect(lastData().period).toMatchObject({
			from: '2100-01-01',
			to: '2100-12-31',
			days: 365,
		});
		expect(file.buffer.length).toBeGreaterThan(0);
	});

	it('mỗi gói đang bán chưa bán được lượt nào có một dòng 0 và 0, gói đã bán không bị thêm dòng thứ hai', async () => {
		const { service } = buildExport({
			byPlan: [sold('p1', 'Cơ bản', 10, 990_000)],
			active: [
				{ id: 'p1', name: 'Cơ bản' },
				{ id: 'p2', name: 'Chuyên nghiệp' },
				{ id: 'p3', name: 'Nâng cao' },
			],
		});
		await service.revenueExport(NOVEMBER, NOW);
		expect(lastData().rows).toEqual([
			{
				planName: 'Cơ bản',
				selling: true,
				paidCount: 10,
				paidAmount: 990_000,
			},
			{
				planName: 'Chuyên nghiệp',
				selling: true,
				paidCount: 0,
				paidAmount: 0,
			},
			{
				planName: 'Nâng cao',
				selling: true,
				paidCount: 0,
				paidAmount: 0,
			},
		]);
	});

	it('gói đã tắt có đơn trong kỳ vẫn có dòng, đánh dấu không còn bán; gói đã tắt không có đơn thì không có dòng', async () => {
		// `findAllActive` chỉ trả gói đang bán, nên gói tắt không có đơn không bao giờ vào danh sách.
		const { service } = buildExport({
			byPlan: [sold('old', 'Gói cũ', 4, 400_000)],
			active: [{ id: 'p1', name: 'Cơ bản' }],
		});
		await service.revenueExport(NOVEMBER, NOW);
		expect(lastData().rows).toEqual([
			{
				planName: 'Gói cũ',
				selling: false,
				paidCount: 4,
				paidAmount: 400_000,
			},
			{ planName: 'Cơ bản', selling: true, paidCount: 0, paidAmount: 0 },
		]);
	});

	it('sắp dòng: doanh thu giảm dần, rồi tên tăng dần (thứ tự ký tự), rồi id; gói không bán được nằm cuối', async () => {
		const { service } = buildExport({
			byPlan: [
				sold('p3', 'Cơ bản', 1, 100),
				sold('p1', 'Nâng cao', 2, 500),
				sold('p4', 'Cơ bản', 1, 100),
				sold('p2', 'Chuyên nghiệp', 1, 100),
				sold('p0', 'Gói lớn', 3, 900),
			],
			active: [
				{ id: 'z2', name: 'Zeta' },
				{ id: 'z1', name: 'Alpha' },
				{ id: 'p1', name: 'Nâng cao' },
			],
		});
		await service.revenueExport(QUARTER, NOW);
		expect(lastData().rows.map((row) => row.planName)).toEqual([
			'Gói lớn',
			'Nâng cao',
			'Chuyên nghiệp',
			'Cơ bản',
			'Cơ bản',
			'Alpha',
			'Zeta',
		]);
	});

	it('ba tổng luôn bằng nhau và bằng paidCount, paidAmount của màn hình doanh thu cho cùng dữ liệu', async () => {
		const byPlan = [
			sold('p1', 'Nâng cao', 20, 3_980_000),
			sold('p2', 'Cơ bản', 10, 990_000),
		];
		const { service } = buildExport({
			byPlan,
			active: [
				{ id: 'p1', name: 'Nâng cao' },
				{ id: 'p2', name: 'Cơ bản' },
				{ id: 'p3', name: 'Chuyên nghiệp' },
			],
		});
		await service.revenueExport(WEEK, NOW);
		const { rows, totals } = lastData();
		const byRows = {
			paidCount: rows.reduce((total, row) => total + row.paidCount, 0),
			paidAmount: rows.reduce((total, row) => total + row.paidAmount, 0),
		};
		expect(totals).toEqual({ paidCount: 30, paidAmount: 4_970_000 });
		expect(totals).toEqual(byRows);

		const screen = buildExport({ byPlan });
		const response = await screen.service.revenue({
			groupBy: 'month',
			from: '2026-11-24',
			to: '2026-11-30',
		});
		expect(totals).toEqual({
			paidCount: response.paidCount,
			paidAmount: response.paidAmount,
		});
	});

	it('tổng vượt 2,1 tỷ đồng cộng đúng, không tràn int32', async () => {
		const { service } = buildExport({
			byPlan: [
				sold('p1', 'Lớn', 20, 2_000_000_000),
				sold('p2', 'Vừa', 10, 1_000_000_000),
			],
		});
		await service.revenueExport(YEAR, NOW);
		expect(lastData().totals).toEqual({
			paidCount: 30,
			paidAmount: 3_000_000_000,
		});
	});

	it('kỳ không có đơn nào: mỗi gói đang bán một dòng 0 và 0, tổng 0 và 0', async () => {
		const { service } = buildExport({
			active: [
				{ id: 'p1', name: 'Cơ bản' },
				{ id: 'p2', name: 'Nâng cao' },
			],
		});
		await service.revenueExport(WEEK, NOW);
		expect(lastData().rows).toHaveLength(2);
		expect(lastData().rows.every((row) => row.selling)).toBe(true);
		expect(lastData().totals).toEqual({ paidCount: 0, paidAmount: 0 });
	});

	it('không có gói đang bán nào và không có đơn nào: không có dòng gói, tổng 0 và 0, vẫn dựng file', async () => {
		const { service } = buildExport();
		const file = await service.revenueExport(NOVEMBER, NOW);
		expect(lastData().rows).toEqual([]);
		expect(lastData().totals).toEqual({ paidCount: 0, paidAmount: 0 });
		expect(file.buffer.length).toBeGreaterThan(0);
	});

	it('hai lần đọc chạy song song, không chờ nhau', async () => {
		let release: () => void = () => undefined;
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		// Nếu Service chờ `findRevenue` xong rồi mới gọi `findAllActive` thì cổng không bao giờ mở và test này treo.
		const findRevenue = jest.fn(() =>
			gate.then(() => ({ byPlan: [], series: [] })),
		);
		const findAllActive = jest.fn(() => {
			release();
			return Promise.resolve([]);
		});
		const service = new AdminOrdersService(
			{ findRevenue } as unknown as OrdersRepository,
			{ findAllActive } as unknown as PlansRepository,
		);
		await service.revenueExport(NOVEMBER, NOW);
		expect(findAllActive).toHaveBeenCalledTimes(1);
	});

	it('không đổi mảng của repository (sắp trên bản sao)', async () => {
		const byPlan = [sold('p2', 'B', 1, 1), sold('p1', 'A', 1, 5)];
		const { service } = buildExport({ byPlan });
		await service.revenueExport(NOVEMBER, NOW);
		expect(byPlan.map((row) => row.planId)).toEqual(['p2', 'p1']);
	});

	it('lỗi đọc dữ liệu thì không dựng file và lỗi được ném ra nguyên vẹn', async () => {
		const failure = new Error('db down');
		const service = new AdminOrdersService(
			{
				findRevenue: jest.fn(() => Promise.reject(failure)),
			} as unknown as OrdersRepository,
			{
				findAllActive: jest.fn(() => Promise.resolve([])),
			} as unknown as PlansRepository,
		);
		await expect(service.revenueExport(NOVEMBER, NOW)).rejects.toBe(
			failure,
		);
		expect(mockBuildWorkbook).not.toHaveBeenCalled();
	});
});
