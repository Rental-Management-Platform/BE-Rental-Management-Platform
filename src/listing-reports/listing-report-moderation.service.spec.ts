import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { TransactionRunner } from '../common/persistence/transaction-runner';
import type {
	ModerationLogsRepository,
	ReportResolution,
} from '../moderation/moderation-logs.repository';
import {
	ADMIN_ID,
	LISTING_ID,
	REPORT_ID,
	UPDATED,
	moderationReportDetailRow,
	moderationReportRow,
	resolutionOf,
} from './listing-reports.fixtures';
import type {
	ListingReportsRepository,
	ModerationListingReportDetailRow,
	ModerationListingReportRow,
} from './listing-reports.repository';
import { ListingReportModerationService } from './listing-report-moderation.service';

/** Giao dịch giả: `run` chạy hàm với cái này, để test thấy Repository và log nhận đúng `tx` của Service. */
const TX = { tx: true };

/** Đồng hồ cố định: controller lấy `now` một lần mỗi request rồi truyền xuống. */
const NOW = new Date('2026-11-30T04:05:00.000Z');

interface Options {
	changed?: boolean;
	status?: string | null;
	row?: ModerationListingReportDetailRow | null;
	page?: { rows: ModerationListingReportRow[]; total: number };
	counts?: Map<string, number>;
	reasons?: Map<string, string>;
	resolutions?: Map<string, ReportResolution>;
}

function build(options: Options = {}) {
	const repository = {
		close: jest.fn(() => Promise.resolve(options.changed ?? true)),
		findStatus: jest.fn(() =>
			Promise.resolve(
				options.status === undefined ? 'open' : options.status,
			),
		),
		findModerationRow: jest.fn(() =>
			Promise.resolve(
				options.row === undefined
					? moderationReportDetailRow()
					: options.row,
			),
		),
		findModerationPage: jest.fn(() =>
			Promise.resolve(options.page ?? { rows: [], total: 0 }),
		),
		countOpenByListing: jest.fn(() =>
			Promise.resolve(options.counts ?? new Map<string, number>()),
		),
	};
	const logs = {
		add: jest.fn(() => Promise.resolve()),
		findLatestListingHideReasons: jest.fn(() =>
			Promise.resolve(options.reasons ?? new Map<string, string>()),
		),
		findLatestReportResolutions: jest.fn(() =>
			Promise.resolve(
				options.resolutions ?? new Map<string, ReportResolution>(),
			),
		),
	};
	const transactions = {
		run: jest.fn((fn: (tx: unknown) => Promise<unknown>) => fn(TX)),
	};
	const service = new ListingReportModerationService(
		repository as unknown as ListingReportsRepository,
		logs as unknown as ModerationLogsRepository,
		transactions as unknown as TransactionRunner,
	);
	return { service, repository, logs, transactions };
}

async function errorOf(promise: Promise<unknown>): Promise<AppException> {
	const error = await promise.catch((e: unknown) => e);
	expect(error).toBeInstanceOf(AppException);
	return error as AppException;
}

const QUERY = { page: 1, pageSize: 20 };

