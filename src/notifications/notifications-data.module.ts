import { Module } from '@nestjs/common';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsWriter } from './notifications.writer';

/**
 * Chỉ xuất `NotificationsWriter`. Các module phát sinh sự kiện (`ListingsModule`, `OrdersModule` ở mốc 1; bốn module nữa ở
 * mốc 2) import module này để ghi thông báo trong giao dịch của mình mà không import vòng và không chạm được Repository
 * (spec 0021). Cùng mẫu `ReviewsDataModule`, khác ở chỗ Repository không được xuất: chỉ `NotificationsWriter` là cửa ghi.
 */
@Module({
	providers: [NotificationsRepository, NotificationsWriter],
	exports: [NotificationsWriter],
})
export class NotificationsDataModule {}
