import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import type { Prisma } from '../generated/prisma/client';
import { isNotificationType } from './notification-type';
import type { NotificationType } from './notification-type';

/**
 * Một thông báo như nằm trong DB. `type` là chuỗi thô (ánh xạ ra kiểu hẹp ở mapper), `data` là bản chụp lúc xảy ra sự kiện
 * (spec 0021 AC-19): mapper dựng `title`, `body`, `target` từ hai trường này, không bao giờ trả `data` ra ngoài.
 */
export interface NotificationRow {
	readonly id: string;
	readonly recipientId: string;
	readonly type: string;
	readonly data: Prisma.JsonValue;
	readonly readAt: Date | null;
	readonly createdAt: Date;
}

/** Một phần tử của `PATCH /me/notification-preferences` sau khi qua DTO (spec 0021 AC-12). */
export interface PreferenceChange {
	readonly type: NotificationType;
	readonly enabled: boolean;
}

const notificationSelect = {
	id: true,
	recipientId: true,
	type: true,
	data: true,
	readAt: true,
	createdAt: true,
} satisfies Prisma.NotificationSelect;

/**
 * Nơi duy nhất chạm hai bảng `notifications` và `notification_preferences` (spec 0021). Việc ghi thông báo dùng SQL thô để
 * MỘT câu `INSERT ... SELECT` làm trọn ba việc: chọn người nhận, bỏ người đã tắt loại này và tài khoản đã xóa mềm, bỏ trùng
 * (`ON CONFLICT DO NOTHING`). `data` dựng ngay trong câu từ các bảng `users`, `listings`, `orders` (chỉ đọc), nên không có lần
 * đọc thêm trong giao dịch và tên, tiêu đề đúng lúc xảy ra. Mọi hàm ghi thông báo nhận `tx` bắt buộc: không có đường ghi
 * nào ngoài giao dịch của sự kiện gốc.
 */
@Injectable()
export class NotificationsRepository {
	constructor(private readonly prisma: PrismaService) {}

	// ----- ghi thông báo (trong giao dịch của sự kiện gốc) -----

	/**
	 * Báo chủ trọ của tin rằng admin vừa ẩn tin (spec 0021 AC-1). Người nhận là chủ trọ của nhà trọ chứa tin, suy từ
	 * `listings.property_id`, không bao giờ từ body. `dedupe_key` là `listing_hidden:` cộng một uuid sinh ngay trong câu: câu
	 * chuyển trạng thái có điều kiện đã bảo đảm mỗi lần ẩn là một sự kiện (ẩn, hiện lại, ẩn lần nữa là sự kiện mới), nên khóa
	 * này không bao giờ trùng. Trả số dòng đã ghi: 0 khi chủ trọ đã tắt loại này hay đã xóa mềm, 1 còn lại.
	 */
	insertListingHidden(
		listingId: string,
		reason: string,
		tx: Prisma.TransactionClient,
	): Promise<number> {
		return tx.$executeRaw`
			INSERT INTO notifications (recipient_id, type, data, dedupe_key)
			SELECT u.id, 'listing_hidden',
				jsonb_build_object('listingId', l.id, 'listingTitle', l.title, 'reason', ${reason}::text),
				'listing_hidden:' || uuidv7()::text
			FROM listings l
			JOIN properties p ON p.id = l.property_id
			JOIN users u ON u.id = p.landlord_id
			WHERE l.id = ${listingId}::uuid
				AND u.account_type = 'landlord'
				AND u.deleted_at IS NULL
				AND NOT EXISTS (
					SELECT 1 FROM notification_preferences np
					WHERE np.user_id = u.id AND np.type = 'listing_hidden'
				)
			ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`;
	}

