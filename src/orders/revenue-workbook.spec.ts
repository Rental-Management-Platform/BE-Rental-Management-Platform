import { hostname, userInfo } from 'node:os';
import { Workbook } from 'exceljs';
import type { Worksheet } from 'exceljs';
import {
	buildRevenueWorkbook,
	FIRST_PLAN_ROW,
	FONT_NAME,
	FONT_SIZE,
	HEADER_ROW,
	REVENUE_SHEET_NAME,
	STATUS_DISABLED,
	STATUS_SELLING,
	WORKBOOK_AUTHOR,
	XLSX_CONTENT_TYPE,
} from './revenue-workbook';
import type {
	RevenueWorkbookData,
	RevenueWorkbookPeriod,
	RevenueWorkbookRow,
} from './revenue-workbook';
import { unzipXlsx } from './xlsx.fixtures';

/** 14:05 ngày 30/11/2026 giờ Việt Nam. */
const EXPORTED_AT = new Date('2026-11-30T07:05:00.000Z');
const PERIOD = { from: '2026-11-24', to: '2026-11-30', days: 7 };

const row = (
	planName: string,
	selling: boolean,
	paidCount: number,
	paidAmount: number,
): RevenueWorkbookRow => ({ planName, selling, paidCount, paidAmount });

/** Các dòng của ví dụ trong spec: ba gói đang bán, 30 lượt mua, 4.970.000 đồng. */
const EXAMPLE_ROWS = [
	row('Nâng cao', true, 20, 3_980_000),
	row('Cơ bản', true, 10, 990_000),
	row('Chuyên nghiệp', true, 0, 0),
];

function dataOf(
	rows: readonly RevenueWorkbookRow[],
	overrides: Partial<RevenueWorkbookData> = {},
): RevenueWorkbookData {
	return {
		period: PERIOD,
		exportedAt: EXPORTED_AT,
		rows,
		totals: rows.reduce(
			(total, item) => ({
				paidCount: total.paidCount + item.paidCount,
				paidAmount: total.paidAmount + item.paidAmount,
			}),
			{ paidCount: 0, paidAmount: 0 },
		),
		...overrides,
	};
}

async function readBack(buffer: Buffer): Promise<Workbook> {
	const workbook = new Workbook();
	await workbook.xlsx.load(
		buffer as unknown as Parameters<Workbook['xlsx']['load']>[0],
	);
	return workbook;
}

function cellValues(sheet: Worksheet, line: number): unknown[] {
	return [1, 2, 3, 4].map((column) => sheet.getCell(line, column).value);
}

