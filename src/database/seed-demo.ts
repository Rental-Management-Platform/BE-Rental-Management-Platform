import { PrismaPg } from '@prisma/adapter-pg';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';
import { PasswordHasher } from '../auth/password-hasher';
import {
	validateDatabaseEnv,
	validateDemoSeedEnv,
} from '../config/env.validation';
import { PrismaClient } from '../generated/prisma/client';
import type { Prisma } from '../generated/prisma/client';
import { SETTING_DEFINITIONS } from '../settings/setting-definitions';
import { isStorageKey } from '../storage/storage.service';
import { buildDatabaseUrl } from './build-database-url';
import { amenityNameMap, buildDemoRows, demoEmail } from './demo/demo-build';
import type { DemoImageFile, DemoPlan } from './demo/demo-build';
import {
	DEMO_EMAIL_DOMAIN,
	DEMO_LANDLORDS,
	DEMO_TENANTS,
} from './demo/demo-data';
import { renderScene } from './demo/demo-images';
import { DEMO_NOTIFICATION_KEY_PREFIX } from './demo/demo-notifications';
import { loadEnvFile } from './load-env';
import { SEED_PLANS } from './seed-plans';

const DEMO_EMAIL_FILTER = { endsWith: `@${DEMO_EMAIL_DOMAIN}` } as const;

function errorCode(error: unknown): unknown {
	return typeof error === 'object' && error !== null
		? Reflect.get(error, 'code')
		: undefined;
}

/** Đường dẫn tuyệt đối của một khóa ảnh, đã kiểm khóa và kiểm không thoát khỏi thư mục gốc (giống `DiskStorageService`). */
function pathOfKey(root: string, key: string): string {
	if (!isStorageKey(key)) throw new Error('Khóa lưu trữ không hợp lệ.');
	const full = resolve(root, key);
	if (!full.startsWith(root + sep)) {
		throw new Error('Khóa lưu trữ đi ra ngoài thư mục lưu ảnh.');
	}
	return full;
}

async function removeFiles(
	root: string,
	keys: readonly string[],
): Promise<void> {
	for (const key of keys) {
		try {
			await unlink(pathOfKey(root, key));
		} catch (error: unknown) {
			if (errorCode(error) !== 'ENOENT') throw error;
		}
	}
}

async function writeImages(
	root: string,
	files: readonly DemoImageFile[],
): Promise<void> {
	for (const file of files) {
		const full = pathOfKey(root, file.storageKey);
		await mkdir(dirname(full), { recursive: true });
		await writeFile(full, renderScene(file.scene, file.seed));
	}
}

/**
 * Xóa mọi thứ thuộc các tài khoản demo (nhận ra bằng đuôi email), theo thứ tự các khóa ngoại cho phép, và trả
 * khóa ảnh của chúng để xóa tệp sau khi giao dịch đã xong. Cũng xóa lượt lưu, theo dõi, cuộc trò chuyện (kèm tin
 * nhắn), đánh giá chủ trọ, đánh giá phòng, báo cáo tin và lượt xem theo ngày của người thật trỏ vào tin hay chủ trọ demo, vì các dòng đó mất chỗ trỏ tới.
 * Thông báo và công tắc thông báo (spec 0021) của chính các tài khoản demo cũng bị xóa, trước khi xóa tài khoản vì khóa
 * ngoại tới `users` là RESTRICT; thông báo của tài khoản không phải demo (kể cả admin thật) còn nguyên, trừ các dòng
 * mẫu mang nhãn `demo:` mà `main` xóa riêng.
 */
