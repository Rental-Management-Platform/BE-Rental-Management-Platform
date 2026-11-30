import type { PrismaService } from '../database/prisma.service';
import { PlansRepository } from './plans.repository';

describe('PlansRepository.findAllActive (spec 0020 AC-5)', () => {
	function build(rows: unknown[] = []) {
		const findMany = jest.fn(() => Promise.resolve(rows));
		const count = jest.fn(() => Promise.resolve(rows.length));
		const repository = new PlansRepository({
			plan: { findMany, count },
		} as unknown as PrismaService);
		return { repository, findMany, count };
	}

	it('đọc đúng các gói đang bán, theo thứ tự bảng giá, không phân trang', async () => {
		const rows = [{ id: 'a' }, { id: 'b' }];
		const { repository, findMany, count } = build(rows);

		await expect(repository.findAllActive()).resolves.toBe(rows);

		expect(findMany).toHaveBeenCalledTimes(1);
		expect(findMany).toHaveBeenCalledWith({
			where: { isActive: true },
			orderBy: [{ price: 'asc' }, { name: 'asc' }],
		});
		const args = (findMany.mock.calls as unknown as unknown[][])[0][0];
		expect(args).not.toHaveProperty('skip');
		expect(args).not.toHaveProperty('take');
		expect(count).not.toHaveBeenCalled();
	});

	it('không có gói đang bán nào thì trả danh sách rỗng', async () => {
		const { repository } = build([]);
		await expect(repository.findAllActive()).resolves.toEqual([]);
	});

	it('cùng thứ tự với bảng giá công khai (findActivePage)', async () => {
		const { repository, findMany } = build([]);
		await repository.findAllActive();
		await repository.findActivePage(0, 20);
		const calls = findMany.mock.calls as unknown as {
			orderBy: unknown;
			where: unknown;
		}[][];
		expect(calls[0][0].orderBy).toEqual(calls[1][0].orderBy);
		expect(calls[0][0].where).toEqual(calls[1][0].where);
	});
});
