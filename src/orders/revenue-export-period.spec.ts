import {
	isRevenueExportType,
	REVENUE_EXPORT_TYPES,
	resolveExportPeriod,
} from './revenue-export-period';
import type { RevenueExportSelection } from './revenue-export-period';

describe('sáu loại kỳ (spec 0020 AC-2)', () => {
	it('đúng sáu loại, theo thứ tự của spec', () => {
		expect([...REVENUE_EXPORT_TYPES]).toEqual([
			'dayRange',
			'month',
			'quarter',
			'monthRange',
			'year',
			'yearRange',
		]);
	});

	it('isRevenueExportType nhận đúng sáu chuỗi và từ chối mọi thứ khác, kể cả `days`', () => {
		for (const type of REVENUE_EXPORT_TYPES) {
			expect(isRevenueExportType(type)).toBe(true);
		}
		for (const bad of [
			'days',
			'week',
			'',
			'Month',
			'DAYRANGE',
			'month ',
			undefined,
			null,
			7,
			['month'],
		]) {
			expect(isRevenueExportType(bad)).toBe(false);
		}
	});
});

describe('resolveExportPeriod: dayRange (spec 0020 AC-3)', () => {
	it('lấy nguyên hai ngày, không nhãn, tên file có hai ngày', () => {
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2026-11-24',
				to: '2026-11-30',
			}),
		).toEqual({
			from: '2026-11-24',
			to: '2026-11-30',
			days: 7,
			label: null,
			fileName: 'doanh-thu-2026-11-24-den-2026-11-30.xlsx',
		});
	});

	it('một ngày là kỳ 1 ngày (hai đầu bằng nhau hợp lệ)', () => {
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2026-11-30',
				to: '2026-11-30',
			}),
		).toMatchObject({ from: '2026-11-30', to: '2026-11-30', days: 1 });
	});

	it('qua ranh tháng, năm và tháng 2 năm nhuận, đếm ngày theo lịch', () => {
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2026-12-28',
				to: '2027-01-03',
			}).days,
		).toBe(7);
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2028-02-20',
				to: '2028-03-10',
			}).days,
		).toBe(20); // 10 ngày của tháng 2 (20 đến 29) cộng 10 ngày của tháng 3
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2026-02-20',
				to: '2026-03-10',
			}).days,
		).toBe(19);
	});

	it('một năm lịch tính cả hai đầu: 365 ngày thường, 366 ngày nhuận', () => {
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2026-01-01',
				to: '2026-12-31',
			}).days,
		).toBe(365);
		expect(
			resolveExportPeriod({
				type: 'dayRange',
				from: '2028-01-01',
				to: '2028-12-31',
			}).days,
		).toBe(366);
	});
});

describe('resolveExportPeriod: month (spec 0020 AC-3, AC-4)', () => {
	it.each([
		['2026-01', '2026-01-31', 31],
		['2026-02', '2026-02-28', 28],
		['2028-02', '2028-02-29', 29],
		['2100-02', '2100-02-28', 28], // 2100 không nhuận (chia hết cho 100, không chia hết cho 400)
		['2000-02', '2000-02-29', 29], // 2000 nhuận (chia hết cho 400)
		['2026-04', '2026-04-30', 30],
		['2026-11', '2026-11-30', 30],
		['2026-12', '2026-12-31', 31],
		['2100-12', '2100-12-31', 31],
	])('month=%s kết thúc %s (%d ngày)', (month, to, days) => {
		expect(resolveExportPeriod({ type: 'month', month })).toEqual({
			from: `${month}-01`,
			to,
			days,
			label: `tháng ${month.slice(5)}/${month.slice(0, 4)}`,
			fileName: `doanh-thu-thang-${month}.xlsx`,
		});
	});

	it('nhãn có số 0 đệm: tháng 03 hiện là `tháng 03/2026`', () => {
		expect(
			resolveExportPeriod({ type: 'month', month: '2026-03' }).label,
		).toBe('tháng 03/2026');
	});
});