describe('buildRevenueWorkbook: bố cục (spec 0020 AC-1, AC-4)', () => {
	it('là file zip mở được, một workbook một sheet tên Doanh thu', async () => {
		const buffer = await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS));
		expect(buffer.subarray(0, 2).toString('latin1')).toBe('PK');
		const workbook = await readBack(buffer);
		expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
			REVENUE_SHEET_NAME,
		]);
		expect(REVENUE_SHEET_NAME).toBe('Doanh thu');
		expect(XLSX_CONTENT_TYPE).toBe(
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
		);
	});

	it('các ô cố định đúng chỗ, đúng nhãn tiếng Việt, đúng ví dụ của spec', async () => {
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)))
		).getWorksheet(REVENUE_SHEET_NAME)!;

		expect(sheet.getCell('A1').value).toBe('Doanh thu theo gói');
		expect(sheet.getCell('A2').value).toBe(
			'Số liệu từ thanh toán thử, chưa phải tiền thật',
		);
		expect(sheet.getCell('A3').value).toBe(
			'Kỳ: 24/11/2026 đến 30/11/2026 (7 ngày, giờ Việt Nam)',
		);
		expect(sheet.getCell('A4').value).toBe(
			'Xuất lúc: 30/11/2026 14:05 (giờ Việt Nam)',
		);
		expect(sheet.getCell('A5').value).toBe('Số đơn đã thanh toán trong kỳ');
		expect(sheet.getCell('C5').value).toBe(30);
		expect(cellValues(sheet, 6)).toEqual([null, null, null, null]);
		expect(cellValues(sheet, 7)).toEqual([
			'Gói',
			'Trạng thái',
			'Số lượt mua',
			'Doanh thu (đồng)',
		]);
		expect(cellValues(sheet, 8)).toEqual([
			'Nâng cao',
			STATUS_SELLING,
			20,
			3_980_000,
		]);
		expect(cellValues(sheet, 9)).toEqual([
			'Cơ bản',
			STATUS_SELLING,
			10,
			990_000,
		]);
		expect(cellValues(sheet, 10)).toEqual([
			'Chuyên nghiệp',
			STATUS_SELLING,
			0,
			0,
		]);
		expect(cellValues(sheet, 11)).toEqual([
			'Tổng doanh thu',
			null,
			30,
			4_970_000,
		]);
		expect(cellValues(sheet, 12)).toEqual([null, null, null, null]);
		expect(STATUS_SELLING).toBe('Đang bán');
		expect(STATUS_DISABLED).toBe('Đã tắt');
		expect(FIRST_PLAN_ROW).toBe(8);
	});

	it('dòng tổng nằm ở dòng 8 cộng số dòng gói, và gói đã tắt có nhãn Đã tắt', async () => {
		const rows = [
			row('A', true, 3, 300),
			row('B', false, 2, 200),
			row('C', true, 0, 0),
			row('D', false, 1, 50),
		];
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(rows)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		expect(sheet.getCell('B9').value).toBe(STATUS_DISABLED);
		expect(sheet.getCell('B11').value).toBe(STATUS_DISABLED);
		expect(cellValues(sheet, 12)).toEqual(['Tổng doanh thu', null, 6, 550]);
		expect(cellValues(sheet, 13)).toEqual([null, null, null, null]);
		expect(sheet.getCell('C5').value).toBe(6);
	});

	it('không có ô gộp, độ rộng cột cố định, tiêu đề cột đậm có nền', async () => {
		const buffer = await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS));
		const xml = unzipXlsx(buffer).get('xl/worksheets/sheet1.xml')!;
		expect(xml).not.toContain('<mergeCell');

		const sheet = (await readBack(buffer)).getWorksheet(
			REVENUE_SHEET_NAME,
		)!;
		expect(
			[1, 2, 3, 4].map((column) => sheet.getColumn(column).width),
		).toEqual([34, 14, 16, 22]);
		expect(sheet.getCell('A1').font).toMatchObject({
			bold: true,
			name: FONT_NAME,
			size: FONT_SIZE,
		});
		for (const address of ['A7', 'B7', 'C7', 'D7']) {
			expect(sheet.getCell(address).font?.bold).toBe(true);
			expect(sheet.getCell(address).fill).toMatchObject({
				type: 'pattern',
				pattern: 'solid',
			});
		}
		for (const address of ['A11', 'C11', 'D11']) {
			expect(sheet.getCell(address).font?.bold).toBe(true);
		}
		expect(sheet.getCell('A8').font?.bold).not.toBe(true);
	});
});

const BLACK_THIN = { style: 'thin', color: { argb: 'FF000000' } };
const FULL_BORDER = {
	top: BLACK_THIN,
	left: BLACK_THIN,
	bottom: BLACK_THIN,
	right: BLACK_THIN,
};

/**
 * Font của từng ô đã ghi, đọc bằng XML thô (không qua exceljs): `sheet1.xml` cho biết ô nào có kiểu `s`, `styles.xml`
 * cho biết kiểu đó dùng font nào. Ô không có `s` dùng kiểu 0 (font mặc định Calibri 11 của file), nên bị tính là sai.
 */
function rawCellFonts(buffer: Buffer): Map<string, string> {
	const parts = unzipXlsx(buffer);
	const styles = parts.get('xl/styles.xml')!;
	const sheet = parts.get('xl/worksheets/sheet1.xml')!;
	const fontsXml = /<fonts[^>]*>([\s\S]*?)<\/fonts>/.exec(styles)![1];
	const fonts = [
		...fontsXml.matchAll(/<font>[\s\S]*?<\/font>|<font\/>/g),
	].map((match) => match[0]);
	const xfsXml = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)![1];
	const fontIdOfStyle = [...xfsXml.matchAll(/<xf [^>]*>/g)].map((match) =>
		Number(/fontId="(\d+)"/.exec(match[0])?.[1] ?? 0),
	);
	const result = new Map<string, string>();
	for (const cell of sheet.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)\/?>/g)) {
		const style = Number(/\bs="(\d+)"/.exec(cell[2])?.[1] ?? 0);
		result.set(cell[1], fonts[fontIdOfStyle[style]]);
	}
	return result;
}

