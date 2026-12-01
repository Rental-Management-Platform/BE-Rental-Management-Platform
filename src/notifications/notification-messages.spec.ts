import {
	ANONYMOUS_AUTHOR,
	ANONYMOUS_LANDLORD,
	NOTIFICATION_LABELS,
	describeNotification,
	formatPrice,
} from './notification-messages';
import { NOTIFICATION_TYPES } from './notification-type';
import {
	LANDLORD_ID,
	LISTING_ID,
	LISTING_TITLE,
	ORDER_ID,
	REPORT_ID,
	SAMPLE_DATA,
} from './notifications.fixtures';

describe('describeNotification: bảng câu chữ của spec 0021 (AC-19)', () => {
	it('listing_hidden: tiêu đề, nội dung kèm lý do admin nhập, đích là tin của chính chủ trọ', () => {
		expect(
			describeNotification(
				'listing_hidden',
				SAMPLE_DATA.listing_hidden,
				LANDLORD_ID,
			),
		).toEqual({
			title: 'Tin của bạn đã bị ẩn',
			body: `Tin "${LISTING_TITLE}" đã bị admin ẩn. Lý do: Ảnh không đúng thực tế.`,
			target: { kind: 'listing', id: LISTING_ID },
		});
	});

	it('new_follower: không tên, không id người theo dõi, không có đích', () => {
		expect(describeNotification('new_follower', {}, LANDLORD_ID)).toEqual({
			title: 'Có người theo dõi mới',
			body: 'Một người tìm trọ vừa bắt đầu theo dõi bạn.',
			target: null,
		});
	});

	it('new_review: tên và số sao, đích là hồ sơ của chính chủ trọ nhận thông báo (id người nhận, không có trong data)', () => {
		expect(
			describeNotification(
				'new_review',
				SAMPLE_DATA.new_review,
				LANDLORD_ID,
			),
		).toEqual({
			title: 'Bạn có đánh giá mới',
			body: 'Nguyễn Thị Hoa đã đánh giá bạn 5 sao.',
			target: { kind: 'landlord', id: LANDLORD_ID },
		});
	});

	it('new_listing_review: tên, tiêu đề tin và số sao, đích là tin', () => {
		expect(
			describeNotification(
				'new_listing_review',
				SAMPLE_DATA.new_listing_review,
				LANDLORD_ID,
			),
		).toEqual({
			title: 'Phòng của bạn có đánh giá mới',
			body: `Nguyễn Thị Hoa đã đánh giá phòng "${LISTING_TITLE}" 4 sao.`,
			target: { kind: 'listing', id: LISTING_ID },
		});
	});

	it('listing_reported: nhãn lý do chọn sẵn, tên chủ trọ, đích là báo cáo', () => {
		expect(
			describeNotification(
				'listing_reported',
				SAMPLE_DATA.listing_reported,
				'admin-id',
			),
		).toEqual({
			title: 'Có tin bị báo cáo',
			body: `Tin "${LISTING_TITLE}" của Anh Nam bị báo cáo: nghi lừa đảo.`,
			target: { kind: 'listing_report', id: REPORT_ID },
		});
	});

	it('order_paid: giá có dấu chấm ngăn hàng nghìn, mã đơn, đích là đơn', () => {
		expect(
			describeNotification(
				'order_paid',
				SAMPLE_DATA.order_paid,
				'admin-id',
			),
		).toEqual({
			title: 'Có chủ trọ vừa mua gói',
			body: 'Anh Nam đã thanh toán gói "Nâng cao" (1.500.000 đồng), đơn k7m2xq9p.',
			target: { kind: 'order', id: ORDER_ID },
		});
	});
});

