import {
	IsIn,
	IsNotEmpty,
	IsString,
	MaxLength,
	NotContains,
	ValidateIf,
} from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';
import {
	LISTING_REPORT_LIMITS,
	LISTING_REPORT_REASONS,
} from '../listing-report-status';
import type { ListingReportReason } from '../listing-report-status';

/**
 * Body báo cáo tin (spec 0019 AC-1): `reason` là một trong năm giá trị chọn sẵn. `note` vắng hoặc `null` là không có
 * ghi chú; đã là chuỗi thì bỏ khoảng trắng hai đầu, dài 1 đến 500 ký tự sau khi bỏ, không chứa NUL (cùng cách đếm và
 * luật của `body` chat), nên chuỗi rỗng hay toàn khoảng trắng bị từ chối. `reason` là `other` thì `note` bắt buộc có:
 * `@ValidateIf` bật các kiểm tra của `note` khi lý do là `other` hoặc khi `note` đã được gửi, nên `other` mà thiếu hay
 * `null` rơi vào `@IsString`. NUL phải bị chặn ở đây vì PostgreSQL không lưu được `\u0000` trong `text`. Người báo và
 * tin không có trong body: một từ lạ như `reporterId` bị `forbidNonWhitelisted` chặn bằng 400.
 */
export class CreateListingReportDto {
	@IsIn([...LISTING_REPORT_REASONS], {
		message: `Lý do phải là một trong: ${LISTING_REPORT_REASONS.join(', ')}.`,
	})
	reason: ListingReportReason;

	@ValidateIf(
		(dto: CreateListingReportDto) =>
			dto.reason === 'other' ||
			(dto.note !== undefined && dto.note !== null),
	)
	@Trim()
	@IsString({
		message: 'Ghi chú phải là chuỗi, và bắt buộc khi lý do là other.',
	})
	@IsNotEmpty({ message: 'Ghi chú không được để trống.' })
	@MaxLength(LISTING_REPORT_LIMITS.noteMax, {
		message: `Ghi chú tối đa ${LISTING_REPORT_LIMITS.noteMax} ký tự.`,
	})
	@NotContains('\u0000', { message: 'Ghi chú chứa ký tự không hợp lệ.' })
	note?: string | null;
}
