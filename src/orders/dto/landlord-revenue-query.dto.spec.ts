import { AppException } from '../../common/errors/app.exception';
import { createValidationPipe } from '../../common/errors/create-validation-pipe';
import type { FieldError } from '../../common/errors/error-code';
import { LandlordRevenueQueryDto } from './landlord-revenue-query.dto';

async function validate(
	query: object,
): Promise<{ fields: string[]; value: unknown }> {
	try {
		const value: unknown = await createValidationPipe().transform(query, {
			type: 'query',
			metatype: LandlordRevenueQueryDto,
		});
		return { fields: [], value };
	} catch (error: unknown) {
		if (error instanceof AppException) {
			const errors: readonly FieldError[] = error.fieldErrors;
			return {
				fields: [...new Set(errors.map((item) => item.field))],
				value: undefined,
			};
		}
		throw error;
	}
}

describe('LandlordRevenueQueryDto (spec 0022 AC-2, AC-7)', () => {
	it('không tham số nào là hợp lệ: from và to tùy chọn, page mặc định 1 và pageSize mặc định 20', async () => {
		const { fields, value } = await validate({});
		expect(fields).toEqual([]);
		const query = value as LandlordRevenueQueryDto;
		expect(query.from).toBeUndefined();
		expect(query.to).toBeUndefined();
		expect(query.page).toBe(1);
		expect(query.pageSize).toBe(20);
	});

	it('chấp nhận from, to, page và pageSize, đổi page và pageSize sang số', async () => {
		const { fields, value } = await validate({
			from: '2026-11-02',
			to: '2026-12-01',
			page: '3',
			pageSize: '50',
		});
		expect(fields).toEqual([]);
		expect(value).toMatchObject({
			from: '2026-11-02',
			to: '2026-12-01',
			page: 3,
			pageSize: 50,
		});
	});

	it('chấp nhận hai biên năm 2000 và 2100', async () => {
		expect(
			(await validate({ from: '2000-01-01', to: '2100-12-31' })).fields,
		).toEqual([]);
	});

	it('không kiểm from không sau to ở DTO: việc đó thuộc resolveStatPeriod (báo ở trường to)', async () => {
		expect(
			(await validate({ from: '2026-12-01', to: '2026-11-01' })).fields,
		).toEqual([]);
	});

	it.each([
		['from', '2026-02-30'],
		['from', '1999-12-31'],
		['from', '2101-01-01'],
		['to', '21/12/2026'],
		['to', '2026-1-5'],
		['to', 'hôm nay'],
		['from', ''],
		['to', '2026-13-01'],
	])('%s=%j bị 400 ở đúng trường đó', async (field, value) => {
		expect((await validate({ [field]: value })).fields).toEqual([field]);
	});

	it.each([
		['page', '0'],
		['page', '-1'],
		['page', '1.5'],
		['page', 'abc'],
		['pageSize', '0'],
		['pageSize', '51'],
		['pageSize', 'abc'],
	])('%s=%j bị 400 ở đúng trường đó', async (field, value) => {
		expect((await validate({ [field]: value })).fields).toEqual([field]);
	});

	it('mỗi trường sai báo ở trường của nó', async () => {
		const { fields } = await validate({
			from: '2026-02-30',
			to: 'abc',
			pageSize: '51',
		});
		expect(fields.sort()).toEqual(['from', 'pageSize', 'to']);
	});

	it.each([
		['sort'],
		['landlordId'],
		['planId'],
		['status'],
		['groupBy'],
		['days'],
	])('tham số lạ %s bị 400', async (name) => {
		const { fields } = await validate({ [name]: 'x' });
		expect(fields).toEqual([name]);
	});
});