	/**
	 * Báo mọi admin chưa xóa mềm (kể cả đang bị khóa, để mở khóa xem lại) rằng một đơn vừa thành `paid` (spec 0021 AC-6):
	 * mỗi admin một dòng, bỏ admin đã tắt `order_paid`. Tên gói và giá đọc từ đơn (đã chốt lúc tạo, spec 0004), chủ trọ là
	 * `orders.user_id`. `dedupe_key` là `order_paid:<orderId>`, nên bấm thanh toán hai lần hay đồng thời vẫn đúng một dòng cho
	 * mỗi admin. `landlordName` là JSON null khi chủ trọ chưa có tên. Trả số dòng đã ghi (số admin nhận).
	 */
	insertOrderPaid(
		orderId: string,
		tx: Prisma.TransactionClient,
	): Promise<number> {
		return tx.$executeRaw`
			INSERT INTO notifications (recipient_id, type, data, dedupe_key)
			SELECT a.id, 'order_paid',
				jsonb_build_object(
					'orderId', o.id, 'orderCode', o.code,
					'landlordId', lu.id, 'landlordName', lu.name,
					'planName', o.plan_name, 'price', o.price
				),
				'order_paid:' || o.id::text
			FROM orders o
			JOIN users lu ON lu.id = o.user_id
			CROSS JOIN users a
			WHERE o.id = ${orderId}::uuid
				AND a.account_type = 'admin'
				AND a.deleted_at IS NULL
				AND NOT EXISTS (
					SELECT 1 FROM notification_preferences np
					WHERE np.user_id = a.id AND np.type = 'order_paid'
				)
			ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`;
	}

	/**
	 * Báo chủ trọ rằng có người theo dõi mới (spec 0021 AC-2). `data` rỗng: danh tính người theo dõi không bao giờ vào
	 * thông báo. `followerId` chỉ dùng dựng `dedupe_key` `new_follower:<followerId>`, nên mỗi người theo dõi tối đa một
	 * thông báo cho mỗi chủ trọ mãi mãi: theo dõi lặp, bỏ rồi theo dõi lại, hay 20 yêu cầu đồng thời của một cặp đều ra
	 * đúng một dòng nhờ `ON CONFLICT DO NOTHING`. Người nhận là `landlordId` của đường dẫn, không bao giờ từ body. Trả số
	 * dòng đã ghi: 0 khi chủ trọ đã tắt loại này, đã xóa mềm, hay người này đã từng theo dõi họ.
	 */
	insertNewFollower(
		landlordId: string,
		followerId: string,
		tx: Prisma.TransactionClient,
	): Promise<number> {
		return tx.$executeRaw`
			INSERT INTO notifications (recipient_id, type, data, dedupe_key)
			SELECT u.id, 'new_follower', '{}'::jsonb, 'new_follower:' || ${followerId}::text
			FROM users u
			WHERE u.id = ${landlordId}::uuid
				AND u.account_type = 'landlord'
				AND u.deleted_at IS NULL
				AND NOT EXISTS (
					SELECT 1 FROM notification_preferences np
					WHERE np.user_id = u.id AND np.type = 'new_follower'
				)
			ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`;
	}

	/**
	 * Báo chủ trọ rằng có đánh giá mới về họ (spec 0021 AC-3). `data` chỉ có `reviewId`, `authorName` (JSON null khi
	 * người viết chưa có tên) và `stars`: không nhận xét, không id người viết. `dedupe_key` là `new_review:<authorId>`
	 * nên mỗi người viết tối đa một thông báo cho mỗi chủ trọ: xóa rồi viết lại, hay hai lần ghi đồng thời, không thêm dòng.
	 * Tên người viết đọc từ `users` đúng lúc xảy ra sự kiện; `reviewId` và `stars` là giá trị của dòng vừa ghi.
	 */
	insertNewReview(
		input: {
			readonly reviewId: string;
			readonly authorId: string;
			readonly landlordId: string;
			readonly stars: number;
		},
		tx: Prisma.TransactionClient,
	): Promise<number> {
		return tx.$executeRaw`
			INSERT INTO notifications (recipient_id, type, data, dedupe_key)
			SELECT u.id, 'new_review',
				jsonb_build_object(
					'reviewId', ${input.reviewId}::uuid, 'authorName', au.name, 'stars', ${input.stars}::int
				),
				'new_review:' || au.id::text
			FROM users u
			JOIN users au ON au.id = ${input.authorId}::uuid
			WHERE u.id = ${input.landlordId}::uuid
				AND u.account_type = 'landlord'
				AND u.deleted_at IS NULL
				AND NOT EXISTS (
					SELECT 1 FROM notification_preferences np
					WHERE np.user_id = u.id AND np.type = 'new_review'
				)
			ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`;
	}

