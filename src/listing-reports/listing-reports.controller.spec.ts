import 'reflect-metadata';
import {
	HEADERS_METADATA,
	HTTP_CODE_METADATA,
	INTERCEPTORS_METADATA,
} from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { readRouteAccess } from '../common/auth/route-access';
import { RATE_LIMIT_GROUP_KEY } from '../common/rate-limit/rate-limited.decorator';
import { ListingReportModerationController } from './listing-report-moderation.controller';
import { ListingReportModerationService } from './listing-report-moderation.service';
import { ListingReportsController } from './listing-reports.controller';
import { ListingReportsModule } from './listing-reports.module';
import { ListingReportsRepository } from './listing-reports.repository';
import { ListingReportsService } from './listing-reports.service';

function handlerOf(
	controller: { prototype: object },
	name: string,
): () => unknown {
	return Reflect.get(controller.prototype, name) as () => unknown;
}

function handlerNames(controller: { prototype: object }): string[] {
	return Object.getOwnPropertyNames(controller.prototype)
		.filter((name) => name !== 'constructor')
		.sort();
}

describe('ListingReportsController.create: khai báo route (spec 0019 AC-1, AC-11, AC-12)', () => {
	const handler = handlerOf(ListingReportsController, 'create');
	const access = readRouteAccess(new Reflector(), {
		getHandler: () => handler,
		getClass: () => ListingReportsController,
	});

	it('đúng một kiểu khai báo quyền: report:create', () => {
		expect(access.declarationCount).toBe(1);
		expect(access.declaration).toEqual({
			kind: 'permissions',
			required: ['report:create'],
		});
	});

	it('thuộc nhóm giới hạn tần suất reportWrite (nhóm mới, 10 lần mỗi giờ theo người dùng)', () => {
		expect(Reflect.getMetadata(RATE_LIMIT_GROUP_KEY, handler)).toBe(
			'reportWrite',
		);
	});

	it('có @FreshAuth(): tài khoản vừa bị khóa dừng ngay dù token còn hạn', () => {
		expect(access.freshAuth).toBe(true);
	});

	it('không đọc đăng nhập tùy chọn: khách phải bị 401', () => {
		expect(access.optionalAuth).toBe(false);
	});

	it('trả Cache-Control: private, no-store vì nội dung riêng của từng người', () => {
		expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
			{ name: 'Cache-Control', value: 'private, no-store' },
		]);
	});

	it('trả 201 mặc định của POST, đường dẫn listings/:id/reports có hai đoạn sau listings (không đụng GET /listings/:slugCode)', () => {
		expect(
			Reflect.getMetadata(HTTP_CODE_METADATA, handler),
		).toBeUndefined();
		expect(Reflect.getMetadata('method', handler)).toBe(1);
		expect(Reflect.getMetadata('path', handler)).toBe(
			'listings/:id/reports',
		);
	});

	it('có interceptor chặn id sai TRƯỚC pipe của body, để INVALID_ID đến trước VALIDATION_FAILED', () => {
		expect(
			(Reflect.getMetadata(INTERCEPTORS_METADATA, handler) as unknown[])
				.length,
		).toBe(1);
	});

	it('controller của người báo có đúng hai handler: create và listMine', () => {
		expect(handlerNames(ListingReportsController)).toEqual([
			'create',
			'listMine',
		]);
	});
});

describe('ListingReportsController.listMine: khai báo route (spec 0019 AC-4, AC-11, AC-12)', () => {
	const handler = handlerOf(ListingReportsController, 'listMine');
	const access = readRouteAccess(new Reflector(), {
		getHandler: () => handler,
		getClass: () => ListingReportsController,
	});

	it('đúng một kiểu khai báo quyền: report:read', () => {
		expect(access.declarationCount).toBe(1);
		expect(access.declaration).toEqual({
			kind: 'permissions',
			required: ['report:read'],
		});
	});

	it('thuộc nhóm publicRead có sẵn (300 lần mỗi phút theo IP), không phải reportWrite', () => {
		expect(Reflect.getMetadata(RATE_LIMIT_GROUP_KEY, handler)).toBe(
			'publicRead',
		);
	});

	it('không có @FreshAuth(): route đọc theo quyền trong token', () => {
		expect(access.freshAuth).toBe(false);
	});

	it('không đọc đăng nhập tùy chọn: khách phải bị 401', () => {
		expect(access.optionalAuth).toBe(false);
	});

	it('trả Cache-Control: private, no-store vì nội dung riêng của từng người', () => {
		expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
			{ name: 'Cache-Control', value: 'private, no-store' },
		]);
	});

	it('là GET me/reports, trả 200 mặc định, không đụng GET /listings/:slugCode hay các route me/ khác', () => {
		expect(
			Reflect.getMetadata(HTTP_CODE_METADATA, handler),
		).toBeUndefined();
		expect(Reflect.getMetadata('method', handler)).toBe(0);
		expect(Reflect.getMetadata('path', handler)).toBe('me/reports');
	});

	it('không có interceptor chặn id: route không có tham số đường dẫn', () => {
		expect(
			Reflect.getMetadata(INTERCEPTORS_METADATA, handler),
		).toBeUndefined();
	});
});

