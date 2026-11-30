import { AppException } from '../../common/errors/app.exception';
import { createValidationPipe } from '../../common/errors/create-validation-pipe';
import type { FieldError } from '../../common/errors/error-code';
import { ModerationReasonDto } from '../../moderation/dto/moderation-reason.dto';
import { CreateListingReportDto } from './create-listing-report.dto';
import { ListingReportModerationQueryDto } from './listing-report-moderation-query.dto';
import { MyListingReportsQueryDto } from './my-listing-reports-query.dto';

type DtoClass = new () => object;

async function validate(
	metatype: DtoClass,
	payload: object,
	type: 'body' | 'query' = 'body',
): Promise<{ errors: readonly FieldError[]; value: unknown }> {
	try {
		const value: unknown = await createValidationPipe().transform(payload, {
			type,
			metatype,
		});
		return { errors: [], value };
	} catch (error: unknown) {
		if (error instanceof AppException) {
			return { errors: error.fieldErrors, value: undefined };
		}
		throw error;
	}
}

const fields = (errors: readonly FieldError[]): string[] => [
	...new Set(errors.map((error) => error.field)),
];

const UUID = '0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09';

describe('CreateListingReportDto (spec 0019 AC-1)', () => {
	describe('reason', () => {
		it.each(['false_info', 'scam', 'unavailable', 'inappropriate'])(
			'%s qua khi không có ghi chú',
			async (reason) => {
				const { errors } = await validate(CreateListingReportDto, {
					reason,
				});
				expect(errors).toEqual([]);
			},
		);

		it('other qua khi có ghi chú', async () => {
			const { errors } = await validate(CreateListingReportDto, {
				reason: 'other',
				note: 'Tin đăng trùng với tin khác.',
			});
			expect(errors).toEqual([]);
		});

		it.each([
			['lạ', { reason: 'spam' }],
			['viết hoa', { reason: 'SCAM' }],
			['rỗng', { reason: '' }],
			['số', { reason: 1 }],
			['null', { reason: null }],
			['mảng', { reason: ['scam'] }],
			['thiếu', {}],
		])('reason %s: 400 kèm trường reason', async (_name, payload) => {
			const { errors } = await validate(CreateListingReportDto, payload);
			expect(fields(errors)).toEqual(['reason']);
		});
	});

	describe('note', () => {
		it('vắng hoặc null là không có ghi chú (lý do khác other)', async () => {
			expect(
				(await validate(CreateListingReportDto, { reason: 'scam' }))
					.errors,
			).toEqual([]);
			const { errors, value } = await validate(CreateListingReportDto, {
				reason: 'scam',
				note: null,
			});
			expect(errors).toEqual([]);
			expect(value).toMatchObject({ note: null });
		});

		it('hợp lệ qua và bỏ khoảng trắng hai đầu', async () => {
			const { errors, value } = await validate(CreateListingReportDto, {
				reason: 'scam',
				note: '   Đòi cọc trước  ',
			});
			expect(errors).toEqual([]);
			expect(value).toMatchObject({ note: 'Đòi cọc trước' });
		});

		it('xuống dòng ở giữa được giữ nguyên', async () => {
			const { errors, value } = await validate(CreateListingReportDto, {
				reason: 'scam',
				note: 'Dòng một\nDòng hai',
			});
			expect(errors).toEqual([]);
			expect(value).toMatchObject({ note: 'Dòng một\nDòng hai' });
		});

		it('đúng 500 ký tự qua, 501 ký tự bị từ chối', async () => {
			expect(
				(
					await validate(CreateListingReportDto, {
						reason: 'scam',
						note: 'a'.repeat(500),
					})
				).errors,
			).toEqual([]);
			const { errors } = await validate(CreateListingReportDto, {
				reason: 'scam',
				note: 'a'.repeat(501),
			});
			expect(fields(errors)).toEqual(['note']);
		});

		it('đếm theo ký tự Unicode như char_length của PostgreSQL: 500 emoji qua, 501 emoji bị từ chối', async () => {
			expect(
				(
					await validate(CreateListingReportDto, {
						reason: 'scam',
						note: '😀'.repeat(500),
					})
				).errors,
			).toEqual([]);
			expect(
				fields(
					(
						await validate(CreateListingReportDto, {
							reason: 'scam',
							note: '😀'.repeat(501),
						})
					).errors,
				),
			).toEqual(['note']);
		});

		it('500 ký tự sau khi bỏ khoảng trắng hai đầu vẫn qua dù chuỗi gốc dài hơn', async () => {
			const { errors, value } = await validate(CreateListingReportDto, {
				reason: 'scam',
				note: `   ${'a'.repeat(500)}   `,
			});
			expect(errors).toEqual([]);
			expect(value).toMatchObject({ note: 'a'.repeat(500) });
		});

		it.each([
			['chuỗi rỗng', ''],
			['toàn khoảng trắng', '   \n\t  '],
			['số', 5],
			['mảng', ['a']],
			['đối tượng', { text: 'a' }],
			['true', true],
			['chứa NUL', 'abc\u0000def'],
		])('%s: 400 kèm trường note', async (_name, note) => {
			const { errors } = await validate(CreateListingReportDto, {
				reason: 'scam',
				note,
			});
			expect(fields(errors)).toEqual(['note']);
		});
	});

	describe('reason là other thì note bắt buộc', () => {
		it.each([
			['thiếu', {}],
			['null', { note: null }],
			['chuỗi rỗng', { note: '' }],
			['toàn khoảng trắng', { note: '   ' }],
		])(
			'note %s: 400 kèm trường note, không ghi dòng nào',
			async (_n, extra) => {
				const { errors } = await validate(CreateListingReportDto, {
					reason: 'other',
					...extra,
				});
				expect(fields(errors)).toEqual(['note']);
			},
		);

		it('lý do khác other không bắt buộc note', async () => {
			for (const reason of [
				'false_info',
				'scam',
				'unavailable',
				'inappropriate',
			]) {
				expect(
					(await validate(CreateListingReportDto, { reason })).errors,
				).toEqual([]);
			}
		});

		it('reason lạ kèm note sai: báo đủ hai trường', async () => {
			const { errors } = await validate(CreateListingReportDto, {
				reason: 'spam',
				note: '',
			});
			expect(fields(errors).sort()).toEqual(['note', 'reason']);
		});
	});

	describe('người báo và tin không nhận từ body', () => {
		it.each(['reporterId', 'listingId', 'status', 'id', 'userId'])(
			'từ lạ %s bị forbidNonWhitelisted chặn bằng 400',
			async (key) => {
				const { errors } = await validate(CreateListingReportDto, {
					reason: 'scam',
					[key]: UUID,
				});
				expect(fields(errors)).toEqual([key]);
			},
		);
	});
});