async function deleteDemoData(tx: Prisma.TransactionClient): Promise<string[]> {
	const users = await tx.user.findMany({
		where: { email: DEMO_EMAIL_FILTER },
		select: { id: true },
	});
	const userIds = users.map((user) => user.id);
	const properties = await tx.property.findMany({
		where: { landlordId: { in: userIds } },
		select: { id: true },
	});
	const propertyIds = properties.map((property) => property.id);
	const listings = await tx.listing.findMany({
		where: { propertyId: { in: propertyIds } },
		select: { id: true },
	});
	const listingIds = listings.map((listing) => listing.id);
	const images = await tx.listingImage.findMany({
		where: { listingId: { in: listingIds } },
		select: { storageKey: true },
	});

	await tx.favorite.deleteMany({
		where: {
			OR: [
				{ userId: { in: userIds } },
				{ listingId: { in: listingIds } },
			],
		},
	});
	await tx.follow.deleteMany({
		where: {
			OR: [{ userId: { in: userIds } }, { landlordId: { in: userIds } }],
		},
	});
	// Đánh giá (spec 0014): mọi dòng có người viết hoặc chủ trọ là tài khoản demo, kể cả đánh giá của người thật về
	// chủ trọ demo. Lấy id trước để xóa luôn nhật ký ẩn của chúng, rồi mới xóa đánh giá (khóa ngoại RESTRICT tới users).
	const reviews = await tx.review.findMany({
		where: {
			OR: [
				{ authorId: { in: userIds } },
				{ landlordId: { in: userIds } },
			],
		},
		select: { id: true },
	});
	const reviewIds = reviews.map((review) => review.id);
	// Đánh giá phòng (spec 0015): mọi dòng có người viết là tài khoản demo hoặc tin là tin demo, kể cả đánh giá của người
	// thật về tin demo. Khóa ngoại tới `users` và `listings` đều RESTRICT nên phải xóa trước tin và tài khoản, kèm nhật ký ẩn.
	const listingReviews = await tx.listingReview.findMany({
		where: {
			OR: [
				{ authorId: { in: userIds } },
				{ listingId: { in: listingIds } },
			],
		},
		select: { id: true },
	});
	const listingReviewIds = listingReviews.map((review) => review.id);
	// Báo cáo tin (spec 0019): mọi dòng có người báo là tài khoản demo hoặc tin là tin demo, kể cả báo cáo của người thật
	// về tin demo. Khóa ngoại tới `users` và `listings` đều RESTRICT nên phải xóa trước tin và tài khoản, kèm nhật ký đóng
	// (loại đích `listing_report`). Không có dữ liệu mẫu báo cáo: seed chỉ xóa, FE tự tạo báo cáo bằng API khi demo.
	const listingReports = await tx.listingReport.findMany({
		where: {
			OR: [
				{ reporterId: { in: userIds } },
				{ listingId: { in: listingIds } },
			],
		},
		select: { id: true },
	});
	const listingReportIds = listingReports.map((report) => report.id);
	await tx.moderationLog.deleteMany({
		where: {
			OR: [
				{
					targetId: {
						in: [
							...userIds,
							...listingIds,
							...reviewIds,
							...listingReviewIds,
							...listingReportIds,
						],
					},
				},
				{ actorId: { in: userIds } },
			],
		},
	});
	await tx.review.deleteMany({ where: { id: { in: reviewIds } } });
	await tx.listingReview.deleteMany({
		where: { id: { in: listingReviewIds } },
	});
	await tx.listingReport.deleteMany({
		where: { id: { in: listingReportIds } },
	});
	// Chat (spec 0013): cuộc trò chuyện của người thật về tin demo, hoặc của tài khoản demo, cũng mất chỗ trỏ tới.
	// Tin nhắn chỉ do hai bên của cuộc trò chuyện gửi nên xóa theo cuộc trò chuyện là đủ; tin trước, rồi cuộc trò chuyện.
	const conversations = await tx.conversation.findMany({
		where: {
			OR: [
				{ listingId: { in: listingIds } },
				{ tenantId: { in: userIds } },
				{ landlordId: { in: userIds } },
			],
		},
		select: { id: true },
	});
	const conversationIds = conversations.map(
		(conversation) => conversation.id,
	);
	await tx.message.deleteMany({
		where: {
			OR: [
				{ conversationId: { in: conversationIds } },
				{ senderId: { in: userIds } },
			],
		},
	});
	await tx.conversation.deleteMany({
		where: { id: { in: conversationIds } },
	});
	// Lượt xem theo ngày (spec 0016): khóa ngoại tới `listings` là RESTRICT nên phải xóa trước tin. Xóa theo tin, không
	// theo dòng do seed tạo, nên các dòng do lượt xem thật của API ghi vào tin demo cũng đi theo.
	await tx.listingDailyView.deleteMany({
		where: { listingId: { in: listingIds } },
	});
	await tx.listing.deleteMany({ where: { id: { in: listingIds } } });
	await tx.property.deleteMany({ where: { id: { in: propertyIds } } });
	await tx.subscription.deleteMany({ where: { userId: { in: userIds } } });
	await tx.order.deleteMany({ where: { userId: { in: userIds } } });
	// Thông báo và công tắc (spec 0021): khóa ngoại tới `users` là RESTRICT, quên bước này thì `--reset` hỏng với
	// `notifications_recipient_id_fk` hay `notification_preferences_user_id_fk` ngay khi tài khoản demo có một dòng.
	await tx.notification.deleteMany({
		where: { recipientId: { in: userIds } },
	});
	await tx.notificationPreference.deleteMany({
		where: { userId: { in: userIds } },
	});
	await tx.user.deleteMany({ where: { id: { in: userIds } } });
	return images.map((image) => image.storageKey);
}

