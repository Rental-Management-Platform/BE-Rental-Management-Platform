import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { NotificationsRepository } from './notifications.repository';

/**
 * Cửa ghi thông báo duy nhất cho các module phát sinh sự kiện (spec 0021). Mỗi hàm ứng với một loại và gọi đúng một câu
 * `INSERT ... SELECT` của Repository. `tx` là BẮT BUỘC: thông báo chỉ được ghi trong giao dịch của sự kiện gốc, nên cùng
 * thành công hay cùng hủy, và không có đường ghi nào ngoài giao dịch (Key invariants). Nơi gọi chỉ gọi khi dòng gốc thật
 * sự mới được ghi, tuần tự ngay sau câu ghi gốc, không `Promise.all` (Prisma chạy song song trên một kết nối trong giao
 * dịch làm pg cảnh báo). Người nhận, công tắc, tài khoản đã xóa mềm và chống trùng do câu SQL lo; hàm ở đây không đọc gì thêm.
 */
@Injectable()
export class NotificationsWriter {
	constructor(private readonly repository: NotificationsRepository) {}

	/** Admin vừa ẩn một tin: báo chủ trọ của tin kèm lý do admin nhập (spec 0021 AC-1). */
	async listingHidden(
		tx: Prisma.TransactionClient,
		input: { readonly listingId: string; readonly reason: string },
	): Promise<void> {
		await this.repository.insertListingHidden(
			input.listingId,
			input.reason,
			tx,
		);
	}

	/**
	 * Có người vừa bắt đầu theo dõi chủ trọ (spec 0021 AC-2). Chỉ gọi khi dòng `follows` thật sự mới được chèn. Tên và id
	 * người theo dõi không vào thông báo: `followerId` chỉ để dựng khóa chống trùng.
	 */
	async newFollower(
		tx: Prisma.TransactionClient,
		input: { readonly landlordId: string; readonly followerId: string },
	): Promise<void> {
		await this.repository.insertNewFollower(
			input.landlordId,
			input.followerId,
			tx,
		);
	}

	/** Một đánh giá chủ trọ vừa được ghi: báo chủ trọ được đánh giá (spec 0021 AC-3). Chỉ gọi khi dòng mới được chèn. */
	async newReview(
		tx: Prisma.TransactionClient,
		input: {
			readonly reviewId: string;
			readonly authorId: string;
			readonly landlordId: string;
			readonly stars: number;
		},
	): Promise<void> {
		await this.repository.insertNewReview(input, tx);
	}

	/** Một đánh giá phòng vừa được ghi: báo chủ trọ của tin (spec 0021 AC-4). Chỉ gọi khi dòng mới được chèn. */
	async newListingReview(
		tx: Prisma.TransactionClient,
		input: {
			readonly reviewId: string;
			readonly authorId: string;
			readonly listingId: string;
			readonly stars: number;
		},
	): Promise<void> {
		await this.repository.insertNewListingReview(input, tx);
	}

	/**
	 * Một báo cáo tin vừa được ghi: báo mọi admin chưa xóa mềm (spec 0021 AC-5). Chỉ gọi khi dòng mới được chèn. Hàm không
	 * nhận người báo và ghi chú của người báo, nên hai thứ đó không có đường vào thông báo.
	 */
	async listingReported(
		tx: Prisma.TransactionClient,
		input: {
			readonly reportId: string;
			readonly listingId: string;
			readonly reason: string;
		},
	): Promise<void> {
		await this.repository.insertListingReported(input, tx);
	}

	/** Một đơn vừa thành `paid`: báo mọi admin chưa xóa mềm (spec 0021 AC-6). */
	async orderPaid(
		tx: Prisma.TransactionClient,
		input: { readonly orderId: string },
	): Promise<void> {
		await this.repository.insertOrderPaid(input.orderId, tx);
	}
}
