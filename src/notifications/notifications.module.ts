import { Module } from '@nestjs/common';
import { NotificationsController } from './notifications.controller';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';

/**
 * Thông báo trong app (spec 0021): sáu route đọc và đánh dấu của chính người gọi. Phía ghi nằm ở `NotificationsDataModule`
 * (chỉ xuất `NotificationsWriter`), nên module này giữ một bản `NotificationsRepository` riêng cho phía đọc; Repository
 * không có trạng thái nên hai bản không lệch nhau.
 */
@Module({
	controllers: [NotificationsController],
	providers: [NotificationsRepository, NotificationsService],
})
export class NotificationsModule {}