/**
 * Nạp dữ liệu demo cho FE làm việc (không thuộc `npm run seed`, chỉ chạy khi gọi riêng): chủ trọ ở đủ các trạng
 * thái gói và dùng thử, người tìm trọ, nhà trọ, tin kèm ảnh, đơn mua gói, kỳ gói, theo dõi, tin đã lưu, đánh giá
 * chủ trọ và các cuộc trò chuyện làm bằng chứng cho chúng. Nội dung nằm ở `demo/demo-data.ts` và
 * `demo/demo-reviews.ts`, mốc thời gian tính từ lúc chạy. Cần `npm run seed` chạy trước (phường, tiện ích, gói mẫu
 * và admin). Chạy lại khi đã có dữ liệu demo thì dừng; thêm `--reset` để xóa dữ liệu demo cũ rồi tạo lại (làm mới
 * mốc thời gian). Chỉ đụng tài khoản có email đuôi `@demo.example.com`, với MỘT ngoại lệ có chủ ý ở bảng `notifications`:
 * vài thông báo mẫu `order_paid` ghi cho admin thật đầu tiên (bộ demo không có admin riêng), khóa chống trùng bắt đầu
 * bằng `demo:`; `--reset` (và cả lần nạp lại khi tài khoản demo đã bị xóa tay) chỉ xóa đúng các dòng mang nhãn đó.
 */