describe('ListingReportModerationService.list (spec 0019 AC-5, AC-9)', () => {
	it('chuyển bộ lọc, skip và take cho Repository', async () => {
		const { service, repository } = build();
		await service.list({
			page: 3,
			pageSize: 10,
			status: 'open',
			reason: 'scam',
			listingId: LISTING_ID,
			reporterId: ADMIN_ID,
		});
		expect(repository.findModerationPage).toHaveBeenCalledWith(
			{
				status: 'open',
				reason: 'scam',
				listingId: LISTING_ID,
				reporterId: ADMIN_ID,
			},
			20,
			10,
		);
	});

	it('trả { items, total, page, pageSize }', async () => {
		const { service } = build({
			page: { rows: [moderationReportRow()], total: 41 },
		});
		const page = await service.list({ page: 2, pageSize: 20 });
		expect(page.total).toBe(41);
		expect(page.page).toBe(2);
		expect(page.pageSize).toBe(20);
		expect(page.items).toHaveLength(1);
	});

	it('trang rỗng không đọc thêm gì ngoài một lần gọi rỗng cho mỗi nguồn', async () => {
		const { service, repository, logs } = build();
		const page = await service.list(QUERY);
		expect(page.items).toEqual([]);
		expect(repository.countOpenByListing).toHaveBeenCalledWith([]);
		expect(logs.findLatestListingHideReasons).toHaveBeenCalledWith([]);
		expect(logs.findLatestReportResolutions).toHaveBeenCalledWith([]);
	});

	it('ba lần đọc thêm, mỗi lần MỘT truy vấn cho cả trang: tin không trùng, chỉ tin đang hidden_by_admin, chỉ báo cáo đã đóng', async () => {
		const other = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d10';
		const second = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e22';
		const third = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e23';
		const { service, repository, logs } = build({
			page: {
				rows: [
					moderationReportRow({
						status: 'resolved',
						listing: { status: 'hidden_by_admin' },
					}),
					moderationReportRow({ id: second }),
					moderationReportRow({
						id: third,
						status: 'dismissed',
						listing: { id: other },
					}),
				],
				total: 3,
			},
		});
		await service.list(QUERY);
		expect(repository.countOpenByListing).toHaveBeenCalledTimes(1);
		expect(repository.countOpenByListing).toHaveBeenCalledWith([
			LISTING_ID,
			other,
		]);
		expect(logs.findLatestListingHideReasons).toHaveBeenCalledTimes(1);
		expect(logs.findLatestListingHideReasons).toHaveBeenCalledWith([
			LISTING_ID,
		]);
		expect(logs.findLatestReportResolutions).toHaveBeenCalledTimes(1);
		expect(logs.findLatestReportResolutions).toHaveBeenCalledWith([
			REPORT_ID,
			third,
		]);
	});

	it('gắn đúng openReportCount, moderationReason và resolution cho từng phần tử', async () => {
		const second = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e22';
		const other = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d10';
		const { service } = build({
			page: {
				rows: [
					moderationReportRow({
						status: 'resolved',
						listing: { status: 'hidden_by_admin' },
					}),
					moderationReportRow({ id: second, listing: { id: other } }),
				],
				total: 2,
			},
			counts: new Map([[LISTING_ID, 2]]),
			reasons: new Map([[LISTING_ID, 'Nghi lừa đảo.']]),
			resolutions: new Map([[REPORT_ID, resolutionOf()]]),
		});
		const page = await service.list(QUERY);
		const [first, next] = page.items;
		expect(first?.openReportCount).toBe(2);
		expect(first?.listing.moderationReason).toBe('Nghi lừa đảo.');
		expect(first?.resolution?.reason).toBe('Đã ẩn tin và nhắc chủ trọ.');
		expect(next?.openReportCount).toBe(0);
		expect(next?.listing.moderationReason).toBeNull();
		expect(next?.resolution).toBeNull();
	});

	it('báo cáo của tin đã xóa mềm vẫn hiện với isDeleted true, không lọc theo hiển thị công khai', async () => {
		const { service } = build({
			page: {
				rows: [
					moderationReportRow({
						listing: {
							deletedAt: new Date('2026-11-30T05:00:00.000Z'),
						},
					}),
				],
				total: 1,
			},
		});
		const page = await service.list(QUERY);
		expect(page.items[0]?.listing.isDeleted).toBe(true);
	});
});

describe('ListingReportModerationService.get (spec 0019 AC-6)', () => {
	it('trả phần tử admin thêm listing.description', async () => {
		const { service } = build({
			row: moderationReportDetailRow({}, 'Mô tả đầy đủ.'),
			counts: new Map([[LISTING_ID, 1]]),
		});
		const item = await service.get(REPORT_ID);
		expect(item.listing.description).toBe('Mô tả đầy đủ.');
		expect(item.openReportCount).toBe(1);
	});

	it('không có báo cáo: 404 LISTING_REPORT_NOT_FOUND', async () => {
		const { service } = build({ row: null });
		const error = await errorOf(service.get(REPORT_ID));
		expect(error.code).toBe(ErrorCode.LISTING_REPORT_NOT_FOUND);
	});
});