describe('resolveExportPeriod: quarter (quý dương lịch, spec 0020 AC-3)', () => {
	it.each([
		['2026', '1', '2026-01-01', '2026-03-31', 90],
		['2026', '2', '2026-04-01', '2026-06-30', 91],
		['2026', '3', '2026-07-01', '2026-09-30', 92],
		['2026', '4', '2026-10-01', '2026-12-31', 92],
		['2028', '1', '2028-01-01', '2028-03-31', 91], // quý 1 năm nhuận dài hơn một ngày
		['2028', '4', '2028-10-01', '2028-12-31', 92],
		['2100', '4', '2100-10-01', '2100-12-31', 92],
	])(
		'year=%s quarter=%s là %s đến %s (%d ngày)',
		(year, quarter, from, to, days) => {
			expect(
				resolveExportPeriod({ type: 'quarter', year, quarter }),
			).toEqual({
				from,
				to,
				days,
				label: `quý ${quarter}/${year}`,
				fileName: `doanh-thu-quy-${year}-Q${quarter}.xlsx`,
			});
		},
	);

	it('quý 4 không phải tháng 9 đến 11: bắt đầu đúng ngày 1 tháng 10', () => {
		expect(
			resolveExportPeriod({ type: 'quarter', year: '2026', quarter: '4' })
				.from,
		).toBe('2026-10-01');
	});

	it('bốn quý của một năm nối liền nhau, không chồng và không hở, và cộng đúng số ngày của năm', () => {
		for (const year of ['2026', '2028']) {
			const quarters = ['1', '2', '3', '4'].map((quarter) =>
				resolveExportPeriod({ type: 'quarter', year, quarter }),
			);
			expect(quarters[0].from).toBe(`${year}-01-01`);
			expect(quarters[3].to).toBe(`${year}-12-31`);
			for (let i = 1; i < 4; i += 1) {
				const previousEnd = new Date(
					`${quarters[i - 1].to}T00:00:00.000Z`,
				);
				const start = new Date(`${quarters[i].from}T00:00:00.000Z`);
				expect(start.getTime() - previousEnd.getTime()).toBe(
					86_400_000,
				);
			}
			expect(quarters.reduce((total, q) => total + q.days, 0)).toBe(
				resolveExportPeriod({ type: 'year', year }).days,
			);
		}
	});
});

describe('resolveExportPeriod: monthRange (spec 0020 AC-3)', () => {
	it('từ ngày 1 của tháng đầu đến ngày cuối của tháng cuối, qua ranh năm', () => {
		expect(
			resolveExportPeriod({
				type: 'monthRange',
				fromMonth: '2026-11',
				toMonth: '2027-02',
			}),
		).toEqual({
			from: '2026-11-01',
			to: '2027-02-28',
			days: 120,
			label: 'tháng 11/2026 đến tháng 02/2027',
			fileName: 'doanh-thu-thang-2026-11-den-2027-02.xlsx',
		});
	});

	it('hai đầu bằng nhau là đúng một tháng', () => {
		expect(
			resolveExportPeriod({
				type: 'monthRange',
				fromMonth: '2026-11',
				toMonth: '2026-11',
			}),
		).toMatchObject({ from: '2026-11-01', to: '2026-11-30', days: 30 });
	});

	it('tháng cuối gồm đủ tháng: không thiếu tháng cuối (tháng 2 nhuận kết thúc 29)', () => {
		expect(
			resolveExportPeriod({
				type: 'monthRange',
				fromMonth: '2028-01',
				toMonth: '2028-02',
			}),
		).toMatchObject({ from: '2028-01-01', to: '2028-02-29', days: 60 });
	});
});

describe('resolveExportPeriod: year và yearRange (spec 0020 AC-3)', () => {
	it.each([
		['2026', 365],
		['2028', 366],
		['2100', 365],
		['2000', 366],
	])('year=%s có %d ngày, 01/01 đến 31/12', (year, days) => {
		expect(resolveExportPeriod({ type: 'year', year })).toEqual({
			from: `${year}-01-01`,
			to: `${year}-12-31`,
			days,
			label: `năm ${year}`,
			fileName: `doanh-thu-nam-${year}.xlsx`,
		});
	});

	it('khoảng năm gồm cả năm cuối: 2024 đến 2026 là 366 + 365 + 365 ngày', () => {
		expect(
			resolveExportPeriod({
				type: 'yearRange',
				fromYear: '2024',
				toYear: '2026',
			}),
		).toEqual({
			from: '2024-01-01',
			to: '2026-12-31',
			days: 1096,
			label: 'năm 2024 đến năm 2026',
			fileName: 'doanh-thu-nam-2024-den-2026.xlsx',
		});
	});

	it('hai đầu bằng nhau là đúng một năm', () => {
		expect(
			resolveExportPeriod({
				type: 'yearRange',
				fromYear: '2026',
				toYear: '2026',
			}),
		).toMatchObject({ from: '2026-01-01', to: '2026-12-31', days: 365 });
	});

	it('kỳ dài nhất hợp lệ: 2000 đến 2100', () => {
		const period = resolveExportPeriod({
			type: 'yearRange',
			fromYear: '2000',
			toYear: '2100',
		});
		expect(period.from).toBe('2000-01-01');
		expect(period.to).toBe('2100-12-31');
		// 101 năm có 25 năm nhuận trong 2000 đến 2100 (2000, 2004, ..., 2096; 2100 không nhuận).
		expect(period.days).toBe(101 * 365 + 25);
	});
});

describe('AC-13: mọi loại chỉ là cách viết hai ngày', () => {
	const cases: [string, RevenueExportSelection][] = [
		['month', { type: 'month', month: '2026-11' }],
		['month nhuận', { type: 'month', month: '2028-02' }],
		['quarter', { type: 'quarter', year: '2026', quarter: '4' }],
		[
			'monthRange',
			{ type: 'monthRange', fromMonth: '2026-11', toMonth: '2027-02' },
		],
		['year', { type: 'year', year: '2028' }],
		['yearRange', { type: 'yearRange', fromYear: '2024', toYear: '2026' }],
	];

	it.each(cases)(
		'%s cho đúng from, to, days như dayRange của hai ngày đó; chỉ nhãn và tên file khác',
		(_name, selection) => {
			const period = resolveExportPeriod(selection);
			const asDays = resolveExportPeriod({
				type: 'dayRange',
				from: period.from,
				to: period.to,
			});
			expect({
				from: asDays.from,
				to: asDays.to,
				days: asDays.days,
			}).toEqual({
				from: period.from,
				to: period.to,
				days: period.days,
			});
			expect(period.label).not.toBeNull();
			expect(asDays.label).toBeNull();
			expect(period.fileName).not.toBe(asDays.fileName);
		},
	);
});

