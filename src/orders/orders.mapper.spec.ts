import { resolveStatPeriod } from '../common/statistics/stat-period';
import { orderRow } from './orders.fixtures';
import {
	toAdminOrderResponse,
	toLandlordRevenueItem,
	toOrderResponse,
	toOrderStatisticsPeriod,
} from './orders.mapper';
import type { AdminOrderRow, LandlordRevenueRow } from './orders.repository';

const STARTS = new Date('2026-10-19T03:00:00.000Z');
const ENDS = new Date('2026-11-18T03:00:00.000Z');

describe('toOrderResponse (spec 0004 AC-4)', () => {
	it('đơn pending: có đủ mười ba trường, kỳ gói là null và không lộ user_id hay updated_at', () => {
		const response = toOrderResponse(orderRow());
		expect(Object.keys(response).sort()).toEqual([
			'cancelledAt',
			'code',
			'createdAt',
			'durationDays',
			'endsAt',
			'id',
			'maxListings',
			'paidAt',
			'planId',
			'planName',
			'price',
			'startsAt',
			'status',
		]);
		expect(response).toMatchObject({
			code: 'k7m2xq9p',
			planName: 'Nâng cao',
			price: 199_000,
			maxListings: 15,
			durationDays: 30,
			status: 'pending',
			paidAt: null,
			cancelledAt: null,
			startsAt: null,
			endsAt: null,
		});
		expect(response).not.toHaveProperty('userId');
	});

	it('đơn paid: startsAt và endsAt lấy từ kỳ gói của đơn', () => {
		const response = toOrderResponse(
			orderRow({
				status: 'paid',
				paidAt: STARTS,
				subscription: { startsAt: STARTS, endsAt: ENDS },
			}),
		);
		expect(response.status).toBe('paid');
		expect(response.paidAt).toEqual(STARTS);
		expect(response.startsAt).toEqual(STARTS);
		expect(response.endsAt).toEqual(ENDS);
	});

	it('đơn cancelled: có cancelledAt, kỳ gói vẫn là null', () => {
		const response = toOrderResponse(
			orderRow({ status: 'cancelled', cancelledAt: STARTS }),
		);
		expect(response.cancelledAt).toEqual(STARTS);
		expect(response.startsAt).toBeNull();
		expect(response.endsAt).toBeNull();
	});
});

describe('toAdminOrderResponse (spec 0010 AC-1, AC-5)', () => {
	const landlord = {
		id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
		name: 'Nguyễn Văn Nam',
		email: 'nam@example.com',
	};

	it('mười ba trường của một đơn cộng landlord, đúng nghĩa như spec 0004', () => {
		const paid = orderRow({
			status: 'paid',
			paidAt: STARTS,
			subscription: { startsAt: STARTS, endsAt: ENDS },
		});
		const response = toAdminOrderResponse({ ...paid, user: landlord });
		expect(Object.keys(response).sort()).toEqual([
			'cancelledAt',
			'code',
			'createdAt',
			'durationDays',
			'endsAt',
			'id',
			'landlord',
			'maxListings',
			'paidAt',
			'planId',
			'planName',
			'price',
			'startsAt',
			'status',
		]);
		expect(response).toMatchObject({
			...toOrderResponse(paid),
			landlord,
		});
		expect(response.startsAt).toEqual(STARTS);
		expect(response.endsAt).toEqual(ENDS);
	});

	it('landlord.name có thể là null', () => {
		const response = toAdminOrderResponse({
			...orderRow(),
			user: { ...landlord, name: null },
		});
		expect(response.landlord).toEqual({ ...landlord, name: null });
	});

	it('không lộ trường thừa: dù hàng có thêm userId, updatedAt hay cột của users, phản hồi chỉ có các trường đã liệt kê', () => {
		const leaky = {
			...orderRow(),
			user: {
				...landlord,
				phone: '0912345678',
				passwordHash: '$argon2id$secret',
				trialEndsAt: STARTS,
			},
		} as AdminOrderRow;
		const response = toAdminOrderResponse(leaky);
		const text = JSON.stringify(response);
		expect(Object.keys(response.landlord).sort()).toEqual([
			'email',
			'id',
			'name',
		]);
		expect(response).not.toHaveProperty('userId');
		expect(response).not.toHaveProperty('updatedAt');
		for (const forbidden of [
			'phone',
			'passwordHash',
			'trialEndsAt',
			'0912345678',
			'argon2id',
		]) {
			expect(text).not.toContain(forbidden);
		}
	});
});

