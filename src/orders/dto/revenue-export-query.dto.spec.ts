import { AppException } from '../../common/errors/app.exception';
import { createValidationPipe } from '../../common/errors/create-validation-pipe';
import type { FieldError } from '../../common/errors/error-code';
import { RevenueExportQueryDto } from './revenue-export-query.dto';

interface Outcome {
	readonly fields: string[];
	readonly errors: readonly FieldError[];
	readonly value: unknown;
}

async function validate(query: object): Promise<Outcome> {
	try {
		const value: unknown = await createValidationPipe().transform(query, {
			type: 'query',
			metatype: RevenueExportQueryDto,
		});
		return { fields: [], errors: [], value };
	} catch (error: unknown) {
		if (error instanceof AppException) {
			const errors: readonly FieldError[] = error.fieldErrors;
			return {
				fields: [...new Set(errors.map((item) => item.field))].sort(),
				errors,
				value: undefined,
			};
		}
		throw error;
	}
}

const fieldsOf = async (query: object): Promise<string[]> =>
	(await validate(query)).fields;

describe('RevenueExportQueryDto: kỳ hợp lệ (spec 0020 AC-2)', () => {
	it.each<[string, Record<string, string>]>([
		[
			'dayRange',
			{ type: 'dayRange', from: '2026-11-01', to: '2026-11-30' },
		],
		['month', { type: 'month', month: '2026-11' }],
		['quarter', { type: 'quarter', year: '2026', quarter: '4' }],
		[
			'monthRange',
			{ type: 'monthRange', fromMonth: '2026-10', toMonth: '2027-02' },
		],
		['year', { type: 'year', year: '2026' }],
		['yearRange', { type: 'yearRange', fromYear: '2024', toYear: '2026' }],
	])('nhận %s và giữ nguyên mọi tham số là chuỗi', async (_name, query) => {
		const { fields, value } = await validate(query);
		expect(fields).toEqual([]);
		expect(value).toMatchObject(query);
		// Tham số của loại không dùng để `undefined` (không có trong query), mọi tham số đã gửi vẫn là chuỗi.
		const given = Object.values(value as Record<string, unknown>).filter(
			(item) => item !== undefined,
		);
		expect(given).toHaveLength(Object.keys(query).length);
		for (const item of given) {
			expect(typeof item).toBe('string');
		}
	});

	it.each<[string, Record<string, string>]>([
		[
			'một ngày',
			{ type: 'dayRange', from: '2026-11-30', to: '2026-11-30' },
		],
		[
			'một tháng bằng khoảng tháng',
			{ type: 'monthRange', fromMonth: '2026-11', toMonth: '2026-11' },
		],
		[
			'một năm bằng khoảng năm',
			{ type: 'yearRange', fromYear: '2026', toYear: '2026' },
		],
	])('hai đầu bằng nhau là hợp lệ: %s', async (_name, query) => {
		expect(await fieldsOf(query)).toEqual([]);
	});

	it('nhận hai biên năm 2000 và 2100 ở mọi mẫu', async () => {
		for (const query of [
			{ type: 'dayRange', from: '2000-01-01', to: '2100-12-31' },
			{ type: 'month', month: '2000-01' },
			{ type: 'month', month: '2100-12' },
			{ type: 'quarter', year: '2000', quarter: '1' },
			{ type: 'quarter', year: '2100', quarter: '4' },
			{ type: 'monthRange', fromMonth: '2000-01', toMonth: '2100-12' },
			{ type: 'year', year: '2000' },
			{ type: 'yearRange', fromYear: '2000', toYear: '2100' },
		]) {
			expect(await fieldsOf(query)).toEqual([]);
		}
	});

	it('nhận ngày 29/02 của năm nhuận và nhận đủ bốn quý', async () => {
		expect(
			await fieldsOf({
				type: 'dayRange',
				from: '2028-02-29',
				to: '2028-03-01',
			}),
		).toEqual([]);
		for (const quarter of ['1', '2', '3', '4']) {
			expect(
				await fieldsOf({ type: 'quarter', year: '2026', quarter }),
			).toEqual([]);
		}
	});
});

