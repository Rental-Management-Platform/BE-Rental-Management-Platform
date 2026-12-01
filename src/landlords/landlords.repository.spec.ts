import type { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { LandlordsRepository } from './landlords.repository';

describe('LandlordsRepository.findActiveLandlord (spec 0005 AC-2)', () => {
	it('chủ trọ hợp lệ là landlord, active, chưa xóa mềm; chỉ chọn id, tên, ngày tham gia', async () => {
		const row = { id: 'a', name: 'Nam', createdAt: new Date() };
		const findFirst = jest.fn(() => Promise.resolve(row));
		const repository = new LandlordsRepository({
			user: { findFirst },
		} as unknown as PrismaService);
		await expect(repository.findActiveLandlord('a')).resolves.toBe(row);
		expect(findFirst).toHaveBeenCalledWith({
			where: {
				id: 'a',
				accountType: 'landlord',
				status: 'active',
				deletedAt: null,
			},
			select: { id: true, name: true, createdAt: true },
		});
	});

	it('không có dòng thì null', async () => {
		const repository = new LandlordsRepository({
			user: { findFirst: jest.fn(() => Promise.resolve(null)) },
		} as unknown as PrismaService);
		await expect(repository.findActiveLandlord('b')).resolves.toBeNull();
	});
});

describe('LandlordsRepository.countActiveFollowers (spec 0005 AC-3)', () => {
	it('đếm dòng follows của chủ trọ mà người theo dõi đang active và chưa xóa mềm', async () => {
		const count = jest.fn(() => Promise.resolve(12));
		const repository = new LandlordsRepository({
			follow: { count },
		} as unknown as PrismaService);
		await expect(repository.countActiveFollowers('chu-1')).resolves.toBe(
			12,
		);
		expect(count).toHaveBeenCalledWith({
			where: {
				landlordId: 'chu-1',
				user: { status: 'active', deletedAt: null },
			},
		});
	});
});

describe('LandlordsRepository.isFollowing (spec 0005 AC-1)', () => {
	function build(row: { userId: string } | null) {
		const findUnique = jest.fn(() => Promise.resolve(row));
		const repository = new LandlordsRepository({
			follow: { findUnique },
		} as unknown as PrismaService);
		return { repository, findUnique };
	}

	it('tra đúng cặp (người theo dõi, chủ trọ) theo khóa chính; có dòng thì true', async () => {
		const { repository, findUnique } = build({ userId: 'u1' });
		await expect(repository.isFollowing('u1', 'chu-1')).resolves.toBe(true);
		expect(findUnique).toHaveBeenCalledWith({
			where: { userId_landlordId: { userId: 'u1', landlordId: 'chu-1' } },
			select: { userId: true },
		});
	});

	it('không có dòng thì false', async () => {
		await expect(
			build(null).repository.isFollowing('u1', 'chu-1'),
		).resolves.toBe(false);
	});
});

describe('LandlordsRepository.addFollow (spec 0005 AC-6)', () => {
	it('ghi một dòng bằng createMany với skipDuplicates: cặp đã có thì không lỗi, không thêm dòng và trả false', async () => {
		const createMany = jest.fn(() => Promise.resolve({ count: 0 }));
		const repository = new LandlordsRepository({
			follow: { createMany },
		} as unknown as PrismaService);
		await expect(repository.addFollow('u1', 'chu-1')).resolves.toBe(false);
		expect(createMany).toHaveBeenCalledWith({
			data: [{ userId: 'u1', landlordId: 'chu-1' }],
			skipDuplicates: true,
		});
	});

	it('dòng mới được chèn (count là 1) thì trả true: nơi gọi chỉ ghi thông báo ở trường hợp này (spec 0021 AC-2)', async () => {
		const createMany = jest.fn(() => Promise.resolve({ count: 1 }));
		const repository = new LandlordsRepository({
			follow: { createMany },
		} as unknown as PrismaService);
		await expect(repository.addFollow('u1', 'chu-1')).resolves.toBe(true);
	});

	it('có tx thì ghi bằng giao dịch đó, không chạm PrismaService (spec 0021 AC-7)', async () => {
		const outside = jest.fn(() => Promise.resolve({ count: 1 }));
		const inside = jest.fn(() => Promise.resolve({ count: 1 }));
		const repository = new LandlordsRepository({
			follow: { createMany: outside },
		} as unknown as PrismaService);
		const tx = {
			follow: { createMany: inside },
		} as unknown as Prisma.TransactionClient;
		await repository.addFollow('u1', 'chu-1', tx);
		expect(inside).toHaveBeenCalledTimes(1);
		expect(outside).not.toHaveBeenCalled();
	});
});

describe('LandlordsRepository.removeFollow (spec 0005 AC-7)', () => {
	it('xóa đúng cặp bằng deleteMany: không có dòng nào cũng không lỗi', async () => {
		const deleteMany = jest.fn(() => Promise.resolve({ count: 0 }));
		const repository = new LandlordsRepository({
			follow: { deleteMany },
		} as unknown as PrismaService);
		await expect(
			repository.removeFollow('u1', 'chu-1'),
		).resolves.toBeUndefined();
		expect(deleteMany).toHaveBeenCalledWith({
			where: { userId: 'u1', landlordId: 'chu-1' },
		});
	});
});