async function main(): Promise<void> {
	loadEnvFile();
	if (process.env.NODE_ENV === 'production') {
		throw new Error(
			'Không nạp dữ liệu demo ở môi trường production: mọi tài khoản demo dùng chung một mật khẩu.',
		);
	}
	if (process.env.DEMO_SEED_PASSWORD === undefined) {
		throw new Error(
			'Thiếu DEMO_SEED_PASSWORD trong .env: hãy đặt một mật khẩu từ 8 ký tự dùng chung cho mọi tài khoản demo (xem .env.example).',
		);
	}
	const database = validateDatabaseEnv(process.env);
	const demo = validateDemoSeedEnv(process.env);
	const reset = process.argv.includes('--reset');
	const uploadRoot = resolve(demo.UPLOAD_DIR);

	const prisma = new PrismaClient({
		adapter: new PrismaPg({
			connectionString: buildDatabaseUrl({
				host: database.DATABASE_HOST,
				port: database.DATABASE_PORT,
				database: database.DATABASE_NAME,
				username: database.DATABASE_USER,
				password: database.DATABASE_PASSWORD,
			}),
			max: 1,
			options: '-c timezone=UTC',
		}),
	});

	try {
		const existing = await prisma.user.count({
			where: { email: DEMO_EMAIL_FILTER },
		});
		if (existing > 0 && !reset) {
			console.log(
				`Đã có ${existing} tài khoản demo, không tạo thêm. Chạy "npm run seed:demo -- --reset" để xóa và tạo lại (làm mới mốc thời gian).`,
			);
			return;
		}

		const admin = await prisma.user.findFirst({
			where: { accountType: 'admin', status: 'active', deletedAt: null },
			orderBy: { createdAt: 'asc' },
			select: { id: true },
		});
		if (admin === null) {
			throw new Error(
				'Chưa có tài khoản admin. Hãy chạy npm run seed trước.',
			);
		}

		const [wardRows, planRows, amenityRows, trialLimit] = await Promise.all(
			[
				prisma.ward.findMany({ select: { code: true, name: true } }),
				prisma.plan.findMany({
					select: {
						id: true,
						name: true,
						price: true,
						maxListings: true,
						durationDays: true,
					},
				}),
				prisma.amenity.findMany({ select: { key: true, name: true } }),
				prisma.setting.findUnique({
					where: { key: 'trial_listing_limit' },
				}),
			],
		);
		if (wardRows.length === 0) {
			throw new Error(
				'Chưa có danh mục phường, xã. Hãy chạy npm run seed trước.',
			);
		}

		const warnings: string[] = [];
		const trialDefault = String(
			SETTING_DEFINITIONS.trial_listing_limit.defaultValue,
		);
		if (trialLimit !== null && trialLimit.value !== trialDefault) {
			warnings.push(
				`trial_listing_limit đang là ${trialLimit.value} (kịch bản giả định ${trialDefault}): số tin công khai của chủ trọ đang dùng thử sẽ lệch.`,
			);
		}
		for (const seeded of SEED_PLANS) {
			const row = planRows.find((plan) => plan.name === seeded.name);
			if (row !== undefined && row.maxListings !== seeded.maxListings) {
				warnings.push(
					`Gói "${seeded.name}" đang cho ${row.maxListings} tin (mặc định ${seeded.maxListings}): kịch bản vượt hạn mức sẽ lệch.`,
				);
			}
		}

		const plans = new Map<string, DemoPlan>(
			planRows.map((plan) => [plan.name, plan]),
		);
		const rows = buildDemoRows(
			{
				now: new Date(),
				passwordHash: await new PasswordHasher().hash(
					demo.DEMO_SEED_PASSWORD,
				),
				adminId: admin.id,
				wards: new Map<string, { readonly name: string }>(
					wardRows.map((ward) => [ward.code, ward]),
				),
				plans,
			},
			amenityNameMap(amenityRows),
		);

		// Ảnh ghi trước, dòng bảng ghi sau trong một giao dịch: lỗi giữa chừng thì xóa ảnh vừa ghi, không để dòng
		// trỏ vào tệp không có.
		await writeImages(uploadRoot, rows.imageFiles);
		const written = rows.imageFiles.map((file) => file.storageKey);
		let removedKeys: string[] = [];
		try {
			removedKeys = await prisma.$transaction(
				async (tx) => {
					// Thông báo mẫu của admin thật (nhãn `demo:`) luôn bị xóa trước khi nạp lại, kể cả khi tài khoản demo đã
					// bị xóa tay: không thì chúng nằm lại và trỏ vào đơn không còn.
					await tx.notification.deleteMany({
						where: {
							dedupeKey: {
								startsWith: DEMO_NOTIFICATION_KEY_PREFIX,
							},
						},
					});
					const old = existing > 0 ? await deleteDemoData(tx) : [];
					await tx.user.createMany({ data: rows.users });
					await tx.property.createMany({ data: rows.properties });
					await tx.propertyFee.createMany({
						data: rows.propertyFees,
					});
					await tx.propertyAmenity.createMany({
						data: rows.propertyAmenities,
					});
					await tx.listing.createMany({ data: rows.listings });
					await tx.listingImage.createMany({
						data: rows.listingImages,
					});
					await tx.order.createMany({ data: rows.orders });
					await tx.subscription.createMany({
						data: rows.subscriptions,
					});
					await tx.moderationLog.createMany({
						data: rows.moderationLogs,
					});
					await tx.follow.createMany({ data: rows.follows });
					await tx.favorite.createMany({ data: rows.favorites });
					// Cuộc trò chuyện (bằng chứng chat) trước, tin nhắn theo sau, rồi đánh giá chủ trọ (spec 0013 và 0014).
					await tx.conversation.createMany({
						data: rows.conversations,
					});
					await tx.message.createMany({ data: rows.messages });
					await tx.review.createMany({ data: rows.reviews });
					// Đánh giá từng phòng (spec 0015): cuộc trò chuyện trên đúng tin được đánh giá đã nằm ở `conversations`.
					await tx.listingReview.createMany({
						data: rows.listingReviews,
					});
					// Lượt xem theo ngày (spec 0016): tổng mỗi tin bằng `view_count` đã ghi ở `listings`.
					await tx.listingDailyView.createMany({
						data: rows.listingDailyViews,
					});
					// Thông báo mẫu (spec 0021 AC-20): người nhận là chủ trọ demo vừa tạo và admin thật đã có sẵn.
					await tx.notification.createMany({
						data: rows.notifications,
					});
					return old;
				},
				{ timeout: 60_000, maxWait: 10_000 },
			);
		} catch (error: unknown) {
			await removeFiles(uploadRoot, written);
			throw error;
		}
		await removeFiles(uploadRoot, removedKeys);

		const publicNow = rows.listings.filter(
			(listing) => listing.status === 'visible',
		).length;
		console.log(
			`Dữ liệu demo${existing > 0 ? ' (đã làm mới)' : ''}: ${rows.users.length} tài khoản (${DEMO_LANDLORDS.length} chủ trọ, ${DEMO_TENANTS.length} người tìm trọ), ${rows.properties.length} nhà trọ, ${rows.listings.length} tin (${publicNow} đang ở trạng thái hiện), ${rows.listingImages.length} ảnh, ${rows.orders.length} đơn, ${rows.subscriptions.length} kỳ gói, ${rows.follows.length} lượt theo dõi, ${rows.favorites.length} tin đã lưu, ${rows.reviews.length} đánh giá chủ trọ (${rows.reviews.filter((review) => review.status === 'hidden_by_admin').length} bị admin ẩn), ${rows.listingReviews.length} đánh giá phòng (${rows.listingReviews.filter((review) => review.status === 'hidden_by_admin').length} bị admin ẩn), ${rows.conversations.length} cuộc trò chuyện, ${rows.listingDailyViews.length} dòng lượt xem theo ngày, ${rows.notifications.length} thông báo mẫu (${rows.notifications.filter((item) => item.readAt === null).length} chưa đọc; admin đầu tiên nhận các thông báo đơn mua gói).`,
		);
		for (const warning of warnings) console.warn(`Cảnh báo: ${warning}`);
		console.log(
			'Mật khẩu của mọi tài khoản demo là giá trị DEMO_SEED_PASSWORD trong .env.',
		);
		console.log('Chủ trọ:');
		for (const landlord of DEMO_LANDLORDS) {
			console.log(
				`  ${demoEmail(landlord.emailName)}  ${landlord.name}: ${landlord.scenario}`,
			);
		}
		console.log('Người tìm trọ:');
		for (const tenant of DEMO_TENANTS) {
			console.log(
				`  ${demoEmail(tenant.emailName)}  ${tenant.name}: ${tenant.scenario}`,
			);
		}
	} finally {
		await prisma.$disconnect();
	}
}

main().catch((error: unknown) => {
	console.error(
		error instanceof Error
			? `Seed demo thất bại: ${error.message}`
			: 'Seed demo thất bại.',
	);
	process.exitCode = 1;
});
