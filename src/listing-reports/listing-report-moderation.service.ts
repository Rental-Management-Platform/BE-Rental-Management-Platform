import { Injectable } from '@nestjs/common';
import { AppException } from '../common/errors/app.exception';
import { ErrorCode } from '../common/errors/error-code';
import type { Page } from '../common/pagination/pagination';
import { skipOf, toPage } from '../common/pagination/pagination';
import { TransactionRunner } from '../common/persistence/transaction-runner';
import { ModerationLogsRepository } from '../moderation/moderation-logs.repository';
import type { ReportResolution } from '../moderation/moderation-logs.repository';
import type {
	ModerationListingReportDetailResponse,
	ModerationListingReportResponse,
} from './dto/listing-report.response';
import type { ListingReportModerationQueryDto } from './dto/listing-report-moderation-query.dto';
import {
	toModerationListingReport,
	toModerationListingReportDetail,
} from './listing-reports.mapper';
import type { ModerationReportContext } from './listing-reports.mapper';
import { ListingReportsRepository } from './listing-reports.repository';
import type { ModerationListingReportRow } from './listing-reports.repository';

/** Ba thứ mỗi phần tử của admin cần ngoài dòng báo cáo, đọc một lần cho cả trang. */
interface PageContexts {
	readonly counts: Map<string, number>;
	readonly reasons: Map<string, string>;
	readonly resolutions: Map<string, ReportResolution>;
}

/** Hai cách đóng một báo cáo: sang trạng thái nào và ghi hành động nào vào `moderation_logs`. */
interface CloseStep {
	readonly to: 'resolved' | 'dismissed';
	readonly action: 'resolve_listing_report' | 'dismiss_listing_report';
}

const RESOLVE: CloseStep = { to: 'resolved', action: 'resolve_listing_report' };
const DISMISS: CloseStep = {
	to: 'dismissed',
	action: 'dismiss_listing_report',
};

/**
 * Admin xem và đóng báo cáo tin (spec 0019 AC-5 đến AC-9), theo khuôn `ListingReviewModerationService` của 0015.
 * `resolve` và `dismiss` là MỘT câu `UPDATE` có điều kiện `status = 'open'` nằm trong chính câu lệnh, kèm một dòng
 * `moderation_logs` (loại đích `listing_report`) trong cùng giao dịch và chỉ khi câu lệnh đổi đúng một dòng. Nhờ vậy hai
 * admin đóng cùng một báo cáo chỉ một bên thắng, một dòng log, `status` cuối khớp với lời gọi thắng. Đóng báo cáo
 * không chạm bảng `listings`: tin hiện hay ẩn y như trước. Danh sách không kiểm tin có hiện công khai hay không: admin
 * thấy mọi báo cáo, kể cả của tin đã ẩn hay xóa mềm, và của người báo đã bị khóa.
 */
@Injectable()
export class ListingReportModerationService {
	constructor(
		private readonly repository: ListingReportsRepository,
		private readonly logs: ModerationLogsRepository,
		private readonly transactions: TransactionRunner,
	) {}

	/** Mọi báo cáo, mới nhất trước; lọc theo trạng thái, lý do, tin, người báo (spec 0019 AC-5). */
	async list(
		query: ListingReportModerationQueryDto,
	): Promise<Page<ModerationListingReportResponse>> {
		const { rows, total } = await this.repository.findModerationPage(
			{
				status: query.status,
				reason: query.reason,
				listingId: query.listingId,
				reporterId: query.reporterId,
			},
			skipOf(query),
			query.pageSize,
		);
		const contexts = await this.contextsOf(rows);
		return toPage(
			rows.map((row) =>
				toModerationListingReport(row, contextOf(contexts, row)),
			),
			total,
			query,
		);
	}

	/** Một báo cáo kèm `listing.description`; không có thì 404 `LISTING_REPORT_NOT_FOUND` (spec 0019 AC-6). */
	async get(id: string): Promise<ModerationListingReportDetailResponse> {
		const row = await this.repository.findModerationRow(id);
		if (row === null) {
			throw new AppException(ErrorCode.LISTING_REPORT_NOT_FOUND);
		}
		const contexts = await this.contextsOf([row]);
		return toModerationListingReportDetail(row, contextOf(contexts, row));
	}

	/** `open` sang `resolved` (đã xử lý). Báo cáo đã đóng thì 409 `LISTING_REPORT_STATE_INVALID`. */
	resolve(
		actorId: string,
		id: string,
		reason: string,
		now: Date,
	): Promise<ModerationListingReportDetailResponse> {
		return this.close(actorId, id, reason, now, RESOLVE);
	}

	/** `open` sang `dismissed` (bác bỏ). Báo cáo đã đóng thì 409 `LISTING_REPORT_STATE_INVALID`. */
	dismiss(
		actorId: string,
		id: string,
		reason: string,
		now: Date,
	): Promise<ModerationListingReportDetailResponse> {
		return this.close(actorId, id, reason, now, DISMISS);
	}

	private async close(
		actorId: string,
		id: string,
		reason: string,
		now: Date,
		step: CloseStep,
	): Promise<ModerationListingReportDetailResponse> {
		const closed = await this.transactions.run(async (tx) => {
			const changed = await this.repository.close(id, step.to, now, tx);
			if (changed) {
				await this.logs.add(
					{
						actorId,
						targetType: 'listing_report',
						targetId: id,
						action: step.action,
						reason,
					},
					tx,
				);
			}
			return changed;
		});
		if (!closed) await this.explainRefusal(id);
		return this.get(id);
	}

	/** Câu `UPDATE` không đổi dòng nào: không có báo cáo thì 404, còn lại là báo cáo đã đóng thì 409. */
	private async explainRefusal(id: string): Promise<never> {
		const status = await this.repository.findStatus(id);
		if (status === null) {
			throw new AppException(ErrorCode.LISTING_REPORT_NOT_FOUND);
		}
		throw new AppException(ErrorCode.LISTING_REPORT_STATE_INVALID);
	}

	/**
	 * Ba thứ mỗi phần tử cần mà không nằm trong dòng báo cáo, mỗi thứ MỘT truy vấn cho cả trang, chạy song song:
	 * `openReportCount` của các tin trong trang, lý do ẩn gần nhất của các tin đang `hidden_by_admin`, và kết quả đóng
	 * của các báo cáo không còn `open`.
	 */
	private async contextsOf(
		rows: readonly ModerationListingReportRow[],
	): Promise<PageContexts> {
		const listingIds = [...new Set(rows.map((row) => row.listing.id))];
		const hiddenListingIds = [
			...new Set(
				rows
					.filter((row) => row.listing.status === 'hidden_by_admin')
					.map((row) => row.listing.id),
			),
		];
		const closedIds = rows
			.filter((row) => row.status !== 'open')
			.map((row) => row.id);
		const [counts, reasons, resolutions] = await Promise.all([
			this.repository.countOpenByListing(listingIds),
			this.logs.findLatestListingHideReasons(hiddenListingIds),
			this.logs.findLatestReportResolutions(closedIds),
		]);
		return { counts, reasons, resolutions };
	}
}

function contextOf(
	contexts: PageContexts,
	row: ModerationListingReportRow,
): ModerationReportContext {
	return {
		openReportCount: contexts.counts.get(row.listing.id) ?? 0,
		moderationReason: contexts.reasons.get(row.listing.id) ?? null,
		resolution: contexts.resolutions.get(row.id) ?? null,
	};
}
