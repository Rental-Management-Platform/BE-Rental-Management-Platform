# Verify: báo cáo tin có nội dung không phù hợp · spec 0019 · updated 2026-11-30

_Steps derived from spec 0019 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Tình trạng: **cả hai mốc đã build và đã chạy thật trên database thử `rental_management_verify` (2026-11-30)**. Mốc 1 là báo cáo đi vào (`POST /listings/:id/reports`), admin xem danh sách và chi tiết, đóng bằng `resolve` hay `dismiss`, migration, module quyền `report`, bước xóa báo cáo trong `seed:demo --reset`. Mốc 2 là `GET /me/reports` (AC-4 và phần còn lại của AC-10), kết quả ở mục "Mốc 2" cuối file. DB dev `rental_management` chưa được áp migration: bạn cần `npm run migration:deploy`.

Cách chạy lại: bộ script ở thư mục ghi nhớ của dự án (`verify-scripts-0019/`, mô tả trong `project_listing_reports.md`). Mỗi lượt là một lần sạch: reset DB thử, migrate, seed, dựng dữ liệu, kiểm. Chế độ `lift` vá `dist` (không phải mã nguồn) nâng nhóm `reportWrite` lên 1000 để các ca cần nhiều lần gọi của một người không đụng giới hạn 10 mỗi giờ; chế độ thường giữ đúng 10.

## Mốc 1

### UI / manual (gọi API; token người tìm trọ, chủ trọ hay admin tùy bước)

