import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { HEADERS_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { readRouteAccess } from '../common/auth/route-access';
import { AllExceptionsFilter } from '../common/errors/all-exceptions.filter';
import { createValidationPipe } from '../common/errors/create-validation-pipe';
import { requestIdMiddleware } from '../common/errors/request-id.middleware';
import { RATE_LIMIT_GROUP_KEY } from '../common/rate-limit/rate-limited.decorator';
import { PlansRepository } from '../plans/plans.repository';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { OrdersController } from './orders.controller';
import { OrdersModule } from './orders.module';
import { OrdersRepository } from './orders.repository';
import { OrdersService } from './orders.service';
import { unzipXlsx } from './xlsx.fixtures';

const ORDER_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03';

describe.each(['listAll', 'revenue', 'revenueExport'])(
	'AdminOrdersController.%s: khai báo route (spec 0010 AC-9, AC-10, spec 0020 AC-10)',
	(name) => {
		const handler = Reflect.get(
			AdminOrdersController.prototype,
			name,
		) as () => unknown;

		it('chỉ cần quyền order:report, không phải một kiểu khai báo khác', () => {
			const access = readRouteAccess(new Reflector(), {
				getHandler: () => handler,
				getClass: () => AdminOrdersController,
			});
			expect(access.declarationCount).toBe(1);
			expect(access.declaration).toEqual({
				kind: 'permissions',
				required: ['order:report'],
			});
		});

		it('luôn @FreshAuth(): token cũ của chủ trọ mang order:manage chỉ bị chặn nhờ quyền đọc lại từ database', () => {
			const access = readRouteAccess(new Reflector(), {
				getHandler: () => handler,
				getClass: () => AdminOrdersController,
			});
			expect(access.freshAuth).toBe(true);
		});

		it('không gắn giới hạn tần suất và có Cache-Control: private, no-store', () => {
			expect(
				Reflect.getMetadata(RATE_LIMIT_GROUP_KEY, handler),
			).toBeUndefined();
			expect(Reflect.getMetadata(HEADERS_METADATA, handler)).toEqual([
				{ name: 'Cache-Control', value: 'private, no-store' },
			]);
		});
	},
);

describe('thứ tự controller trong OrdersModule (spec 0010 AC-10)', () => {
	const declared = Reflect.getMetadata(
		'controllers',
		OrdersModule,
	) as unknown[];

	it('AdminOrdersController đứng trước OrdersController', () => {
		expect(declared.indexOf(AdminOrdersController)).toBeGreaterThanOrEqual(
			0,
		);
		expect(declared.indexOf(AdminOrdersController)).toBeLessThan(
			declared.indexOf(OrdersController),
		);
	});

	interface Harness {
		app: INestApplication<App>;
		listAll: jest.Mock;
		revenue: jest.Mock;
		getOwn: jest.Mock;
	}

	async function boot(controllers: unknown[]): Promise<Harness> {
		const listAll = jest.fn(() =>
			Promise.resolve({
				items: [],
				total: 0,
				page: 1,
				pageSize: 20,
				summary: { paidCount: 0, paidAmount: 0 },
			}),
		);
		const revenue = jest.fn(() =>
			Promise.resolve({
				from: null,
				to: null,
				groupBy: 'month',
				timeZone: 'Asia/Ho_Chi_Minh',
				paidCount: 0,
				paidAmount: 0,
				byPlan: [],
				series: [],
			}),
		);
		const getOwn = jest.fn(() => Promise.resolve({ id: ORDER_ID }));
		const moduleRef = await Test.createTestingModule({
			controllers: controllers as never[],
			providers: [
				{ provide: AdminOrdersService, useValue: { listAll, revenue } },
				{ provide: OrdersService, useValue: { getOwn } },
			],
		}).compile();
		const app = moduleRef.createNestApplication<INestApplication<App>>();
		app.use(requestIdMiddleware);
		app.useGlobalFilters(new AllExceptionsFilter());
		app.useGlobalPipes(createValidationPipe());
		await app.init();
		return { app, listAll, revenue, getOwn };
	}

	it('gọi thật: GET /orders/all và GET /orders/revenue trả 200 chứ không phải 400 INVALID_ID, và GET /orders/:id của chủ sở hữu vẫn chạy', async () => {
		const { app, listAll, revenue, getOwn } = await boot(declared);
		try {
			const all = await request(app.getHttpServer()).get('/orders/all');
			expect(all.status).toBe(200);
			expect(all.headers['cache-control']).toBe('private, no-store');
			expect(listAll).toHaveBeenCalledTimes(1);

			const stats = await request(app.getHttpServer()).get(
				'/orders/revenue',
			);
			expect(stats.status).toBe(200);
			expect(stats.headers['cache-control']).toBe('private, no-store');
			expect(revenue).toHaveBeenCalledTimes(1);

			const one = await request(app.getHttpServer()).get(
				`/orders/${ORDER_ID}`,
			);
			expect(one.status).toBe(200);
			expect(getOwn).toHaveBeenCalledTimes(1);

			const bad = await request(app.getHttpServer()).get('/orders/xyz');
			expect(bad.status).toBe(400);
			expect((bad.body as { code?: string }).code).toBe('INVALID_ID');
		} finally {
			await app.close();
		}
	});

	it('đối chứng: đảo thứ tự thì cả hai route admin bị :id bắt nhầm thành 400 INVALID_ID (đây là lỗi test này canh giữ)', async () => {
		const { app, listAll, revenue } = await boot([
			OrdersController,
			AdminOrdersController,
		]);
		try {
			for (const path of ['/orders/all', '/orders/revenue']) {
				const res = await request(app.getHttpServer()).get(path);
				expect(res.status).toBe(400);
				expect((res.body as { code?: string }).code).toBe('INVALID_ID');
			}
			expect(listAll).not.toHaveBeenCalled();
			expect(revenue).not.toHaveBeenCalled();
		} finally {
			await app.close();
		}
	});

	it('tham số sai ở GET /orders/all là 400 VALIDATION_FAILED kèm tên trường', async () => {
		const { app, listAll } = await boot(declared);
		try {
			const res = await request(app.getHttpServer()).get(
				'/orders/all?from=2026-10-21&to=2026-10-20&sort=asc',
			);
			expect(res.status).toBe(400);
			const body = res.body as {
				code?: string;
				errors?: { field: string }[];
			};
			expect(body.code).toBe('VALIDATION_FAILED');
			expect(
				(body.errors ?? []).map((item) => item.field).sort(),
			).toEqual(['sort', 'to']);
			expect(listAll).not.toHaveBeenCalled();
		} finally {
			await app.close();
		}
	});

	it('tham số sai ở GET /orders/revenue là 400 VALIDATION_FAILED kèm tên trường, kể cả tham số của danh sách', async () => {
		const { app, revenue } = await boot(declared);
		try {
			const res = await request(app.getHttpServer()).get(
				'/orders/revenue?groupBy=week&status=paid&page=2',
			);
			expect(res.status).toBe(400);
			const body = res.body as {
				code?: string;
				errors?: { field: string }[];
			};
			expect(body.code).toBe('VALIDATION_FAILED');
			expect(
				(body.errors ?? []).map((item) => item.field).sort(),
			).toEqual(['groupBy', 'page', 'status']);
			expect(revenue).not.toHaveBeenCalled();
		} finally {
			await app.close();
		}
	});

	it('GET /orders/revenue không gửi tham số nào: groupBy mặc định month tới Service', async () => {
		const { app, revenue } = await boot(declared);
		try {
			await request(app.getHttpServer()).get('/orders/revenue');
			const calls = revenue.mock.calls as unknown as [
				{ groupBy: string; from?: string; to?: string },
			][];
			expect(calls[0][0].groupBy).toBe('month');
			expect(calls[0][0].from).toBeUndefined();
			expect(calls[0][0].to).toBeUndefined();
		} finally {
			await app.close();
		}
	});
});

describe('GET /orders/revenue/export: gọi thật qua HTTP (spec 0020 AC-1, AC-2, AC-11)', () => {
	/** 14:05 ngày 30/11/2026 giờ Việt Nam. Chỉ `Date` bị giả; bộ hẹn giờ thật để HTTP chạy bình thường. */
	const FAKE_NOW = new Date('2026-11-30T07:05:00.000Z');
	const REAL_TIMERS = [
		'hrtime',
		'nextTick',
		'performance',
		'queueMicrotask',
		'requestAnimationFrame',
		'cancelAnimationFrame',
		'requestIdleCallback',
		'cancelIdleCallback',
		'setImmediate',
		'clearImmediate',
		'setInterval',
		'clearInterval',
		'setTimeout',
		'clearTimeout',
	] as const;
	const declared = Reflect.getMetadata(
		'controllers',
		OrdersModule,
	) as unknown[];

	beforeEach(() => {
		jest.useFakeTimers({ now: FAKE_NOW, doNotFake: [...REAL_TIMERS] });
	});
	afterEach(() => {
		jest.useRealTimers();
	});

	interface Harness {
		app: INestApplication<App>;
		findRevenue: jest.Mock;
		findAllActive: jest.Mock;
		getOwn: jest.Mock;
	}

	/** Service THẬT và hàm dựng file THẬT; chỉ hai repository là giả. */
	async function boot(): Promise<Harness> {
		const findRevenue = jest.fn(() =>
			Promise.resolve({
				byPlan: [
					{
						planId: 'p1',
						planName: 'Cơ bản',
						paidCount: 10,
						paidAmount: 990_000,
					},
				],
				series: [],
			}),
		);
		const findAllActive = jest.fn(() =>
			Promise.resolve([
				{ id: 'p1', name: 'Cơ bản' },
				{ id: 'p2', name: 'Nâng cao' },
			]),
		);
		const getOwn = jest.fn(() => Promise.resolve({ id: ORDER_ID }));
		const service = new AdminOrdersService(
			{ findRevenue } as unknown as OrdersRepository,
			{ findAllActive } as unknown as PlansRepository,
		);
		const moduleRef = await Test.createTestingModule({
			controllers: declared as never[],
			providers: [
				{ provide: AdminOrdersService, useValue: service },
				{ provide: OrdersService, useValue: { getOwn } },
			],
		}).compile();
		const app = moduleRef.createNestApplication<INestApplication<App>>();
		app.use(requestIdMiddleware);
		app.useGlobalFilters(new AllExceptionsFilter());
		app.useGlobalPipes(createValidationPipe());
		await app.init();
		return { app, findRevenue, findAllActive, getOwn };
	}

	function download(app: INestApplication<App>, path: string) {
		return request(app.getHttpServer())
			.get(path)
			.buffer(true)
			.parse((res, callback) => {
				const chunks: Buffer[] = [];
				res.on('data', (chunk: Buffer) => chunks.push(chunk));
				res.on('end', () => callback(null, Buffer.concat(chunks)));
			});
	}

	it('200 với thân là file zip mở được, đủ header, và không bị GET /orders/:id bắt nhầm', async () => {
		const { app, findRevenue, findAllActive, getOwn } = await boot();
		try {
			const res = await download(app, '/orders/revenue/export?days=7');
			expect(res.status).toBe(200);
			expect(res.headers['content-type']).toBe(
				'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			);
			expect(res.headers['content-disposition']).toBe(
				'attachment; filename="doanh-thu-7-ngay-2026-11-30.xlsx"',
			);
			expect(res.headers['cache-control']).toBe('private, no-store');
			const body = res.body as Buffer;
			expect(Buffer.isBuffer(body)).toBe(true);
			expect(res.headers['content-length']).toBe(String(body.length));

			const parts = unzipXlsx(body);
			expect([...parts.keys()]).toEqual(
				expect.arrayContaining([
					'[Content_Types].xml',
					'xl/workbook.xml',
					'xl/worksheets/sheet1.xml',
					'xl/sharedStrings.xml',
				]),
			);
			expect(parts.get('xl/workbook.xml')).toContain('name="Doanh thu"');
			const strings = parts.get('xl/sharedStrings.xml')!;
			expect(strings).toContain('Kỳ: 24/11/2026 đến 30/11/2026 (7 ngày');
			expect(strings).toContain('Xuất lúc: 30/11/2026 14:05');
			expect(strings).toContain('>Cơ bản<');
			expect(strings).toContain('>Nâng cao<');

			expect(findRevenue).toHaveBeenCalledTimes(1);
			expect(findAllActive).toHaveBeenCalledTimes(1);
			expect(findRevenue).toHaveBeenCalledWith(
				{
					from: new Date('2026-11-23T17:00:00.000Z'),
					before: new Date('2026-11-30T17:00:00.000Z'),
				},
				'month',
			);
			expect(getOwn).not.toHaveBeenCalled();
		} finally {
			await app.close();
		}
	});

	it.each([
		['', '30', '2026-11-01'],
		['?days=7', '7', '2026-11-24'],
		['?days=30', '30', '2026-11-01'],
		['?days=90', '90', '2026-09-02'],
		['?days=365', '365', '2025-12-01'],
	])(
		'%j: kỳ %s ngày, tên file theo hôm nay giờ Việt Nam (mặc định 30 ngày khi không gửi days)',
		async (queryString, days, from) => {
			const { app, findRevenue } = await boot();
			try {
				const res = await download(
					app,
					`/orders/revenue/export${queryString}`,
				);
				expect(res.status).toBe(200);
				expect(res.headers['content-disposition']).toBe(
					`attachment; filename="doanh-thu-${days}-ngay-2026-11-30.xlsx"`,
				);
				const calls = findRevenue.mock.calls as unknown as [
					{ from: Date; before: Date },
				][];
				// 00:00 giờ Việt Nam của `from` là 17:00Z của ngày trước, tính tay bằng cách trừ bảy giờ.
				expect(calls[0][0].from.toISOString()).toBe(
					new Date(
						Date.parse(`${from}T00:00:00.000Z`) - 7 * 3_600_000,
					).toISOString(),
				);
				expect(calls[0][0].before.toISOString()).toBe(
					'2026-11-30T17:00:00.000Z',
				);
			} finally {
				await app.close();
			}
		},
	);

	it.each([
		['days=14', ['days']],
		['days=0', ['days']],
		['days=-7', ['days']],
		['days=7.5', ['days']],
		['days=abc', ['days']],
		['days=', ['days']],
		['days=030', ['days']],
		['days=3e1', ['days']],
		['days=0x1E', ['days']],
		['days=%2030', ['days']],
		['days=7&days=30', ['days']],
		['from=2026-11-01', ['from']],
		['to=2026-11-30', ['to']],
		['groupBy=day', ['groupBy']],
		['days=14&from=2026-11-01', ['days', 'from']],
	])(
		'%s: 400 VALIDATION_FAILED kèm tên trường, thân JSON, không mang header của file, không đọc dữ liệu',
		async (queryString, fields) => {
			const { app, findRevenue, findAllActive } = await boot();
			try {
				const res = await request(app.getHttpServer()).get(
					`/orders/revenue/export?${queryString}`,
				);
				expect(res.status).toBe(400);
				expect(res.headers['content-type']).toMatch(
					/^application\/json/,
				);
				expect(res.headers['content-disposition']).toBeUndefined();
				expect(res.headers['cache-control']).toBe('private, no-store');
				const body = res.body as {
					code?: string;
					errors?: { field: string }[];
				};
				expect(body.code).toBe('VALIDATION_FAILED');
				expect(
					[
						...new Set(
							(body.errors ?? []).map((item) => item.field),
						),
					].sort(),
				).toEqual(fields);
				expect(findRevenue).not.toHaveBeenCalled();
				expect(findAllActive).not.toHaveBeenCalled();
			} finally {
				await app.close();
			}
		},
	);

	it('lỗi khi đọc dữ liệu là 500 JSON, không mang header của file, và không gửi nửa file', async () => {
		const failing = new AdminOrdersService(
			{
				findRevenue: jest.fn(() =>
					Promise.reject(new Error('db down')),
				),
			} as unknown as OrdersRepository,
			{
				findAllActive: jest.fn(() => Promise.resolve([])),
			} as unknown as PlansRepository,
		);
		const moduleRef = await Test.createTestingModule({
			controllers: declared as never[],
			providers: [
				{ provide: AdminOrdersService, useValue: failing },
				{ provide: OrdersService, useValue: { getOwn: jest.fn() } },
			],
		}).compile();
		const app = moduleRef.createNestApplication<INestApplication<App>>();
		app.use(requestIdMiddleware);
		app.useGlobalFilters(new AllExceptionsFilter());
		app.useGlobalPipes(createValidationPipe());
		await app.init();
		try {
			const res = await request(app.getHttpServer()).get(
				'/orders/revenue/export?days=30',
			);
			expect(res.status).toBe(500);
			expect(res.headers['content-type']).toMatch(/^application\/json/);
			expect(res.headers['content-disposition']).toBeUndefined();
		} finally {
			await app.close();
		}
	});

	it('now lấy một lần ở controller và truyền nguyên cho Service', async () => {
		const buffer = Buffer.from('PK-test');
		const revenueExport = jest.fn(() =>
			Promise.resolve({
				buffer,
				fileName: 'doanh-thu-30-ngay-2026-11-30.xlsx',
			}),
		);
		const moduleRef = await Test.createTestingModule({
			controllers: declared as never[],
			providers: [
				{ provide: AdminOrdersService, useValue: { revenueExport } },
				{ provide: OrdersService, useValue: { getOwn: jest.fn() } },
			],
		}).compile();
		const app = moduleRef.createNestApplication<INestApplication<App>>();
		app.use(requestIdMiddleware);
		app.useGlobalFilters(new AllExceptionsFilter());
		app.useGlobalPipes(createValidationPipe());
		await app.init();
		try {
			const res = await download(app, '/orders/revenue/export');
			expect(res.status).toBe(200);
			expect(res.headers['content-length']).toBe(String(buffer.length));
			expect(revenueExport).toHaveBeenCalledTimes(1);
			const calls = revenueExport.mock.calls as unknown as [
				{ days: string },
				Date,
			][];
			expect(calls[0][0].days).toBe('30');
			expect(calls[0][1].toISOString()).toBe(FAKE_NOW.toISOString());
		} finally {
			await app.close();
		}
	});
});
