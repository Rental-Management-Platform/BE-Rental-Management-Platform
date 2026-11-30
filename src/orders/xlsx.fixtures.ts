import { inflateRawSync } from 'node:zlib';

const END_OF_CENTRAL_DIRECTORY = 0x06054b50;
const CENTRAL_DIRECTORY_ENTRY = 0x02014b50;

/**
 * Giải nén một file `.xlsx` (là file zip) thành `tên phần -> nội dung chữ`, KHÔNG dùng thư viện Excel nào, để test đọc
 * được XML thô của file (thẻ công thức, thuộc tính tài liệu, mọi văn bản) bằng một đường độc lập với `exceljs`. Chỉ hỗ
 * trợ phần lưu nguyên hoặc nén deflate, đủ cho file do `exceljs` tạo. Test cũng dùng nó để kiểm thân phản hồi HTTP là
 * một file zip hợp lệ (AC-1).
 */
export function unzipXlsx(file: Buffer): Map<string, string> {
	let end = -1;
	for (let index = file.length - 22; index >= 0; index -= 1) {
		if (file.readUInt32LE(index) === END_OF_CENTRAL_DIRECTORY) {
			end = index;
			break;
		}
	}
	if (end < 0) throw new Error('Không phải file zip: thiếu bản ghi cuối.');

	const entryCount = file.readUInt16LE(end + 10);
	let offset = file.readUInt32LE(end + 16);
	const parts = new Map<string, string>();
	for (let entry = 0; entry < entryCount; entry += 1) {
		if (file.readUInt32LE(offset) !== CENTRAL_DIRECTORY_ENTRY) {
			throw new Error('Thư mục trung tâm của file zip bị hỏng.');
		}
		const method = file.readUInt16LE(offset + 10);
		const compressedSize = file.readUInt32LE(offset + 20);
		const nameLength = file.readUInt16LE(offset + 28);
		const extraLength = file.readUInt16LE(offset + 30);
		const commentLength = file.readUInt16LE(offset + 32);
		const localOffset = file.readUInt32LE(offset + 42);
		const name = file.toString(
			'utf8',
			offset + 46,
			offset + 46 + nameLength,
		);

		const localNameLength = file.readUInt16LE(localOffset + 26);
		const localExtraLength = file.readUInt16LE(localOffset + 28);
		const start = localOffset + 30 + localNameLength + localExtraLength;
		const data = file.subarray(start, start + compressedSize);
		if (compressedSize === 0) {
			parts.set(name, '');
		} else if (method === 0) {
			parts.set(name, data.toString('utf8'));
		} else if (method === 8) {
			parts.set(name, inflateRawSync(data).toString('utf8'));
		} else {
			throw new Error(`Kiểu nén ${method} chưa được hỗ trợ.`);
		}
		offset += 46 + nameLength + extraLength + commentLength;
	}
	return parts;
}