- [x] Tenant gọi `POST /listings/:id/reports` với `{ reason: scam, note }` trên tin đang hiện → 201, đúng bảy trường, `status: open`, `listing { id, code, slug, title }`, `Cache-Control: private, no-store`; dòng DB có `reporter_id` là người trong token, `listing_id` là `:id` → AC-1
- [x] Năm lý do đều qua; một chủ trọ khác báo tin của chủ trọ khác cũng được → AC-1
- [x] `reason` `other` mà `note` thiếu, `null`, rỗng, toàn khoảng trắng → 400 `VALIDATION_FAILED` trường `note`, không ghi dòng nào → AC-1
- [x] `note` đúng 500 ký tự có xuống dòng ở giữa qua; 500 ký tự sau khi bỏ khoảng trắng hai đầu qua và lưu đã bỏ; 501 ký tự, rỗng, khoảng trắng, số, mảng, đối tượng, `true`, chứa `\u0000` → 400 trường `note` → AC-1
- [x] `reason` lạ, rỗng, viết hoa, số, `null`, thiếu, mảng → 400 trường `reason`; thêm `reporterId`, `listingId`, `status` hay `id` vào body → 400 đúng trường lạ → AC-1
- [x] Body có `reporterId` của người khác không đổi được người báo (dòng DB vẫn là người trong token) → AC-1
- [x] `:id` là `abc`, `slug-mã`, `code`, `123` → 400 `INVALID_ID`; id sai cộng body sai → vẫn `INVALID_ID` (interceptor chạy trước pipe) → AC-2
- [x] Admin gọi `POST` hợp lệ → 403 `PERMISSION_DENIED`, không ghi dòng; admin gửi id sai hay body sai → vẫn 400; admin báo tin không hiện → 403, không phải 404 → AC-2
- [x] Tin vượt hạn mức dùng thử, chủ trọ ẩn, admin ẩn, xóa mềm, chủ trọ hết dùng thử và hết gói, id không có → 404 `LISTING_NOT_FOUND`, không ghi dòng → AC-2
- [x] Chủ trọ bị khóa sau khi tin đã có báo cáo: báo tin đó 404, báo cáo cũ còn nguyên và còn `open` → AC-2, AC-9
- [x] Chủ trọ báo tin của chính mình → 409 `CANNOT_REPORT_OWN_LISTING`, không ghi dòng → AC-2
- [x] Khách và token rác → 401; gỡ `report:create` khỏi loại `tenant` trong DB rồi báo → 403 `PERMISSION_DENIED` ngay (`@FreshAuth` đọc lại DB), trả quyền thì báo được → AC-2
- [x] Tài khoản vừa bị khóa mà token còn hạn báo tin → 403 `ACCOUNT_LOCKED`, không ghi dòng → AC-2
- [x] Báo lại khi báo cáo trước còn `open` → 409 `LISTING_REPORT_ALREADY_OPEN`, không thêm dòng; người khác báo cùng tin vẫn được → AC-3
- [x] Sau khi admin đóng, cùng người báo lại chính tin đó → 201, DB có hai dòng `resolved` và `open`; báo lần nữa → 409 → AC-3
- [x] 20 yêu cầu cùng lúc của cùng một cặp (giới hạn đã nâng) → đúng một 201 và 19 lần 409, một dòng `open` → AC-3
- [x] Danh sách admin: `{ items, total, page, pageSize }`, `total` khớp DB, thứ tự `created_at` giảm dần rồi `id` giảm dần, mỗi phần tử đúng 10 khóa, `reporter` ba khóa, `listing` chín khóa, `landlord` hai khóa, không có `description`, không có mật khẩu, mã băm hay số điện thoại trong cả phản hồi → AC-5, AC-10
- [x] `openReportCount` của mọi phần tử bằng số báo cáo `open` của chính tin đó (đối chiếu truy vấn độc lập) → AC-5
- [x] Báo cáo của tin xóa mềm hiện với `isDeleted: true`; `moderationReason` đúng lý do ẩn gần nhất khi `hidden_by_admin` (thêm dòng log mới hơn thì đổi theo), còn lại `null` → AC-5
- [x] Khóa người báo: báo cáo vẫn hiện ở danh sách admin và `openReportCount` không đổi → AC-9
- [x] Bộ lọc `status`, `reason`, `listingId`, `reporterId` và tổ hợp bốn bộ lọc, mỗi tập khớp truy vấn độc lập; phân trang ghép đúng, trang rất xa trả rỗng nhưng giữ `total` → AC-5
- [x] `status=closed`, `reason=spam`, `listingId=abc`, `reporterId=123`, `pageSize=51`, `pageSize=0`, `page=0`, `sort=asc`, `authorId` → 400 `VALIDATION_FAILED` → AC-5
- [x] Chi tiết: phần tử của danh sách cộng `listing.description` đúng với DB; id sai → 400 `INVALID_ID`; id không có → 404 `LISTING_REPORT_NOT_FOUND` → AC-6
- [x] Tenant, hai chủ trọ gọi bốn route admin → 403 `PERMISSION_DENIED`; khách → 401 → AC-5, AC-6, AC-7, AC-8, AC-10
- [x] `resolve` với lý do có khoảng trắng hai đầu → 200 phần tử chi tiết, `status: resolved`, `resolution` đủ ba trường, đúng một dòng `moderation_logs` (`target_type = listing_report`, `action = resolve_listing_report`, lý do đã bỏ khoảng trắng, người thao tác là admin trong token), `resolvedAt` bằng `created_at` của dòng log, `updated_at` của báo cáo đổi, **dòng `listings` giữ nguyên mã băm**, `openReportCount` giảm một; `GET` lại vẫn thấy → AC-7, AC-9
- [x] `dismiss` bởi admin thứ hai → 200, `status: dismissed`, log `dismiss_listing_report` của admin đó → AC-7
- [x] Đóng lại báo cáo đã đóng (bốn tổ hợp resolve và dismiss) → 409 `LISTING_REPORT_STATE_INVALID`, dòng báo cáo không đổi, vẫn đúng một dòng log → AC-8
- [x] Id không có → 404; id sai → 400 `INVALID_ID`, kể cả khi body cũng sai (id sai chạy trước) → AC-8
- [x] `reason` của admin thiếu, rỗng, khoảng trắng, 501 ký tự, số, `null` → 400 trường `reason`, báo cáo vẫn `open`, không log; đúng 500 ký tự qua → AC-8
- [x] Admin vừa bị khóa mà token còn hạn → 403 `ACCOUNT_LOCKED` ở cả `resolve` và `dismiss`, báo cáo không đổi, không log → AC-8
- [x] Hai admin đóng cùng một báo cáo cùng lúc, một `resolve` một `dismiss`, 15 lần → mỗi lần đúng một 200 và một 409, đúng một dòng log, `status` cuối và hành động và người trong log khớp lời gọi thắng → AC-8
- [x] Hai admin cùng `resolve` cùng lúc, 10 lần → mỗi lần `[200, 409]`, một dòng log → AC-8
- [x] Admin ẩn tin bằng `POST /moderation/listings/:id/hide`: dòng báo cáo không đổi một byte, báo cáo vẫn `open`, `listing.status` thành `hidden_by_admin` kèm `moderationReason`; rồi `resolve` không đổi dòng tin; gỡ ẩn bình thường → AC-9
- [x] Phản hồi của người báo không có `email`, `phone`, `resolution`, `reporter`, tên hay id của người báo, `resolvedBy` → AC-10
- [x] Sau migration `tenant` và `landlord` giữ `report:create`, `report:read`, không có `report:moderate` hay `report:manage`, `admin` rỗng (đọc `account_types`) → AC-11
- [x] `GET /permissions` thêm đúng module `report` (`read`, `create`, `moderate`, `ownerScoped: true`, `adminActions: [moderate]`), 17 module, các module cũ còn nguyên → AC-11, AC-15
- [x] `PATCH /account-types/landlord` và `tenant` cấp `report:moderate` hay `report:manage` → 400 `PERMISSION_ADMIN_ONLY`, DB không đổi; admin tắt rồi bật lại `report:read` được → AC-11
- [x] 10 yêu cầu cùng lúc cùng cặp ở đúng hạn mức (giới hạn thật) → một 201, chín 409; lần thứ 11 → 429 `RATE_LIMITED` kèm `Retry-After`; người khác vẫn báo được; route khác của người bị chặn (`GET` chi tiết tin) vẫn 200 → AC-12
- [x] `INSERT` thẳng: `reason` lạ, `status` lạ, `note` rỗng, `note` 501 ký tự, `other` không `note`, `listing_id` không tồn tại, `reporter_id` không tồn tại, hai dòng `open` cùng cặp → DB từ chối cả tám với đúng tên ràng buộc; `note` đúng 500 ký tự qua → AC-13
- [x] Hai dòng đã đóng cùng cặp, một dòng đã đóng cộng một dòng `open` → được; thêm dòng `open` thứ hai → 23505 `listing_reports_listing_id_reporter_id_open_unique` → AC-13
- [x] `seed:demo` rồi dựng năm báo cáo: người thật về hai tin demo (một đã đóng kèm log), tài khoản demo về tin thật, hai báo cáo không liên quan (một đã đóng kèm log); `seed:demo -- --reset` hai lần liên tiếp → cả hai lần không lỗi, ba báo cáo dính demo và log của chúng biến mất, hai báo cáo không liên quan và log của nó còn nguyên, không dòng mồ côi, tin demo dựng lại → AC-14
- [x] Tin công khai (`GET /listings/:slugCode`), danh sách tin, `GET /moderation/listings` còn 200 và không có chữ `report` trong phản hồi; `git status` không có file nào của `src/listings`, `src/listing-reviews`, `src/reviews`, `src/landlords`, `src/favorites`, `src/chat`, `src/statistics` → AC-15 (mức mã nguồn và smoke, xem ghi chú bên dưới)
- [ ] Chạy lại Newman và các script kiểm của 0002, 0014, 0015 → AC-15. **Chưa làm được**: bộ Postman đã bỏ từ 2026-11-16 và các script kiểm cũ không còn; thay bằng hai bước ngay trên và 2951 test đơn vị (gồm test của các module cũ) đều qua.

