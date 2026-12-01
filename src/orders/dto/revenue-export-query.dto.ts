import { IsIn, ValidateBy } from 'class-validator';
import type { ValidationArguments, ValidationOptions } from 'class-validator';
import {
	CALENDAR_DATE_MAX_YEAR,
	CALENDAR_DATE_MIN_YEAR,
	isCalendarDate,
} from '../../common/time/calendar-date';
import {
	isRevenueExportType,
	REVENUE_EXPORT_TYPES,
} from '../revenue-export-period';
import type {
	RevenueExportSelection,
	RevenueExportType,
} from '../revenue-export-period';

const YEAR_PATTERN = /^\d{4}$/;
const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;
const QUARTER_PATTERN = /^[1-4]$/;

const yearInRange = (year: number): boolean =>
	year >= CALENDAR_DATE_MIN_YEAR && year <= CALENDAR_DATE_MAX_YEAR;

/** `YYYY`, năm 2000 đến 2100. Không ép số: `026`, ` 2026`, `2026.0`, `1e3`, `0x7EA` đều hỏng mẫu. */
const isYear = (value: string): boolean =>
	YEAR_PATTERN.test(value) && yearInRange(Number(value));

/** `YYYY-MM`, tháng 01 đến 12, năm 2000 đến 2100 (`2026-1` hỏng mẫu). */
function isMonth(value: string): boolean {
	const match = MONTH_PATTERN.exec(value);
	return match !== null && yearInRange(Number(match[1]));
}

/** Đúng một chữ số từ 1 đến 4 (`04`, `Q4`, `5` hỏng mẫu). */
const isQuarter = (value: string): boolean => QUARTER_PATTERN.test(value);

interface ExportParamRule {
	/** Các loại kỳ dùng tham số này; loại khác gửi nó là lỗi. */
	readonly owners: readonly RevenueExportType[];
	readonly isValid: (value: string) => boolean;
	/** Mô tả mẫu cho câu báo lỗi. */
	readonly format: string;
	/**
	 * Tên tham số đầu của khoảng: tham số này không được đứng trước nó (kỳ ngược báo ở trường kết thúc). Cả ba mẫu
	 * (`YYYY-MM-DD`, `YYYY-MM`, `YYYY`) có số 0 đệm nên so chuỗi là so thời gian.
	 */
	readonly notBefore?: string;
}

function valueOf(args: ValidationArguments | undefined, key: string): unknown {
	return (args?.object as Record<string, unknown> | undefined)?.[key];
}

/**
 * Một tham số của kỳ. Luật tùy `type` của cùng đối tượng:
 * - `type` thiếu hay sai: bỏ qua (lỗi ở `type` đã đủ, không báo thêm ở các tham số).
 * - loại có dùng tham số này: bắt buộc, đúng mẫu, và (nếu là đầu cuối của khoảng) không được trước tham số đầu.
 * - loại khác: tham số phải vắng mặt. Gửi (kể cả rỗng hay hai lần) là 400, để gửi nhầm `from` cho `type=month` không bị
 *   bỏ qua trong im lặng mà cho ra một file của kỳ khác.
 * Gom cả hai chiều vào MỘT validator vì `@ValidateIf` tắt mọi kiểm tra của trường chứ không chỉ một cái.
 */
