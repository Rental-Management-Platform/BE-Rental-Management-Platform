import type { AccountType } from '../common/auth/account-type';
import type { PermissionKey } from '../common/auth/permission-catalog';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { RequestUser } from '../common/http/authenticated-request';
import type { TransactionRunner } from '../common/persistence/transaction-runner';
import type { Prisma } from '../generated/prisma/client';
import type { NotificationsQueryDto } from './dto/notifications-query.dto';
import type { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';
import type { NotificationType } from './notification-type';
import {
	ADMIN_ID,
	LANDLORD_ID,
	NOTIFICATION_ID,
	READ,
	TENANT_ID,
	notificationRow,
} from './notifications.fixtures';
import type { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';

const tx = { marker: 'tx' } as unknown as Prisma.TransactionClient;
const NOW = new Date('2026-12-01T05:00:00.000Z');

function userOf(
	userId: string,
	accountType: AccountType,
	permissions: PermissionKey[] = [],
): RequestUser {
	return { userId, sessionId: 'phien-1', accountType, permissions };
}

const LANDLORD = userOf(LANDLORD_ID, 'landlord', ['notification:manage']);
const ADMIN = userOf(ADMIN_ID, 'admin', ['notification:manage']);
const TENANT = userOf(TENANT_ID, 'tenant', ['notification:manage']);

interface Options {
	rows?: ReturnType<typeof notificationRow>[];
	total?: number;
	unread?: number;
	marked?: ReturnType<typeof notificationRow> | null;
	updated?: number;
	disabled?: NotificationType[];
}

function build(options: Options = {}) {
	const repository = {
		findPage: jest.fn(() =>
			Promise.resolve({
				rows: options.rows ?? [notificationRow()],
				total: options.total ?? 41,
			}),
		),
		countUnread: jest.fn(() => Promise.resolve(options.unread ?? 3)),
		markRead: jest.fn(() =>
			Promise.resolve(
				options.marked === undefined
					? notificationRow({ readAt: NOW })
					: options.marked,
			),
		),
		markAllRead: jest.fn(() => Promise.resolve(options.updated ?? 5)),
		findDisabledTypes: jest.fn(() =>
			Promise.resolve(new Set<NotificationType>(options.disabled ?? [])),
		),
		replacePreferences: jest.fn(() => Promise.resolve()),
	};
	const transactions = {
		run: jest.fn(
			<T>(fn: (client: Prisma.TransactionClient) => Promise<T>) => fn(tx),
		),
	};
	const service = new NotificationsService(
		repository as unknown as NotificationsRepository,
		transactions as unknown as TransactionRunner,
	);
	return { service, repository, transactions };
}

async function errorOf(promise: Promise<unknown>): Promise<AppException> {
	try {
		await promise;
	} catch (error: unknown) {
		if (error instanceof AppException) return error;
		throw error;
	}
	throw new Error('Mong đợi một AppException nhưng không có lỗi nào');
}

/** Các lần gọi của một mock dưới dạng mảng đối số có kiểu `unknown` (tránh tuple rỗng của `jest.fn(() => ...)`). */
function argsOf(mock: jest.Mock): unknown[][] {
	return mock.mock.calls as unknown[][];
}

function query(
	overrides: Partial<NotificationsQueryDto> = {},
): NotificationsQueryDto {
	return { page: 1, pageSize: 20, ...overrides };
}

function prefs(
	...items: { type: NotificationType; enabled: boolean }[]
): UpdateNotificationPreferencesDto {
	return { items };
}

describe('NotificationsService.list (spec 0021 AC-8, AC-15)', () => {
	it('luôn lọc theo người trong token, không có tham số nào cho người nhận khác', async () => {
		const h = build();
		await h.service.list(LANDLORD, query());
		expect(argsOf(h.repository.findPage)[0]?.[0]).toBe(LANDLORD_ID);
		await h.service.list(ADMIN, query());
		expect(argsOf(h.repository.findPage)[1]?.[0]).toBe(ADMIN_ID);
	});

	it('đổi trang thành skip và take, chuyển cờ unread', async () => {
		const h = build();
		await h.service.list(LANDLORD, query({ page: 3, pageSize: 10 }));
		expect(argsOf(h.repository.findPage)[0]).toEqual([
			LANDLORD_ID,
			false,
			20,
			10,
		]);
		await h.service.list(LANDLORD, query({ unread: 'true' }));
		expect(argsOf(h.repository.findPage)[1]?.[1]).toBe(true);
	});

	it('trả { items, total, page, pageSize } với phần tử đã dựng chữ, không có data thô', async () => {
		const h = build({ total: 41 });
		const page = await h.service.list(LANDLORD, query({ page: 2 }));
		expect(page.total).toBe(41);
		expect(page.page).toBe(2);
		expect(page.pageSize).toBe(20);
		expect(page.items).toHaveLength(1);
		expect(page.items[0]).toMatchObject({
			id: NOTIFICATION_ID,
			type: 'listing_hidden',
			title: 'Tin của bạn đã bị ẩn',
			isRead: false,
			readAt: null,
		});
		expect(Object.keys(page.items[0] ?? {})).not.toContain('data');
	});

	it('trang rỗng khi người này chưa có thông báo nào', async () => {
		const h = build({ rows: [], total: 0 });
		expect(await h.service.list(LANDLORD, query())).toEqual({
			items: [],
			total: 0,
			page: 1,
			pageSize: 20,
		});
	});
});

describe('NotificationsService.unreadCount (spec 0021 AC-9)', () => {
	it('đếm theo người trong token và trả { count }', async () => {
		const h = build({ unread: 12 });
		expect(await h.service.unreadCount(ADMIN)).toEqual({ count: 12 });
		expect(h.repository.countUnread).toHaveBeenCalledWith(ADMIN_ID);
	});

	it('bằng total của danh sách unread khi cùng dữ liệu (cùng điều kiện ở Repository)', async () => {
		const h = build({ unread: 9, total: 9 });
		const count = await h.service.unreadCount(LANDLORD);
		const page = await h.service.list(LANDLORD, query({ unread: 'true' }));
		expect(count.count).toBe(page.total);
	});
});

describe('NotificationsService.markRead (spec 0021 AC-10)', () => {
	it('đánh dấu theo (id, người trong token, now của request) và trả thông báo với isRead true', async () => {
		const h = build();
		const item = await h.service.markRead(LANDLORD, NOTIFICATION_ID, NOW);
		expect(h.repository.markRead).toHaveBeenCalledWith(
			NOTIFICATION_ID,
			LANDLORD_ID,
			NOW,
		);
		expect(item.isRead).toBe(true);
		expect(item.readAt).toBe(NOW.toISOString());
	});

	it('gọi lại trả readAt đã có (Repository giữ nguyên bằng COALESCE), Service không tự đổi giờ', async () => {
		const h = build({ marked: notificationRow({ readAt: READ }) });
		const item = await h.service.markRead(LANDLORD, NOTIFICATION_ID, NOW);
		expect(item.readAt).toBe(READ.toISOString());
	});

	it('id của người khác và id không có cùng 404 NOTIFICATION_NOT_FOUND (Repository trả null)', async () => {
		const h = build({ marked: null });
		const error = await errorOf(
			h.service.markRead(LANDLORD, NOTIFICATION_ID, NOW),
		);
		expect(error.code).toBe(ErrorCode.NOTIFICATION_NOT_FOUND);
		expect(error.getStatus()).toBe(404);
	});
});

describe('NotificationsService.markAllRead (spec 0021 AC-11)', () => {
	it('đánh dấu mọi thông báo chưa đọc của người trong token và trả { updated }', async () => {
		const h = build({ updated: 5 });
		expect(await h.service.markAllRead(ADMIN, NOW)).toEqual({ updated: 5 });
		expect(h.repository.markAllRead).toHaveBeenCalledWith(ADMIN_ID, NOW);
	});

	it('gọi lại không còn gì để đổi thì { updated: 0 }', async () => {
		const h = build({ updated: 0 });
		expect(await h.service.markAllRead(LANDLORD, NOW)).toEqual({
			updated: 0,
		});
	});
});

describe('NotificationsService.getPreferences (spec 0021 AC-12)', () => {
	it('chủ trọ: bốn loại theo thứ tự, mặc định bật', async () => {
		const h = build();
		const { items } = await h.service.getPreferences(LANDLORD);
		expect(items.map((item) => [item.type, item.enabled])).toEqual([
			['listing_hidden', true],
			['new_follower', true],
			['new_review', true],
			['new_listing_review', true],
		]);
		expect(h.repository.findDisabledTypes).toHaveBeenCalledWith(
			LANDLORD_ID,
		);
	});

	it('admin: hai loại, loại có dòng tắt hiện enabled false', async () => {
		const h = build({ disabled: ['order_paid'] });
		const { items } = await h.service.getPreferences(ADMIN);
		expect(items.map((item) => [item.type, item.enabled])).toEqual([
			['listing_reported', true],
			['order_paid', false],
		]);
	});

	it('người tìm trọ được cấp quyền nhận danh sách rỗng', async () => {
		const h = build();
		expect(await h.service.getPreferences(TENANT)).toEqual({ items: [] });
	});
});

describe('NotificationsService.updatePreferences (spec 0021 AC-12, AC-13)', () => {
	it('đổi cả bộ trong MỘT giao dịch rồi đọc lại và trả như GET', async () => {
		const h = build({ disabled: ['new_follower'] });
		const result = await h.service.updatePreferences(
			LANDLORD,
			prefs(
				{ type: 'new_follower', enabled: false },
				{ type: 'new_review', enabled: true },
			),
		);
		expect(h.transactions.run).toHaveBeenCalledTimes(1);
		expect(h.repository.replacePreferences).toHaveBeenCalledWith(
			LANDLORD_ID,
			[
				{ type: 'new_follower', enabled: false },
				{ type: 'new_review', enabled: true },
			],
			tx,
		);
		expect(
			result.items.find((item) => item.type === 'new_follower')?.enabled,
		).toBe(false);
		expect(
			h.repository.findDisabledTypes.mock.invocationCallOrder[0],
		).toBeGreaterThan(
			h.repository.replacePreferences.mock.invocationCallOrder[0] ?? 0,
		);
	});

	it('chủ trọ gửi order_paid: 400 NOTIFICATION_TYPE_NOT_APPLICABLE và KHÔNG mở giao dịch', async () => {
		const h = build();
		const error = await errorOf(
			h.service.updatePreferences(
				LANDLORD,
				prefs({ type: 'order_paid', enabled: false }),
			),
		);
		expect(error.code).toBe(ErrorCode.NOTIFICATION_TYPE_NOT_APPLICABLE);
		expect(error.getStatus()).toBe(400);
		expect(h.transactions.run).not.toHaveBeenCalled();
		expect(h.repository.replacePreferences).not.toHaveBeenCalled();
	});

	it('admin gửi loại của chủ trọ: 400 NOT_APPLICABLE', async () => {
		const h = build();
		const error = await errorOf(
			h.service.updatePreferences(
				ADMIN,
				prefs({ type: 'new_follower', enabled: false }),
			),
		);
		expect(error.code).toBe(ErrorCode.NOTIFICATION_TYPE_NOT_APPLICABLE);
	});

	it('bộ có một phần tử không áp dụng thì không phần tử nào đổi, kể cả phần tử hợp lệ đứng trước', async () => {
		const h = build();
		await errorOf(
			h.service.updatePreferences(
				LANDLORD,
				prefs(
					{ type: 'new_follower', enabled: false },
					{ type: 'listing_reported', enabled: false },
				),
			),
		);
		expect(h.repository.replacePreferences).not.toHaveBeenCalled();
	});

	it('người tìm trọ được cấp quyền gửi loại nào cũng 400 NOT_APPLICABLE (không có loại nào áp dụng)', async () => {
		const h = build();
		const error = await errorOf(
			h.service.updatePreferences(
				TENANT,
				prefs({ type: 'new_follower', enabled: false }),
			),
		);
		expect(error.code).toBe(ErrorCode.NOTIFICATION_TYPE_NOT_APPLICABLE);
	});

	it('ghi lỗi thì lỗi nổi lên và không đọc lại', async () => {
		const h = build();
		h.repository.replacePreferences.mockRejectedValueOnce(
			new Error('db down'),
		);
		await expect(
			h.service.updatePreferences(
				LANDLORD,
				prefs({ type: 'new_follower', enabled: false }),
			),
		).rejects.toThrow('db down');
		expect(h.repository.findDisabledTypes).not.toHaveBeenCalled();
	});
});