describe('RevenueExportQueryDto: type (spec 0020 AC-2)', () => {
	it('không gửi gì: 400 ở trường type, không có mặc định', async () => {
		expect(await fieldsOf({})).toEqual(['type']);
	});

	it.each([
		'week',
		'',
		'days',
		'Month',
		'DAYRANGE',
		'month ',
		' month',
		'null',
		'7',
	])('type=%j bị 400 ở trường type', async (type) => {
		expect(await fieldsOf({ type })).toEqual(['type']);
	});

	it('type gửi hai lần (mảng) hay là đối tượng hay số thì 400 ở trường type', async () => {
		expect(await fieldsOf({ type: ['month', 'year'] })).toEqual(['type']);
		expect(await fieldsOf({ type: ['month'] })).toEqual(['type']);
		expect(await fieldsOf({ type: { a: 'month' } })).toEqual(['type']);
		expect(await fieldsOf({ type: 1 })).toEqual(['type']);
	});

	it('type sai chỉ báo ở type, không báo thêm ở các tham số kỳ (chưa biết loại nào)', async () => {
		expect(
			await fieldsOf({
				type: 'week',
				month: 'abc',
				year: '0',
				from: 'x',
			}),
		).toEqual(['type']);
	});

	it('báo kèm câu tiếng Việt nêu đúng sáu loại', async () => {
		const { errors } = await validate({ type: 'week' });
		expect(errors).toHaveLength(1);
		expect(errors[0].message).toContain(
			'dayRange, month, quarter, monthRange, year, yearRange',
		);
	});
});

describe('RevenueExportQueryDto: thiếu tham số của loại (spec 0020 AC-2)', () => {
	it.each<[Record<string, string>, string[]]>([
		[{ type: 'dayRange' }, ['from', 'to']],
		[{ type: 'dayRange', to: '2026-11-30' }, ['from']],
		[{ type: 'dayRange', from: '2026-11-01' }, ['to']],
		[{ type: 'month' }, ['month']],
		[{ type: 'quarter' }, ['quarter', 'year']],
		[{ type: 'quarter', quarter: '4' }, ['year']],
		[{ type: 'quarter', year: '2026' }, ['quarter']],
		[{ type: 'monthRange' }, ['fromMonth', 'toMonth']],
		[{ type: 'monthRange', toMonth: '2026-12' }, ['fromMonth']],
		[{ type: 'monthRange', fromMonth: '2026-10' }, ['toMonth']],
		[{ type: 'year' }, ['year']],
		[{ type: 'yearRange' }, ['fromYear', 'toYear']],
		[{ type: 'yearRange', toYear: '2026' }, ['fromYear']],
		[{ type: 'yearRange', fromYear: '2024' }, ['toYear']],
	])('%j: 400 ở %j', async (query, fields) => {
		expect(await fieldsOf(query)).toEqual(fields);
	});
});

describe('RevenueExportQueryDto: tham số của loại khác bị từ chối (spec 0020 AC-2)', () => {
	it.each<[Record<string, string>, string[]]>([
		[{ type: 'month', month: '2026-11', year: '2026' }, ['year']],
		[{ type: 'month', month: '2026-11', quarter: '1' }, ['quarter']],
		[{ type: 'month', month: '2026-11', from: '2026-11-01' }, ['from']],
		[{ type: 'year', year: '2026', month: '2026-11' }, ['month']],
		[{ type: 'year', year: '2026', quarter: '4' }, ['quarter']],
		[{ type: 'year', year: '2026', fromYear: '2024' }, ['fromYear']],
		[
			{
				type: 'dayRange',
				from: '2026-11-01',
				to: '2026-11-30',
				fromMonth: '2026-10',
			},
			['fromMonth'],
		],
		[
			{
				type: 'dayRange',
				from: '2026-11-01',
				to: '2026-11-30',
				year: '2026',
			},
			['year'],
		],
		[
			{ type: 'quarter', year: '2026', quarter: '4', month: '2026-11' },
			['month'],
		],
		[
			{
				type: 'monthRange',
				fromMonth: '2026-10',
				toMonth: '2026-12',
				from: '2026-10-01',
			},
			['from'],
		],
		[
			{
				type: 'monthRange',
				fromMonth: '2026-10',
				toMonth: '2026-12',
				month: '2026-10',
			},
			['month'],
		],
		[
			{
				type: 'yearRange',
				fromYear: '2024',
				toYear: '2026',
				year: '2026',
			},
			['year'],
		],
		[
			{
				type: 'yearRange',
				fromYear: '2024',
				toYear: '2026',
				toMonth: '2026-12',
			},
			['toMonth'],
		],
	])('%j: 400 ở %j', async (query, fields) => {
		expect(await fieldsOf(query)).toEqual(fields);
	});

	it('gửi rỗng cho tham số của loại khác cũng bị từ chối (không bỏ qua im lặng)', async () => {
		expect(
			await fieldsOf({ type: 'month', month: '2026-11', from: '' }),
		).toEqual(['from']);
		expect(
			await fieldsOf({ type: 'year', year: '2026', quarter: '' }),
		).toEqual(['quarter']);
	});

	it('báo kèm câu nêu loại kỳ đang chọn', async () => {
		const { errors } = await validate({
			type: 'month',
			month: '2026-11',
			year: '2026',
		});
		expect(errors[0].message).toBe('Không dùng cho loại kỳ month.');
	});
});

