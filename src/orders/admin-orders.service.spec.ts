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

	function exportQuery(
		days: RevenueExportQueryDto['days'],
	): RevenueExportQueryDto {
		return { days };
	}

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
		await service.revenueExport(exportQuery('7'), NOW);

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
		expect(lastData().period).toEqual({
			from: '2026-11-24',
			to: '2026-11-30',
			days: 7,
		});
	});

	it('cùng cận với revenue({ from, to }) của màn hình cho cùng hai ngày', async () => {
		const exported = buildExport();
		await exported.service.revenueExport(exportQuery('30'), NOW);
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

	it.each([
		['7', 7, '2026-11-24', 'doanh-thu-7-ngay-2026-11-30.xlsx'],
		['30', 30, '2026-11-01', 'doanh-thu-30-ngay-2026-11-30.xlsx'],
		['90', 90, '2026-09-02', 'doanh-thu-90-ngay-2026-11-30.xlsx'],
		['365', 365, '2025-12-01', 'doanh-thu-365-ngay-2026-11-30.xlsx'],
	] as const)(
		'days=%s: kỳ %i ngày bắt đầu từ %s, tên file %s',
		async (days, count, from, fileName) => {
			const { service } = buildExport();
			const file = await service.revenueExport(exportQuery(days), NOW);
			expect(lastData().period).toEqual({
				from,
				to: '2026-11-30',
				days: count,
			});
			expect(file.fileName).toBe(fileName);
			expect(file.fileName).toMatch(/^[\x20-\x7e]+$/);
		},
	);

	it('trả đúng các byte mà hàm dựng file trả về, nguyên vẹn', async () => {
		const { service } = buildExport();
		const file = await service.revenueExport(exportQuery('30'), NOW);
		expect(file.buffer.toString()).toBe('xlsx');
	});

	it('ngày hôm nay tính theo giờ Việt Nam: 16:59:59.999Z vẫn là 30/11, 17:00:00.000Z là 01/12', async () => {
		const { service } = buildExport();
		await service.revenueExport(
			exportQuery('7'),
			new Date('2026-11-30T16:59:59.999Z'),
		);
		expect(lastData().period.to).toBe('2026-11-30');
		const later = await service.revenueExport(
			exportQuery('7'),
			new Date('2026-11-30T17:00:00.000Z'),
		);
		expect(lastData().period).toEqual({
			from: '2026-11-25',
			to: '2026-12-01',
			days: 7,
		});
		expect(later.fileName).toBe('doanh-thu-7-ngay-2026-12-01.xlsx');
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
		await service.revenueExport(exportQuery('30'), NOW);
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
		await service.revenueExport(exportQuery('30'), NOW);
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
		await service.revenueExport(exportQuery('90'), NOW);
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
		await service.revenueExport(exportQuery('7'), NOW);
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
		await service.revenueExport(exportQuery('365'), NOW);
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
		await service.revenueExport(exportQuery('7'), NOW);
		expect(lastData().rows).toHaveLength(2);
		expect(lastData().rows.every((row) => row.selling)).toBe(true);
		expect(lastData().totals).toEqual({ paidCount: 0, paidAmount: 0 });
	});

	it('không có gói đang bán nào và không có đơn nào: không có dòng gói, tổng 0 và 0, vẫn dựng file', async () => {
		const { service } = buildExport();
		const file = await service.revenueExport(exportQuery('30'), NOW);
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
		await service.revenueExport(exportQuery('30'), NOW);
		expect(findAllActive).toHaveBeenCalledTimes(1);
	});

	it('không đổi mảng của repository (sắp trên bản sao)', async () => {
		const byPlan = [sold('p2', 'B', 1, 1), sold('p1', 'A', 1, 5)];
		const { service } = buildExport({ byPlan });
		await service.revenueExport(exportQuery('30'), NOW);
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
		await expect(
			service.revenueExport(exportQuery('30'), NOW),
		).rejects.toBe(failure);
		expect(mockBuildWorkbook).not.toHaveBeenCalled();
	});
});