### Từng dòng của bảng Value sourcing (mỗi giá trị đúng nguồn, ở ranh sai thì lộ ra)

- [x] Người gọi và loại tài khoản từ token: người báo trong DB là người trong token dù body gửi `reporterId` khác; admin bị chặn theo `accountType` → AC-1, AC-2
- [x] Tin (`listing_id`) từ `:id` rồi qua `isPubliclyVisible`: bảy lý do tin biến mất đều 404 → AC-2
- [x] Đồng hồ và hạn mức dùng thử từ `new Date()` của controller và `trial_listing_limit`: tin vượt hạn mức 404, chủ trọ hết dùng thử 404; hạn mức đọc từ `SettingsService` và truyền xuống kiểm bằng test đơn vị (chưa đổi giá trị tham số trên DB thật, giữ mặc định 2) → AC-2
- [x] Chủ trọ của tin từ `findLandlordIdOf`: chủ trọ báo tin của mình 409; tin biến mất giữa hai câu thành 404 (test đơn vị) → AC-2
- [x] `reason` và `note` từ body qua DTO: toàn bộ bước biên ở trên → AC-1
- [x] `id`, `created_at`, `updated_at`, `status` ban đầu do DB sinh: báo cáo mới có `createdAt` bằng `updatedAt` và `status: open`, id do `uuidv7()` → AC-1
- [x] `listing { id, code, slug, title }` từ `listings` và `toSlug(title)`: slug đúng `tin-v1`; với tiêu đề có `²` thì slug bỏ ký tự đó (khác ví dụ minh họa trong spec) → AC-1
- [x] Thứ tự, `total`, `page`, `pageSize` của danh sách admin: đối chiếu truy vấn độc lập → AC-5
- [x] `reporter { id, name, email }` từ `users`: đúng email của người báo; tên rỗng thành `null` (test đơn vị) → AC-5
- [x] `listing.status`, `updatedAt`, `isDeleted`, `landlord`, `description` từ `listings`, nhà trọ: khớp DB, tin xóa mềm `isDeleted: true` → AC-5, AC-6
- [x] `moderationReason` từ `moderation_logs` mới nhất `hide_listing`: đổi theo dòng log mới hơn → AC-5
- [x] `openReportCount` từ đếm `listing_reports` `open` của cùng tin: khớp truy vấn độc lập, không đổi khi khóa người báo → AC-5, AC-9
- [x] `resolution` từ `moderation_logs` loại đích `listing_report`: `resolvedAt` bằng `created_at` của dòng log, `resolvedBy` đúng admin → AC-5, AC-7
- [x] Bộ lọc admin từ query qua `@IsIn` và `@IsUUID`: lọc đúng và sai bị 400 → AC-5
- [x] Người thao tác, ghi chú, đồng hồ của `resolve` và `dismiss`: log có đúng `actor_id` (hai admin khác nhau), `reason` đã bỏ khoảng trắng, `updated_at` đổi → AC-7
- [x] `GET /me/reports`: tập báo cáo theo `reporter_id` của token (người khác và chủ trọ của tin không đọc được báo cáo không phải của mình), bộ lọc `status` và `listingId` từ query qua `@IsIn` và `@IsUUID`, mỗi tập khớp truy vấn độc lập; `reporterId` trong query bị 400 → mốc 2, AC-4, AC-10

