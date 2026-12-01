import { ACCOUNT_TYPES } from '../common/auth/account-type';
import {
	NOTIFICATION_LIMITS,
	NOTIFICATION_TARGET_KINDS,
	NOTIFICATION_TYPES,
	NOTIFICATION_TYPES_BY_ACCOUNT_TYPE,
	isNotificationType,
	parseNotificationType,
} from './notification-type';

describe('NOTIFICATION_TYPES (spec 0021)', () => {
	it('đúng sáu loại theo thứ tự của spec', () => {
		expect([...NOTIFICATION_TYPES]).toEqual([
			'listing_hidden',
			'new_follower',
			'new_review',
			'new_listing_review',
			'listing_reported',
			'order_paid',
		]);
	});

	it('isNotificationType nhận sáu loại và từ chối mọi thứ khác', () => {
		for (const type of NOTIFICATION_TYPES) {
			expect(isNotificationType(type)).toBe(true);
		}
		for (const value of [
			'',
			'LISTING_HIDDEN',
			'new_message',
			null,
			undefined,
			1,
			['order_paid'],
		]) {
			expect(isNotificationType(value)).toBe(false);
		}
	});

	it('parseNotificationType trả loại hợp lệ và ném lỗi hệ thống (500) với loại lạ trong DB', () => {
		expect(parseNotificationType('order_paid')).toBe('order_paid');
		expect(() => parseNotificationType('sms')).toThrow(
			'Loại thông báo không hợp lệ trong DB: sms',
		);
	});
});

describe('NOTIFICATION_TYPES_BY_ACCOUNT_TYPE (spec 0021 AC-12, AC-14)', () => {
	it('chủ trọ nhận bốn loại theo thứ tự cố định', () => {
		expect([...NOTIFICATION_TYPES_BY_ACCOUNT_TYPE.landlord]).toEqual([
			'listing_hidden',
			'new_follower',
			'new_review',
			'new_listing_review',
		]);
	});

	it('admin nhận hai loại theo thứ tự cố định', () => {
		expect([...NOTIFICATION_TYPES_BY_ACCOUNT_TYPE.admin]).toEqual([
			'listing_reported',
			'order_paid',
		]);
	});

	it('người tìm trọ không nhận loại nào: không có đường nào ghi thông báo cho họ', () => {
		expect(NOTIFICATION_TYPES_BY_ACCOUNT_TYPE.tenant).toEqual([]);
	});

	it('có đủ ba loại tài khoản và mỗi loại thông báo có đúng một loại tài khoản nhận', () => {
		expect(Object.keys(NOTIFICATION_TYPES_BY_ACCOUNT_TYPE).sort()).toEqual(
			[...ACCOUNT_TYPES].sort(),
		);
		for (const type of NOTIFICATION_TYPES) {
			const receivers = ACCOUNT_TYPES.filter((account) =>
				NOTIFICATION_TYPES_BY_ACCOUNT_TYPE[account].includes(type),
			);
			expect(receivers).toHaveLength(1);
		}
	});
});

describe('hằng khác của module', () => {
	it('bốn loại đích để FE chọn trang', () => {
		expect([...NOTIFICATION_TARGET_KINDS]).toEqual([
			'listing',
			'landlord',
			'listing_report',
			'order',
		]);
	});

	it('công tắc nhận 1 đến 6 phần tử, khóa chống thừa dài tối đa 200 ký tự', () => {
		expect(NOTIFICATION_LIMITS).toEqual({
			preferencesMin: 1,
			preferencesMax: 6,
			dedupeKeyMax: 200,
		});
	});
});