describe('RevenueExportQueryDto: mẫu của từng tham số (spec 0020 AC-2)', () => {
	it.each([
		'2026-02-30',
		'2026-13-01',
		'1999-12-31',
		'2101-01-01',
		'21/12/2026',
		'2026-1-5',
		'2026-11-1',
		'20261101',
		'',
		' 2026-11-01',
		'2026-11-01 ',
		'2026-11-01T00:00:00Z',
		'hôm nay',
	])('from=%j bị 400 ở from', async (from) => {
		expect(
			await fieldsOf({ type: 'dayRange', from, to: '2026-12-31' }),
		).toEqual(['from']);
	});

	it.each(['2026-02-30', '2101-01-01', '', '2026-11-1'])(
		'to=%j bị 400 ở to',
		async (to) => {
			expect(
				await fieldsOf({ type: 'dayRange', from: '2026-11-01', to }),
			).toEqual(['to']);
		},
	);

	it.each([
		'2026-13',
		'2026-00',
		'2026-1',
		'2026-001',
		'202611',
		'1999-12',
		'2101-01',
		' 2026-11',
		'2026-11 ',
		'2026-11-01',
		'Nov 2026',
		'',
	])('month=%j bị 400 ở month', async (month) => {
		expect(await fieldsOf({ type: 'month', month })).toEqual(['month']);
	});

	it.each([
		'1999',
		'2101',
		'026',
		'20260',
		' 2026',
		'2026 ',
		'2026.0',
		'1e3',
		'2e3',
		'0x7EA',
		'２０２６',
		'+2026',
		'-2026',
		'',
		'năm 2026',
	])('year=%j bị 400 ở year (loại year)', async (year) => {
		expect(await fieldsOf({ type: 'year', year })).toEqual(['year']);
	});

	it.each(['1999', '2101', '026', '2026.0', ''])(
		'year=%j bị 400 ở year (loại quarter)',
		async (year) => {
			expect(
				await fieldsOf({ type: 'quarter', year, quarter: '4' }),
			).toEqual(['year']);
		},
	);

	it.each(['0', '5', '04', 'Q4', '4.0', ' 4', '4 ', '-1', '', 'a', '10'])(
		'quarter=%j bị 400 ở quarter',
		async (quarter) => {
			expect(
				await fieldsOf({ type: 'quarter', year: '2026', quarter }),
			).toEqual(['quarter']);
		},
	);

	it.each(['2026-13', '2026-1', '1999-12', ''])(
		'fromMonth và toMonth: %j bị 400 ở đúng trường',
		async (bad) => {
			expect(
				await fieldsOf({
					type: 'monthRange',
					fromMonth: bad,
					toMonth: '2026-12',
				}),
			).toEqual(['fromMonth']);
			expect(
				await fieldsOf({
					type: 'monthRange',
					fromMonth: '2026-10',
					toMonth: bad,
				}),
			).toEqual(['toMonth']);
		},
	);

	it.each(['1999', '2101', '026', '1e3', ''])(
		'fromYear và toYear: %j bị 400 ở đúng trường',
		async (bad) => {
			expect(
				await fieldsOf({
					type: 'yearRange',
					fromYear: bad,
					toYear: '2026',
				}),
			).toEqual(['fromYear']);
			expect(
				await fieldsOf({
					type: 'yearRange',
					fromYear: '2024',
					toYear: bad,
				}),
			).toEqual(['toYear']);
		},
	);

	it('báo kèm câu nêu mẫu đúng', async () => {
		const { errors } = await validate({ type: 'month', month: '2026-1' });
		expect(errors[0].message).toContain('Phải theo dạng YYYY-MM');
	});

	it('mỗi tham số sai báo ở trường của nó, mọi lỗi cùng lúc', async () => {
		expect(
			await fieldsOf({ type: 'dayRange', from: '2026-02-30', to: 'abc' }),
		).toEqual(['from', 'to']);
		expect(
			await fieldsOf({ type: 'quarter', year: '1999', quarter: '5' }),
		).toEqual(['quarter', 'year']);
	});
});

