import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import type {
	ListingReportReason,
	ListingReportStatus,
} from './listing-report-status';

/** Bộ lọc của danh sách admin (spec 0019 AC-5). Mọi trạng thái, mọi lý do khi không lọc. */
export interface ListingReportModerationFilter {
	readonly status?: ListingReportStatus;
	readonly reason?: ListingReportReason;
	readonly listingId?: string;
	readonly reporterId?: string;
}

/** Bộ lọc của danh sách người báo (spec 0019 AC-4). Mọi trạng thái, mọi tin khi không lọc; người báo không nằm ở đây. */
export interface MyListingReportFilter {
	readonly status?: ListingReportStatus;
	readonly listingId?: string;
}

/**
 * Dòng báo cáo vừa chèn kèm `id`, mã và tiêu đề của tin (spec 0019 AC-1): chèn và nối `listings` trong cùng một câu
 * SQL nên không có khe hở giữa hai lần đọc. Cột là chuỗi thô: ánh xạ ra kiểu hẹp nằm ở mapper.
 */
export interface InsertedListingReportRow {
	readonly id: string;
	readonly reason: string;
	readonly note: string | null;
	readonly status: string;
	readonly createdAt: Date;
	readonly updatedAt: Date;
	readonly listingId: string;
	readonly listingCode: string;
	readonly listingTitle: string;
}

/**
 * Phần tử của người báo (spec 0019 AC-4, AC-10) chỉ chọn bảy cột của báo cáo và `id`, `code`, `title` của tin: không
 * `reporterId`, không người báo, không chủ trọ, không `status` hay `deleted_at` của tin. Ghi chú và tên của admin nằm ở
 * `moderation_logs`, bảng này không chọn đến.
 */
const mySelect = {
	id: true,
	reason: true,
	note: true,
	status: true,
	createdAt: true,
	updatedAt: true,
	listing: { select: { id: true, code: true, title: true } },
} satisfies Prisma.ListingReportSelect;

export type MyListingReportRow = Prisma.ListingReportGetPayload<{
	select: typeof mySelect;
}>;

/**
 * Tin chỉ chọn `id`, `code`, `title`, `status`, `updated_at`, `deleted_at` và chủ trọ qua nhà trọ (`id`, `name`); người
 * báo chỉ `id`, `name`, `email`: không bao giờ đọc mật khẩu, mã băm hay số điện thoại. Không lọc tin đã xóa mềm: admin
 * phải thấy cả báo cáo của tin đã gỡ.
 */
const listingSelect = {
	id: true,
	code: true,
	title: true,
	status: true,
	updatedAt: true,
	deletedAt: true,
	property: {
		select: { landlord: { select: { id: true, name: true } } },
	},
} satisfies Prisma.ListingSelect;

const moderationSelect = {
	id: true,
	reason: true,
	note: true,
	status: true,
	createdAt: true,
	updatedAt: true,
	reporter: { select: { id: true, name: true, email: true } },
	listing: { select: listingSelect },
} satisfies Prisma.ListingReportSelect;

/** Chi tiết thêm `listing.description`; danh sách không đọc mô tả. */
const moderationDetailSelect = {
	...moderationSelect,
	listing: { select: { ...listingSelect, description: true } },
} satisfies Prisma.ListingReportSelect;

export type ModerationListingReportRow = Prisma.ListingReportGetPayload<{
	select: typeof moderationSelect;
}>;

export type ModerationListingReportDetailRow = Prisma.ListingReportGetPayload<{
	select: typeof moderationDetailSelect;
}>;

/**
 * Nơi duy nhất chạm bảng `listing_reports` (spec 0019). Việc ghi dùng SQL thô để một câu lệnh làm trọn việc:
 * `INSERT ... ON CONFLICT ... DO NOTHING RETURNING` và `UPDATE` có điều kiện trạng thái nguồn nằm trong câu. Tin có hiện
 * công khai và chủ trọ của tin nằm ở `ListingsRepository`; kết quả đóng và lý do ẩn nằm ở `ModerationLogsRepository`.
 */