	/**
	 * Báo chủ trọ của tin rằng phòng có đánh giá mới (spec 0021 AC-4). Người nhận là chủ trọ của nhà trọ chứa tin, suy từ
	 * `listings.property_id`. `data` có `listingId`, `listingTitle` (chụp lúc này), `reviewId`, `authorName`, `stars`.
	 * `dedupe_key` là `new_listing_review:<listingId>:<authorId>`: tính theo cặp (người viết, tin), nên cùng một người đánh
	 * giá hai phòng của một chủ trọ ra hai thông báo, còn xóa rồi viết lại cùng phòng thì không thêm.
	 */
	insertNewListingReview(
		input: {
			readonly reviewId: string;
			readonly authorId: string;
			readonly listingId: string;
			readonly stars: number;
		},
		tx: Prisma.TransactionClient,
	): Promise<number> {
		return tx.$executeRaw`
			INSERT INTO notifications (recipient_id, type, data, dedupe_key)
			SELECT u.id, 'new_listing_review',
				jsonb_build_object(
					'listingId', l.id, 'listingTitle', l.title,
					'reviewId', ${input.reviewId}::uuid, 'authorName', au.name, 'stars', ${input.stars}::int
				),
				'new_listing_review:' || l.id::text || ':' || au.id::text
			FROM listings l
			JOIN properties p ON p.id = l.property_id
			JOIN users u ON u.id = p.landlord_id
			JOIN users au ON au.id = ${input.authorId}::uuid
			WHERE l.id = ${input.listingId}::uuid
				AND u.account_type = 'landlord'
				AND u.deleted_at IS NULL
				AND NOT EXISTS (
					SELECT 1 FROM notification_preferences np
					WHERE np.user_id = u.id AND np.type = 'new_listing_review'
				)
			ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`;
	}

	/**
	 * Báo mọi admin chưa xóa mềm (kể cả đang bị khóa) rằng một tin vừa bị báo cáo (spec 0021 AC-5): mỗi admin một dòng,
	 * bỏ admin đã tắt `listing_reported`. `data` có `reportId`, `listingId`, `listingTitle`, `landlordId`, `landlordName`
	 * (JSON null khi chủ trọ chưa có tên) và `reason` là MÃ lý do chọn sẵn; không có người báo và không có ghi chú của
	 * người báo, vì câu này không nhận hai thứ đó. `dedupe_key` là `listing_reported:<reportId>`: báo lại sau khi admin đã
	 * đóng báo cáo cũ là một báo cáo mới nên có khóa mới và sinh thông báo mới. Trả số dòng đã ghi (số admin nhận).
	 */
	insertListingReported(
		input: {
			readonly reportId: string;
			readonly listingId: string;
			readonly reason: string;
		},
		tx: Prisma.TransactionClient,
	): Promise<number> {
		return tx.$executeRaw`
			INSERT INTO notifications (recipient_id, type, data, dedupe_key)
			SELECT a.id, 'listing_reported',
				jsonb_build_object(
					'reportId', ${input.reportId}::uuid, 'listingId', l.id, 'listingTitle', l.title,
					'landlordId', lu.id, 'landlordName', lu.name, 'reason', ${input.reason}::text
				),
				'listing_reported:' || ${input.reportId}::text
			FROM listings l
			JOIN properties p ON p.id = l.property_id
			JOIN users lu ON lu.id = p.landlord_id
			CROSS JOIN users a
			WHERE l.id = ${input.listingId}::uuid
				AND a.account_type = 'admin'
				AND a.deleted_at IS NULL
				AND NOT EXISTS (
					SELECT 1 FROM notification_preferences np
					WHERE np.user_id = a.id AND np.type = 'listing_reported'
				)
			ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`;
	}

	// ----- đọc và đánh dấu đã đọc của người nhận -----

	/**
	 * Một trang thông báo của CHÍNH người nhận (spec 0021 AC-8): `recipient_id` luôn là điều kiện đầu tiên, lấy từ token
	 * chứ không từ query. Mới nhất trước (`created_at` giảm dần rồi `id` giảm dần), đúng chỉ mục danh sách; khi lọc chưa đọc
	 * thì dùng chỉ mục một phần. Danh sách và `total` dùng cùng một điều kiện.
	 */
	async findPage(
		recipientId: string,
		unreadOnly: boolean,
		skip: number,
		take: number,
	): Promise<{ rows: NotificationRow[]; total: number }> {
		const where: Prisma.NotificationWhereInput = {
			recipientId,
			...(unreadOnly ? { readAt: null } : {}),
		};
		const [rows, total] = await Promise.all([
			this.prisma.notification.findMany({
				where,
				orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
				skip,
				take,
				select: notificationSelect,
			}),
			this.prisma.notification.count({ where }),
		]);
		return { rows, total };
	}

