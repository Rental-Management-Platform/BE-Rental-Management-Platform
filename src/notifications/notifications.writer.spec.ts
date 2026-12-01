import type { Prisma } from '../generated/prisma/client';
import {
	LANDLORD_ID,
	LISTING_ID,
	ORDER_ID,
	REPORT_ID,
	REVIEW_ID,
	TENANT_ID,
} from './notifications.fixtures';
import type { NotificationsRepository } from './notifications.repository';
import { NotificationsWriter } from './notifications.writer';

const tx = { marker: 'tx' } as unknown as Prisma.TransactionClient;

function build() {
	const repository = {
		insertListingHidden: jest.fn(() => Promise.resolve(1)),
		insertOrderPaid: jest.fn(() => Promise.resolve(2)),
		insertNewFollower: jest.fn(() => Promise.resolve(1)),
		insertNewReview: jest.fn(() => Promise.resolve(1)),
		insertNewListingReview: jest.fn(() => Promise.resolve(1)),
		insertListingReported: jest.fn(() => Promise.resolve(2)),
	};
	const writer = new NotificationsWriter(
		repository as unknown as NotificationsRepository,
	);
	return { writer, repository };
}

describe('NotificationsWriter (spec 0021)', () => {
	it('listingHidden gọi đúng một câu ghi của Repository, trên tx của nơi gọi, kèm id tin và lý do', async () => {
		const { writer, repository } = build();
		await writer.listingHidden(tx, {
			listingId: LISTING_ID,
			reason: 'Ảnh không đúng thực tế',
		});
		expect(repository.insertListingHidden.mock.calls).toEqual([
			[LISTING_ID, 'Ảnh không đúng thực tế', tx],
		]);
		expect(repository.insertOrderPaid).not.toHaveBeenCalled();
	});

	it('orderPaid gọi đúng một câu ghi của Repository, trên tx của nơi gọi, kèm id đơn', async () => {
		const { writer, repository } = build();
		await writer.orderPaid(tx, { orderId: ORDER_ID });
		expect(repository.insertOrderPaid.mock.calls).toEqual([[ORDER_ID, tx]]);
		expect(repository.insertListingHidden).not.toHaveBeenCalled();
	});

	it('newFollower gọi đúng một câu ghi, trên tx của nơi gọi, chủ trọ trước rồi người theo dõi (AC-2)', async () => {
		const { writer, repository } = build();
		await writer.newFollower(tx, {
			landlordId: LANDLORD_ID,
			followerId: TENANT_ID,
		});
		expect(repository.insertNewFollower.mock.calls).toEqual([
			[LANDLORD_ID, TENANT_ID, tx],
		]);
	});

	it('newReview gọi đúng một câu ghi, trên tx của nơi gọi, với đúng bốn trường (AC-3)', async () => {
		const { writer, repository } = build();
		const input = {
			reviewId: REVIEW_ID,
			authorId: TENANT_ID,
			landlordId: LANDLORD_ID,
			stars: 4,
		};
		await writer.newReview(tx, input);
		expect(repository.insertNewReview.mock.calls).toEqual([[input, tx]]);
	});

	it('newListingReview gọi đúng một câu ghi, trên tx của nơi gọi, với đúng bốn trường (AC-4)', async () => {
		const { writer, repository } = build();
		const input = {
			reviewId: REVIEW_ID,
			authorId: TENANT_ID,
			listingId: LISTING_ID,
			stars: 5,
		};
		await writer.newListingReview(tx, input);
		expect(repository.insertNewListingReview.mock.calls).toEqual([
			[input, tx],
		]);
	});

	it('listingReported gọi đúng một câu ghi, trên tx của nơi gọi, với id báo cáo, id tin và mã lý do (AC-5)', async () => {
		const { writer, repository } = build();
		const input = {
			reportId: REPORT_ID,
			listingId: LISTING_ID,
			reason: 'scam',
		};
		await writer.listingReported(tx, input);
		expect(repository.insertListingReported.mock.calls).toEqual([
			[input, tx],
		]);
	});

	it('mỗi hàm chỉ gọi câu ghi của loại mình, không gọi câu của loại khác', async () => {
		const { writer, repository } = build();
		await writer.newFollower(tx, {
			landlordId: LANDLORD_ID,
			followerId: TENANT_ID,
		});
		await writer.listingReported(tx, {
			reportId: REPORT_ID,
			listingId: LISTING_ID,
			reason: 'other',
		});
		expect(repository.insertNewReview).not.toHaveBeenCalled();
		expect(repository.insertNewListingReview).not.toHaveBeenCalled();
		expect(repository.insertListingHidden).not.toHaveBeenCalled();
		expect(repository.insertOrderPaid).not.toHaveBeenCalled();
	});

	it('lỗi của câu ghi nổi lên cho nơi gọi, để giao dịch của sự kiện gốc hủy theo (AC-7)', async () => {
		const { writer, repository } = build();
		repository.insertOrderPaid.mockRejectedValueOnce(new Error('db down'));
		await expect(
			writer.orderPaid(tx, { orderId: ORDER_ID }),
		).rejects.toThrow('db down');
		repository.insertListingHidden.mockRejectedValueOnce(
			new Error('db down'),
		);
		await expect(
			writer.listingHidden(tx, { listingId: LISTING_ID, reason: 'x' }),
		).rejects.toThrow('db down');
	});

	it('trả void: nơi gọi không phụ thuộc số dòng đã ghi', async () => {
		const { writer } = build();
		await expect(
			writer.orderPaid(tx, { orderId: ORDER_ID }),
		).resolves.toBeUndefined();
	});
});