@Injectable()
export class ListingReportsRepository {
	constructor(private readonly prisma: PrismaService) {}

	// ----- ghi của người báo -----

	/**
	 * Ghi báo cáo bằng MỘT câu `INSERT ... ON CONFLICT (listing_id, reporter_id) WHERE status = 'open' DO NOTHING
	 * RETURNING` (spec 0019 AC-1, AC-3), đúng chỉ mục duy nhất một phần `listing_reports_listing_id_reporter_id_open_
	 * unique`. Trả `null` khi người này đã có báo cáo `open` cho tin (không ghi gì); hai lần gọi đồng thời cùng cặp ra
	 * đúng một dòng. Báo cáo đã đóng không nằm trong chỉ mục nên người này báo lại được. `id`, `status` ban đầu `open`,
	 * `created_at` và `updated_at` do DB sinh. `note` là `null` khi không có ghi chú. Tiêu đề và mã của tin lấy ngay
	 * trong câu để dựng kết quả trả về. `tx` là giao dịch của nơi gọi, để dòng báo cáo và thông báo `listing_reported` cho
	 * admin cùng thành công hay cùng hủy (spec 0021 AC-5, AC-7); vắng thì chạy ngoài giao dịch.
	 */
	async insertIfNoOpen(
		reporterId: string,
		listingId: string,
		reason: ListingReportReason,
		note: string | null,
		tx?: Prisma.TransactionClient,
	): Promise<InsertedListingReportRow | null> {
		const rows = await (tx ?? this.prisma).$queryRaw<
			InsertedListingReportRow[]
		>`
			WITH inserted AS (
				INSERT INTO listing_reports (listing_id, reporter_id, reason, note)
				VALUES (${listingId}::uuid, ${reporterId}::uuid, ${reason}::text, ${note}::text)
				ON CONFLICT (listing_id, reporter_id) WHERE status = 'open' DO NOTHING
				RETURNING id, listing_id, reason, note, status, created_at, updated_at
			)
			SELECT i.id, i.reason, i.note, i.status,
				i.created_at AS "createdAt", i.updated_at AS "updatedAt",
				l.id AS "listingId", l.code AS "listingCode", l.title AS "listingTitle"
			FROM inserted i
			JOIN listings l ON l.id = i.listing_id`;
		return rows[0] ?? null;
	}

	// ----- đọc của người báo -----

	/**
	 * Một trang báo cáo của CHÍNH người báo (spec 0019 AC-4): `reporter_id` luôn là điều kiện đầu tiên, lấy từ token chứ
	 * không từ query, nên không ai đọc được báo cáo của người khác (AC-10). Thêm `status` và `listingId` khi có. Mới nhất
	 * trước (`created_at` giảm dần, rồi `id` giảm dần), đúng chỉ mục `listing_reports_reporter_id_created_at_idx`. Không
	 * áp luật hiển thị công khai: báo cáo là hồ sơ của chính người báo nên tin đã ẩn hay xóa mềm vẫn hiện đủ `id`, `code`,
	 * `title`. Danh sách và `total` dùng cùng một điều kiện.
	 */
	async findMyPage(
		reporterId: string,
		filter: MyListingReportFilter,
		skip: number,
		take: number,
	): Promise<{ rows: MyListingReportRow[]; total: number }> {
		const where: Prisma.ListingReportWhereInput = {
			reporterId,
			...(filter.status === undefined ? {} : { status: filter.status }),
			...(filter.listingId === undefined
				? {}
				: { listingId: filter.listingId }),
		};
		const [rows, total] = await Promise.all([
			this.prisma.listingReport.findMany({
				where,
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				skip,
				take,
				select: mySelect,
			}),
			this.prisma.listingReport.count({ where }),
		]);
		return { rows, total };
	}

	// ----- kiểm duyệt của admin -----

