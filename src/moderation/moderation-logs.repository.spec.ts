import type { PrismaService } from '../database/prisma.service';
import { ModerationLogsRepository } from './moderation-logs.repository';

const REVIEW_A = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e11';
const REVIEW_B = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e12';

function build(rows: Array<{ targetId: string; reason: string }> = []) {
	const findMany = jest.fn(() => Promise.resolve(rows));
	const repository = new ModerationLogsRepository({
		moderationLog: { findMany },
	} as unknown as PrismaService);
	return { repository, findMany };
}

describe('ModerationLogsRepository.findLatestListingReviewHideReasons (spec 0015 AC-8, AC-11)', () => {
	it('lọc đúng loại đích listing_review và hành động hide_listing_review, không lẫn đánh giá chủ trọ', async () => {
		const { repository, findMany } = build();
		await repository.findLatestListingReviewHideReasons([REVIEW_A]);
		expect(findMany).toHaveBeenCalledWith({
			where: {
				targetType: 'listing_review',
				targetId: { in: [REVIEW_A] },
				action: 'hide_listing_review',
			},
			orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
			select: { targetId: true, reason: true },
		});
	});

	it('không có id nào thì không truy vấn và trả bản đồ rỗng', async () => {
		const { repository, findMany } = build();
		const reasons = await repository.findLatestListingReviewHideReasons([]);
		expect(reasons.size).toBe(0);
		expect(findMany).not.toHaveBeenCalled();
	});

	it('mỗi đánh giá giữ lý do của dòng mới nhất (dòng đầu tiên theo thứ tự giảm dần)', async () => {
		const { repository } = build([
			{ targetId: REVIEW_A, reason: 'Lý do mới' },
			{ targetId: REVIEW_B, reason: 'Của đánh giá khác' },
			{ targetId: REVIEW_A, reason: 'Lý do cũ' },
		]);
		const reasons = await repository.findLatestListingReviewHideReasons([
			REVIEW_A,
			REVIEW_B,
		]);
		expect(reasons.get(REVIEW_A)).toBe('Lý do mới');
		expect(reasons.get(REVIEW_B)).toBe('Của đánh giá khác');
	});

	it('hàm của đánh giá chủ trọ vẫn lọc loại đích review và hành động hide_review', async () => {
		const { repository, findMany } = build();
		await repository.findLatestReviewHideReasons([REVIEW_A]);
		expect(findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: {
					targetType: 'review',
					targetId: { in: [REVIEW_A] },
					action: 'hide_review',
				},
			}),
		);
	});
});

const REPORT_A = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21';
const REPORT_B = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e22';
const ADMIN_1 = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01';
const ADMIN_2 = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02';

function buildResolutions(
	rows: Array<{
		targetId: string;
		reason: string;
		createdAt: Date;
		actor: { id: string; name: string | null };
	}> = [],
) {
	const findMany = jest.fn(() => Promise.resolve(rows));
	const repository = new ModerationLogsRepository({
		moderationLog: { findMany },
	} as unknown as PrismaService);
	return { repository, findMany };
}

describe('ModerationLogsRepository.findLatestReportResolutions (spec 0019 AC-5, AC-6)', () => {
	it('lọc đúng loại đích listing_report và hai hành động đóng, không lẫn loại đích khác', async () => {
		const { repository, findMany } = buildResolutions();
		await repository.findLatestReportResolutions([REPORT_A]);
		expect(findMany).toHaveBeenCalledWith({
			where: {
				targetType: 'listing_report',
				targetId: { in: [REPORT_A] },
				action: {
					in: ['resolve_listing_report', 'dismiss_listing_report'],
				},
			},
			orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
			select: {
				targetId: true,
				reason: true,
				createdAt: true,
				actor: { select: { id: true, name: true } },
			},
		});
	});

	it('không có id nào thì không truy vấn và trả bản đồ rỗng', async () => {
		const { repository, findMany } = buildResolutions();
		const resolutions = await repository.findLatestReportResolutions([]);
		expect(resolutions.size).toBe(0);
		expect(findMany).not.toHaveBeenCalled();
	});

	it('mỗi báo cáo giữ kết quả của dòng mới nhất cùng lý do, lúc đóng và người đóng', async () => {
		const closedLate = new Date('2026-11-30T04:05:00.000Z');
		const closedEarly = new Date('2026-11-30T03:30:00.000Z');
		const { repository } = buildResolutions([
			{
				targetId: REPORT_A,
				reason: 'Đã ẩn tin và nhắc chủ trọ.',
				createdAt: closedLate,
				actor: { id: ADMIN_1, name: 'Quản trị viên' },
			},
			{
				targetId: REPORT_B,
				reason: 'Của báo cáo khác',
				createdAt: closedEarly,
				actor: { id: ADMIN_2, name: null },
			},
			{
				targetId: REPORT_A,
				reason: 'Dòng cũ không được lấy',
				createdAt: closedEarly,
				actor: { id: ADMIN_2, name: 'Người khác' },
			},
		]);
		const resolutions = await repository.findLatestReportResolutions([
			REPORT_A,
			REPORT_B,
		]);
		expect(resolutions.get(REPORT_A)).toEqual({
			reason: 'Đã ẩn tin và nhắc chủ trọ.',
			resolvedAt: closedLate,
			resolvedBy: { id: ADMIN_1, name: 'Quản trị viên' },
		});
		expect(resolutions.get(REPORT_B)).toEqual({
			reason: 'Của báo cáo khác',
			resolvedAt: closedEarly,
			resolvedBy: { id: ADMIN_2, name: null },
		});
	});
});