describe('ListingReportsModule', () => {
	it('khai controller của người báo và controller kiểm duyệt của admin', () => {
		const controllers = Reflect.getMetadata(
			'controllers',
			ListingReportsModule,
		) as unknown[];
		expect(controllers).toEqual(
			expect.arrayContaining([
				ListingReportsController,
				ListingReportModerationController,
			]),
		);
	});

	it('khai Repository và hai Service', () => {
		const providers = Reflect.getMetadata(
			'providers',
			ListingReportsModule,
		) as unknown[];
		expect(providers).toEqual(
			expect.arrayContaining([
				ListingReportsRepository,
				ListingReportsService,
				ListingReportModerationService,
			]),
		);
	});
});

/** Bốn route admin (spec 0019 AC-5 đến AC-8, AC-11, AC-12): chỉ admin giữ report:moderate, không giới hạn tần suất thêm. */
describe.each([
	{ handler: 'list', freshAuth: false, interceptor: false },
	{ handler: 'get', freshAuth: false, interceptor: false },
	{ handler: 'resolve', freshAuth: true, interceptor: true },
	{ handler: 'dismiss', freshAuth: true, interceptor: true },
])(
	'ListingReportModerationController.$handler: khai báo route (spec 0019 AC-11, AC-12)',
	({ handler: name, freshAuth, interceptor }) => {
		const handler = handlerOf(ListingReportModerationController, name);
		const access = readRouteAccess(new Reflector(), {
			getHandler: () => handler,
			getClass: () => ListingReportModerationController,
		});

		it('chỉ cần quyền report:moderate, đúng một kiểu khai báo', () => {
			expect(access.declarationCount).toBe(1);
			expect(access.declaration).toEqual({
				kind: 'permissions',
				required: ['report:moderate'],
			});
		});

		it(`${freshAuth ? 'có' : 'không có'} @FreshAuth()`, () => {
			expect(access.freshAuth).toBe(freshAuth);
		});

		it('không đọc đăng nhập tùy chọn: admin phải có token', () => {
			expect(access.optionalAuth).toBe(false);
		});

		it('không có giới hạn tần suất thêm (chỉ admin gọi)', () => {
			expect(
				Reflect.getMetadata(RATE_LIMIT_GROUP_KEY, handler),
			).toBeUndefined();
		});

		it(`${interceptor ? 'có' : 'không có'} interceptor chặn id sai trước pipe của body`, () => {
			const interceptors = Reflect.getMetadata(
				INTERCEPTORS_METADATA,
				handler,
			) as unknown[] | undefined;
			expect(interceptors?.length ?? 0).toBe(interceptor ? 1 : 0);
		});
	},
);

describe('ListingReportModerationController: đường dẫn và mã trạng thái', () => {
	it('nằm dưới /moderation/listing-reports, có đúng bốn route', () => {
		expect(
			Reflect.getMetadata('path', ListingReportModerationController),
		).toBe('moderation/listing-reports');
		expect(handlerNames(ListingReportModerationController)).toEqual([
			'dismiss',
			'get',
			'list',
			'resolve',
		]);
	});

	it.each([
		['list', '/', 0],
		['get', ':id', 0],
		['resolve', ':id/resolve', 1],
		['dismiss', ':id/dismiss', 1],
	])('%s: %s đúng phương thức', (name, path, method) => {
		const handler = handlerOf(ListingReportModerationController, name);
		expect(Reflect.getMetadata('path', handler)).toBe(path);
		expect(Reflect.getMetadata('method', handler)).toBe(method);
	});

	it.each(['resolve', 'dismiss'])('%s trả 200 (không phải 201)', (name) => {
		expect(
			Reflect.getMetadata(
				HTTP_CODE_METADATA,
				handlerOf(ListingReportModerationController, name),
			),
		).toBe(200);
	});

	it('đường dẫn kiểm duyệt khác đường dẫn đánh giá, nên các danh sách kiểm duyệt không lẫn', () => {
		const path: unknown = Reflect.getMetadata(
			'path',
			ListingReportModerationController,
		);
		expect(path).not.toBe('moderation/reviews');
		expect(path).not.toBe('moderation/listing-reviews');
		expect(path).not.toBe('moderation/listings');
	});
});