### Commands

- [x] `npx tsc --noEmit` → không lỗi (kể cả file test)
- [x] `npx eslint "src/**/*.ts" "test/**/*.ts"` (không `--fix`) → sạch
- [x] `npm test` → 120 suite, 2951 test đều qua sau mốc 1 (module mới thêm khoảng 196 test; `migration-defaults.spec.ts` ghép thêm migration này và chấp nhận module `report` được đưa lại sau migration dọn); **2994 test đều qua sau mốc 2** (thêm 43: DTO của `GET /me/reports`, đọc của Repository, ánh xạ phần tử người báo, `listMine` của Service, khai báo route)
- [x] `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script` trên DB thử đã áp mọi migration → `-- This is an empty migration.` (chỉ mục một phần viết tay không làm hiện lệch)
- [x] Hỏi schema thật bằng `schema-live.js` → tám cột đúng kiểu và mặc định, bốn CHECK, hai khóa ngoại `ON DELETE RESTRICT`, chỉ mục duy nhất một phần `WHERE (status = 'open')`, hai chỉ mục sắp giảm dần, quyền mặc định của hai loại
- [ ] `npm run migration:deploy` trên DB dev `rental_management` → **bạn chạy** (tôi chưa chạm DB dev)

## Số đo (một lần, không chỉnh: đây là bản demo)

Kịch bản của spec: 5 nghìn báo cáo trong bảng (3.500 `open`, 1.000 `resolved`, 500 `dismissed`), 13 tin, 1.500 dòng nhật ký đóng, một trang 20 dòng. Đo bằng `EXPLAIN (ANALYZE, BUFFERS)` trên database thử cùng PostgreSQL 18 của dự án:

| Truy vấn | Thời gian thực thi | Ghi chú |
|---|---|---|
| Trang đầu, không lọc, 20 dòng | 0,61 ms | quét tuần tự rồi sắp top N (5 nghìn dòng chưa đáng dùng chỉ mục) |
| Trang đầu, `status = open` | 0,08 ms | quét chỉ mục `listing_reports_status_created_at_idx` |
| Trang sâu (offset 4000) | 1,05 ms | |
| Đếm tổng (không lọc / `open`) | 0,33 ms / 0,41 ms | quét tuần tự |
| Lọc `listingId` (không có chỉ mục riêng) | 0,25 ms | quét tuần tự rồi sắp |
| `openReportCount` (nhóm theo `listing_id`, chỉ `open`) | 0,83 ms | quét tuần tự vì phần lớn dòng khớp |
| Kết quả đóng gần nhất của 20 báo cáo (`moderation_logs`) | 0,08 ms | |

