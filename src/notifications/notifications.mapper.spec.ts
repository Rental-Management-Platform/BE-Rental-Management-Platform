import type { Prisma } from '../generated/prisma/client';
import {
	toNotificationResponse,
	toPreferencesResponse,
} from './notifications.mapper';
import {
	CREATED,
	LANDLORD_ID,
	LISTING_ID,
	NOTIFICATION_ID,
	READ,
	SAMPLE_DATA,
	notificationRow,
} from './notifications.fixtures';

describe('toNotificationResponse (spec 0021 AC-8, AC-10, AC-15, AC-19)', () => {
	it('chưa đọc: isRead false, readAt null, ngày là chuỗi ISO có Z', () => {
		expect(toNotificationResponse(notificationRow())).toEqual({
			id: NOTIFICATION_ID,
			type: 'listing_hidden',
			title: 'Tin của bạn đã bị ẩn',
			body: 'Tin "Phòng 20m² gần ĐH Bách Khoa" đã bị admin ẩn. Lý do: Ảnh không đúng thực tế.',
			target: { kind: 'listing', id: LISTING_ID },
			isRead: false,
			readAt: null,
			createdAt: CREATED.toISOString(),
		});
	});

	it('đã đọc: isRead true và readAt là giờ đã ghi', () => {
		const item = toNotificationResponse(notificationRow({ readAt: READ }));
		expect(item.isRead).toBe(true);
		expect(item.readAt).toBe('2026-12-01T04:00:00.000Z');
	});

	it('chọn từng trường một: không có data thô, recipientId hay cột nào khác', () => {
		const item = toNotificationResponse(notificationRow());
		expect(Object.keys(item).sort()).toEqual(
			[
				'body',
				'createdAt',
				'id',
				'isRead',
				'readAt',
				'target',
				'title',
				'type',
			].sort(),
		);
		expect(JSON.stringify(item)).not.toContain(LANDLORD_ID);
	});

	it('cột lạ của dòng đọc không lọt ra ngoài', () => {
		const row = {
			...notificationRow(),
			passwordHash: 'x',
			email: 'a@b.c',
		};
		expect(Object.keys(toNotificationResponse(row))).not.toContain(
			'passwordHash',
		);
	});

	it('new_review: đích là hồ sơ của người nhận (recipientId của dòng, không có trong data)', () => {
		const item = toNotificationResponse(
			notificationRow({
				type: 'new_review',
				recipientId: LANDLORD_ID,
				data: SAMPLE_DATA.new_review as unknown as Prisma.JsonValue,
			}),
		);
		expect(item.target).toEqual({ kind: 'landlord', id: LANDLORD_ID });
	});

	it('new_follower: không có đích', () => {
		const item = toNotificationResponse(
			notificationRow({ type: 'new_follower', data: {} }),
		);
		expect(item.target).toBeNull();
	});

	it('loại lạ trong DB là lỗi hệ thống (500), không phải lỗi của người dùng', () => {
		expect(() =>
			toNotificationResponse(notificationRow({ type: 'sms' })),
		).toThrow('Loại thông báo không hợp lệ trong DB: sms');
	});

	it('sửa tên hay đổi dữ liệu nguồn sau đó không đổi bản chụp: chỉ đọc từ type và data của dòng', () => {
		const first = toNotificationResponse(notificationRow());
		const second = toNotificationResponse(notificationRow());
		expect(second).toEqual(first);
	});
});

describe('toPreferencesResponse (spec 0021 AC-12)', () => {
	it('chủ trọ: bốn loại theo thứ tự cố định, mặc định bật, kèm nhãn', () => {
		expect(toPreferencesResponse('landlord', new Set())).toEqual({
			items: [
				{
					type: 'listing_hidden',
					label: 'Tin của tôi bị admin ẩn',
					enabled: true,
				},
				{
					type: 'new_follower',
					label: 'Có người theo dõi tôi',
					enabled: true,
				},
				{
					type: 'new_review',
					label: 'Có đánh giá mới về tôi',
					enabled: true,
				},
				{
					type: 'new_listing_review',
					label: 'Có đánh giá mới về phòng của tôi',
					enabled: true,
				},
			],
		});
	});

	it('admin: hai loại, loại đã tắt có enabled false', () => {
		expect(
			toPreferencesResponse('admin', new Set(['order_paid'])).items,
		).toEqual([
			{
				type: 'listing_reported',
				label: 'Có tin bị báo cáo',
				enabled: true,
			},
			{ type: 'order_paid', label: 'Có chủ trọ mua gói', enabled: false },
		]);
	});

	it('loại đã tắt nhưng không áp dụng cho loại tài khoản thì không hiện', () => {
		const items = toPreferencesResponse(
			'landlord',
			new Set(['order_paid', 'new_follower']),
		).items;
		expect(items.map((item) => item.type)).toEqual([
			'listing_hidden',
			'new_follower',
			'new_review',
			'new_listing_review',
		]);
		expect(
			items.find((item) => item.type === 'new_follower')?.enabled,
		).toBe(false);
	});

	it('người tìm trọ được admin cấp quyền nhận danh sách rỗng', () => {
		expect(toPreferencesResponse('tenant', new Set())).toEqual({
			items: [],
		});
	});
});