describe('RevenueExportQueryDto: không ép sang số, từ chối mảng và kiểu khác (spec 0020 AC-2)', () => {
	it('tham số gửi hai lần (mảng), kể cả khi mỗi giá trị đều hợp lệ, bị 400 ở đúng trường', async () => {
		expect(
			await fieldsOf({ type: 'year', year: ['2026', '2027'] }),
		).toEqual(['year']);
		expect(await fieldsOf({ type: 'year', year: ['2026'] })).toEqual([
			'year',
		]);
		expect(await fieldsOf({ type: 'month', month: ['2026-11'] })).toEqual([
			'month',
		]);
		expect(
			await fieldsOf({
				type: 'dayRange',
				from: ['2026-11-01', '2026-11-02'],
				to: '2026-11-30',
			}),
		).toEqual(['from']);
	});

	it('số thật hay đối tượng thay cho chuỗi bị 400', async () => {
		expect(await fieldsOf({ type: 'year', year: 2026 })).toEqual(['year']);
		expect(await fieldsOf({ type: 'year', year: { a: '2026' } })).toEqual([
			'year',
		]);
		expect(
			await fieldsOf({ type: 'quarter', year: '2026', quarter: 4 }),
		).toEqual(['quarter']);
	});

	it('giá trị nhận được vẫn là chuỗi, không bị ép sang số', async () => {
		const { value } = await validate({
			type: 'quarter',
			year: '2026',
			quarter: '4',
		});
		const dto = value as RevenueExportQueryDto;
		expect(dto.year).toBe('2026');
		expect(dto.quarter).toBe('4');
	});
});

describe('RevenueExportQueryDto: kỳ ngược báo ở trường kết thúc (spec 0020 AC-2)', () => {
	it('from sau to báo ở to', async () => {
		const { fields, errors } = await validate({
			type: 'dayRange',
			from: '2026-12-01',
			to: '2026-11-30',
		});
		expect(fields).toEqual(['to']);
		expect(errors[0].message).toBe('Không được trước trường from.');
	});

	it('fromMonth sau toMonth báo ở toMonth', async () => {
		const { fields, errors } = await validate({
			type: 'monthRange',
			fromMonth: '2026-12',
			toMonth: '2026-11',
		});
		expect(fields).toEqual(['toMonth']);
		expect(errors[0].message).toBe('Không được trước trường fromMonth.');
	});

	it('fromYear sau toYear báo ở toYear', async () => {
		expect(
			await fieldsOf({
				type: 'yearRange',
				fromYear: '2027',
				toYear: '2026',
			}),
		).toEqual(['toYear']);
	});

	it('sai một ngày là kỳ ngược; cùng tháng khác ngày thì không', async () => {
		expect(
			await fieldsOf({
				type: 'dayRange',
				from: '2026-11-30',
				to: '2026-11-29',
			}),
		).toEqual(['to']);
		expect(
			await fieldsOf({
				type: 'dayRange',
				from: '2026-11-29',
				to: '2026-11-30',
			}),
		).toEqual([]);
	});

	it('qua ranh năm: 2026-12 đến 2027-01 hợp lệ, 2027-01 đến 2026-12 là kỳ ngược', async () => {
		expect(
			await fieldsOf({
				type: 'monthRange',
				fromMonth: '2026-12',
				toMonth: '2027-01',
			}),
		).toEqual([]);
		expect(
			await fieldsOf({
				type: 'monthRange',
				fromMonth: '2027-01',
				toMonth: '2026-12',
			}),
		).toEqual(['toMonth']);
	});

	it('một đầu sai dạng thì chỉ báo lỗi dạng của nó, không thêm lỗi kỳ ngược', async () => {
		expect(
			await fieldsOf({
				type: 'dayRange',
				from: '2026-02-30',
				to: '2026-01-01',
			}),
		).toEqual(['from']);
		expect(
			await fieldsOf({ type: 'dayRange', from: '2026-11-01', to: 'abc' }),
		).toEqual(['to']);
	});
});

describe('RevenueExportQueryDto: days và tham số lạ (spec 0020 AC-2)', () => {
	it('days không còn được nhận: báo ở days, kể cả khi kỳ đã đúng', async () => {
		expect(
			await fieldsOf({ type: 'month', month: '2026-11', days: '30' }),
		).toEqual(['days']);
		expect(
			await fieldsOf({ type: 'month', month: '2026-11', days: '7' }),
		).toEqual(['days']);
	});

	it('chỉ gửi days: báo cả days và type (thiếu loại kỳ)', async () => {
		expect(await fieldsOf({ days: '30' })).toEqual(['days', 'type']);
	});

	it('từ chối tham số lạ, kể cả của GET /orders/revenue và của danh sách, kèm tên từng trường', async () => {
		expect(
			await fieldsOf({
				type: 'dayRange',
				from: '2026-11-01',
				to: '2026-11-30',
				groupBy: 'day',
				status: 'paid',
				page: '2',
			}),
		).toEqual(['groupBy', 'page', 'status']);
	});

	it('tham số lạ và tham số kỳ sai cùng lúc báo cả hai', async () => {
		expect(
			await fieldsOf({ type: 'month', month: '2026-13', sort: 'asc' }),
		).toEqual(['month', 'sort']);
	});
});
