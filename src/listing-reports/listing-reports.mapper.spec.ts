import {
	ADMIN_ID,
	CREATED,
	LANDLORD_ID,
	LISTING_CODE,
	LISTING_ID,
	LISTING_SLUG,
	LISTING_TITLE,
	LISTING_UPDATED,
	REPORTER_ID,
	REPORT_ID,
	UPDATED,
	insertedReportRow,
	moderationReportDetailRow,
	moderationReportRow,
	myReportRow,
	resolutionOf,
} from './listing-reports.fixtures';
import {
	toModerationListingReport,
	toModerationListingReportDetail,
	toMyListingReport,
	toMyListingReportItem,
} from './listing-reports.mapper';
import type { ModerationReportContext } from './listing-reports.mapper';

const OPEN_CONTEXT: ModerationReportContext = {
	openReportCount: 1,
	moderationReason: null,
	resolution: null,
};

describe('toMyListingReportItem (spec 0019 AC-4, AC-10)', () => {
	it('đúng hình dạng của kết quả POST: bảy trường, slug tính từ tiêu đề', () => {
		expect(toMyListingReportItem(myReportRow())).toEqual({
			id: REPORT_ID,
			reason: 'scam',
			note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
			status: 'open',
			listing: {
				id: LISTING_ID,
				code: LISTING_CODE,
				slug: LISTING_SLUG,
				title: LISTING_TITLE,
			},
			createdAt: CREATED,
			updatedAt: CREATED,
		});
	});

	it('cùng một báo cáo cho cùng một kết quả dù đi qua câu INSERT hay trang đọc', () => {
		expect(toMyListingReportItem(myReportRow())).toEqual(
			toMyListingReport(insertedReportRow()),
		);
	});

	it('báo cáo đã đóng: status mới và updatedAt là lúc admin đóng, vẫn không có resolution hay ghi chú của admin', () => {
		const item = toMyListingReportItem(
			myReportRow({ status: 'resolved', updatedAt: UPDATED }),
		);
		expect(item.status).toBe('resolved');
		expect(item.updatedAt).toBe(UPDATED);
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

	it('ghi chú null giữ null', () => {
		expect(
			toMyListingReportItem(myReportRow({ note: null })).note,
		).toBeNull();
	});

	it('cột thừa trong dòng đọc không lọt ra phản hồi của người báo (reporter, resolution, chủ trọ, trạng thái tin)', () => {
		const extra = {
			...myReportRow(),
			reporterId: REPORTER_ID,
			reporter: { id: REPORTER_ID, email: 'lan@example.com' },
			resolution: { reason: 'Ghi chú nội bộ của admin.' },
			listing: {
				...myReportRow().listing,
				status: 'hidden_by_admin',
				deletedAt: null,
				description: 'Mô tả dài.',
				property: { landlord: { id: LANDLORD_ID, name: 'Chú Ba' } },
			},
		};
		const item = toMyListingReportItem(extra);
		expect(Object.keys(item).sort()).toEqual([
			'createdAt',
			'id',
			'listing',
			'note',
			'reason',
			'status',
			'updatedAt',
		]);
		expect(Object.keys(item.listing).sort()).toEqual([
			'code',
			'id',
			'slug',
			'title',
		]);
		expect(JSON.stringify(item)).not.toMatch(
			/lan@example|Ghi chú nội bộ|Chú Ba|hidden_by_admin|Mô tả dài/,
		);
	});

	it('giá trị lạ từ DB là lỗi hệ thống, không lọt ra như dữ liệu hợp lệ', () => {
		expect(() =>
			toMyListingReportItem(myReportRow({ status: 'closed' })),
		).toThrow();
		expect(() =>
			toMyListingReportItem(myReportRow({ reason: 'spam' })),
		).toThrow();
	});
});

describe('toMyListingReport (spec 0019 AC-1)', () => {
	it('đúng chín trường của báo cáo của người báo, kèm slug tính từ tiêu đề', () => {
		expect(toMyListingReport(insertedReportRow())).toEqual({
			id: REPORT_ID,
			reason: 'scam',
			note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
			status: 'open',
			listing: {
				id: LISTING_ID,
				code: LISTING_CODE,
				slug: LISTING_SLUG,
				title: LISTING_TITLE,
			},
			createdAt: CREATED,
			updatedAt: CREATED,
		});
	});

	it('không có người báo, resolution, ghi chú của admin hay thông tin chủ trọ (AC-10)', () => {
		const item = toMyListingReport(insertedReportRow());
		expect(Object.keys(item).sort()).toEqual([
			'createdAt',
			'id',
			'listing',
			'note',
			'reason',
			'status',
			'updatedAt',
		]);
		expect(Object.keys(item.listing).sort()).toEqual([
			'code',
			'id',
			'slug',
			'title',
		]);
	});

	it('ghi chú null giữ null', () => {
		expect(
			toMyListingReport(insertedReportRow({ note: null, reason: 'scam' }))
				.note,
		).toBeNull();
	});

	it('lý do hay trạng thái lạ từ DB là lỗi hệ thống, không lọt ra FE', () => {
		expect(() =>
			toMyListingReport(insertedReportRow({ reason: 'lạ' })),
		).toThrow();
		expect(() =>
			toMyListingReport(insertedReportRow({ status: 'lạ' })),
		).toThrow();
	});
});

describe('toModerationListingReport (spec 0019 AC-5)', () => {
	it('báo cáo còn open: đủ trường của phần tử admin, resolution là null', () => {
		expect(
			toModerationListingReport(moderationReportRow(), OPEN_CONTEXT),
		).toEqual({
			id: REPORT_ID,
			reason: 'scam',
			note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
			status: 'open',
			reporter: {
				id: REPORTER_ID,
				name: 'Bạn Lan',
				email: 'lan@example.com',
			},
			listing: {
				id: LISTING_ID,
				code: LISTING_CODE,
				slug: LISTING_SLUG,
				title: LISTING_TITLE,
				status: 'visible',
				isDeleted: false,
				moderationReason: null,
				updatedAt: LISTING_UPDATED,
				landlord: { id: LANDLORD_ID, name: 'Chú Ba' },
			},
			openReportCount: 1,
			resolution: null,
			createdAt: CREATED,
			updatedAt: CREATED,
		});
	});

	it('báo cáo đã đóng: resolution đủ ba trường, người xử lý có id và tên', () => {
		const item = toModerationListingReport(
			moderationReportRow({ status: 'resolved', updatedAt: UPDATED }),
			{ ...OPEN_CONTEXT, openReportCount: 0, resolution: resolutionOf() },
		);
		expect(item.status).toBe('resolved');
		expect(item.resolution).toEqual({
			reason: 'Đã ẩn tin và nhắc chủ trọ.',
			resolvedBy: { id: ADMIN_ID, name: 'Quản trị viên' },
			resolvedAt: UPDATED,
		});
		expect(item.updatedAt).toBe(UPDATED);
	});

	it('báo cáo đã đóng mà không có dòng log thì resolution là null, không bịa', () => {
		const item = toModerationListingReport(
			moderationReportRow({ status: 'dismissed' }),
			OPEN_CONTEXT,
		);
		expect(item.resolution).toBeNull();
	});

	it('báo cáo còn open thì resolution luôn null, kể cả khi truyền vào kết quả của lần đóng cũ', () => {
		const item = toModerationListingReport(moderationReportRow(), {
			...OPEN_CONTEXT,
			resolution: resolutionOf(),
		});
		expect(item.resolution).toBeNull();
	});

	it('tin đã xóa mềm vẫn hiện, isDeleted là true', () => {
		const item = toModerationListingReport(
			moderationReportRow({
				listing: { deletedAt: new Date('2026-11-30T05:00:00.000Z') },
			}),
			OPEN_CONTEXT,
		);
		expect(item.listing.isDeleted).toBe(true);
	});

	it('moderationReason chỉ có khi tin đang hidden_by_admin, còn lại luôn null', () => {
		const hidden = toModerationListingReport(
			moderationReportRow({ listing: { status: 'hidden_by_admin' } }),
			{ ...OPEN_CONTEXT, moderationReason: 'Nghi lừa đảo.' },
		);
		expect(hidden.listing.status).toBe('hidden_by_admin');
		expect(hidden.listing.moderationReason).toBe('Nghi lừa đảo.');
		for (const status of ['visible', 'hidden_by_owner']) {
			const item = toModerationListingReport(
				moderationReportRow({ listing: { status } }),
				{ ...OPEN_CONTEXT, moderationReason: 'Lý do của lần ẩn cũ.' },
			);
			expect(item.listing.moderationReason).toBeNull();
		}
	});

	it('hidden_by_admin mà không có dòng log thì moderationReason là null', () => {
		const item = toModerationListingReport(
			moderationReportRow({ listing: { status: 'hidden_by_admin' } }),
			OPEN_CONTEXT,
		);
		expect(item.listing.moderationReason).toBeNull();
	});

	it('tên rỗng hay chỉ khoảng trắng của người báo, chủ trọ và admin là null (cùng ánh xạ tên của 0014)', () => {
		const item = toModerationListingReport(
			moderationReportRow({
				status: 'resolved',
				reporter: {
					id: REPORTER_ID,
					name: '  ',
					email: 'lan@example.com',
				},
				listing: {
					property: { landlord: { id: LANDLORD_ID, name: null } },
				},
			}),
			{
				...OPEN_CONTEXT,
				resolution: resolutionOf({
					resolvedBy: { id: ADMIN_ID, name: '' },
				}),
			},
		);
		expect(item.reporter.name).toBeNull();
		expect(item.listing.landlord.name).toBeNull();
		expect(item.resolution?.resolvedBy.name).toBeNull();
	});

	it('không có mật khẩu, mã băm hay số điện thoại ở bất kỳ cấp nào (AC-5)', () => {
		const text = JSON.stringify(
			toModerationListingReport(moderationReportRow(), OPEN_CONTEXT),
		);
		expect(text).not.toMatch(/password|passwordHash|phone/i);
	});

	it('openReportCount lấy đúng từ ngữ cảnh, không tự tính', () => {
		expect(
			toModerationListingReport(moderationReportRow(), {
				...OPEN_CONTEXT,
				openReportCount: 7,
			}).openReportCount,
		).toBe(7);
	});
});

describe('toModerationListingReportDetail (spec 0019 AC-6)', () => {
	it('là phần tử của danh sách cộng đúng một trường listing.description', () => {
		const list = toModerationListingReport(
			moderationReportRow(),
			OPEN_CONTEXT,
		);
		const detail = toModerationListingReportDetail(
			moderationReportDetailRow({}, 'Mô tả đầy đủ của phòng.'),
			OPEN_CONTEXT,
		);
		expect(detail).toEqual({
			...list,
			listing: {
				...list.listing,
				description: 'Mô tả đầy đủ của phòng.',
			},
		});
		expect(Object.keys(detail.listing).sort()).toEqual(
			[...Object.keys(list.listing), 'description'].sort(),
		);
	});
});