describe('buildRevenueWorkbook: font và khung đen (yêu cầu ngày 2026-11-30)', () => {
	it('mọi ô đã ghi dùng Times New Roman cỡ 13, đọc từ XML thô, kể cả ô trống có khung', async () => {
		const fonts = rawCellFonts(
			await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)),
		);
		// Khối đầu: A1 đến A5, C5 và ô B5 trống (thư viện tự điền khoảng giữa A5 và C5) = 7 ô. Bảng: tiêu đề cột 4,
		// ba dòng gói 12, dòng tổng 4 (kể cả ô B trống có khung) = 20 ô.
		expect(fonts.size).toBe(27);
		expect(fonts.has('B11')).toBe(true);
		const offenders = [...fonts]
			.filter(
				([, font]) =>
					!font.includes(`<name val="${FONT_NAME}"/>`) ||
					!font.includes(`<sz val="${FONT_SIZE}"/>`),
			)
			.map(([address]) => address);
		expect(offenders).toEqual([]);
	});

	it('chữ đậm vẫn đậm ở tiêu đề, tiêu đề cột và dòng tổng; chữ thường không đậm', async () => {
		const fonts = rawCellFonts(
			await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)),
		);
		for (const address of [
			'A1',
			'A7',
			'B7',
			'C7',
			'D7',
			'A11',
			'C11',
			'D11',
		]) {
			expect([address, fonts.get(address)]).toEqual([
				address,
				expect.stringContaining('<b/>'),
			]);
		}
		for (const address of [
			'A2',
			'A3',
			'A4',
			'A5',
			'C5',
			'A8',
			'B8',
			'C8',
		]) {
			expect(fonts.get(address)).not.toContain('<b/>');
		}
	});

	it('font mặc định của cột A đến D cũng là Times New Roman cỡ 13', async () => {
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		for (const column of [1, 2, 3, 4]) {
			expect(sheet.getColumn(column).font).toMatchObject({
				name: FONT_NAME,
				size: FONT_SIZE,
			});
		}
	});

	it('bảng có khung đen mảnh quanh từng ô, từ dòng tiêu đề cột đến dòng tổng, đủ bốn cột kể cả ô B trống của dòng tổng', async () => {
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		expect(HEADER_ROW).toBe(7);
		for (let line = HEADER_ROW; line <= 11; line += 1) {
			for (const column of [1, 2, 3, 4]) {
				expect([
					line,
					column,
					sheet.getCell(line, column).border,
				]).toEqual([line, column, FULL_BORDER]);
			}
		}
	});

	it('khối đầu (dòng 1 đến 5), dòng 6 và các dòng dưới bảng không có khung', async () => {
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		for (const line of [1, 2, 3, 4, 5, 6, 12, 13]) {
			for (const column of [1, 2, 3, 4]) {
				expect([
					line,
					column,
					sheet.getCell(line, column).border ?? {},
				]).toEqual([line, column, {}]);
			}
		}
	});

	it('khung đi theo số dòng gói: 4 gói thì dòng tổng ở dòng 12 có khung và dòng 13 không', async () => {
		const rows = [
			row('A', true, 3, 300),
			row('B', false, 2, 200),
			row('C', true, 0, 0),
			row('D', false, 1, 50),
		];
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(rows)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		for (const column of [1, 2, 3, 4]) {
			expect(sheet.getCell(12, column).border).toEqual(FULL_BORDER);
			expect(sheet.getCell(13, column).border ?? {}).toEqual({});
		}
	});

	it('không có gói nào: dòng tiêu đề cột và dòng tổng ở dòng 8 có khung, dòng 9 không', async () => {
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf([])))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		for (const line of [7, 8]) {
			for (const column of [1, 2, 3, 4]) {
				expect(sheet.getCell(line, column).border).toEqual(FULL_BORDER);
			}
		}
		for (const column of [1, 2, 3, 4]) {
			expect(sheet.getCell(9, column).border ?? {}).toEqual({});
		}
	});
});

