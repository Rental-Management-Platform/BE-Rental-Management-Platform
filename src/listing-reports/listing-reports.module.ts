import { Module } from '@nestjs/common';
import { ListingsDataModule } from '../listings/listings-data.module';
import { ModerationModule } from '../moderation/moderation.module';
import { NotificationsDataModule } from '../notifications/notifications-data.module';
import { SettingsModule } from '../settings/settings.module';
import { ListingReportModerationController } from './listing-report-moderation.controller';
import { ListingReportModerationService } from './listing-report-moderation.service';
import { ListingReportsController } from './listing-reports.controller';
import { ListingReportsRepository } from './listing-reports.repository';
import { ListingReportsService } from './listing-reports.service';

/**
 * Báo cáo tin có nội dung không phù hợp (spec 0019): người báo ở `ListingReportsController`, admin xem và đóng ở
 * `ListingReportModerationController`. Không module nào khác cần `ListingReportsRepository` nên không có module dữ liệu
 * riêng (khác `ListingReviewsDataModule`, vì không có chi tiết tin nào đọc số báo cáo).
 */
@Module({
	imports: [
		ListingsDataModule,
		ModerationModule,
		NotificationsDataModule,
		SettingsModule,
	],
	controllers: [ListingReportsController, ListingReportModerationController],
	providers: [
		ListingReportsRepository,
		ListingReportsService,
		ListingReportModerationService,
	],
})
export class ListingReportsModule {}
