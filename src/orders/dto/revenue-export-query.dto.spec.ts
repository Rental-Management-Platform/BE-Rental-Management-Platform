import { AppException } from '../../common/errors/app.exception';
import { createValidationPipe } from '../../common/errors/create-validation-pipe';
import type { FieldError } from '../../common/errors/error-code';
import { RevenueExportQueryDto } from './revenue-export-query.dto';

async function validate(
	query: object,
): Promise<{ fields: string[]; value: unknown }> {
	try {
		const value: unknown = await createValidationPipe().transform(query, {
			type: 'query',
			metatype: RevenueExportQueryDto,
		});
		return { fields: [], value };
	} catch (error: unknown) {
		if (error instanceof AppException) {
			const errors: readonly FieldError[] = error.fieldErrors;
			return {
				fields: [...new Set(errors.map((item) => item.field))].sort(),
				value: undefined,
			};
		}
		throw error;
	}
}

describe('RevenueExportQueryDto (spec 0020 AC-2)', () => {
	it('không gửi days: mặc định là chuỗi 30', async () => {
		const { fields, value } = await validate({});
		expect(fields).toEqual([]);
		expect((value as RevenueExportQueryDto).days).toBe('30');
	});

	it.each(['7', '30', '90', '365'])(
		'nhận days=%s và giữ nguyên là chuỗi',
		async (days) => {
			const { fields, value } = await validate({ days });
			expect(fields).toEqual([]);
			expect((value as RevenueExportQueryDto).days).toBe(days);
		},
	);

	it.each([
		['14'],
		['0'],
		['-7'],
		['7.5'],
		['abc'],
		[''],
		['030'],
		['3e1'],
		['0x1E'],
		[' 30'],
		['30 '],
		['+30'],
		['３０'],
		['null'],
	])('từ chối days=%j bằng 400 ở trường days', async (days) => {
		expect((await validate({ days })).fields).toEqual(['days']);
	});

	it('từ chối days gửi hai lần (mảng), cả khi mỗi giá trị đều hợp lệ', async () => {
		expect((await validate({ days: ['7', '30'] })).fields).toEqual([
			'days',
		]);
		expect((await validate({ days: ['30'] })).fields).toEqual(['days']);
	});

	it('từ chối days dạng đối tượng hay số thật', async () => {
		expect((await validate({ days: { a: '7' } })).fields).toEqual(['days']);
		expect((await validate({ days: 30 })).fields).toEqual(['days']);
	});

	it('từ chối tham số lạ, kể cả của GET /orders/revenue, kèm tên từng trường', async () => {
		expect(
			(
				await validate({
					from: '2026-11-01',
					to: '2026-11-30',
					groupBy: 'day',
				})
			).fields,
		).toEqual(['from', 'groupBy', 'to']);
		expect((await validate({ days: '7', page: '2' })).fields).toEqual([
			'page',
		]);
	});

	it('days sai và tham số lạ cùng lúc báo cả hai trường', async () => {
		expect(
			(await validate({ days: '14', from: '2026-11-01' })).fields,
		).toEqual(['days', 'from']);
	});
});
