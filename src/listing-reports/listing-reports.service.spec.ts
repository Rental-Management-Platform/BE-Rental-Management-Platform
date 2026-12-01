import type { AccountType } from '../common/auth/account-type';
import type { PermissionKey } from '../common/auth/permission-catalog';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { RequestUser } from '../common/http/authenticated-request';
import type { TransactionRunner } from '../common/persistence/transaction-runner';
import type { Prisma } from '../generated/prisma/client';
import type { ListingsRepository } from '../listings/listings.repository';
import type { NotificationsWriter } from '../notifications/notifications.writer';
import type { SettingsService } from '../settings/settings.service';
import type { CreateListingReportDto } from './dto/create-listing-report.dto';
import type { MyListingReportsQueryDto } from './dto/my-listing-reports-query.dto';
import {
	ADMIN_ID,
	LANDLORD_ID,
	LISTING_ID,
	OTHER_REPORT_ID,
	REPORT_ID,
	REPORTER_ID,
	insertedReportRow,
	myReportRow,
} from './listing-reports.fixtures';
import type {
	InsertedListingReportRow,
	ListingReportsRepository,
	MyListingReportRow,
} from './listing-reports.repository';
import { ListingReportsService } from './listing-reports.service';

/** Đồng hồ cố định: Service nhận `now` từ controller, không tự lấy giờ. */
const NOW = new Date('2026-11-30T03:00:00.000Z');

function userOf(
	userId: string,
	accountType: AccountType,
	permissions: PermissionKey[] = [],
): RequestUser {
	return { userId, sessionId: 'phien-1', accountType, permissions };
}

const TENANT = userOf(REPORTER_ID, 'tenant', ['report:create', 'report:read']);
const OTHER_LANDLORD = userOf(
	'0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d05',
	'landlord',
	['report:create', 'report:read'],
);
const OWNER = userOf(LANDLORD_ID, 'landlord', ['report:create', 'report:read']);
const ADMIN = userOf(ADMIN_ID, 'admin', ['report:manage']);
const tx = {
	marker: 'giao-dich-bao-cao',
} as unknown as Prisma.TransactionClient;

/** Giao dịch giả chạy thẳng hàm và đưa `tx` vào, và người ghi thông báo giả: dùng chung cho mọi bộ dựng. */
function writeDeps() {
	const transactions = {
		run: jest.fn(
			<T>(fn: (client: Prisma.TransactionClient) => Promise<T>) => fn(tx),
		),
	};
	const notifications = { listingReported: jest.fn(() => Promise.resolve()) };
	return { transactions, notifications };
}

interface Options {
	visible?: boolean;
	/** `undefined` là chủ trọ mặc định; `null` là tin biến mất đúng giữa hai câu. */
	landlordId?: string | null;
	/** `undefined` là ghi được; `null` là người này đã có báo cáo open cho tin. */
	inserted?: InsertedListingReportRow | null;
	trialListingLimit?: number;
}

function build(options: Options = {}) {
	const repository = {
		insertIfNoOpen: jest.fn(() =>
			Promise.resolve(
				options.inserted === undefined
					? insertedReportRow()
					: options.inserted,
			),
		),
	};
	const listings = {
		isPubliclyVisible: jest.fn(() =>
			Promise.resolve(options.visible ?? true),
		),
		findLandlordIdOf: jest.fn(() =>
			Promise.resolve(
				options.landlordId === undefined
					? LANDLORD_ID
					: options.landlordId,
			),
		),
	};
	const settings = {
		getValue: jest.fn(() =>
			Promise.resolve(options.trialListingLimit ?? 2),
		),
	};
	const { transactions, notifications } = writeDeps();
	const service = new ListingReportsService(
		repository as unknown as ListingReportsRepository,
		listings as unknown as ListingsRepository,
		settings as unknown as SettingsService,
		transactions as unknown as TransactionRunner,
		notifications as unknown as NotificationsWriter,
	);
	return {
		service,
		repository,
		listings,
		settings,
		transactions,
		notifications,
	};
}

async function errorOf(promise: Promise<unknown>): Promise<AppException> {
	const error = await promise.catch((e: unknown) => e);
	expect(error).toBeInstanceOf(AppException);
	return error as AppException;
}

const CREATE: CreateListingReportDto = {
	reason: 'scam',
	note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
};