function ExportParam(
	rule: ExportParamRule,
	validationOptions?: ValidationOptions,
): PropertyDecorator {
	return ValidateBy(
		{
			name: 'revenueExportParam',
			constraints: [rule.owners, rule.format, rule.notBefore],
			validator: {
				validate: (
					value: unknown,
					args?: ValidationArguments,
				): boolean => {
					const type = valueOf(args, 'type');
					if (!isRevenueExportType(type)) return true;
					if (!rule.owners.includes(type)) return value === undefined;
					if (typeof value !== 'string' || !rule.isValid(value))
						return false;
					if (rule.notBefore === undefined) return true;
					const first = valueOf(args, rule.notBefore);
					return !(
						typeof first === 'string' &&
						rule.isValid(first) &&
						value < first
					);
				},
				defaultMessage: (args?: ValidationArguments): string => {
					const type = valueOf(args, 'type');
					if (
						isRevenueExportType(type) &&
						!rule.owners.includes(type)
					) {
						return `Không dùng cho loại kỳ ${type}.`;
					}
					const value: unknown = args?.value;
					if (
						rule.notBefore !== undefined &&
						typeof value === 'string' &&
						rule.isValid(value)
					) {
						return `Không được trước trường ${rule.notBefore}.`;
					}
					return `Phải theo dạng ${rule.format}.`;
				},
			},
		},
		validationOptions,
	);
}

const DATE_FORMAT = `YYYY-MM-DD (ngày có thật, năm ${CALENDAR_DATE_MIN_YEAR} đến ${CALENDAR_DATE_MAX_YEAR})`;
const MONTH_FORMAT = `YYYY-MM (tháng 01 đến 12, năm ${CALENDAR_DATE_MIN_YEAR} đến ${CALENDAR_DATE_MAX_YEAR})`;
const YEAR_FORMAT = `YYYY (năm ${CALENDAR_DATE_MIN_YEAR} đến ${CALENDAR_DATE_MAX_YEAR})`;
const QUARTER_FORMAT = '1, 2, 3 hoặc 4';

/**
 * Query của `GET /orders/revenue/export` (spec 0020 AC-2, từ 2026-12-01): `type` bắt buộc, một trong sáu loại kỳ, kèm các
 * tham số của loại đó (bảng "Tham số theo loại kỳ" của spec). Mọi tham số là CHUỖI kiểm bằng mẫu đúng từng ký tự, không ép
 * sang số. Tham số của loại khác, tham số lạ (`days`, `groupBy`) và tham số gửi hai lần là 400 `VALIDATION_FAILED` kèm
 * tên trường; thiếu hay sai `type` báo ở `type`; kỳ ngược báo ở `to`, `toMonth` hay `toYear`. `days` không còn được nhận.
 */
export class RevenueExportQueryDto implements RevenueExportSelection {
	@IsIn([...REVENUE_EXPORT_TYPES], {
		message: `Loại kỳ phải là một trong: ${REVENUE_EXPORT_TYPES.join(', ')}.`,
	})
	type: RevenueExportType;

	@ExportParam({
		owners: ['dayRange'],
		isValid: isCalendarDate,
		format: DATE_FORMAT,
	})
	from?: string;

	@ExportParam({
		owners: ['dayRange'],
		isValid: isCalendarDate,
		format: DATE_FORMAT,
		notBefore: 'from',
	})
	to?: string;

	@ExportParam({ owners: ['month'], isValid: isMonth, format: MONTH_FORMAT })
	month?: string;

	@ExportParam({
		owners: ['quarter', 'year'],
		isValid: isYear,
		format: YEAR_FORMAT,
	})
	year?: string;

	@ExportParam({
		owners: ['quarter'],
		isValid: isQuarter,
		format: QUARTER_FORMAT,
	})
	quarter?: string;

	@ExportParam({
		owners: ['monthRange'],
		isValid: isMonth,
		format: MONTH_FORMAT,
	})
	fromMonth?: string;

	@ExportParam({
		owners: ['monthRange'],
		isValid: isMonth,
		format: MONTH_FORMAT,
		notBefore: 'fromMonth',
	})
	toMonth?: string;

	@ExportParam({
		owners: ['yearRange'],
		isValid: isYear,
		format: YEAR_FORMAT,
	})
	fromYear?: string;

	@ExportParam({
		owners: ['yearRange'],
		isValid: isYear,
		format: YEAR_FORMAT,
		notBefore: 'fromYear',
	})
	toYear?: string;
}
