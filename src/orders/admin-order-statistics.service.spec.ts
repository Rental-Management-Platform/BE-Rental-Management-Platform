import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import { AdminOrderStatisticsService } from './admin-order-statistics.service';
import type {
	LandlordRevenueData,
	LandlordRevenueRow,
	OrderStatisticsRow,
	OrdersRepository,
} from './orders.repository';

/** Giữa trưa giờ Việt Nam ngày 01/12/2026 (05:00 UTC). */
const NOON = new Date('2026-12-01T05:00:00.000Z');

const ZERO: OrderStatisticsRow = {
	revenue: { value: 0, previous: 0 },
	paidOrders: { value: 0, previous: 0 },
	pendingOrders: { value: 0, previous: 0 },
	cancelledOrders: { value: 0, previous: 0 },
};

/** Ví dụ của spec 0022: kỳ 30 ngày, doanh thu tăng 20 phần trăm, đơn chờ từ 0 lên 4, đơn hủy giảm 25 phần trăm. */
const EXAMPLE: OrderStatisticsRow = {
	revenue: { value: 5_970_000, previous: 4_975_000 },
	paidOrders: { value: 30, previous: 25 },
	pendingOrders: { value: 4, previous: 0 },
	cancelledOrders: { value: 6, previous: 8 },
};

function build(row: OrderStatisticsRow = ZERO) {
	const findStatistics = jest.fn(() => Promise.resolve(row));
	const service = new AdminOrderStatisticsService({
		findStatistics,
	} as unknown as OrdersRepository);
	return { service, findStatistics };
}

async function failure(run: () => Promise<unknown>): Promise<AppException> {
	try {
		await run();
	} catch (error: unknown) {
		if (error instanceof AppException) return error;
		throw error;
	}
	throw new Error('Đáng lẽ phải ném AppException.');
}

