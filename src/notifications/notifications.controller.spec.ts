import 'reflect-metadata';
import {
	HEADERS_METADATA,
	HTTP_CODE_METADATA,
	INTERCEPTORS_METADATA,
} from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { readRouteAccess } from '../common/auth/route-access';
import { RATE_LIMIT_GROUP_KEY } from '../common/rate-limit/rate-limited.decorator';
import { NotificationsController } from './notifications.controller';
import { NotificationsDataModule } from './notifications-data.module';
import { NotificationsModule } from './notifications.module';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';
import { NotificationsWriter } from './notifications.writer';

const GET = 0;
const POST = 1;
const PATCH = 4;

function handlerOf(name: string): () => unknown {
	return Reflect.get(
		NotificationsController.prototype,
		name,
	) as () => unknown;
}

/** Sáu route của spec 0021 (AC-8 đến AC-12, AC-16, AC-17): method, đường dẫn, quyền, nhóm giới hạn, `@FreshAuth()`, mã trạng thái. */
const ROUTES = [
	{
		name: 'list',
		method: GET,
		path: 'notifications',
		permission: 'notification:read',
		group: 'notificationRead',
		freshAuth: false,
		httpCode: undefined,
	},
	{
		name: 'unreadCount',
		method: GET,
		path: 'notifications/unread-count',
		permission: 'notification:read',
		group: 'notificationRead',
		freshAuth: false,
		httpCode: undefined,
	},
	{
		name: 'markRead',
		method: PATCH,
		path: 'notifications/:id/read',
		permission: 'notification:update',
		group: 'notificationWrite',
		freshAuth: true,
		httpCode: undefined,
	},
	{
		name: 'markAllRead',
		method: POST,
		path: 'notifications/read-all',
		permission: 'notification:update',
		group: 'notificationWrite',
		freshAuth: true,
		httpCode: 200,
	},
	{
		name: 'preferences',
		method: GET,
		path: 'notification-preferences',
		permission: 'notification:read',
		group: 'notificationRead',
		freshAuth: false,
		httpCode: undefined,
	},
	{
		name: 'updatePreferences',
		method: PATCH,
		path: 'notification-preferences',
		permission: 'notification:update',
		group: 'notificationWrite',
		freshAuth: true,
		httpCode: undefined,
	},
] as const;

describe('NotificationsController: sáu route (spec 0021 AC-16, AC-17)', () => {
	it('controller có đúng sáu handler và tiền tố me', () => {
		expect(
			Object.getOwnPropertyNames(NotificationsController.prototype)
				.filter((name) => name !== 'constructor')
				.sort(),
		).toEqual(ROUTES.map((route) => route.name).sort());
		expect(Reflect.getMetadata('path', NotificationsController)).toBe('me');
	});

	describe.each(ROUTES)(
		'$name',
		({ name, method, path, permission, group, freshAuth, httpCode }) => {
			const handler = handlerOf(name);
			const access = readRouteAccess(new Reflector(), {
				getHandler: () => handler,
				getClass: () => NotificationsController,
			});

			it('đúng một kiểu khai báo quyền: ' + permission, () => {
				expect(access.declarationCount).toBe(1);
				expect(access.declaration).toEqual({
					kind: 'permissions',
					required: [permission],
				});
			});

			it(`thuộc nhóm giới hạn tần suất ${group}`, () => {
				expect(Reflect.getMetadata(RATE_LIMIT_GROUP_KEY, handler)).toBe(
					group,
				);
			});

			it(`${freshAuth ? 'có' : 'không có'} @FreshAuth()`, () => {
				expect(access.freshAuth).toBe(freshAuth);
			});

			it('không đọc đăng nhập tùy chọn: khách phải bị 401', () => {
				expect(access.optionalAuth).toBe(false);
			});

			it('trả Cache-Control: private, no-store vì nội dung riêng và đổi liên tục', () => {
				expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
					{ name: 'Cache-Control', value: 'private, no-store' },
				]);
			});

			it(`là ${path} với method đúng và mã trạng thái ${httpCode ?? 'mặc định'}`, () => {
				expect(Reflect.getMetadata('method', handler)).toBe(method);
				expect(Reflect.getMetadata('path', handler)).toBe(path);
				expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(
					httpCode,
				);
			});

			it('không có interceptor chặn id: id nếu có đi qua uuidParam() và không có body bị kiểm cùng lúc', () => {
				expect(
					Reflect.getMetadata(INTERCEPTORS_METADATA, handler),
				).toBeUndefined();
			});
		},
	);

	it('chỉ ba route ghi có @FreshAuth(), ba route GET theo quyền trong token', () => {
		const fresh = ROUTES.filter((route) => route.freshAuth).map(
			(route) => route.name,
		);
		expect(fresh.sort()).toEqual(
			['markAllRead', 'markRead', 'updatePreferences'].sort(),
		);
	});

	it('mỗi nhóm giới hạn có đúng ba route và mỗi route đếm riêng (cùng nhóm nhưng khác handler)', () => {
		for (const group of ['notificationRead', 'notificationWrite']) {
			expect(
				ROUTES.filter((route) => route.group === group),
			).toHaveLength(3);
		}
	});

	it('route tĩnh unread-count và read-all không đụng route có :id khác method', () => {
		// GET me/notifications/unread-count (không có GET me/notifications/:id) và POST read-all (khác method PATCH :id/read).
		expect(
			ROUTES.some((r) => r.method === GET && r.path.includes(':id')),
		).toBe(false);
	});
});

describe('NotificationsModule và NotificationsDataModule (spec 0021)', () => {
	it('NotificationsModule khai controller, service và Repository của phía đọc', () => {
		expect(Reflect.getMetadata('controllers', NotificationsModule)).toEqual(
			[NotificationsController],
		);
		expect(Reflect.getMetadata('providers', NotificationsModule)).toEqual(
			expect.arrayContaining([
				NotificationsRepository,
				NotificationsService,
			]),
		);
	});

	it('NotificationsDataModule CHỈ xuất NotificationsWriter: module khác không chạm được Repository', () => {
		expect(Reflect.getMetadata('exports', NotificationsDataModule)).toEqual(
			[NotificationsWriter],
		);
		expect(
			Reflect.getMetadata('providers', NotificationsDataModule),
		).toEqual(
			expect.arrayContaining([
				NotificationsRepository,
				NotificationsWriter,
			]),
		);
	});

	it('NotificationsDataModule không có controller (không thêm route ngoài sáu route)', () => {
		expect(
			Reflect.getMetadata('controllers', NotificationsDataModule),
		).toBeUndefined();
	});
});