describe.each([
	{
		method: 'resolve' as const,
		to: 'resolved',
		action: 'resolve_listing_report',
	},
	{
		method: 'dismiss' as const,
		to: 'dismissed',
		action: 'dismiss_listing_report',
	},
])(
	'ListingReportModerationService.$method (spec 0019 AC-7, AC-8, AC-9)',
	({ method, to, action }) => {
		it(`chuyển open sang ${to} bằng một câu UPDATE trong giao dịch, kèm đúng một dòng log ${action} có lý do`, async () => {
			const { service, repository, logs, transactions } = build({
				row: moderationReportDetailRow({
					status: to,
					updatedAt: UPDATED,
				}),
				resolutions: new Map([
					[REPORT_ID, resolutionOf({ reason: 'Đã xác minh.' })],
				]),
			});
			const item = await service[method](
				ADMIN_ID,
				REPORT_ID,
				'Đã xác minh.',
				NOW,
			);
			expect(transactions.run).toHaveBeenCalledTimes(1);
			expect(repository.close).toHaveBeenCalledWith(
				REPORT_ID,
				to,
				NOW,
				TX,
			);
			expect(logs.add).toHaveBeenCalledTimes(1);
			expect(logs.add).toHaveBeenCalledWith(
				{
					actorId: ADMIN_ID,
					targetType: 'listing_report',
					targetId: REPORT_ID,
					action,
					reason: 'Đã xác minh.',
				},
				TX,
			);
			expect(item.status).toBe(to);
			expect(item.resolution?.reason).toBe('Đã xác minh.');
		});

		it('trả phần tử đọc lại SAU giao dịch, có listing.description', async () => {
			const { service, repository, transactions } = build({
				row: moderationReportDetailRow({ status: to }, 'Mô tả.'),
			});
			const order: string[] = [];
			transactions.run.mockImplementationOnce(
				async (fn: (tx: unknown) => Promise<unknown>) => {
					order.push('transaction');
					return fn(TX);
				},
			);
			repository.findModerationRow.mockImplementationOnce(() => {
				order.push('read');
				return Promise.resolve(
					moderationReportDetailRow({ status: to }, 'Mô tả.'),
				);
			});
			const item = await service[method](
				ADMIN_ID,
				REPORT_ID,
				'Lý do',
				NOW,
			);
			expect(order).toEqual(['transaction', 'read']);
			expect(item.listing.description).toBe('Mô tả.');
		});

		it('không chạm bảng tin: chỉ đóng báo cáo và ghi log, không có phương thức nào của tin', async () => {
			const { service, repository } = build();
			await service[method](ADMIN_ID, REPORT_ID, 'Lý do', NOW);
			expect(Object.keys(repository).sort()).toEqual(
				[
					'close',
					'countOpenByListing',
					'findModerationPage',
					'findModerationRow',
					'findStatus',
				].sort(),
			);
			expect(repository.close).toHaveBeenCalledTimes(1);
		});

		it('câu UPDATE không đổi dòng nào thì KHÔNG ghi log', async () => {
			const { service, logs } = build({ changed: false, status: null });
			await errorOf(service[method](ADMIN_ID, REPORT_ID, 'Lý do', NOW));
			expect(logs.add).not.toHaveBeenCalled();
		});

		it('không có báo cáo: 404 LISTING_REPORT_NOT_FOUND', async () => {
			const { service } = build({ changed: false, status: null });
			const error = await errorOf(
				service[method](ADMIN_ID, REPORT_ID, 'Lý do', NOW),
			);
			expect(error.code).toBe(ErrorCode.LISTING_REPORT_NOT_FOUND);
		});

		it.each(['resolved', 'dismissed'])(
			'báo cáo đã %s: 409 LISTING_REPORT_STATE_INVALID, không đọc lại phần tử',
			async (status) => {
				const { service, repository } = build({
					changed: false,
					status,
				});
				const error = await errorOf(
					service[method](ADMIN_ID, REPORT_ID, 'Lý do', NOW),
				);
				expect(error.code).toBe(ErrorCode.LISTING_REPORT_STATE_INVALID);
				expect(repository.findModerationRow).not.toHaveBeenCalled();
			},
		);

		it('lỗi trong giao dịch (ghi log hỏng) lan ra và không trả phần tử', async () => {
			const { service, logs } = build();
			logs.add.mockRejectedValueOnce(new Error('ghi log hỏng'));
			await expect(
				service[method](ADMIN_ID, REPORT_ID, 'Lý do', NOW),
			).rejects.toThrow('ghi log hỏng');
		});
	},
);