describe('toOrderStatisticsPeriod (spec 0022 AC-1, AC-2)', () => {
	it('đúng sáu trường của khoảng ngày, không có dates, kỳ trước liền sát trước from', () => {
		const period = resolveStatPeriod(
			{ from: '2026-11-02', to: '2026-12-01' },
			new Date('2026-12-01T05:00:00.000Z'),
		);
		const response = toOrderStatisticsPeriod(period);
		expect(response).toEqual({
			from: '2026-11-02',
			to: '2026-12-01',
			days: 30,
			previousFrom: '2026-10-03',
			previousTo: '2026-11-01',
			timeZone: 'Asia/Ho_Chi_Minh',
		});
		expect(Object.keys(response).sort()).toEqual([
			'days',
			'from',
			'previousFrom',
			'previousTo',
			'timeZone',
			'to',
		]);
	});
});

describe('toLandlordRevenueItem (spec 0022 AC-8, AC-10, AC-11, AC-13)', () => {
	const ROW: LandlordRevenueRow = {
		landlord: {
			id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
			name: 'Nguyễn Văn Nam',
			email: 'nam@example.com',
		},
		paidCount: 3,
		revenue: { value: 597_000, previous: 398_000 },
		lastPaidAt: new Date('2026-11-28T03:00:00.000Z'),
		currentPlan: {
			id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02',
			name: 'Nâng cao',
		},
	};
	const SUMMARY = { paidCount: 30, paidAmount: 5_970_000 };

	it('ví dụ của spec: sáu trường, revenue qua toMetric, sharePercent 10, lastPaidAt là chuỗi ISO', () => {
		expect(toLandlordRevenueItem(ROW, SUMMARY)).toEqual({
			landlord: {
				id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03',
				name: 'Nguyễn Văn Nam',
				email: 'nam@example.com',
			},
			paidCount: 3,
			revenue: { value: 597_000, previous: 398_000, changePercent: 50 },
			sharePercent: 10,
			lastPaidAt: '2026-11-28T03:00:00.000Z',
			currentPlan: {
				id: '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02',
				name: 'Nâng cao',
			},
		});
	});

	it('chọn từng trường: dù dòng có thêm cột nào cũng không lọt ra, từ users chỉ có id, name, email', () => {
		const extra = {
			...ROW,
			landlord: {
				...ROW.landlord,
				phone: '0900000000',
				passwordHash: 'hash',
				trialEndsAt: new Date(),
			},
			currentPlan: { ...ROW.currentPlan, price: 199_000 },
			code: 'ABCD1234',
			userId: 'u',
		} as unknown as LandlordRevenueRow;
		const item = toLandlordRevenueItem(extra, SUMMARY);
		expect(Object.keys(item).sort()).toEqual([
			'currentPlan',
			'landlord',
			'lastPaidAt',
			'paidCount',
			'revenue',
			'sharePercent',
		]);
		expect(Object.keys(item.landlord).sort()).toEqual([
			'email',
			'id',
			'name',
		]);
		expect(Object.keys(item.currentPlan ?? {}).sort()).toEqual([
			'id',
			'name',
		]);
		expect(JSON.stringify(item)).not.toMatch(
			/phone|passwordHash|trialEndsAt|ABCD1234|userId|price/,
		);
	});

	it('currentPlan null và name null được giữ nguyên', () => {
		const item = toLandlordRevenueItem(
			{
				...ROW,
				currentPlan: null,
				landlord: { ...ROW.landlord, name: null },
			},
			SUMMARY,
		);
		expect(item.currentPlan).toBeNull();
		expect(item.landlord.name).toBeNull();
	});

	it('sharePercent là null khi tổng tiền của cả bảng bằng 0, và changePercent là null khi kỳ trước bằng 0', () => {
		const item = toLandlordRevenueItem(
			{ ...ROW, revenue: { value: 0, previous: 0 } },
			{ paidCount: 1, paidAmount: 0 },
		);
		expect(item.sharePercent).toBeNull();
		expect(item.revenue).toEqual({
			value: 0,
			previous: 0,
			changePercent: null,
		});
	});
});
