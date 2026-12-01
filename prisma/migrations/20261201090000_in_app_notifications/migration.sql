-- Thông báo trong app cho chủ trọ và admin (spec 0021, AC-16, AC-18).
-- Phần CreateTable, CreateIndex, AddForeignKey do Prisma sinh. Các phần "Viết tay" là CHECK, chỉ mục một phần (Prisma không
-- diễn đạt được và bỏ qua khi so lệch) và phần dữ liệu thêm khóa quyền mặc định cho chủ trọ.

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "recipient_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "data" JSONB NOT NULL DEFAULT '{}',
    "dedupe_key" TEXT NOT NULL,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("user_id","type")
);

-- CreateIndex
CREATE INDEX "notifications_recipient_id_created_at_idx" ON "notifications"("recipient_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "notifications_recipient_id_dedupe_key_unique" ON "notifications"("recipient_id", "dedupe_key");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ===== Viết tay: CHECK của hai bảng =====

-- Sáu loại thông báo. Hằng `NOTIFICATION_TYPES` trong code phải khớp danh sách này (cả hai bảng dùng cùng danh sách).
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_type_check" CHECK ("type" IN ('listing_hidden', 'new_follower', 'new_review', 'new_listing_review', 'listing_reported', 'order_paid'));

ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_type_check" CHECK ("type" IN ('listing_hidden', 'new_follower', 'new_review', 'new_listing_review', 'listing_reported', 'order_paid'));

-- `data` luôn là object JSON (có thể rỗng), không phải mảng, chuỗi hay số.
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_data_check" CHECK (jsonb_typeof("data") = 'object');

-- Khóa chống thừa dài 1 đến 200 ký tự (`char_length` đếm ký tự Unicode).
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_dedupe_key_check" CHECK (char_length("dedupe_key") BETWEEN 1 AND 200);

-- ===== Viết tay: chỉ mục một phần cho thông báo chưa đọc =====

-- Cùng ba cột với chỉ mục danh sách, chỉ giữ dòng chưa đọc: số chưa đọc và `?unread=true` quét chỉ mục này thay vì cả
-- lịch sử của người nhận (bảng chỉ lớn lên, không có việc dọn).
CREATE INDEX "notifications_recipient_id_unread_created_at_idx" ON "notifications"("recipient_id", "created_at" DESC, "id" DESC) WHERE "read_at" IS NULL;

-- ===== Viết tay: khóa quyền mặc định của thông báo =====

-- Chỉ chủ trọ nhận `notification:read` và `notification:update`. Tenant không được thêm (người tìm trọ chưa có thông báo),
-- admin giữ qua `manage` trong code. Chỉ thêm khóa còn thiếu nên chạy lại không thêm trùng và không ghi đè chỉnh sửa quyền
-- của admin. Test `migration-defaults.spec.ts` đọc mảng ARRAY bên dưới, nên giữ nguyên dạng viết: mỗi khóa một dòng, tên loại
-- tài khoản ở `WHERE "key"`. Phải chạy sau migration dọn (`mvp_permission_cleanup`), nếu không hai khóa mới bị dọn nhầm.
UPDATE "account_types"
SET "permissions" = "permissions" || ARRAY(
    SELECT k
    FROM unnest(ARRAY[
        'notification:read',
        'notification:update'
    ]::TEXT[]) AS k
    WHERE k <> ALL ("permissions")
),
"updated_at" = CURRENT_TIMESTAMP
WHERE "key" = 'landlord';