describe('ListingReportsService.create (spec 0019 AC-1, AC-2, AC-3)', () => {
	it('người tìm trọ báo tin đang hiện: ghi đúng người trong token, tin của đường dẫn, lý do và ghi chú của body', async () => {
		const { service, repository } = build();
		const item = await service.create(TENANT, LISTING_ID, CREATE, NOW);
		expect(repository.insertIfNoOpen).toHaveBeenCalledTimes(1);
		expect(repository.insertIfNoOpen).toHaveBeenCalledWith(
			REPORTER_ID,
			LISTING_ID,
			'scam',
			'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
			tx,
		);
		expect(item.status).toBe('open');
		expect(item.listing.id).toBe(LISTING_ID);
	});

	it('chủ trọ báo tin của chủ trọ khác được', async () => {
		const { service, repository } = build();
		await service.create(OTHER_LANDLORD, LISTING_ID, CREATE, NOW);
		expect(repository.insertIfNoOpen).toHaveBeenCalledWith(
			OTHER_LANDLORD.userId,
			LISTING_ID,
			'scam',
			expect.any(String),
			tx,
		);
	});

	it('ghi chú vắng được ghi thành null (lý do khác other)', async () => {
		const { service, repository } = build();
		await service.create(
			TENANT,
			LISTING_ID,
			{ reason: 'unavailable' },
			NOW,
		);
		expect(repository.insertIfNoOpen).toHaveBeenCalledWith(
			REPORTER_ID,
			LISTING_ID,
			'unavailable',
			null,
			tx,
		);
		await service.create(
			TENANT,
			LISTING_ID,
			{ reason: 'unavailable', note: null },
			NOW,
		);
		expect(repository.insertIfNoOpen).toHaveBeenLastCalledWith(
			REPORTER_ID,
			LISTING_ID,
			'unavailable',
			null,
			tx,
		);
	});

	it('kết quả trả về không có người báo, resolution hay thông tin chủ trọ (AC-10)', async () => {
		const { service } = build();
		const item = await service.create(TENANT, LISTING_ID, CREATE, NOW);
		expect(Object.keys(item).sort()).toEqual([
			'createdAt',
			'id',
			'listing',
			'note',
			'reason',
			'status',
			'updatedAt',
		]);
	});

	describe('thứ tự kiểm lỗi (AC-2)', () => {
		it('admin: 403 PERMISSION_DENIED, không kiểm tin và không ghi dòng nào', async () => {
			const { service, repository, listings } = build();
			const error = await errorOf(
				service.create(ADMIN, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.PERMISSION_DENIED);
			expect(listings.isPubliclyVisible).not.toHaveBeenCalled();
			expect(repository.insertIfNoOpen).not.toHaveBeenCalled();
		});

		it('admin chạy trước tin không hiện: admin báo tin đang ẩn vẫn nhận 403, không phải 404', async () => {
			const { service } = build({ visible: false });
			const error = await errorOf(
				service.create(ADMIN, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.PERMISSION_DENIED);
		});

		it('tin không hiện công khai: 404 LISTING_NOT_FOUND, không hỏi chủ trọ và không ghi dòng nào', async () => {
			const { service, repository, listings } = build({ visible: false });
			const error = await errorOf(
				service.create(TENANT, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.LISTING_NOT_FOUND);
			expect(listings.findLandlordIdOf).not.toHaveBeenCalled();
			expect(repository.insertIfNoOpen).not.toHaveBeenCalled();
		});

		it('tin không hiện chạy trước tự báo: chủ trọ báo tin của mình đang ẩn nhận 404, không lộ chuyện tin còn đó', async () => {
			const { service } = build({ visible: false });
			const error = await errorOf(
				service.create(OWNER, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.LISTING_NOT_FOUND);
		});

		it('chủ trọ báo tin của chính mình: 409 CANNOT_REPORT_OWN_LISTING, không ghi dòng nào', async () => {
			const { service, repository } = build();
			const error = await errorOf(
				service.create(OWNER, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.CANNOT_REPORT_OWN_LISTING);
			expect(repository.insertIfNoOpen).not.toHaveBeenCalled();
		});

		it('tin biến mất đúng giữa hai câu (không còn chủ trọ để so): 404 như tin không hiện', async () => {
			const { service, repository } = build({ landlordId: null });
			const error = await errorOf(
				service.create(TENANT, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.LISTING_NOT_FOUND);
			expect(repository.insertIfNoOpen).not.toHaveBeenCalled();
		});

		it('đã có báo cáo open (câu INSERT không trả dòng): 409 LISTING_REPORT_ALREADY_OPEN', async () => {
			const { service } = build({ inserted: null });
			const error = await errorOf(
				service.create(TENANT, LISTING_ID, CREATE, NOW),
			);
			expect(error.code).toBe(ErrorCode.LISTING_REPORT_ALREADY_OPEN);
		});
	});

	describe('luật hiển thị công khai (AC-2)', () => {
		it('hỏi isPubliclyVisible với đúng tin, now của controller và hạn mức dùng thử đọc từ tham số hệ thống', async () => {
			const { service, listings, settings } = build({
				trialListingLimit: 5,
			});
			await service.create(TENANT, LISTING_ID, CREATE, NOW);
			expect(settings.getValue).toHaveBeenCalledWith(
				'trial_listing_limit',
			);
			expect(listings.isPubliclyVisible).toHaveBeenCalledWith(
				LISTING_ID,
				{
					now: NOW,
					trialListingLimit: 5,
				},
			);
		});

		it('hỏi chủ trọ đúng tin đã được kiểm', async () => {
			const { service, listings } = build();
			await service.create(TENANT, LISTING_ID, CREATE, NOW);
			expect(listings.findLandlordIdOf).toHaveBeenCalledWith(LISTING_ID);
		});
	});
});

describe('ListingReportsService.create ghi thông báo cho admin (spec 0021 AC-5, AC-7)', () => {
	it('báo cáo mới: ghi MỘT bộ thông báo listing_reported với id báo cáo vừa ghi, tin ở đường dẫn và mã lý do, cùng giao dịch', async () => {
		const { service, notifications, transactions } = build();
		await service.create(TENANT, LISTING_ID, CREATE, NOW);
		expect(notifications.listingReported).toHaveBeenCalledTimes(1);
		expect(notifications.listingReported).toHaveBeenCalledWith(tx, {
			reportId: REPORT_ID,
			listingId: LISTING_ID,
			reason: 'scam',
		});
		expect(transactions.run).toHaveBeenCalledTimes(1);
	});

	it('không có người báo và không có ghi chú nào đi vào writer: chỉ ba trường', async () => {
		const { service, notifications } = build();
		await service.create(TENANT, LISTING_ID, CREATE, NOW);
		const calls = notifications.listingReported.mock.calls as unknown as [
			unknown,
			Record<string, unknown>,
		][];
		expect(Object.keys(calls[0]?.[1] ?? {}).sort()).toEqual([
			'listingId',
			'reason',
			'reportId',
		]);
	});

	it('ghi thông báo SAU dòng báo cáo, tuần tự trong cùng giao dịch', async () => {
		const { service, repository, notifications } = build();
		await service.create(TENANT, LISTING_ID, CREATE, NOW);
		expect(
			repository.insertIfNoOpen.mock.invocationCallOrder[0],
		).toBeLessThan(
			notifications.listingReported.mock.invocationCallOrder[0] ?? 0,
		);
	});

	it('báo lại sau khi báo cáo cũ đã đóng là dòng mới với id mới: sinh thông báo mới theo id đó', async () => {
		const { service, notifications, repository } = build();
		await service.create(TENANT, LISTING_ID, CREATE, NOW);
		repository.insertIfNoOpen.mockResolvedValueOnce(
			insertedReportRow({ id: OTHER_REPORT_ID }),
		);
		await service.create(TENANT, LISTING_ID, CREATE, NOW);
		expect(notifications.listingReported).toHaveBeenCalledTimes(2);
		expect(notifications.listingReported).toHaveBeenLastCalledWith(
			tx,
			expect.objectContaining({ reportId: OTHER_REPORT_ID }),
		);
	});

	it('báo trùng (câu INSERT không trả dòng): 409 và KHÔNG ghi thông báo', async () => {
		const { service, notifications } = build({ inserted: null });
		const error = await errorOf(
			service.create(TENANT, LISTING_ID, CREATE, NOW),
		);
		expect(error.code).toBe(ErrorCode.LISTING_REPORT_ALREADY_OPEN);
		expect(notifications.listingReported).not.toHaveBeenCalled();
	});

	it('ghi thông báo lỗi thì lỗi nổi lên (giao dịch hủy nên dòng báo cáo không lưu)', async () => {
		const { service, notifications } = build();
		notifications.listingReported.mockRejectedValueOnce(
			new Error('db down'),
		);
		await expect(
			service.create(TENANT, LISTING_ID, CREATE, NOW),
		).rejects.toThrow('db down');
	});

	it.each([
		['admin (403)', ADMIN, {}],
		['tin không hiện công khai (404)', TENANT, { visible: false }],
		['chủ trọ báo tin của mình (409)', OWNER, {}],
		['tin biến mất giữa hai câu (404)', TENANT, { landlordId: null }],
	])(
		'%s: không mở giao dịch và không ghi thông báo',
		async (_name, user, options) => {
			const { service, notifications, transactions } = build(options);
			await errorOf(service.create(user, LISTING_ID, CREATE, NOW));
			expect(transactions.run).not.toHaveBeenCalled();
			expect(notifications.listingReported).not.toHaveBeenCalled();
		},
	);
});

describe('ListingReportsService.listMine (spec 0019 AC-4, AC-10)', () => {
	const QUERY: MyListingReportsQueryDto = { page: 1, pageSize: 20 };

	function buildList(
		rows: MyListingReportRow[] = [myReportRow()],
		total = 1,
	) {
		const repository = {
			findMyPage: jest.fn(() => Promise.resolve({ rows, total })),
		};
		const listings = {
			isPubliclyVisible: jest.fn(),
			findLandlordIdOf: jest.fn(),
		};
		const settings = { getValue: jest.fn() };
		const { transactions, notifications } = writeDeps();
		const service = new ListingReportsService(
			repository as unknown as ListingReportsRepository,
			listings as unknown as ListingsRepository,
			settings as unknown as SettingsService,
			transactions as unknown as TransactionRunner,
			notifications as unknown as NotificationsWriter,
		);
		return { service, repository, listings, settings };
	}

	it('đọc đúng báo cáo của người trong token: reporterId là userId, không nhận từ query', async () => {
		const { service, repository } = buildList();
		await service.listMine(TENANT, QUERY);
		expect(repository.findMyPage).toHaveBeenCalledTimes(1);
		expect(repository.findMyPage).toHaveBeenCalledWith(
			REPORTER_ID,
			{ status: undefined, listingId: undefined },
			0,
			20,
		);
	});

	it('chủ trọ của tin cũng chỉ đọc báo cáo của chính họ, không có đường nào đọc báo cáo về tin của họ', async () => {
		const { service, repository } = buildList();
		await service.listMine(OWNER, QUERY);
		expect(repository.findMyPage).toHaveBeenCalledWith(
			LANDLORD_ID,
			expect.anything(),
			0,
			20,
		);
	});

	it('truyền bộ lọc status và listingId xuống Repository', async () => {
		const { service, repository } = buildList();
		await service.listMine(TENANT, {
			...QUERY,
			status: 'open',
			listingId: LISTING_ID,
		});
		expect(repository.findMyPage).toHaveBeenCalledWith(
			REPORTER_ID,
			{ status: 'open', listingId: LISTING_ID },
			0,
			20,
		);
	});

	it('phân trang: skip tính từ page và pageSize, kết quả mang lại page và pageSize của query', async () => {
		const { service, repository } = buildList([myReportRow()], 45);
		const page = await service.listMine(TENANT, { page: 3, pageSize: 10 });
		expect(repository.findMyPage).toHaveBeenCalledWith(
			REPORTER_ID,
			expect.anything(),
			20,
			10,
		);
		expect(page).toMatchObject({ total: 45, page: 3, pageSize: 10 });
	});

	it('trả { items, total, page, pageSize } với phần tử bảy trường, không người báo, resolution hay ghi chú admin', async () => {
		const { service } = buildList([
			myReportRow({ status: 'dismissed' }),
			myReportRow({ id: OTHER_REPORT_ID }),
		]);
		const page = await service.listMine(TENANT, QUERY);
		expect(Object.keys(page).sort()).toEqual([
			'items',
			'page',
			'pageSize',
			'total',
		]);
		expect(page.items).toHaveLength(2);
		for (const item of page.items) {
			expect(Object.keys(item).sort()).toEqual([
				'createdAt',
				'id',
				'listing',
				'note',
				'reason',
				'status',
				'updatedAt',
			]);
		}
		expect(page.items[0]?.status).toBe('dismissed');
	});

	it('không có báo cáo nào thì trả trang rỗng', async () => {
		const { service } = buildList([], 0);
		await expect(service.listMine(TENANT, QUERY)).resolves.toEqual({
			items: [],
			total: 0,
			page: 1,
			pageSize: 20,
		});
	});

	it('admin: 403 PERMISSION_DENIED và không đọc dòng nào (admin đọc bằng /moderation/listing-reports)', async () => {
		const { service, repository } = buildList();
		const error = await errorOf(service.listMine(ADMIN, QUERY));
		expect(error.code).toBe(ErrorCode.PERMISSION_DENIED);
		expect(repository.findMyPage).not.toHaveBeenCalled();
	});

	it('không áp luật hiển thị công khai: không hỏi isPubliclyVisible, chủ trọ hay hạn mức dùng thử', async () => {
		const { service, listings, settings } = buildList();
		await service.listMine(TENANT, QUERY);
		expect(listings.isPubliclyVisible).not.toHaveBeenCalled();
		expect(listings.findLandlordIdOf).not.toHaveBeenCalled();
		expect(settings.getValue).not.toHaveBeenCalled();
	});
});