describe('AdminOrderStatisticsService.statistics (spec 0022 AC-1, AC-3, AC-4, AC-6)', () => {
	it('ví dụ của spec: bốn khối, mỗi khối có value, previous và changePercent', async () => {
		const { service } = build(EXAMPLE);
		const result = await service.statistics(
			{ from: '2026-11-02', to: '2026-12-01' },
			NOON,
		);
		expect(result).toEqual({
			period: {
				from: '2026-11-02',
				to: '2026-12-01',
				days: 30,
				previousFrom: '2026-10-03',
				previousTo: '2026-11-01',
				timeZone: 'Asia/Ho_Chi_Minh',
			},
			revenue: {
				value: 5_970_000,
				previous: 4_975_000,
				changePercent: 20,
			},
			paidOrders: { value: 30, previous: 25, changePercent: 20 },
			pendingOrders: { value: 4, previous: 0, changePercent: null },
			cancelledOrders: { value: 6, previous: 8, changePercent: -25 },
		});
	});

	it('phản hồi chỉ có năm khóa và không có dữ liệu cá nhân', async () => {
		const { service } = build(EXAMPLE);
		const result = await service.statistics({}, NOON);
		expect(Object.keys(result).sort()).toEqual([
			'cancelledOrders',
			'paidOrders',
			'pendingOrders',
			'period',
			'revenue',
		]);
		for (const block of [
			result.revenue,
			result.paidOrders,
			result.pendingOrders,
			result.cancelledOrders,
		]) {
			expect(Object.keys(block).sort()).toEqual([
				'changePercent',
				'previous',
				'value',
			]);
		}
		expect(Object.keys(result.period).sort()).toEqual([
			'days',
			'from',
			'previousFrom',
			'previousTo',
			'timeZone',
			'to',
		]);
		const text = JSON.stringify(result);
		for (const forbidden of ['email', 'phone', 'code', 'userId', 'name']) {
			expect(text).not.toContain(forbidden);
		}
	});

	it('kỳ trống: mọi value và previous bằng 0 và changePercent là null, không phải 0', async () => {
		const { service } = build(ZERO);
		const result = await service.statistics({}, NOON);
		for (const block of [
			result.revenue,
			result.paidOrders,
			result.pendingOrders,
			result.cancelledOrders,
		]) {
			expect(block).toEqual({
				value: 0,
				previous: 0,
				changePercent: null,
			});
		}
	});

	it('kỳ này có mà kỳ trước bằng 0: changePercent là null', async () => {
		const { service } = build({
			...ZERO,
			revenue: { value: 199_000, previous: 0 },
			paidOrders: { value: 1, previous: 0 },
		});
		const result = await service.statistics({}, NOON);
		expect(result.revenue.changePercent).toBeNull();
		expect(result.paidOrders.changePercent).toBeNull();
	});

	it('kỳ này bằng 0 mà kỳ trước lớn hơn 0: changePercent là -100', async () => {
		const { service } = build({
			...ZERO,
			revenue: { value: 0, previous: 398_000 },
			cancelledOrders: { value: 0, previous: 3 },
		});
		const result = await service.statistics({}, NOON);
		expect(result.revenue).toEqual({
			value: 0,
			previous: 398_000,
			changePercent: -100,
		});
		expect(result.cancelledOrders.changePercent).toBe(-100);
	});

	it('làm tròn nửa ra xa số 0 ở một chữ số thập phân: 449 so với 400 là 12,3 (12,25 làm tròn lên), 351 so với 400 là -12,3', async () => {
		const { service } = build({
			...ZERO,
			paidOrders: { value: 449, previous: 400 },
			cancelledOrders: { value: 351, previous: 400 },
		});
		const result = await service.statistics({}, NOON);
		expect(result.paidOrders.changePercent).toBe(12.3);
		expect(result.cancelledOrders.changePercent).toBe(-12.3);
	});

	it('hai kỳ bằng nhau (khác 0) ra 0, không bao giờ -0', async () => {
		const { service } = build({
			...ZERO,
			revenue: { value: 500_000, previous: 500_000 },
		});
		const result = await service.statistics({}, NOON);
		expect(Object.is(result.revenue.changePercent, 0)).toBe(true);
	});

	it('tổng vượt 2,1 tỷ đồng đi qua nguyên vẹn và phần trăm vẫn đúng', async () => {
		const { service } = build({
			...ZERO,
			revenue: { value: 3_000_000_000, previous: 2_000_000_000 },
		});
		const result = await service.statistics({}, NOON);
		expect(result.revenue).toEqual({
			value: 3_000_000_000,
			previous: 2_000_000_000,
			changePercent: 50,
		});
	});

	it('không đổi giá trị Repository trả: value và previous đi nguyên vào từng khối đúng tên', async () => {
		const { service } = build({
			revenue: { value: 1, previous: 2 },
			paidOrders: { value: 3, previous: 4 },
			pendingOrders: { value: 5, previous: 6 },
			cancelledOrders: { value: 7, previous: 8 },
		});
		const result = await service.statistics({}, NOON);
		expect([
			result.revenue.value,
			result.revenue.previous,
			result.paidOrders.value,
			result.paidOrders.previous,
			result.pendingOrders.value,
			result.pendingOrders.previous,
			result.cancelledOrders.value,
			result.cancelledOrders.previous,
		]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
	});
});

describe('AdminOrderStatisticsService.statistics: ba cận và đồng hồ (spec 0022 AC-2, AC-5)', () => {
	type Bounds = { previousStart: string; currentStart: string; end: string };

	function boundsOf(findStatistics: jest.Mock): Bounds {
		const calls = findStatistics.mock.calls as unknown as [Bounds][];
		expect(calls).toHaveLength(1);
		return calls[0][0];
	}

	it('from và to cho ba cận là 00:00 giờ Việt Nam của previousFrom, của from và của ngày sau to, dạng ISO có Z', async () => {
		const { service, findStatistics } = build();
		await service.statistics(
			{ from: '2026-11-02', to: '2026-12-01' },
			NOON,
		);
		expect(boundsOf(findStatistics)).toEqual({
			previousStart: '2026-10-02T17:00:00.000Z',
			currentStart: '2026-11-01T17:00:00.000Z',
			end: '2026-12-01T17:00:00.000Z',
		});
	});

	it('kỳ một ngày: kỳ này là đúng một ngày và kỳ trước là ngày liền trước', async () => {
		const { service, findStatistics } = build();
		const result = await service.statistics(
			{ from: '2026-11-01', to: '2026-11-01' },
			NOON,
		);
		expect(result.period).toMatchObject({
			days: 1,
			previousFrom: '2026-10-31',
			previousTo: '2026-10-31',
		});
		expect(boundsOf(findStatistics)).toEqual({
			previousStart: '2026-10-30T17:00:00.000Z',
			currentStart: '2026-10-31T17:00:00.000Z',
			end: '2026-11-01T17:00:00.000Z',
		});
	});

	it('kỳ trước liền sát kỳ này: cận kết thúc của kỳ trước chính là cận bắt đầu của kỳ này', async () => {
		const { service, findStatistics } = build();
		await service.statistics(
			{ from: '2026-11-10', to: '2026-11-19' },
			NOON,
		);
		const bounds = boundsOf(findStatistics);
		expect(bounds.currentStart).toBe('2026-11-09T17:00:00.000Z');
		// Kỳ này 10 ngày (10 đến 19/11) nên kỳ trước là 31/10 đến 09/11, bắt đầu 00:00 giờ Việt Nam của 31/10.
		expect(bounds.previousStart).toBe('2026-10-30T17:00:00.000Z');
		expect(
			Date.parse(bounds.currentStart) - Date.parse(bounds.previousStart),
		).toBe(Date.parse(bounds.end) - Date.parse(bounds.currentStart));
	});

	it('không gửi gì: to là hôm nay giờ Việt Nam, from lùi 29 ngày, kỳ 30 ngày', async () => {
		const { service, findStatistics } = build();
		const result = await service.statistics({}, NOON);
		expect(result.period).toEqual({
			from: '2026-11-02',
			to: '2026-12-01',
			days: 30,
			previousFrom: '2026-10-03',
			previousTo: '2026-11-01',
			timeZone: 'Asia/Ho_Chi_Minh',
		});
		expect(boundsOf(findStatistics).end).toBe('2026-12-01T17:00:00.000Z');
	});

	it.each([
		['2026-11-30T16:59:59.999Z', '2026-11-30', '2026-11-30T17:00:00.000Z'],
		['2026-11-30T17:00:00.000Z', '2026-12-01', '2026-12-01T17:00:00.000Z'],
	])(
		'gọi lúc %s thì to là %s (hôm nay giờ Việt Nam, tính cả ngày dù mới qua một phần)',
		async (instant, to, end) => {
			const { service, findStatistics } = build();
			const result = await service.statistics({}, new Date(instant));
			expect(result.period.to).toBe(to);
			expect(boundsOf(findStatistics).end).toBe(end);
		},
	);

	it('mọi cận là chuỗi, không phải Date', async () => {
		const { service, findStatistics } = build();
		await service.statistics({}, NOON);
		for (const value of Object.values(boundsOf(findStatistics))) {
			expect(typeof value).toBe('string');
			expect(value).toMatch(
				/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
			);
		}
	});
});

describe('AdminOrderStatisticsService.statistics: lỗi khoảng ngày (spec 0022 AC-2)', () => {
	it.each([
		['from sau to', { from: '2026-12-01', to: '2026-11-01' }],
		['367 ngày', { from: '2025-11-30', to: '2026-12-01' }],
		['from sau to hôm nay mặc định', { from: '2026-12-02' }],
		[
			'to xa quá 366 ngày so với from',
			{ from: '2024-01-01', to: '2025-01-01' },
		],
	])(
		'%s bị 400 VALIDATION_FAILED ở trường to và không đọc dữ liệu',
		async (_label, query) => {
			const { service, findStatistics } = build();
			const error = await failure(() => service.statistics(query, NOON));
			expect(error.code).toBe(ErrorCode.VALIDATION_FAILED);
			expect(error.fieldErrors.map((item) => item.field)).toEqual(['to']);
			expect(findStatistics).not.toHaveBeenCalled();
		},
	);

	it('đúng 366 ngày là hợp lệ', async () => {
		const { service, findStatistics } = build();
		const result = await service.statistics(
			{ from: '2025-12-01', to: '2026-12-01' },
			NOON,
		);
		expect(result.period.days).toBe(366);
		expect(findStatistics).toHaveBeenCalledTimes(1);
	});

	it('lỗi của Repository đi thẳng ra, không bị nuốt thành số 0', async () => {
		const failing = new AdminOrderStatisticsService({
			findStatistics: jest.fn(() => Promise.reject(new Error('db down'))),
		} as unknown as OrdersRepository);
		await expect(failing.statistics({}, NOON)).rejects.toThrow('db down');
	});
});

function landlordRow(
	overrides: Partial<LandlordRevenueRow> = {},
): LandlordRevenueRow {
	return {
		landlord: {
			id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
			name: 'Nguyễn Văn Nam',
			email: 'nam@example.com',
		},
		paidCount: 3,
		revenue: { value: 597_000, previous: 398_000 },
		lastPaidAt: new Date('2026-11-28T03:00:00.000Z'),
		currentPlan: {
			id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02',
			name: 'Nâng cao',
		},
		...overrides,
	};
}

const EMPTY_LANDLORDS: LandlordRevenueData = {
	rows: [],
	total: 0,
	summary: { paidCount: 0, paidAmount: 0 },
};

/** Ví dụ của spec 0022: 597.000 trên tổng 5.970.000 là đúng 10 phần trăm. */
const ONE_LANDLORD: LandlordRevenueData = {
	rows: [landlordRow()],
	total: 12,
	summary: { paidCount: 30, paidAmount: 5_970_000 },
};

function buildLandlords(data: LandlordRevenueData = EMPTY_LANDLORDS) {
	const findRevenueByLandlord = jest.fn(() => Promise.resolve(data));
	const service = new AdminOrderStatisticsService({
		findRevenueByLandlord,
	} as unknown as OrdersRepository);
	return { service, findRevenueByLandlord };
}

const FIRST_PAGE = { page: 1, pageSize: 20 };

describe('AdminOrderStatisticsService.revenueByLandlord (spec 0022 AC-7 đến AC-11)', () => {
	it('ví dụ của spec: period, một dòng đủ trường, total, page, pageSize và summary', async () => {
		const { service } = buildLandlords(ONE_LANDLORD);
		const result = await service.revenueByLandlord(
			{ from: '2026-11-02', to: '2026-12-01', ...FIRST_PAGE },
			NOON,
		);
		expect(result).toEqual({
			period: {
				from: '2026-11-02',
				to: '2026-12-01',
				days: 30,
				previousFrom: '2026-10-03',
				previousTo: '2026-11-01',
				timeZone: 'Asia/Ho_Chi_Minh',
			},
			items: [
				{
					landlord: {
						id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
						name: 'Nguyễn Văn Nam',
						email: 'nam@example.com',
					},
					paidCount: 3,
					revenue: {
						value: 597_000,
						previous: 398_000,
						changePercent: 50,
					},
					sharePercent: 10,
					lastPaidAt: '2026-11-28T03:00:00.000Z',
					currentPlan: {
						id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02',
						name: 'Nâng cao',
					},
				},
			],
			total: 12,
			page: 1,
			pageSize: 20,
			summary: { paidCount: 30, paidAmount: 5_970_000 },
		});
	});

	it('phản hồi chỉ có sáu khóa; mỗi dòng chỉ có sáu khóa; landlord chỉ có id, name, email; không dữ liệu cá nhân khác', async () => {
		const { service } = buildLandlords({
			...ONE_LANDLORD,
			rows: [
				{
					...landlordRow(),
					// Dù lớp dưới có lỡ trả thêm cột, mapper chỉ chọn từng trường đã liệt kê.
					landlord: {
						id: 'a',
						name: 'N',
						email: 'e@x.vn',
						phone: '0900000000',
						passwordHash: 'x',
						trialEndsAt: new Date(),
					},
					code: 'ABCD1234',
				} as unknown as LandlordRevenueRow,
			],
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(Object.keys(result).sort()).toEqual([
			'items',
			'page',
			'pageSize',
			'period',
			'summary',
			'total',
		]);
		const item = result.items[0];
		expect(Object.keys(item).sort()).toEqual([
			'currentPlan',
			'landlord',
			'lastPaidAt',
			'paidCount',
			'revenue',
			'sharePercent',
		]);
		expect(Object.keys(item.landlord).sort()).toEqual([
			'email',
			'id',
			'name',
		]);
		expect(Object.keys(item.currentPlan ?? {}).sort()).toEqual([
			'id',
			'name',
		]);
		const text = JSON.stringify(result);
		for (const forbidden of [
			'phone',
			'passwordHash',
			'trialEndsAt',
			'0900000000',
			'ABCD1234',
			'"code"',
		]) {
			expect(text).not.toContain(forbidden);
		}
	});

	it('sharePercent chia cho summary.paidAmount (cả bảng), không phải tổng của trang', async () => {
		const { service } = buildLandlords({
			rows: [
				landlordRow({
					landlord: { id: 'a', name: null, email: 'a@x.vn' },
					revenue: { value: 1_000, previous: 0 },
				}),
				landlordRow({
					landlord: { id: 'b', name: null, email: 'b@x.vn' },
					revenue: { value: 500, previous: 0 },
				}),
			],
			total: 5,
			summary: { paidCount: 10, paidAmount: 4_000 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items.map((item) => item.sharePercent)).toEqual([
			25, 12.5,
		]);
	});

	it('sharePercent làm tròn nửa lên ở một chữ số thập phân, tính bằng số nguyên: 1 trên 8 là 12,5, 1 trên 3 là 33,3, 2 trên 3 là 66,7', async () => {
		const rows = [1, 2].map((value) =>
			landlordRow({ revenue: { value, previous: 0 } }),
		);
		const { service } = buildLandlords({
			rows,
			total: 2,
			summary: { paidCount: 2, paidAmount: 3 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items.map((item) => item.sharePercent)).toEqual([
			33.3, 66.7,
		]);
		const eighth = buildLandlords({
			rows: [landlordRow({ revenue: { value: 1, previous: 0 } })],
			total: 1,
			summary: { paidCount: 1, paidAmount: 8 },
		});
		const second = await eighth.service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(second.items[0].sharePercent).toBe(12.5);
	});

	it('sharePercent là null (không phải 0) khi summary.paidAmount bằng 0: chủ trọ chỉ có đơn giá 0 vẫn có dòng', async () => {
		const { service } = buildLandlords({
			rows: [landlordRow({ revenue: { value: 0, previous: 0 } })],
			total: 1,
			summary: { paidCount: 1, paidAmount: 0 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items).toHaveLength(1);
		expect(result.items[0].sharePercent).toBeNull();
		expect(result.items[0].revenue).toEqual({
			value: 0,
			previous: 0,
			changePercent: null,
		});
	});

	it('một chủ trọ chiếm cả bảng là 100', async () => {
		const { service } = buildLandlords({
			rows: [landlordRow({ revenue: { value: 199_000, previous: 0 } })],
			total: 1,
			summary: { paidCount: 1, paidAmount: 199_000 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items[0].sharePercent).toBe(100);
	});

	it('changePercent của dòng theo toMetric: null khi kỳ trước bằng 0, 50 khi 597.000 so với 398.000, làm tròn nửa ra xa số 0', async () => {
		const { service } = buildLandlords({
			rows: [
				landlordRow({ revenue: { value: 199_000, previous: 0 } }),
				landlordRow({ revenue: { value: 597_000, previous: 398_000 } }),
				landlordRow({ revenue: { value: 449, previous: 400 } }),
				landlordRow({ revenue: { value: 351, previous: 400 } }),
			],
			total: 4,
			summary: { paidCount: 4, paidAmount: 1_000_000 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items.map((item) => item.revenue.changePercent)).toEqual([
			null,
			50,
			12.3,
			-12.3,
		]);
	});

	it('lastPaidAt là chuỗi ISO có Z', async () => {
		const { service } = buildLandlords({
			rows: [
				landlordRow({
					lastPaidAt: new Date('2026-10-31T17:00:00.000Z'),
				}),
			],
			total: 1,
			summary: { paidCount: 1, paidAmount: 100 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items[0].lastPaidAt).toBe('2026-10-31T17:00:00.000Z');
		expect(typeof result.items[0].lastPaidAt).toBe('string');
	});

	it('currentPlan là null khi không có kỳ gói đang chạy, và name có thể là null', async () => {
		const { service } = buildLandlords({
			rows: [
				landlordRow({
					currentPlan: null,
					landlord: { id: 'a', name: null, email: 'a@x.vn' },
				}),
			],
			total: 1,
			summary: { paidCount: 1, paidAmount: 100 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items[0].currentPlan).toBeNull();
		expect(result.items[0].landlord.name).toBeNull();
	});

	it('giữ nguyên thứ tự dòng Repository trả về', async () => {
		const ids = ['c', 'a', 'b'];
		const { service } = buildLandlords({
			rows: ids.map((id) =>
				landlordRow({
					landlord: { id, name: null, email: `${id}@x.vn` },
				}),
			),
			total: 3,
			summary: { paidCount: 3, paidAmount: 300 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items.map((item) => item.landlord.id)).toEqual(ids);
	});

	it('kỳ trống: items rỗng, total 0, summary 0 và 0, vẫn có period', async () => {
		const { service } = buildLandlords(EMPTY_LANDLORDS);
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items).toEqual([]);
		expect(result.total).toBe(0);
		expect(result.summary).toEqual({ paidCount: 0, paidAmount: 0 });
		expect(result.period.days).toBe(30);
	});

	it('trang quá cuối: items rỗng nhưng total và summary vẫn đúng, page và pageSize là của yêu cầu', async () => {
		const { service } = buildLandlords({
			rows: [],
			total: 12,
			summary: { paidCount: 30, paidAmount: 5_970_000 },
		});
		const result = await service.revenueByLandlord(
			{ page: 99, pageSize: 50 },
			NOON,
		);
		expect(result.items).toEqual([]);
		expect(result.total).toBe(12);
		expect(result.page).toBe(99);
		expect(result.pageSize).toBe(50);
		expect(result.summary).toEqual({
			paidCount: 30,
			paidAmount: 5_970_000,
		});
	});

	it('tổng vượt 2,1 tỷ đồng đi qua nguyên vẹn ở dòng và summary, và phần trăm vẫn đúng', async () => {
		const { service } = buildLandlords({
			rows: [
				landlordRow({ revenue: { value: 3_000_000_000, previous: 0 } }),
			],
			total: 1,
			summary: { paidCount: 30, paidAmount: 3_000_000_000 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.items[0].revenue.value).toBe(3_000_000_000);
		expect(result.summary.paidAmount).toBe(3_000_000_000);
		expect(result.items[0].sharePercent).toBe(100);
	});

	it('summary đi nguyên từ Repository, không cộng lại từ các dòng của trang', async () => {
		const { service } = buildLandlords({
			rows: [landlordRow({ revenue: { value: 10, previous: 0 } })],
			total: 7,
			summary: { paidCount: 99, paidAmount: 12_345 },
		});
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.summary).toEqual({ paidCount: 99, paidAmount: 12_345 });
		expect(result.total).toBe(7);
	});

	it('lỗi của Repository đi thẳng ra, không bị nuốt thành bảng trống', async () => {
		const failing = new AdminOrderStatisticsService({
			findRevenueByLandlord: jest.fn(() =>
				Promise.reject(new Error('db down')),
			),
		} as unknown as OrdersRepository);
		await expect(
			failing.revenueByLandlord(FIRST_PAGE, NOON),
		).rejects.toThrow('db down');
	});
});

describe('AdminOrderStatisticsService.revenueByLandlord: cận, phân trang và đồng hồ (spec 0022 AC-2, AC-5, AC-7)', () => {
	type Call = [
		{ previousStart: string; currentStart: string; end: string },
		Date,
		number,
		number,
	];

	function callOf(findRevenueByLandlord: jest.Mock): Call {
		const calls = findRevenueByLandlord.mock.calls as unknown as Call[];
		expect(calls).toHaveLength(1);
		return calls[0];
	}

	it('from và to cho ba cận y hệt GET /orders/statistics, dạng ISO có Z', async () => {
		const { service, findRevenueByLandlord } = buildLandlords();
		await service.revenueByLandlord(
			{ from: '2026-11-02', to: '2026-12-01', ...FIRST_PAGE },
			NOON,
		);
		expect(callOf(findRevenueByLandlord)[0]).toEqual({
			previousStart: '2026-10-02T17:00:00.000Z',
			currentStart: '2026-11-01T17:00:00.000Z',
			end: '2026-12-01T17:00:00.000Z',
		});
	});

	it('không gửi from và to: to là hôm nay giờ Việt Nam, from lùi 29 ngày, kỳ 30 ngày', async () => {
		const { service, findRevenueByLandlord } = buildLandlords();
		const result = await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(result.period).toEqual({
			from: '2026-11-02',
			to: '2026-12-01',
			days: 30,
			previousFrom: '2026-10-03',
			previousTo: '2026-11-01',
			timeZone: 'Asia/Ho_Chi_Minh',
		});
		expect(callOf(findRevenueByLandlord)[0].end).toBe(
			'2026-12-01T17:00:00.000Z',
		);
	});

	it.each([
		['2026-11-30T16:59:59.999Z', '2026-11-30', '2026-11-30T17:00:00.000Z'],
		['2026-11-30T17:00:00.000Z', '2026-12-01', '2026-12-01T17:00:00.000Z'],
	])(
		'gọi lúc %s thì to là %s (hôm nay giờ Việt Nam, tính cả ngày dù mới qua một phần)',
		async (instant, to, end) => {
			const { service, findRevenueByLandlord } = buildLandlords();
			const result = await service.revenueByLandlord(
				FIRST_PAGE,
				new Date(instant),
			);
			expect(result.period.to).toBe(to);
			expect(callOf(findRevenueByLandlord)[0].end).toBe(end);
		},
	);

	it('now truyền nguyên cho Repository (cùng một đồng hồ để chọn gói đang chạy), không phải một Date mới', async () => {
		const { service, findRevenueByLandlord } = buildLandlords();
		await service.revenueByLandlord(FIRST_PAGE, NOON);
		expect(callOf(findRevenueByLandlord)[1]).toBe(NOON);
	});

	it.each([
		[1, 20, 0, 20],
		[2, 20, 20, 20],
		[3, 10, 20, 10],
		[1, 50, 0, 50],
		[4, 50, 150, 50],
	])(
		'page %i pageSize %i cho skip %i take %i',
		async (page, pageSize, skip, take) => {
			const { service, findRevenueByLandlord } = buildLandlords();
			await service.revenueByLandlord({ page, pageSize }, NOON);
			const call = callOf(findRevenueByLandlord);
			expect(call[2]).toBe(skip);
			expect(call[3]).toBe(take);
		},
	);

	it.each([
		['from sau to', { from: '2026-12-01', to: '2026-11-01' }],
		['367 ngày', { from: '2025-11-30', to: '2026-12-01' }],
		['from sau to hôm nay mặc định', { from: '2026-12-02' }],
	])(
		'%s bị 400 VALIDATION_FAILED ở trường to và không đọc dữ liệu',
		async (_label, query) => {
			const { service, findRevenueByLandlord } = buildLandlords();
			const error = await failure(() =>
				service.revenueByLandlord({ ...query, ...FIRST_PAGE }, NOON),
			);
			expect(error.code).toBe(ErrorCode.VALIDATION_FAILED);
			expect(error.fieldErrors.map((item) => item.field)).toEqual(['to']);
			expect(findRevenueByLandlord).not.toHaveBeenCalled();
		},
	);

	it('đúng 366 ngày là hợp lệ', async () => {
		const { service, findRevenueByLandlord } = buildLandlords();
		const result = await service.revenueByLandlord(
			{ from: '2025-12-01', to: '2026-12-01', ...FIRST_PAGE },
			NOON,
		);
		expect(result.period.days).toBe(366);
		expect(findRevenueByLandlord).toHaveBeenCalledTimes(1);
	});
});
