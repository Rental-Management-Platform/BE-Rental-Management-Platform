import { AppException } from '../../common/errors/app.exception';
import { createValidationPipe } from '../../common/errors/create-validation-pipe';
import type { FieldError } from '../../common/errors/error-code';
import { NOTIFICATION_TYPES } from '../notification-type';
import { NotificationsQueryDto } from './notifications-query.dto';
import { UpdateNotificationPreferencesDto } from './update-notification-preferences.dto';

type DtoClass = new () => object;

async function validate(
	metatype: DtoClass,
	payload: object,
	type: 'body' | 'query' = 'body',
): Promise<{ errors: readonly FieldError[]; value: unknown }> {
	try {
		const value: unknown = await createValidationPipe().transform(payload, {
			type,
			metatype,
		});
		return { errors: [], value };
	} catch (error: unknown) {
		if (error instanceof AppException) {
			return { errors: error.fieldErrors, value: undefined };
		}
		throw error;
	}
}

const fields = (errors: readonly FieldError[]): string[] => [
	...new Set(errors.map((error) => error.field)),
];

describe('NotificationsQueryDto (spec 0021 AC-8, AC-15)', () => {
	const run = (payload: object) =>
		validate(NotificationsQueryDto, payload, 'query');

	it('không tham số: trang 1, 20 dòng, không lọc chưa đọc', async () => {
		const { errors, value } = await run({});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({
			page: 1,
			pageSize: 20,
			unread: undefined,
		});
	});

	it('unread=true qua, page và pageSize chuỗi được đổi thành số', async () => {
		const { errors, value } = await run({
			unread: 'true',
			page: '2',
			pageSize: '50',
		});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({ unread: 'true', page: 2, pageSize: 50 });
	});

	it.each([
		['false', 'false'],
		['1', '1'],
		['viết hoa', 'TRUE'],
		['rỗng', ''],
		['yes', 'yes'],
		['boolean', true],
		['mảng', ['true']],
	])(
		'unread %s: 400 kèm trường unread (muốn tất cả thì bỏ tham số)',
		async (_name, unread) => {
			const { errors } = await run({ unread });
			expect(fields(errors)).toEqual(['unread']);
		},
	);

	it.each([
		['page 0', { page: '0' }, 'page'],
		['page âm', { page: '-1' }, 'page'],
		['page không phải số', { page: 'abc' }, 'page'],
		['page quá lớn', { page: '1000001' }, 'page'],
		['pageSize 0', { pageSize: '0' }, 'pageSize'],
		['pageSize 51', { pageSize: '51' }, 'pageSize'],
		['pageSize thập phân', { pageSize: '2.5' }, 'pageSize'],
	])('%s: 400 kèm đúng trường', async (_name, payload, field) => {
		const { errors } = await run(payload);
		expect(fields(errors)).toEqual([field]);
	});

	it.each([
		[
			'recipientId',
			{ recipientId: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01' },
		],
		['userId', { userId: 'x' }],
		['type', { type: 'order_paid' }],
		['tham số lạ', { foo: 'bar' }],
	])(
		'%s trong query: 400 (người nhận luôn là người trong token)',
		async (name, payload) => {
			const { errors } = await run(payload);
			expect(fields(errors)).toEqual([Object.keys(payload)[0]]);
			expect(name).toBeDefined();
		},
	);
});

describe('UpdateNotificationPreferencesDto (spec 0021 AC-12)', () => {
	const run = (payload: object) =>
		validate(UpdateNotificationPreferencesDto, payload);

	it('một phần tử qua', async () => {
		const { errors } = await run({
			items: [{ type: 'new_follower', enabled: false }],
		});
		expect(errors).toEqual([]);
	});

	it('đủ sáu loại, mỗi loại một lần, qua', async () => {
		const { errors, value } = await run({
			items: NOTIFICATION_TYPES.map((type, index) => ({
				type,
				enabled: index % 2 === 0,
			})),
		});
		expect(errors).toEqual([]);
		expect((value as UpdateNotificationPreferencesDto).items).toHaveLength(
			6,
		);
	});

	it.each([
		['thiếu items', {}],
		['items là null', { items: null }],
		['items là chuỗi', { items: 'new_follower' }],
		['items là object', { items: { type: 'new_follower', enabled: true } }],
		['mảng rỗng', { items: [] }],
	])('%s: 400 kèm trường items', async (_name, payload) => {
		const { errors } = await run(payload);
		expect(fields(errors)).toEqual(['items']);
	});

	it('bảy phần tử: 400 kèm trường items (tối đa sáu)', async () => {
		const seven = [...NOTIFICATION_TYPES, 'order_paid'].map((type) => ({
			type,
			enabled: true,
		}));
		const { errors } = await run({ items: seven });
		expect(fields(errors)).toContain('items');
	});

	it('trùng type: 400 kèm trường items, kể cả khi hai phần tử khác enabled', async () => {
		const { errors } = await run({
			items: [
				{ type: 'new_follower', enabled: true },
				{ type: 'new_follower', enabled: false },
			],
		});
		expect(fields(errors)).toEqual(['items']);
	});

	it.each([
		['lạ', 'sms'],
		['viết hoa', 'ORDER_PAID'],
		['rỗng', ''],
		['số', 1],
		['null', null],
	])('type %s: 400 kèm trường items.0.type', async (_name, type) => {
		const { errors } = await run({ items: [{ type, enabled: true }] });
		expect(fields(errors)).toEqual(['items.0.type']);
	});

	it.each([
		['chuỗi "false"', 'false'],
		['chuỗi "true"', 'true'],
		['số 0', 0],
		['số 1', 1],
		['null', null],
		['mảng', [true]],
	])('enabled %s: 400 kèm trường items.0.enabled', async (_name, enabled) => {
		const { errors } = await run({
			items: [{ type: 'new_follower', enabled }],
		});
		expect(fields(errors)).toEqual(['items.0.enabled']);
	});

	it('thiếu enabled hay thiếu type: 400', async () => {
		expect(
			fields((await run({ items: [{ type: 'new_follower' }] })).errors),
		).toEqual(['items.0.enabled']);
		expect(
			fields((await run({ items: [{ enabled: true }] })).errors),
		).toEqual(['items.0.type']);
	});

	it('phần tử không phải object (null, số, chuỗi) là 400, không ném lỗi hệ thống', async () => {
		for (const item of [null, 1, 'new_follower', [true]]) {
			const { errors } = await run({ items: [item] });
			expect(errors.length).toBeGreaterThan(0);
		}
	});

	it('một phần tử sai thì cả bộ bị từ chối, không có giá trị nào được trả ra', async () => {
		const { errors, value } = await run({
			items: [
				{ type: 'new_follower', enabled: false },
				{ type: 'sms', enabled: true },
			],
		});
		expect(errors.length).toBeGreaterThan(0);
		expect(value).toBeUndefined();
	});

	it('trường lạ trong body hay trong phần tử (userId, recipientId, label) bị chặn', async () => {
		expect(
			fields(
				(
					await run({
						items: [{ type: 'new_follower', enabled: true }],
						userId: 'x',
					})
				).errors,
			),
		).toEqual(['userId']);
		expect(
			fields(
				(
					await run({
						items: [
							{ type: 'new_follower', enabled: true, label: 'x' },
						],
					})
				).errors,
			),
		).toEqual(['items.0.label']);
	});

	it('câu lỗi bằng tiếng Việt', async () => {
		const { errors } = await run({ items: [] });
		expect(errors[0]?.message).toMatch(/\P{ASCII}/u);
	});
});
