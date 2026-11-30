import type { ReportResolution } from '../moderation/moderation-logs.repository';
import type {
	InsertedListingReportRow,
	ModerationListingReportDetailRow,
	ModerationListingReportRow,
	MyListingReportRow,
} from './listing-reports.repository';

/** Dữ liệu dựng sẵn chỉ dùng cho test của module báo cáo tin (cùng khuôn `reviews.fixtures.ts`). */
export const LANDLORD_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d77';
export const REPORTER_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02';
export const OTHER_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d04';
export const ADMIN_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01';
export const LISTING_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09';
export const LISTING_CODE = 'k7m2xq9a';
export const LISTING_TITLE = 'Phòng 20m² gần ĐH Bách Khoa';
/** Đúng đầu ra của `toSlug(LISTING_TITLE)`: ký tự `²` bị bỏ, nên không phải `phong-20m2-...` như ví dụ minh họa trong spec. */
export const LISTING_SLUG = 'phong-20m-gan-dh-bach-khoa';
export const REPORT_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21';
export const OTHER_REPORT_ID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e22';
export const CREATED = new Date('2026-11-30T03:10:00.000Z');
export const UPDATED = new Date('2026-11-30T04:05:00.000Z');
export const LISTING_UPDATED = new Date('2026-11-30T04:00:00.000Z');

export function insertedReportRow(
	overrides: Partial<InsertedListingReportRow> = {},
): InsertedListingReportRow {
	return {
		id: REPORT_ID,
		reason: 'scam',
		note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
		status: 'open',
		createdAt: CREATED,
		updatedAt: CREATED,
		listingId: LISTING_ID,
		listingCode: LISTING_CODE,
		listingTitle: LISTING_TITLE,
		...overrides,
	};
}

/** Dòng của trang `GET /me/reports`: bảy cột của báo cáo cộng `id`, `code`, `title` của tin, lồng trong `listing`. */
export function myReportRow(
	overrides: Partial<Omit<MyListingReportRow, 'listing'>> & {
		listing?: Partial<MyListingReportRow['listing']>;
	} = {},
): MyListingReportRow {
	const { listing, ...rest } = overrides;
	return {
		id: REPORT_ID,
		reason: 'scam',
		note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
		status: 'open',
		createdAt: CREATED,
		updatedAt: CREATED,
		listing: {
			id: LISTING_ID,
			code: LISTING_CODE,
			title: LISTING_TITLE,
			...listing,
		},
		...rest,
	};
}

export function moderationReportRow(
	overrides: Partial<Omit<ModerationListingReportRow, 'listing'>> & {
		listing?: Partial<ModerationListingReportRow['listing']>;
	} = {},
): ModerationListingReportRow {
	const { listing, ...rest } = overrides;
	return {
		id: REPORT_ID,
		reason: 'scam',
		note: 'Chủ trọ đòi chuyển cọc trước khi cho xem phòng.',
		status: 'open',
		createdAt: CREATED,
		updatedAt: CREATED,
		reporter: {
			id: REPORTER_ID,
			name: 'Bạn Lan',
			email: 'lan@example.com',
		},
		listing: {
			id: LISTING_ID,
			code: LISTING_CODE,
			title: LISTING_TITLE,
			status: 'visible',
			updatedAt: LISTING_UPDATED,
			deletedAt: null,
			property: { landlord: { id: LANDLORD_ID, name: 'Chú Ba' } },
			...listing,
		},
		...rest,
	};
}

export function moderationReportDetailRow(
	overrides: Parameters<typeof moderationReportRow>[0] = {},
	description = 'Phòng sạch sẽ, có gác lửng, gần trường.',
): ModerationListingReportDetailRow {
	const row = moderationReportRow(overrides);
	return { ...row, listing: { ...row.listing, description } };
}

export function resolutionOf(
	overrides: Partial<ReportResolution> = {},
): ReportResolution {
	return {
		reason: 'Đã ẩn tin và nhắc chủ trọ.',
		resolvedAt: UPDATED,
		resolvedBy: { id: ADMIN_ID, name: 'Quản trị viên' },
		...overrides,
	};
}