describe('buildRevenueWorkbook: kỳ rỗng và không có gói (spec 0020 AC-7)', () => {
	it('mỗi gói đang bán một dòng 0 và 0, dòng tổng 0 và 0', async () => {
		const rows = [row('Cơ bản', true, 0, 0), row('Nâng cao', true, 0, 0)];
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(rows)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		expect(sheet.getCell('C5').value).toBe(0);
		expect(cellValues(sheet, 8)).toEqual(['Cơ bản', STATUS_SELLING, 0, 0]);
		expect(cellValues(sheet, 9)).toEqual([
			'Nâng cao',
			STATUS_SELLING,
			0,
			0,
		]);
		expect(cellValues(sheet, 10)).toEqual(['Tổng doanh thu', null, 0, 0]);
	});

	it('không có gói nào: đủ khối đầu, dòng tiêu đề cột và dòng tổng ngay dòng 8', async () => {
		const buffer = await buildRevenueWorkbook(dataOf([]));
		const sheet = (await readBack(buffer)).getWorksheet(
			REVENUE_SHEET_NAME,
		)!;
		expect(sheet.getCell('A1').value).toBe('Doanh thu theo gói');
		expect(sheet.getCell('A4').value).toBe(
			'Xuất lúc: 30/11/2026 14:05 (giờ Việt Nam)',
		);
		expect(sheet.getCell('C5').value).toBe(0);
		expect(cellValues(sheet, 7)).toEqual([
			'Gói',
			'Trạng thái',
			'Số lượt mua',
			'Doanh thu (đồng)',
		]);
		expect(cellValues(sheet, 8)).toEqual(['Tổng doanh thu', null, 0, 0]);
		expect(cellValues(sheet, 9)).toEqual([null, null, null, null]);
	});
});

