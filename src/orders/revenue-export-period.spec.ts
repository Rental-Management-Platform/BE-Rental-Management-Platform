import {
	DEFAULT_REVENUE_EXPORT_DAYS,
	REVENUE_EXPORT_DAYS,
	resolveExportPeriod,
} from './revenue-export-period';

/** Giữa trưa giờ Việt Nam ngày 30/11/2026 (05:00 UTC). */
const NOON = new Date('2026-11-30T05:00:00.000Z');

describe('hằng của kỳ xuất (spec 0020 AC-2)', () => {
	it('đúng bốn kỳ là chuỗi và mặc định là 30', () => {
		expect([...REVENUE_EXPORT_DAYS]).toEqual(['7', '30', '90', '365']);
		expect(DEFAULT_REVENUE_EXPORT_DAYS).toBe('30');
		expect(REVENUE_EXPORT_DAYS).toContain(DEFAULT_REVENUE_EXPORT_DAYS);
	});
});

describe('resolveExportPeriod (spec 0020 AC-3)', () => {
	it.each([
		[7, '2026-11-24'],
		[30, '2026-11-01'],
		[90, '2026-09-02'],
		[365, '2025-12-01'],
	])(
		'gọi ngày 2026-11-30 với %d ngày thì from là %s và to là hôm nay',
		(days, from) => {
			expect(resolveExportPeriod(days, NOON)).toEqual({
				from,
				to: '2026-11-30',
				days,
			});
		},
	);

	it('lùi N trừ 1 ngày chứ không phải N: kỳ 7 ngày có đúng 7 ngày lịch tính cả hai đầu', () => {
		const { from, to } = resolveExportPeriod(7, NOON);
		const spanMs =
			Date.parse(`${to}T00:00:00.000Z`) -
			Date.parse(`${from}T00:00:00.000Z`);
		expect(spanMs / 86_400_000 + 1).toBe(7);
	});

	it('to đổi đúng ở mili giây 17:00:00.000Z, không phải nửa đêm UTC', () => {
		expect(
			resolveExportPeriod(7, new Date('2026-11-30T16:59:59.999Z')),
		).toEqual({ from: '2026-11-24', to: '2026-11-30', days: 7 });
		expect(
			resolveExportPeriod(7, new Date('2026-11-30T17:00:00.000Z')),
		).toEqual({ from: '2026-11-25', to: '2026-12-01', days: 7 });
		// Nửa đêm UTC vẫn là cùng một ngày giờ Việt Nam (07:00).
		expect(
			resolveExportPeriod(7, new Date('2026-11-30T00:00:00.000Z')).to,
		).toBe('2026-11-30');
	});

	it('qua tháng 2 năm nhuận và qua ranh năm', () => {
		expect(
			resolveExportPeriod(7, new Date('2024-03-05T05:00:00.000Z')),
		).toEqual({ from: '2024-02-28', to: '2024-03-05', days: 7 });
		expect(
			resolveExportPeriod(7, new Date('2026-01-03T05:00:00.000Z')),
		).toEqual({ from: '2025-12-28', to: '2026-01-03', days: 7 });
		// Năm nhuận có 366 ngày, kỳ 365 ngày kết thúc 31/12 bắt đầu từ 02/01.
		expect(
			resolveExportPeriod(365, new Date('2024-12-31T05:00:00.000Z')),
		).toEqual({ from: '2024-01-02', to: '2024-12-31', days: 365 });
		expect(
			resolveExportPeriod(365, new Date('2025-12-31T05:00:00.000Z')),
		).toEqual({ from: '2025-01-01', to: '2025-12-31', days: 365 });
	});

	it('kỳ một ngày là đúng hôm nay', () => {
		expect(resolveExportPeriod(1, NOON)).toEqual({
			from: '2026-11-30',
			to: '2026-11-30',
			days: 1,
		});
	});

	it.each([0, -7, 7.5, Number.NaN])(
		'số ngày %d không nguyên dương là lỗi lập trình (RangeError)',
		(days) => {
			expect(() => resolveExportPeriod(days, NOON)).toThrow(RangeError);
		},
	);
});