Cả route qua HTTP (gồm ba lần đọc thêm), trung vị 14 lần: trang đầu 15,4 ms; lọc `status=open` 15,6 ms; lọc `listingId` 14,8 ms; trang 200 (offset 3980) 16,2 ms. Không có truy vấn nào đáng kể ở 5 nghìn dòng, nên không chỉnh gì (không thêm chỉ mục cho `listingId`). Số liệu ở quy mô lớn hơn chưa đo.

## Điều khiển âm (mỗi điều khiển vá một chỗ của `dist` để đổi hành vi thật, bộ kiểm phải đỏ)

- [x] Bỏ kiểm tin hiện công khai → đỏ: bảy lý do tin biến mất, ca chủ trọ bị khóa
- [x] Bỏ kiểm chủ trọ của tin → đỏ: ca tự báo tin của mình
- [x] Bỏ kiểm admin → đỏ: ca admin 403
- [x] Câu đóng bỏ điều kiện `status = 'open'` → đỏ: đóng lại, hai admin đua (cả khác loại và cùng loại)
- [x] Ghi log kể cả khi câu đóng không đổi dòng nào → đỏ: đóng lại, hai admin đua (cả hai ca)
- [x] `openReportCount` đếm cả dòng đã đóng → đỏ: ca `resolve` (số đếm phải giảm một)
- [x] `resolution` lấy từ log của loại đích khác → đỏ: `resolve` và `dismiss`
- [x] Log đóng ghi sai hành động (`dismiss` thành `resolve`) → đỏ: ca `dismiss`
- [x] Bỏ `ON CONFLICT ... DO NOTHING` (chỉ mục duy nhất vẫn chặn nhưng ra lỗi 500 thay vì 409) → đỏ: báo lại, 20 cùng lúc, báo lại sau khi đóng, ca khóa người báo
- [x] Bỏ `ON CONFLICT` và bỏ luôn chỉ mục duy nhất một phần ở DB → đỏ: các ca trên cộng cả hai ca ràng buộc DB (hai dòng `open` cùng cặp lọt vào)
- [x] Danh sách admin thêm điều kiện tin chưa xóa mềm → đỏ: ca danh sách, ca tin xóa mềm, ca bộ lọc
- [x] Bỏ bước xóa `listing_reports` trong `deleteDemoData` → đỏ: `seed:demo --reset` hỏng ở `tx.listing.deleteMany()` vì khóa ngoại `RESTRICT`

## Acceptance-criteria coverage

- AC-1 … các bước POST, biên `note` và `reason`, người báo từ token, bảng Value sourcing · AC-2 … thứ tự kiểm lỗi, bảy lý do tin biến mất, admin, tự báo, 401, thiếu quyền, `ACCOUNT_LOCKED` · AC-3 … trùng, báo lại sau khi đóng, 20 cùng lúc (giới hạn đã nâng) và 10 cùng lúc ở giới hạn thật · AC-4 … mốc 2: `GET /me/reports` (hình dạng, thứ tự, phân trang, hai bộ lọc, tin ẩn hay xóa mềm vẫn hiện, admin 403, `Cache-Control`) · AC-5 … danh sách admin, bộ lọc, `openReportCount`, tin xóa mềm, `moderationReason` · AC-6 … chi tiết · AC-7 … `resolve`, `dismiss`, một dòng log, tin không đổi · AC-8 … đóng lại, 404, 400, `ACCOUNT_LOCKED`, hai admin đua · AC-9 … ẩn tin và đóng báo cáo độc lập, người báo và chủ trọ bị khóa · AC-10 … phản hồi của người báo và của admin, người báo A không thấy báo cáo của B, chủ trọ của tin không thấy báo cáo về tin của mình · AC-11 … quyền mặc định, `GET /permissions`, `PERMISSION_ADMIN_ONLY` · AC-12 … 10 mỗi giờ, 429 kèm `Retry-After`, đếm theo người và theo route; 300 mỗi phút của `GET /me/reports` · AC-13 … tám lần từ chối và hai tổ hợp được phép ở DB · AC-14 … `seed:demo --reset` hai lần · AC-15 … smoke và test đơn vị (chưa chạy lại Newman vì không còn).

## Ghi chú cho người review