describe('buildRevenueWorkbook: kiểu ô (spec 0020 AC-8)', () => {
	const NAMES = [
		'=1+1',
		'+5',
		'-5',
		'@SUM(A1)',
		'=HYPERLINK("http://x","y")',
	];

	it('tên bắt đầu bằng = + - @ đọc lại nguyên văn là chữ, và XML không có thẻ công thức', async () => {
		const rows = NAMES.map((name) => row(name, true, 1, 100));
		const buffer = await buildRevenueWorkbook(dataOf(rows));
		const sheet = (await readBack(buffer)).getWorksheet(
			REVENUE_SHEET_NAME,
		)!;
		NAMES.forEach((name, index) => {
			const cell = sheet.getCell(FIRST_PLAN_ROW + index, 1);
			expect(cell.value).toBe(name);
			expect(typeof cell.value).toBe('string');
			expect(cell.formula).toBeUndefined();
		});
		const parts = unzipXlsx(buffer);
		expect(parts.get('xl/worksheets/sheet1.xml')).not.toMatch(/<f[\s>/]/);
		for (const [name, content] of parts) {
			if (name.endsWith('.xml')) expect(content).not.toMatch(/<f[\s>/]/);
		}
		const strings = parts.get('xl/sharedStrings.xml')!;
		for (const name of ['=1+1', '+5', '-5', '@SUM(A1)']) {
			expect(strings).toContain(`>${name}<`);
		}
	});

	it('C5, số lượt mua và doanh thu là ô số thật có định dạng #,##0, chữ thì không', async () => {
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		for (const address of [
			'C5',
			'C8',
			'D8',
			'C9',
			'D9',
			'C10',
			'D10',
			'C11',
			'D11',
		]) {
			const cell = sheet.getCell(address);
			expect(typeof cell.value).toBe('number');
			expect(Number.isInteger(cell.value)).toBe(true);
			expect(cell.numFmt).toBe('#,##0');
		}
		for (const address of ['A1', 'A5', 'A8', 'B8', 'A11']) {
			expect(typeof sheet.getCell(address).value).toBe('string');
		}
	});

	it('tổng vượt 2,1 tỷ đồng vẫn đúng, không ép về số nguyên 32 bit', async () => {
		const rows = [
			row('Lớn', true, 30, 3_000_000_000),
			row('Nhỏ', true, 1, 7),
		];
		const sheet = (
			await readBack(await buildRevenueWorkbook(dataOf(rows)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		expect(sheet.getCell('D8').value).toBe(3_000_000_000);
		expect(sheet.getCell('D10').value).toBe(3_000_000_007);
		expect(sheet.getCell('C10').value).toBe(31);
	});

	it('số không nguyên an toàn bị từ chối bằng RangeError thay vì ghi file hỏng', async () => {
		for (const bad of [
			Number.NaN,
			1.5,
			Number.POSITIVE_INFINITY,
			2 ** 53,
		]) {
			await expect(
				buildRevenueWorkbook(dataOf([row('X', true, 1, bad)])),
			).rejects.toThrow(RangeError);
		}
		await expect(
			buildRevenueWorkbook(
				dataOf([row('X', true, 1, 1)], {
					totals: { paidCount: Number.NaN, paidAmount: 1 },
				}),
			),
		).rejects.toThrow(RangeError);
	});

	it('tên có ký tự đặc biệt của XML và emoji hiện nguyên văn, tên có ký tự điều khiển vẫn ra file mở được', async () => {
		const special = `Tom & Jerry <"x"> 'y' 😀`;
		const buffer = await buildRevenueWorkbook(
			dataOf([row(special, true, 1, 1), row('A\u0001B', true, 1, 1)]),
		);
		const sheet = (await readBack(buffer)).getWorksheet(
			REVENUE_SHEET_NAME,
		)!;
		expect(sheet.getCell('A8').value).toBe(special);
		expect(sheet.getCell('A9').value).toBe('AB');
	});
});

describe('buildRevenueWorkbook: thời gian hiển thị (spec 0020 AC-3, AC-4)', () => {
	async function headerCells(
		exportedAt: Date,
		period: RevenueWorkbookPeriod = PERIOD,
	): Promise<{ a3: unknown; a4: unknown }> {
		const sheet = (
			await readBack(
				await buildRevenueWorkbook(dataOf([], { exportedAt, period })),
			)
		).getWorksheet(REVENUE_SHEET_NAME)!;
		return { a3: sheet.getCell('A3').value, a4: sheet.getCell('A4').value };
	}

	it('Xuất lúc đổi đúng ở mili giây 17:00:00.000Z, không phụ thuộc múi giờ máy', async () => {
		expect(
			(await headerCells(new Date('2026-11-30T16:59:59.999Z'))).a4,
		).toBe('Xuất lúc: 30/11/2026 23:59 (giờ Việt Nam)');
		expect(
			(await headerCells(new Date('2026-11-30T17:00:00.000Z'))).a4,
		).toBe('Xuất lúc: 01/12/2026 00:00 (giờ Việt Nam)');
	});

	it('ngày và giờ một chữ số có số 0 đứng đầu, kỳ ghi đúng số ngày', async () => {
		const { a3, a4 } = await headerCells(
			new Date('2026-01-02T02:03:00.000Z'),
			{
				from: '2025-12-03',
				to: '2026-01-02',
				days: 31,
			},
		);
		expect(a4).toBe('Xuất lúc: 02/01/2026 09:03 (giờ Việt Nam)');
		expect(a3).toBe(
			'Kỳ: 03/12/2025 đến 02/01/2026 (31 ngày, giờ Việt Nam)',
		);
	});

	it('kỳ một ngày: from và to cùng một ngày', async () => {
		const { a3 } = await headerCells(EXPORTED_AT, {
			from: '2026-11-30',
			to: '2026-11-30',
			days: 1,
		});
		expect(a3).toBe('Kỳ: 30/11/2026 đến 30/11/2026 (1 ngày, giờ Việt Nam)');
	});

	it.each<[string, RevenueWorkbookPeriod, string]>([
		[
			'tháng',
			{
				from: '2026-11-01',
				to: '2026-11-30',
				days: 30,
				label: 'tháng 11/2026',
			},
			'Kỳ: tháng 11/2026 (01/11/2026 đến 30/11/2026, 30 ngày, giờ Việt Nam)',
		],
		[
			'quý',
			{
				from: '2026-10-01',
				to: '2026-12-31',
				days: 92,
				label: 'quý 4/2026',
			},
			'Kỳ: quý 4/2026 (01/10/2026 đến 31/12/2026, 92 ngày, giờ Việt Nam)',
		],
		[
			'khoảng tháng',
			{
				from: '2026-10-01',
				to: '2026-12-31',
				days: 92,
				label: 'tháng 10/2026 đến tháng 12/2026',
			},
			'Kỳ: tháng 10/2026 đến tháng 12/2026 (01/10/2026 đến 31/12/2026, 92 ngày, giờ Việt Nam)',
		],
		[
			'năm',
			{
				from: '2028-01-01',
				to: '2028-12-31',
				days: 366,
				label: 'năm 2028',
			},
			'Kỳ: năm 2028 (01/01/2028 đến 31/12/2028, 366 ngày, giờ Việt Nam)',
		],
		[
			'khoảng năm',
			{
				from: '2024-01-01',
				to: '2026-12-31',
				days: 1096,
				label: 'năm 2024 đến năm 2026',
			},
			'Kỳ: năm 2024 đến năm 2026 (01/01/2024 đến 31/12/2026, 1096 ngày, giờ Việt Nam)',
		],
	])(
		'A3 của kỳ %s có nhãn rồi hai ngày thật trong ngoặc (spec 0020 AC-4)',
		async (_name, period, expected) => {
			expect((await headerCells(EXPORTED_AT, period)).a3).toBe(expected);
		},
	);

	it('nhãn null hay vắng (khoảng ngày) thì A3 chỉ có hai ngày, đúng như trước', async () => {
		const noLabel = await headerCells(EXPORTED_AT, PERIOD);
		const nullLabel = await headerCells(EXPORTED_AT, {
			...PERIOD,
			label: null,
		});
		expect(noLabel.a3).toBe(
			'Kỳ: 24/11/2026 đến 30/11/2026 (7 ngày, giờ Việt Nam)',
		);
		expect(nullLabel.a3).toBe(noLabel.a3);
	});

	it('nhãn chỉ đổi dòng A3: các ô khác của khối đầu giữ nguyên', async () => {
		const withLabel = (
			await readBack(
				await buildRevenueWorkbook(
					dataOf(EXAMPLE_ROWS, {
						period: {
							from: '2026-10-01',
							to: '2026-12-31',
							days: 92,
							label: 'quý 4/2026',
						},
					}),
				),
			)
		).getWorksheet(REVENUE_SHEET_NAME)!;
		const without = (
			await readBack(await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS)))
		).getWorksheet(REVENUE_SHEET_NAME)!;
		for (const address of [
			'A1',
			'A2',
			'A4',
			'A5',
			'C5',
			'A7',
			'B7',
			'C7',
			'D7',
		]) {
			expect(withLabel.getCell(address).value).toEqual(
				without.getCell(address).value,
			);
		}
		expect(withLabel.getCell('A3').value).not.toEqual(
			without.getCell('A3').value,
		);
	});
});

describe('buildRevenueWorkbook: không lộ danh tính (spec 0020 AC-9)', () => {
	it('người tạo và người sửa là hằng, created và modified là thời điểm xuất', async () => {
		const buffer = await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS));
		const workbook = await readBack(buffer);
		expect(workbook.creator).toBe(WORKBOOK_AUTHOR);
		expect(workbook.lastModifiedBy).toBe(WORKBOOK_AUTHOR);
		expect(WORKBOOK_AUTHOR).toBe('Rental Management Platform');
		expect(workbook.created.toISOString()).toBe(EXPORTED_AT.toISOString());
		expect(workbook.modified.toISOString()).toBe(EXPORTED_AT.toISOString());

		const core = unzipXlsx(buffer).get('docProps/core.xml')!;
		expect(core).toContain(`<dc:creator>${WORKBOOK_AUTHOR}</dc:creator>`);
		expect(core).toContain(
			`<cp:lastModifiedBy>${WORKBOOK_AUTHOR}</cp:lastModifiedBy>`,
		);
	});

	it('mọi phần của file không có email, id dạng UUID, tên máy hay tên người dùng của máy chủ', async () => {
		const buffer = await buildRevenueWorkbook(dataOf(EXAMPLE_ROWS));
		const parts = unzipXlsx(buffer);
		// `styles.xml` mang vài GUID cố định của phần mở rộng Excel (`uri="{...}"`), không phải dữ liệu của ta.
		const all = [...parts.values()]
			.join('\n')
			.replace(/uri="\{[0-9A-Fa-f-]+\}"/g, '');
		expect(all.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)).toBeNull();
		expect(
			all.match(
				/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
			),
		).toBeNull();
		// Tên quá ngắn (ví dụ `ci`) trùng chữ trong XML một cách ngẫu nhiên, nên chỉ so tên từ 5 ký tự trở lên.
		for (const identity of [hostname(), userInfo().username]) {
			if (identity.length >= 5) {
				expect(all.toLowerCase().includes(identity.toLowerCase())).toBe(
					false,
				);
			}
		}
		expect(all.match(/argon2|password|mật khẩu/i)).toBeNull();
	});
});