describe('tên file (spec 0020 AC-1)', () => {
	it('chỉ ký tự ASCII in được, không khoảng trắng, đuôi .xlsx, cho cả sáu loại', () => {
		const names = [
			resolveExportPeriod({
				type: 'dayRange',
				from: '2026-11-01',
				to: '2026-11-30',
			}),
			resolveExportPeriod({ type: 'month', month: '2026-11' }),
			resolveExportPeriod({
				type: 'quarter',
				year: '2026',
				quarter: '4',
			}),
			resolveExportPeriod({
				type: 'monthRange',
				fromMonth: '2026-10',
				toMonth: '2026-12',
			}),
			resolveExportPeriod({ type: 'year', year: '2026' }),
			resolveExportPeriod({
				type: 'yearRange',
				fromYear: '2024',
				toYear: '2026',
			}),
		].map((period) => period.fileName);
		expect(names).toEqual([
			'doanh-thu-2026-11-01-den-2026-11-30.xlsx',
			'doanh-thu-thang-2026-11.xlsx',
			'doanh-thu-quy-2026-Q4.xlsx',
			'doanh-thu-thang-2026-10-den-2026-12.xlsx',
			'doanh-thu-nam-2026.xlsx',
			'doanh-thu-nam-2024-den-2026.xlsx',
		]);
		for (const name of names) {
			expect(name).toMatch(/^[A-Za-z0-9-]+\.xlsx$/);
		}
	});
});

describe('resolveExportPeriod không dùng đồng hồ (spec 0020 AC-3)', () => {
	afterEach(() => {
		jest.useRealTimers();
	});

	it('cùng lựa chọn ở hai thời điểm xa nhau (cả hai phía nửa đêm giờ Việt Nam) cho đúng cùng một kỳ', () => {
		const selection: RevenueExportSelection = {
			type: 'month',
			month: '2026-11',
		};
		jest.useFakeTimers({ now: new Date('2026-11-30T16:59:59.999Z') });
		const before = resolveExportPeriod(selection);
		jest.setSystemTime(new Date('2031-06-01T17:00:00.000Z'));
		const after = resolveExportPeriod(selection);
		expect(after).toEqual(before);
	});

	it('kỳ ở tương lai và kỳ đang diễn ra đều hợp lệ, không bị cắt ở hôm nay', () => {
		jest.useFakeTimers({ now: new Date('2026-11-15T05:00:00.000Z') });
		expect(
			resolveExportPeriod({ type: 'month', month: '2026-11' }).to,
		).toBe('2026-11-30');
		expect(resolveExportPeriod({ type: 'year', year: '2100' }).to).toBe(
			'2100-12-31',
		);
	});
});

describe('lỗi lập trình (DTO đã chặn lựa chọn sai trước khi tới đây)', () => {
	it.each<[string, RevenueExportSelection]>([
		['dayRange thiếu from', { type: 'dayRange', to: '2026-11-30' }],
		['dayRange thiếu to', { type: 'dayRange', from: '2026-11-01' }],
		['month thiếu month', { type: 'month' }],
		['quarter thiếu year', { type: 'quarter', quarter: '4' }],
		['quarter thiếu quarter', { type: 'quarter', year: '2026' }],
		[
			'monthRange thiếu toMonth',
			{ type: 'monthRange', fromMonth: '2026-11' },
		],
		['year thiếu year', { type: 'year' }],
		['yearRange thiếu fromYear', { type: 'yearRange', toYear: '2026' }],
	])('%s ném RangeError, không đoán giá trị', (_name, selection) => {
		expect(() => resolveExportPeriod(selection)).toThrow(RangeError);
	});

	it.each(['0', '5', 'x', '1.5', ''])(
		'quý %j ngoài 1 đến 4 ném RangeError',
		(quarter) => {
			expect(() =>
				resolveExportPeriod({ type: 'quarter', year: '2026', quarter }),
			).toThrow(RangeError);
		},
	);

	it.each<[string, RevenueExportSelection]>([
		[
			'dayRange ngược',
			{ type: 'dayRange', from: '2026-12-01', to: '2026-11-30' },
		],
		[
			'monthRange ngược',
			{ type: 'monthRange', fromMonth: '2026-12', toMonth: '2026-11' },
		],
		[
			'yearRange ngược',
			{ type: 'yearRange', fromYear: '2027', toYear: '2026' },
		],
	])('%s ném RangeError', (_name, selection) => {
		expect(() => resolveExportPeriod(selection)).toThrow(RangeError);
	});
});