	/**
	 * Một trang báo cáo cho admin (spec 0019 AC-5): mọi trạng thái, mọi người báo (kể cả bị khóa), kể cả của tin đã ẩn
	 * hay xóa mềm, mới nhất trước (`created_at` giảm dần, rồi `id` giảm dần). Lọc theo `status`, `reason`, `listingId`,
	 * `reporterId` khi có. Không áp luật hiển thị công khai. Khi lọc theo trạng thái thì theo chỉ mục (`status`,
	 * `created_at` giảm dần, `id` giảm dần).
	 */
	async findModerationPage(
		filter: ListingReportModerationFilter,
		skip: number,
		take: number,
	): Promise<{ rows: ModerationListingReportRow[]; total: number }> {
		const where: Prisma.ListingReportWhereInput = {
			...(filter.status === undefined ? {} : { status: filter.status }),
			...(filter.reason === undefined ? {} : { reason: filter.reason }),
			...(filter.listingId === undefined
				? {}
				: { listingId: filter.listingId }),
			...(filter.reporterId === undefined
				? {}
				: { reporterId: filter.reporterId }),
		};
		const [rows, total] = await Promise.all([
			this.prisma.listingReport.findMany({
				where,
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				skip,
				take,
				select: moderationSelect,
			}),
			this.prisma.listingReport.count({ where }),
		]);
		return { rows, total };
	}

	/** Một báo cáo kèm `listing.description`, hoặc `null`. Đọc sau khi giao dịch đóng báo cáo đã xong. */
	findModerationRow(
		id: string,
	): Promise<ModerationListingReportDetailRow | null> {
		return this.prisma.listingReport.findUnique({
			where: { id },
			select: moderationDetailSelect,
		});
	}

	/**
	 * Số báo cáo `open` của từng tin trong trang (spec 0019 AC-5): MỘT truy vấn nhóm `count(*)` theo `listing_id` cho cả
	 * trang, dùng chỉ mục duy nhất một phần vì `listing_id` đứng đầu. Đếm mọi người báo, kể cả người báo đã bị khóa
	 * (spec 0019 AC-9). Tin không có báo cáo `open` nào thì vắng trong kết quả.
	 */
	async countOpenByListing(
		listingIds: readonly string[],
	): Promise<Map<string, number>> {
		const counts = new Map<string, number>();
		if (listingIds.length === 0) return counts;
		const groups = await this.prisma.listingReport.groupBy({
			by: ['listingId'],
			where: { status: 'open', listingId: { in: [...listingIds] } },
			_count: { _all: true },
		});
		for (const group of groups) {
			counts.set(group.listingId, group._count._all);
		}
		return counts;
	}

	/** Trạng thái hiện tại của báo cáo, hoặc `null` nếu không có. Để phân biệt 404 với 409 khi câu đóng không đổi dòng nào. */
	async findStatus(id: string): Promise<string | null> {
		const row = await this.prisma.listingReport.findUnique({
			where: { id },
			select: { status: true },
		});
		return row?.status ?? null;
	}

	/**
	 * Đóng báo cáo bằng MỘT câu `UPDATE ... WHERE id AND status = 'open'` (spec 0019 AC-7, AC-8): điều kiện trạng thái
	 * nguồn nằm ngay trong câu, không đọc ra trước rồi mới ghi, nên hai admin đóng cùng lúc chỉ một bên đổi được dòng.
	 * `updated_at` là lúc admin đóng, do `now` của controller (chuỗi ISO có `Z`, không truyền `Date` vào SQL thô).
	 * `false` nghĩa là báo cáo không còn `open`, hoặc không có: người gọi phân biệt bằng `findStatus`. Không chạm bảng
	 * `listings`: đóng báo cáo không đổi tin.
	 */
	async close(
		id: string,
		to: Exclude<ListingReportStatus, 'open'>,
		now: Date,
		tx?: Prisma.TransactionClient,
	): Promise<boolean> {
		const changed = await (tx ?? this.prisma).$executeRaw`
			UPDATE listing_reports
			SET status = ${to}, updated_at = ${now.toISOString()}::timestamptz
			WHERE id = ${id}::uuid AND status = 'open'`;
		return changed === 1;
	}
}