	/**
	 * Số thông báo chưa đọc của người nhận (spec 0021 AC-9): số chính xác, không cắt trần, cùng điều kiện với `total` của
	 * `findPage(recipientId, true, ...)` nên hai con số luôn bằng nhau.
	 */
	countUnread(recipientId: string): Promise<number> {
		return this.prisma.notification.count({
			where: { recipientId, readAt: null },
		});
	}

	/**
	 * Đặt `read_at` bằng `now` khi đang chưa đọc, giữ nguyên khi đã đọc (spec 0021 AC-10): MỘT câu `UPDATE ... COALESCE`.
	 * Điều kiện `recipient_id` nằm ngay trong câu, nên id của người khác và id không có cùng trả `null` (service đổi thành
	 * 404, không lộ sự tồn tại) và không đổi dòng nào. `now` là chuỗi ISO có `Z`, không truyền `Date` vào SQL thô.
	 */
	async markRead(
		id: string,
		recipientId: string,
		now: Date,
	): Promise<NotificationRow | null> {
		const rows = await this.prisma.$queryRaw<NotificationRow[]>`
			UPDATE notifications
			SET read_at = COALESCE(read_at, ${now.toISOString()}::timestamptz)
			WHERE id = ${id}::uuid AND recipient_id = ${recipientId}::uuid
			RETURNING id, recipient_id AS "recipientId", type, data,
				read_at AS "readAt", created_at AS "createdAt"`;
		return rows[0] ?? null;
	}

	/**
	 * Đặt `read_at` cho mọi thông báo chưa đọc của người nhận (spec 0021 AC-11) và trả số dòng vừa đổi. Gọi lại trả 0; thông
	 * báo sinh sau đó vẫn chưa đọc; thông báo của người khác không bị đụng.
	 */
	markAllRead(recipientId: string, now: Date): Promise<number> {
		return this.prisma.$executeRaw`
			UPDATE notifications
			SET read_at = ${now.toISOString()}::timestamptz
			WHERE recipient_id = ${recipientId}::uuid AND read_at IS NULL`;
	}

	// ----- công tắc -----

	/** Các loại người này đã tắt (có dòng nghĩa là đang tắt). Loại lạ trong DB không thể có vì CHECK; bỏ qua cho chắc. */
	async findDisabledTypes(
		userId: string,
	): Promise<ReadonlySet<NotificationType>> {
		const rows = await this.prisma.notificationPreference.findMany({
			where: { userId },
			select: { type: true },
		});
		const disabled = new Set<NotificationType>();
		for (const row of rows) {
			if (isNotificationType(row.type)) disabled.add(row.type);
		}
		return disabled;
	}

	/**
	 * Đổi cả bộ công tắc trong giao dịch của nơi gọi (spec 0021 AC-12): `enabled: false` chèn dòng (`skipDuplicates` là
	 * `ON CONFLICT DO NOTHING`), `enabled: true` xóa dòng. Tuần tự, không `Promise.all`, vì Prisma chạy song song trên một
	 * kết nối trong giao dịch làm pg cảnh báo. Việc kiểm "loại này có áp dụng cho loại tài khoản" nằm ở service, trước giao dịch.
	 */
	async replacePreferences(
		userId: string,
		changes: readonly PreferenceChange[],
		tx: Prisma.TransactionClient,
	): Promise<void> {
		const off = changes.filter((c) => !c.enabled).map((c) => c.type);
		const on = changes.filter((c) => c.enabled).map((c) => c.type);
		if (off.length > 0) {
			await tx.notificationPreference.createMany({
				data: off.map((type) => ({ userId, type })),
				skipDuplicates: true,
			});
		}
		if (on.length > 0) {
			await tx.notificationPreference.deleteMany({
				where: { userId, type: { in: on } },
			});
		}
	}
}
