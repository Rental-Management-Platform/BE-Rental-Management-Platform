import type {
	NotificationTargetKind,
	NotificationType,
} from './notification-type';

/** Đích của một thông báo: FE chọn trang theo `kind` và dùng `id` (spec 0021, bảng đích). */
export interface NotificationTarget {
	readonly kind: NotificationTargetKind;
	readonly id: string;
}

/** Phần chữ và đích dựng lúc đọc từ `type` và `data` (spec 0021 AC-19). */
export interface NotificationView {
	readonly title: string;
	readonly body: string;
	readonly target: NotificationTarget | null;
}

/** Nhãn ở màn hình công tắc (spec 0021, bảng "Câu chữ"). */
export const NOTIFICATION_LABELS: Readonly<Record<NotificationType, string>> = {
	listing_hidden: 'Tin của tôi bị admin ẩn',
	new_follower: 'Có người theo dõi tôi',
	new_review: 'Có đánh giá mới về tôi',
	new_listing_review: 'Có đánh giá mới về phòng của tôi',
	listing_reported: 'Có tin bị báo cáo',
	order_paid: 'Có chủ trọ mua gói',
};

/** Tên người viết khi người đó chưa đặt tên (spec 0021 AC-19). */
export const ANONYMOUS_AUTHOR = 'Một người tìm trọ';
/** Tên chủ trọ khi chủ trọ chưa đặt tên (spec 0021 AC-19). */
export const ANONYMOUS_LANDLORD = 'Một chủ trọ';

/** Lý do báo cáo chọn sẵn sang chữ hiện trong câu (spec 0021, "reasonLabel"). Khóa là mã của spec 0019. */
const REPORT_REASON_LABELS: Readonly<Record<string, string>> = {
	false_info: 'thông tin hoặc ảnh sai sự thật',
	scam: 'nghi lừa đảo',
	unavailable: 'phòng đã cho thuê',
	inappropriate: 'nội dung không phù hợp',
	other: 'lý do khác',
};

/** Đọc trường `key` của `data` khi `data` là object; ngược lại `undefined`. `data` đã có CHECK là object nhưng đọc phòng thủ. */
function field(data: unknown, key: string): unknown {
	if (typeof data !== 'object' || data === null || Array.isArray(data)) {
		return undefined;
	}
	return Reflect.get(data, key);
}

function textOf(data: unknown, key: string): string {
	const value = field(data, key);
	return typeof value === 'string' ? value : '';
}

/** Tên người; rỗng, toàn khoảng trắng hay `null` thì dùng `fallback`. */
function nameOf(data: unknown, key: string, fallback: string): string {
	const value = field(data, key);
	return typeof value === 'string' && value.trim() !== '' ? value : fallback;
}

function numberOf(data: unknown, key: string): number | null {
	const value = field(data, key);
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Giá có dấu chấm ngăn hàng nghìn, ví dụ `1500000` thành `1.500.000`. Không dùng `Intl` để kết quả không phụ thuộc ICU. */
export function formatPrice(price: number | null): string {
	if (price === null) return '';
	return String(Math.trunc(price)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function targetOf(
	kind: NotificationTargetKind,
	id: unknown,
): NotificationTarget | null {
	return typeof id === 'string' && id !== '' ? { kind, id } : null;
}

/**
 * Dựng `title`, `body`, `target` từ `type` và `data` bằng câu tiếng Việt cố định (spec 0021 AC-19). Hàm thuần: sửa câu chữ
 * không cần migration vì bảng chỉ lưu `type` và `data`. `recipientId` chỉ để dựng đích của `new_review` (hồ sơ của chính
 * chủ trọ nhận thông báo, nơi hiện đánh giá). Chữ trong `body` là chữ thô người dùng nhập, FE phải escape.
 */
export function describeNotification(
	type: NotificationType,
	data: unknown,
	recipientId: string,
): NotificationView {
	switch (type) {
		case 'listing_hidden':
			return {
				title: 'Tin của bạn đã bị ẩn',
				body: `Tin "${textOf(data, 'listingTitle')}" đã bị admin ẩn. Lý do: ${textOf(data, 'reason')}`,
				target: targetOf('listing', field(data, 'listingId')),
			};
		case 'new_follower':
			return {
				title: 'Có người theo dõi mới',
				body: 'Một người tìm trọ vừa bắt đầu theo dõi bạn.',
				target: null,
			};
		case 'new_review':
			return {
				title: 'Bạn có đánh giá mới',
				body: `${nameOf(data, 'authorName', ANONYMOUS_AUTHOR)} đã đánh giá bạn ${numberOf(data, 'stars') ?? ''} sao.`,
				target: targetOf('landlord', recipientId),
			};
		case 'new_listing_review':
			return {
				title: 'Phòng của bạn có đánh giá mới',
				body: `${nameOf(data, 'authorName', ANONYMOUS_AUTHOR)} đã đánh giá phòng "${textOf(data, 'listingTitle')}" ${numberOf(data, 'stars') ?? ''} sao.`,
				target: targetOf('listing', field(data, 'listingId')),
			};
		case 'listing_reported': {
			const reason = textOf(data, 'reason');
			return {
				title: 'Có tin bị báo cáo',
				body: `Tin "${textOf(data, 'listingTitle')}" của ${nameOf(data, 'landlordName', ANONYMOUS_LANDLORD)} bị báo cáo: ${REPORT_REASON_LABELS[reason] ?? REPORT_REASON_LABELS['other']}.`,
				target: targetOf('listing_report', field(data, 'reportId')),
			};
		}
		case 'order_paid':
			return {
				title: 'Có chủ trọ vừa mua gói',
				body: `${nameOf(data, 'landlordName', ANONYMOUS_LANDLORD)} đã thanh toán gói "${textOf(data, 'planName')}" (${formatPrice(numberOf(data, 'price'))} đồng), đơn ${textOf(data, 'orderCode')}.`,
				target: targetOf('order', field(data, 'orderId')),
			};
	}
}