describe('MyListingReportsQueryDto (spec 0019 AC-4)', () => {
	const validateQuery = (payload: object) =>
		validate(MyListingReportsQueryDto, payload, 'query');

	it('không tham số nào: trang 1, 20 dòng, không bộ lọc', async () => {
		const { errors, value } = await validateQuery({});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({ page: 1, pageSize: 20 });
		expect(value).toMatchObject({
			status: undefined,
			listingId: undefined,
		});
	});

	it('hai bộ lọc hợp lệ cùng lúc qua, page và pageSize đổi từ chuỗi sang số', async () => {
		const { errors, value } = await validateQuery({
			page: '2',
			pageSize: '10',
			status: 'open',
			listingId: UUID,
		});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({
			page: 2,
			pageSize: 10,
			status: 'open',
			listingId: UUID,
		});
	});

	it.each(['open', 'resolved', 'dismissed'])(
		'status %s qua',
		async (status) => {
			expect((await validateQuery({ status })).errors).toEqual([]);
		},
	);

	it('biên của page và pageSize: 1 và 50 qua, 0 và 51 bị từ chối', async () => {
		expect(
			(await validateQuery({ page: '1', pageSize: '50' })).errors,
		).toEqual([]);
		expect(fields((await validateQuery({ page: '0' })).errors)).toEqual([
			'page',
		]);
		expect(
			fields((await validateQuery({ pageSize: '51' })).errors),
		).toEqual(['pageSize']);
	});

	it.each([
		['status lạ', { status: 'closed' }, 'status'],
		['status viết hoa', { status: 'OPEN' }, 'status'],
		['status rỗng', { status: '' }, 'status'],
		['listingId không phải UUID', { listingId: 'abc' }, 'listingId'],
		[
			'listingId là slug-mã',
			{ listingId: 'phong-tro-k7m2xq9a' },
			'listingId',
		],
		['listingId rỗng', { listingId: '' }, 'listingId'],
		['tham số lạ reason', { reason: 'scam' }, 'reason'],
		[
			'tham số lạ reporterId: không đổi được người báo',
			{ reporterId: UUID },
			'reporterId',
		],
		['tham số lạ sort', { sort: 'asc' }, 'sort'],
	])('%s: 400 kèm đúng trường', async (_name, payload, field) => {
		const { errors } = await validateQuery(payload);
		expect(fields(errors)).toEqual([field]);
	});
});

