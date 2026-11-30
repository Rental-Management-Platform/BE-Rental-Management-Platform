-- Báo cáo tin có nội dung không phù hợp (spec 0019, AC-11, AC-13).
-- Phần CreateTable, CreateIndex, AddForeignKey do Prisma sinh. Ba phần "Viết tay" là bốn CHECK, chỉ mục duy nhất một
-- phần (Prisma không diễn đạt được và bỏ qua khi so lệch) và phần dữ liệu thêm khóa quyền mặc định cho hai loại tài khoản.

-- CreateTable
CREATE TABLE "listing_reports" (
    "id" UUID NOT NULL DEFAULT uuidv7(),
    "listing_id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "note" TEXT,
    "status" TEXT NOT NULL DEFAULT 'open',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "listing_reports_status_created_at_idx" ON "listing_reports"("status", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "listing_reports_reporter_id_created_at_idx" ON "listing_reports"("reporter_id", "created_at" DESC, "id" DESC);

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_listing_id_fk" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_reporter_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ===== Viết tay: CHECK của báo cáo =====

-- Năm lý do chọn sẵn. Hằng `LISTING_REPORT_REASONS` trong code phải khớp danh sách này.
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_reason_check" CHECK ("reason" IN ('false_info', 'scam', 'unavailable', 'inappropriate', 'other'));

-- Ghi chú có thể vắng (NULL), còn đã có thì 1 đến 500 ký tự. `MaxLength` của DTO đếm ký tự Unicode (một emoji là một ký tự), đúng như `char_length`, nên giới hạn này không bao giờ bị vi phạm từ API.
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_note_check" CHECK ("note" IS NULL OR char_length("note") BETWEEN 1 AND 500);

-- Lý do `other` thì bắt buộc có ghi chú.
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_other_note_check" CHECK ("reason" <> 'other' OR "note" IS NOT NULL);

-- Ba trạng thái. `resolved` và `dismissed` là cuối. Người xử lý, ghi chú và thời điểm nằm ở `moderation_logs` (loại đích `listing_report`).
ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_status_check" CHECK ("status" IN ('open', 'resolved', 'dismissed'));

-- ===== Viết tay: chỉ mục duy nhất một phần =====

-- Mỗi người chỉ có một báo cáo `open` cho mỗi tin, kể cả khi gửi đồng thời. Báo cáo đã đóng không nằm trong chỉ mục nên báo lại được.
-- `INSERT ... ON CONFLICT (listing_id, reporter_id) WHERE status = 'open' DO NOTHING` dùng đúng chỉ mục này, và `openReportCount` cũng dùng nó vì `listing_id` đứng đầu.
CREATE UNIQUE INDEX "listing_reports_listing_id_reporter_id_open_unique" ON "listing_reports"("listing_id", "reporter_id") WHERE "status" = 'open';

-- ===== Viết tay: khóa quyền mặc định của báo cáo =====

-- Tenant và landlord cùng nhận `report:create` và `report:read`, mỗi loại một câu. `report:moderate` chỉ admin giữ, không có ở đây.
-- Chỉ thêm khóa còn thiếu nên chạy lại không thêm trùng và không ghi đè chỉnh sửa quyền của admin. Test `migration-defaults.spec.ts`
-- đọc các mảng ARRAY bên dưới, nên giữ nguyên dạng viết: mỗi khóa một dòng, tên loại tài khoản ở `WHERE "key"`. Phải chạy sau
-- migration dọn (`mvp_permission_cleanup`), nếu không hai khóa mới bị dọn nhầm.
UPDATE "account_types"
SET "permissions" = "permissions" || ARRAY(
    SELECT k
    FROM unnest(ARRAY[
        'report:create',
        'report:read'
    ]::TEXT[]) AS k
    WHERE k <> ALL ("permissions")
),
"updated_at" = CURRENT_TIMESTAMP
WHERE "key" = 'tenant';

UPDATE "account_types"
SET "permissions" = "permissions" || ARRAY(
    SELECT k
    FROM unnest(ARRAY[
        'report:create',
        'report:read'
    ]::TEXT[]) AS k
    WHERE k <> ALL ("permissions")
),
"updated_at" = CURRENT_TIMESTAMP
WHERE "key" = 'landlord';