- **AC-3 và AC-12 không cùng quan sát được trên một route thật**: 20 yêu cầu cùng lúc của một người đụng giới hạn 10 mỗi giờ (mười lần đầu qua, mười lần sau 429). Tôi kiểm 20 cùng lúc với giới hạn đã nâng (vá `dist`) và kiểm đúng giới hạn bằng 10 cùng lúc cộng lần thứ 11. Spec không cần sửa, nhưng câu "20 yêu cầu cùng lúc ra một 201 và 19 lần 409" chỉ đúng khi giới hạn tần suất không can thiệp.
- Ví dụ JSON của spec ghi `slug` là `phong-20m2-gan-dh-bach-khoa`; `toSlug` thật bỏ ký tự `²` nên ra `phong-20m-gan-dh-bach-khoa`. Mã và tài liệu FE dùng đúng đầu ra thật.
- Mọi lần gọi tới `POST` đều tính vào giới hạn 10 mỗi giờ, kể cả lần bị 400 hay 409 (đã ghi ở tài liệu FE).
- Bốn route admin không có `@RateLimited` (đúng AC-12); test duyệt route chỉ kiểm kiểu truy cập.
- Token cấp trước migration (chưa có khóa `report:*`) bị 403 cho tới lần refresh: đây là điều spec nêu và là hệ quả của guard quyền đọc từ token; tôi **chưa thử riêng** trường hợp token cũ trên server (mọi token trong bộ kiểm đều cấp sau migration).

## Mốc 2 (đã build và chạy thật trên database thử, 2026-11-30)

Dữ liệu dựng bằng chính API thật: `m1` báo bốn tin (một tin sau đó bị admin ẩn bằng `POST /moderation/listings/:id/hide`, một tin bị xóa mềm), `m2` báo một tin chung với `m1`, chủ trọ `ml1` báo tin của chủ trọ `ml2`; admin đóng hai báo cáo của `m1` (một `resolve`, một `dismiss`, ghi chú nội bộ riêng cho từng cái) rồi `m1` báo lại một tin sau khi đã đóng. Kết quả: `check.js` chế độ `lift` **57 trên 57** (43 ca của mốc 1 cộng 14 ca mới), chế độ thường phần `rate` **3 trên 3**.

- [x] `GET /me/reports` trả `{ items, total, page, pageSize }` chỉ báo cáo của người gọi, mới nhất trước (đối chiếu `created_at` giảm dần rồi `id` giảm dần trong DB), mỗi phần tử đúng bảy trường, `listing` đúng bốn trường, từng giá trị khớp dòng DB; `Cache-Control: private, no-store` → AC-4, AC-10
- [x] Phần tử của báo cáo còn `open` giống hệt kết quả `POST` đã nhận lúc gửi → AC-4
- [x] Báo cáo đã đóng: `status` mới, `updatedAt` bằng `updated_at` của DB và sau `createdAt`; cả phản hồi không chứa ghi chú nội bộ của admin, tên hay id của admin, `resolution`, `resolvedBy`, email, số điện thoại, id của người báo hay chủ trọ → AC-4, AC-10
- [x] Tin bị admin ẩn và tin xóa mềm (cả hai đều 404 ở chi tiết công khai) vẫn hiện đủ `id`, `code`, `slug`, `title`; trạng thái báo cáo không đổi theo tin → AC-4
- [x] Phân trang: `pageSize` 2 qua ba trang (2, 2, 1 dòng) ghép lại đúng danh sách đầy đủ; trang vượt cuối rỗng giữ `total`; `pageSize` 50 và `page` 1.000.000 không lỗi → AC-4
- [x] Lọc `status` (ba giá trị), `listingId`, tổ hợp hai bộ lọc, tin chưa từng báo, UUID không tồn tại: mỗi tập khớp truy vấn độc lập; `?listingId=...&status=open` ra đúng một dòng cho tin đã báo; báo lại sau khi đóng ra hai dòng `open` rồi `resolved` → AC-4
- [x] 14 giá trị sai: `status` lạ, viết hoa, rỗng; `listingId` không phải UUID, là `slug-mã`, rỗng; `pageSize` 51 và 0; `page` 0, `abc`, 1.000.001; `reporterId`, `reason`, `sort` → 400 `VALIDATION_FAILED` kèm đúng trường → AC-4, AC-10
- [x] Người báo B không thấy báo cáo của A (kể cả cùng tin), `?reporterId=` bị 400 chứ không đổi được người báo → AC-10
- [x] Chủ trọ của tin (`ml1` sở hữu M1 và M2 có hai báo cáo trong DB) chỉ thấy báo cáo do chính mình gửi; `?listingId=` là tin của mình ra `total` 0; chủ trọ `ml2` (ba báo cáo về tin của mình) thấy 0; `GET /me/listings` và chi tiết tin gửi cho chủ trọ không có chữ `report` → AC-10
- [x] Admin → 403 `PERMISSION_DENIED` dù giữ quyền; admin gửi `status` hay `listingId` sai vẫn 400; khách và token rác → 401 → AC-4
- [x] Gỡ `report:read` khỏi loại `tenant`, đăng nhập lại (token mới) → 403 `PERMISSION_DENIED`; trả quyền và đăng nhập lại → 200 → AC-11
- [x] Sau nhiều lần đọc, mã băm của toàn bảng `listing_reports` và số dòng `moderation_logs` không đổi (GET không ghi gì) → AC-4
- [x] Chạy lại AC-3, AC-5, AC-7 với báo cáo vừa đóng: admin lọc `reporterId` và `listingId` thấy báo cáo mới `open` (`resolution: null`, `openReportCount` 1) trước báo cáo cũ `resolved` (đủ ba trường `resolution`, đúng admin); báo lại khi còn `open` → 409 và không thêm dòng; đóng báo cáo không ẩn tin (chi tiết công khai vẫn 200). AC-1 chạy lại ở ca đầu của bộ `check.js` (bảy trường). Các ca còn lại của AC-1 đến AC-9 chạy lại nguyên trong cùng lượt 57 ca → AC-1, AC-3, AC-5, AC-7, AC-15
- [x] 300 lần `GET /me/reports` trong một phút (giới hạn thật, sáu đợt 50 cùng lúc) đều 200; lần 301 → 429 `RATE_LIMITED` kèm `Retry-After`; `GET /me/favorites` của cùng người vẫn 200 (mỗi route đếm riêng) → AC-12
- [x] Hai điều khiển âm của spec cộng sáu điều khiển khác (xem dưới) đều đỏ đúng ca