describe('ListingReportModerationQueryDto (spec 0019 AC-5)', () => {
	const validateQuery = (payload: object) =>
		validate(ListingReportModerationQueryDto, payload, 'query');

	it('không tham số nào: trang 1, 20 dòng', async () => {
		const { errors, value } = await validateQuery({});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({ page: 1, pageSize: 20 });
	});

	it('bốn bộ lọc hợp lệ cùng lúc qua', async () => {
		const { errors, value } = await validateQuery({
			page: '2',
			pageSize: '10',
			status: 'resolved',
			reason: 'scam',
			listingId: UUID,
			reporterId: UUID,
		});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({
			page: 2,
			pageSize: 10,
			status: 'resolved',
			reason: 'scam',
			listingId: UUID,
			reporterId: UUID,
		});
	});

	it.each(['open', 'resolved', 'dismissed'])(
		'status %s qua',
		async (status) => {
			expect((await validateQuery({ status })).errors).toEqual([]);
		},
	);

	it.each([
		['status lạ', { status: 'closed' }, 'status'],
		['status viết hoa', { status: 'OPEN' }, 'status'],
		['reason lạ', { reason: 'spam' }, 'reason'],
		['listingId không phải UUID', { listingId: 'abc' }, 'listingId'],
		['reporterId không phải UUID', { reporterId: '123' }, 'reporterId'],
		['pageSize 51', { pageSize: '51' }, 'pageSize'],
		['page 0', { page: '0' }, 'page'],
		['tham số lạ', { sort: 'asc' }, 'sort'],
		['tham số lạ authorId', { authorId: UUID }, 'authorId'],
	])('%s: 400 kèm đúng trường', async (_name, payload, field) => {
		const { errors } = await validateQuery(payload);
		expect(fields(errors)).toEqual([field]);
	});
});

describe('ModerationReasonDto dùng cho resolve và dismiss (spec 0019 AC-7, AC-8)', () => {
	it('lý do bỏ khoảng trắng hai đầu, 1 đến 500 ký tự', async () => {
		const { errors, value } = await validate(ModerationReasonDto, {
			reason: '  Đã xác minh với người báo.  ',
		});
		expect(errors).toEqual([]);
		expect(value).toMatchObject({ reason: 'Đã xác minh với người báo.' });
		expect(
			(await validate(ModerationReasonDto, { reason: 'a'.repeat(500) }))
				.errors,
		).toEqual([]);
	});

	it.each([
		['thiếu', {}],
		['rỗng', { reason: '' }],
		['toàn khoảng trắng', { reason: '   ' }],
		['501 ký tự', { reason: 'a'.repeat(501) }],
		['số', { reason: 5 }],
	])('lý do %s: 400 kèm trường reason', async (_name, payload) => {
		const { errors } = await validate(ModerationReasonDto, payload);
		expect(fields(errors)).toEqual(['reason']);
	});
});