describe('describeNotification: tên rỗng và dữ liệu thiếu (AC-19)', () => {
	it.each([
		['null', null],
		['chuỗi rỗng', ''],
		['toàn khoảng trắng', '   '],
		['không có trường', undefined],
	])('tên người viết %s dùng "Một người tìm trọ"', (_name, authorName) => {
		const data = { ...SAMPLE_DATA.new_review, authorName };
		expect(describeNotification('new_review', data, LANDLORD_ID).body).toBe(
			`${ANONYMOUS_AUTHOR} đã đánh giá bạn 5 sao.`,
		);
		expect(ANONYMOUS_AUTHOR).toBe('Một người tìm trọ');
		const room = { ...SAMPLE_DATA.new_listing_review, authorName };
		expect(
			describeNotification('new_listing_review', room, LANDLORD_ID).body,
		).toBe(`Một người tìm trọ đã đánh giá phòng "${LISTING_TITLE}" 4 sao.`);
	});

	it.each([
		['null', null],
		['chuỗi rỗng', ''],
		['toàn khoảng trắng', '  '],
	])(
		'tên chủ trọ %s dùng "Một chủ trọ" ở cả hai loại của admin',
		(_name, landlordName) => {
			expect(ANONYMOUS_LANDLORD).toBe('Một chủ trọ');
			expect(
				describeNotification(
					'listing_reported',
					{ ...SAMPLE_DATA.listing_reported, landlordName },
					'admin-id',
				).body,
			).toBe(
				`Tin "${LISTING_TITLE}" của Một chủ trọ bị báo cáo: nghi lừa đảo.`,
			);
			expect(
				describeNotification(
					'order_paid',
					{ ...SAMPLE_DATA.order_paid, landlordName },
					'admin-id',
				).body,
			).toBe(
				'Một chủ trọ đã thanh toán gói "Nâng cao" (1.500.000 đồng), đơn k7m2xq9p.',
			);
		},
	);

	it.each([
		['false_info', 'thông tin hoặc ảnh sai sự thật'],
		['scam', 'nghi lừa đảo'],
		['unavailable', 'phòng đã cho thuê'],
		['inappropriate', 'nội dung không phù hợp'],
		['other', 'lý do khác'],
		['mã lạ', 'lý do khác'],
	])('mã lý do báo cáo %s thành "%s"', (reason, label) => {
		const data = { ...SAMPLE_DATA.listing_reported, reason };
		expect(
			describeNotification('listing_reported', data, 'admin-id').body,
		).toContain(`bị báo cáo: ${label}.`);
	});

	it('giữ nguyên chữ thô người dùng nhập (không lọc HTML, FE phải escape)', () => {
		const data = {
			...SAMPLE_DATA.listing_hidden,
			listingTitle: '<b>Phòng</b>',
			reason: '<script>alert(1)</script>',
		};
		expect(
			describeNotification('listing_hidden', data, LANDLORD_ID).body,
		).toBe(
			'Tin "<b>Phòng</b>" đã bị admin ẩn. Lý do: <script>alert(1)</script>',
		);
	});

	it.each([
		['null', null],
		['mảng', []],
		['chuỗi', 'x'],
		['số', 1],
		['undefined', undefined],
	])('data là %s không ném lỗi, đích rỗng', (_name, data) => {
		for (const type of NOTIFICATION_TYPES) {
			const view = describeNotification(type, data, LANDLORD_ID);
			expect(typeof view.title).toBe('string');
			expect(typeof view.body).toBe('string');
			if (type !== 'new_review') expect(view.target).toBeNull();
		}
	});

	it('đích rỗng khi id trong data không phải chuỗi hay rỗng', () => {
		expect(
			describeNotification(
				'order_paid',
				{ ...SAMPLE_DATA.order_paid, orderId: 7 },
				'admin-id',
			).target,
		).toBeNull();
		expect(
			describeNotification(
				'listing_hidden',
				{ ...SAMPLE_DATA.listing_hidden, listingId: '' },
				LANDLORD_ID,
			).target,
		).toBeNull();
	});

	it('cùng một data cho cùng một câu chữ: hàm thuần, không phụ thuộc giờ hay trạng thái', () => {
		const first = describeNotification(
			'order_paid',
			SAMPLE_DATA.order_paid,
			'a',
		);
		const second = describeNotification(
			'order_paid',
			SAMPLE_DATA.order_paid,
			'b',
		);
		expect(second).toEqual(first);
	});
});

describe('formatPrice', () => {
	it.each([
		[0, '0'],
		[999, '999'],
		[1000, '1.000'],
		[199_000, '199.000'],
		[1_500_000, '1.500.000'],
		[1_234_567_890, '1.234.567.890'],
		[1500.9, '1.500'],
	])('%d thành %s', (price, text) => {
		expect(formatPrice(price)).toBe(text);
	});

	it('thiếu giá thì chuỗi rỗng', () => {
		expect(formatPrice(null)).toBe('');
	});
});

describe('NOTIFICATION_LABELS (màn hình công tắc, AC-12)', () => {
	it('có đủ nhãn tiếng Việt cho cả sáu loại, đúng bảng của spec', () => {
		expect(NOTIFICATION_LABELS).toEqual({
			listing_hidden: 'Tin của tôi bị admin ẩn',
			new_follower: 'Có người theo dõi tôi',
			new_review: 'Có đánh giá mới về tôi',
			new_listing_review: 'Có đánh giá mới về phòng của tôi',
			listing_reported: 'Có tin bị báo cáo',
			order_paid: 'Có chủ trọ mua gói',
		});
	});
});