### Điều khiển âm của mốc 2 (mỗi điều khiển vá `dist`, bộ kiểm phải đỏ)

- [x] Bỏ lọc `reporter_id` ở `findMyPage` → đỏ: danh sách của `m1`, phân trang, lọc, người này không thấy người kia, chủ trọ của tin
- [x] Thêm luật hiển thị công khai (`listing: { deletedAt: null, status: 'visible' }`) → đỏ: tin ẩn hay xóa mềm biến mất khỏi danh sách (`total`, ca tin ẩn, ca phần tử đã đóng)
- [x] Đảo thứ tự sang cũ nhất trước → đỏ: ca thứ tự, ca lọc, ca báo lại sau khi đóng
- [x] Service bỏ rơi bộ lọc `status` → đỏ: ca lọc
- [x] Service bỏ rơi bộ lọc `listingId` → đỏ: ca lọc, ca người này không thấy người kia, ca chủ trọ của tin, ca báo lại sau khi đóng
- [x] `skip` luôn bằng 0 → đỏ: ca phân trang
- [x] Phần tử của người báo lộ thêm trường `resolution` → đỏ: ca bảy trường, ca không lộ trường của admin, và cả ca `POST` (cùng một hàm dựng)
- [x] Bỏ chặn admin ở riêng `GET /me/reports` → đỏ: ca admin 403
- [x] Điều khiển cũ "bỏ kiểm admin" (đổi `if (user.accountType === 'admin')` thành `if (false)`) giờ đỏ ở cả hai ca: `POST` và `GET /me/reports`

Ghi chú: bộ kiểm cũng chạy các ca của mốc 1 trong cùng lượt và tất cả vẫn qua, nên mốc 2 không làm hỏng điều gì của mốc 1. `EXPLAIN` của `GET /me/reports` không nằm trong spec (chỉ có `GET /moderation/listing-reports`) nên chưa đo. Chỉ mục `listing_reports_reporter_id_created_at_idx` được tạo ở mốc 1 đúng cho truy vấn này (`reporter_id`, rồi `created_at` và `id` giảm dần), nhưng tôi **chưa kiểm bằng `EXPLAIN`** là kế hoạch thật dùng nó; mỗi người bị giới hạn 10 báo cáo mỗi giờ nên số dòng của một người nhỏ.
