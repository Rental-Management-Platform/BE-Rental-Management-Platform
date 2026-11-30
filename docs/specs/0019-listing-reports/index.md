# 0019. Báo cáo tin đăng có nội dung không phù hợp

**Date**: 2026-11-30
**Status**: In Progress

## Summary

Người dùng đã đăng nhập (người tìm trọ hoặc chủ trọ) báo cáo một tin đang hiện công khai bằng một lý do chọn sẵn và ghi chú tùy chọn. Admin xem danh sách báo cáo, mở từng báo cáo cùng tin bị báo, rồi ghi nhận kết quả là đã xử lý hay bác bỏ kèm lý do. Báo cáo chỉ để ghi nhận, không tự ẩn tin: admin ẩn tin bằng route có sẵn của spec 0002 (route là một đường API). Người báo xem lại được báo cáo của mình và trạng thái của nó, nhưng không thấy ghi chú của admin. Spec thêm một bảng `listing_reports`, sáu route và một module quyền `report`; mọi con số tính lúc đọc, không có việc chạy nền.

## Requirements

**User stories**:
- Là người tìm trọ hay chủ trọ đã đăng nhập, tôi muốn báo cáo một tin lừa đảo, sai sự thật, đã cho thuê hay không phù hợp, để admin xử lý.
- Là người đã báo cáo, tôi muốn xem báo cáo của mình đã được xử lý hay bị bác bỏ.
- Là người báo cáo, tôi muốn chủ trọ của tin không biết tôi là ai.
- Là admin, tôi muốn xem các báo cáo, biết tin nào đang bị nhiều người báo, mở từng báo cáo cùng tin bị báo và ghi nhận kết quả xử lý kèm lý do.

**Acceptance criteria** (hợp đồng build, mỗi điều kiểm được riêng):
- **AC-1**: `POST /listings/:id/reports` (`:id` là UUID của tin, lấy từ trường `id` của chi tiết công khai) với body `{ reason, note? }`: người có quyền `report:create` (mặc định `tenant` và `landlord`) báo một tin đang hiện công khai nhận 201 báo cáo của mình (hình dạng ở "Hình dạng trả về"), `status` là `open`. `reason` là một trong năm giá trị `false_info`, `scam`, `unavailable`, `inappropriate`, `other`. `note` bỏ trống hoặc `null` là không có ghi chú; nếu là chuỗi thì bỏ khoảng trắng hai đầu, dài 1 đến 500 ký tự sau khi bỏ, không chứa `\u0000` (cùng cách đếm và luật của `body` chat, spec 0013 AC-4); chuỗi rỗng hay toàn khoảng trắng bị từ chối. `reason` là `other` thì `note` bắt buộc có. Sai bị 400 `VALIDATION_FAILED` kèm tên trường, không ghi dòng nào. Người báo luôn là người trong token và tin luôn là `:id`, không nhận từ body.
- **AC-2**: Báo thất bại thì không ghi dòng nào. Thứ tự kiểm: id sai định dạng 400 `INVALID_ID` và body sai 400 `VALIDATION_FAILED` (pipe, chạy trước); tài khoản admin 403 `PERMISSION_DENIED`; tin không hiện công khai (không có, đã xóa mềm, bị chủ trọ hay admin ẩn, chủ trọ bị khóa, hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức) 404 `LISTING_NOT_FOUND` như chi tiết tin; người báo chính là chủ trọ của tin 409 `CANNOT_REPORT_OWN_LISTING`. Người không có `report:create` bị 403 `PERMISSION_DENIED`, khách 401, tài khoản vừa bị khóa mà token còn hạn 403 `ACCOUNT_LOCKED`.
- **AC-3**: Mỗi người có tối đa một báo cáo `open` cho mỗi tin. Báo lại khi báo cáo trước còn `open` thì 409 `LISTING_REPORT_ALREADY_OPEN`, không thêm dòng; 20 yêu cầu cùng lúc của cùng một cặp (người, tin) ra đúng một 201 và 19 lần 409. Khi báo cáo đã đóng (`resolved` hay `dismissed`) thì người đó báo lại được chính tin đó, ra một dòng mới. Báo cáo của người khác về cùng tin không ảnh hưởng.
- **AC-4**: `GET /me/reports` (quyền `report:read`; query `page`, `pageSize`, `status?`, `listingId?`, tham số khác hay giá trị lọc sai bị 400) trả `{ items, total, page, pageSize }`, chỉ gồm báo cáo do chính người gọi gửi, mới nhất trước (`created_at` giảm dần, rồi `id` giảm dần). Mỗi phần tử có `id`, `reason`, `note` (`null` nếu không có), `status`, `listing { id, code, slug, title }`, `createdAt`, `updatedAt`; báo cáo đã đóng thì `updatedAt` là lúc admin đóng. Phần tử hiện cả khi tin đã ẩn hay đã xóa mềm. Không có ghi chú của admin, tên admin hay thông tin chủ trọ. Admin bị 403 `PERMISSION_DENIED`. Phản hồi có `Cache-Control: private, no-store`.
- **AC-5**: `GET /moderation/listing-reports` (quyền `report:moderate`, chỉ admin) nhận `page`, `pageSize`, `status?`, `reason?`, `listingId?`, `reporterId?` (tham số khác hay giá trị sai bị 400), trả `{ items, total, page, pageSize }`, mới nhất trước. Mỗi phần tử có `id`, `reason`, `note`, `status`, `createdAt`, `updatedAt`, `reporter { id, name, email }`, `listing { id, code, slug, title, status, isDeleted, moderationReason, updatedAt, landlord { id, name } }`, `openReportCount` (số báo cáo `open` của chính tin đó, của mọi người báo, tính cả dòng này nếu nó còn `open`) và `resolution` (`null` khi `open`; ngược lại `{ reason, resolvedBy { id, name }, resolvedAt }`). Tin đã xóa mềm vẫn hiện với `isDeleted: true`. `moderationReason` là lý do ẩn gần nhất khi `listing.status` là `hidden_by_admin`, ngược lại `null`. Không có mật khẩu, mã băm hay số điện thoại. Người không phải admin 403 `PERMISSION_DENIED`.
- **AC-6**: `GET /moderation/listing-reports/:id` trả đúng phần tử của AC-5 và thêm `listing.description`. Id sai định dạng 400 `INVALID_ID`; không có báo cáo 404 `LISTING_REPORT_NOT_FOUND`; người không phải admin 403.
- **AC-7**: `POST /moderation/listing-reports/:id/resolve` và `POST /moderation/listing-reports/:id/dismiss` với body `{ reason }` (ghi chú của admin, bắt buộc, 1 đến 500 ký tự sau khi bỏ khoảng trắng hai đầu, đúng `ModerationReasonDto` có sẵn): báo cáo `open` chuyển sang `resolved` (đã xử lý) hay `dismissed` (bác bỏ), `updated_at` đổi, và có đúng một dòng `moderation_logs` (loại đích `listing_report`, hành động `resolve_listing_report` hay `dismiss_listing_report`, `reason`, người thao tác là admin trong token) ghi trong cùng giao dịch. Trả 200 phần tử như AC-6. Đóng báo cáo không đổi tin: tin hiện hay ẩn y như trước. Gọi lại `GET` vẫn thấy `status` mới và `resolution`.
- **AC-8**: Đóng thất bại thì không đổi dòng nào và không ghi log. Báo cáo không còn `open` (đã đóng) 409 `LISTING_REPORT_STATE_INVALID`; hai admin đóng cùng một báo cáo cùng lúc (một `resolve`, một `dismiss`, hoặc cùng loại) ra đúng một 200, một 409, đúng một dòng log và `status` cuối khớp với lời gọi thắng; không có báo cáo 404 `LISTING_REPORT_NOT_FOUND`; id sai 400 `INVALID_ID`; `reason` thiếu, rỗng, toàn khoảng trắng hay quá 500 ký tự 400 `VALIDATION_FAILED`; người không phải admin 403; admin vừa bị khóa mà token còn hạn 403 `ACCOUNT_LOCKED` ngay.
- **AC-9**: Báo cáo là dữ liệu bền. Tin bị ẩn, xóa mềm hay chủ trọ bị khóa, và người báo bị khóa, đều không làm mất hay đổi trạng thái báo cáo; báo cáo của người báo bị khóa vẫn hiện ở danh sách admin và vẫn được tính vào `openReportCount`. Admin ẩn tin bằng `POST /moderation/listings/:id/hide` không tự đóng báo cáo nào, và đóng báo cáo không tự ẩn tin.
- **AC-10**: Chỉ admin và chính người báo thấy một báo cáo. Chủ trọ của tin, dù giữ `report:read`, chỉ thấy báo cáo do chính họ gửi ở `GET /me/reports`, không có route nào cho họ thấy báo cáo hay số báo cáo về tin của họ; người báo này không đọc được báo cáo của người báo khác; phản hồi gửi cho người không phải admin không có email, số điện thoại, tên hay id của người báo hay của admin, và `resolution` chỉ xuất hiện ở hai route đọc của admin.
- **AC-11**: Module quyền mới `report` có ba hành động `read`, `create`, `moderate`, trong đó `moderate` chỉ admin giữ. Sau migration, `tenant` và `landlord` giữ `report:create` và `report:read` (không `moderate`); admin chỉnh được hai khóa này cho hai loại bằng API quyền có sẵn, nhưng cấp `report:moderate` hay `report:manage` cho loại khác admin bị 400 `PERMISSION_ADMIN_ONLY`. Mọi route mới khai báo đúng một kiểu truy cập và có `@RateLimited` (test duyệt route bắt lỗi này).
- **AC-12**: Nhóm giới hạn mới `reportWrite` cho `POST /listings/:id/reports`: 10 lần mỗi giờ theo từng người dùng; lần thứ 11 trong giờ 429 `RATE_LIMITED` kèm `Retry-After`. `GET /me/reports` dùng nhóm `publicRead` có sẵn. Bốn route admin không có giới hạn thêm (chỉ admin gọi).
- **AC-13**: DB tự từ chối khi ghi thẳng vào `listing_reports`: `reason` lạ, `status` lạ, `note` rỗng hay dài 501 ký tự, `reason` là `other` mà không có `note`, `listing_id` hay `reporter_id` không tồn tại, và hai dòng `open` cùng cặp (`listing_id`, `reporter_id`). Hai dòng đã đóng cùng cặp, hoặc một dòng đã đóng cộng một dòng `open`, thì được phép.
- **AC-14**: `npm run seed:demo -- --reset` chạy không lỗi khi đã có báo cáo trỏ vào tin hay tài khoản demo, kể cả báo cáo của người thật về tin demo: các báo cáo đó và nhật ký `listing_report` của chúng bị xóa, báo cáo không liên quan đến demo còn nguyên. Chạy hai lần liên tiếp vẫn đúng.
- **AC-15**: Không đổi hợp đồng API nào đang chạy: chi tiết tin, danh sách tin, `GET /moderation/listings` cùng `hide` và `unhide`, hai danh sách đánh giá, hồ sơ chủ trọ giữ nguyên từng trường; `GET /permissions` chỉ thêm module `report`.

## Decision

**Chosen option**: Option 1: Một bảng `listing_reports`, mỗi báo cáo một dòng đi `open` rồi `resolved` hay `dismissed`, kết quả của admin ghi ở `moderation_logs`, báo cáo tách rời việc ẩn tin

Một báo cáo là một dòng `listing_reports` nối người báo với một tin đang hiện công khai, mang một lý do chọn sẵn và ghi chú tùy chọn. Mỗi người chỉ có một báo cáo `open` cho mỗi tin (chỉ mục duy nhất một phần của PostgreSQL chặn cả khi gửi đồng thời); sau khi admin đóng thì báo lại được. Admin đóng báo cáo bằng hai route `resolve` và `dismiss` kèm ghi chú bắt buộc; người xử lý, ghi chú và thời điểm nằm ở một dòng `moderation_logs`, đúng khuôn mọi hành động admin khác, nên bảng báo cáo chỉ giữ trạng thái. Báo cáo không tự ẩn tin và không tự đóng khi tin bị ẩn: admin ẩn bằng route có sẵn của spec 0002 rồi đóng báo cáo, mỗi bước một lần gọi. Người báo đọc lại báo cáo của mình qua `GET /me/reports` (trạng thái, không có ghi chú của admin). Không thêm thư viện, biến môi trường hay việc chạy nền; thêm một module quyền, một nhóm giới hạn tần suất và bốn mã lỗi.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.agents/skills/nestjs-best-practices/`) · `supabase-postgres-best-practices` (`supabase/agent-skills`, `.agents/skills/supabase-postgres-best-practices/`) · `prisma-client-api` (`prisma/skills`, `.agents/skills/prisma-client-api/`) · `prisma-cli` (`prisma/skills`, `.agents/skills/prisma-cli/`)

## Feature design

Quy ước chung theo 0001 đến 0018: Repository bọc Prisma, id `uuidv7()` do DB sinh, `timestamptz`, tên bảng và cột `snake_case` qua `@@map` và `@map`, ràng buộc đặt tên `<bảng>_<cột>_unique|idx|fk|check`, đọc và ghi thô bằng `$queryRaw` hay `$executeRaw` chỉ nằm trong file `*.repository.ts` (luật lint), giao dịch qua `TransactionRunner`.

**Data model** (một migration; mô hình đã được bạn xác nhận):

| Bảng | Khóa chính | Cột | Ràng buộc và chỉ mục |
|---|---|---|---|
| `listing_reports` | `id` (uuid, `uuidv7()`) | `listing_id` (uuid, bắt buộc, tin bị báo, FK `listings`, RESTRICT), `reporter_id` (uuid, bắt buộc, người báo, FK `users`, RESTRICT), `reason` (text, bắt buộc), `note` (text, có thể rỗng), `status` (text, mặc định `open`), `created_at` (timestamptz, mặc định `now()`), `updated_at` (timestamptz, mặc định `now()`) | CHECK `listing_reports_reason_check` (`false_info`, `scam`, `unavailable`, `inappropriate`, `other`); CHECK `listing_reports_note_check` (`note` là `NULL`, hoặc `char_length` từ 1 đến 500); CHECK `listing_reports_other_note_check` (`reason <> 'other'` hoặc `note IS NOT NULL`); CHECK `listing_reports_status_check` (`open`, `resolved`, `dismissed`); chỉ mục duy nhất một phần `listing_reports_listing_id_reporter_id_open_unique` trên (`listing_id`, `reporter_id`) `WHERE status = 'open'`; chỉ mục `listing_reports_status_created_at_idx` trên (`status`, `created_at` giảm dần, `id` giảm dần) cho danh sách admin; chỉ mục `listing_reports_reporter_id_created_at_idx` trên (`reporter_id`, `created_at` giảm dần, `id` giảm dần) cho `GET /me/reports`; FK `listing_reports_listing_id_fk`, `listing_reports_reporter_id_fk` |

Quan hệ: `listings` 1:N `listing_reports`, và `users` 1:N `listing_reports` (là người báo). Mọi FK RESTRICT vì tin và tài khoản chỉ xóa mềm, nên báo cáo đi theo tin và theo người. Không có cột chủ trọ: chủ trọ của tin lấy qua nhà trọ chứa tin. Khóa ngoại và CHECK không ép được "người báo không phải chủ trọ của tin" hay "người báo không phải admin"; Service lo (xem Security model). Ghi chú, người xử lý và thời điểm xử lý của admin nằm ở `moderation_logs` (loại đích `listing_report`, mã đích là `id` báo cáo, không có khóa ngoại như mọi loại đích khác), không có cột riêng. Chỉ mục duy nhất một phần là SQL viết tay ở migration (Prisma không diễn đạt được, cùng tiền lệ hai chỉ mục một phần của `listings`); `openReportCount` dùng lại chính chỉ mục này vì `listing_id` đứng đầu. Lọc `listingId` trên mọi trạng thái không có chỉ mục riêng (mức demo, xem Consequences). `schema.prisma` thêm model `ListingReport`, quan hệ `reports` trên `Listing` và quan hệ tên riêng `ListingReportReporter` trên `User`. Phần dữ liệu của migration thêm khóa quyền mặc định (xem Security model); `moderation_logs.target_type` và `action` là chuỗi tự do nên không đổi bảng.

**State transitions** (báo cáo):

| Từ | Sang | Ai, bằng gì |
|---|---|---|
| (chưa có) | `open` | người báo, `POST /listings/:id/reports` |
| `open` | `resolved` | admin, `resolve` kèm ghi chú |
| `open` | `dismissed` | admin, `dismiss` kèm ghi chú |

Trạng thái `resolved` và `dismissed` là cuối: không mở lại, không sửa, không xóa; người báo không rút lại được báo cáo `open`. Báo lại sau khi đóng là một dòng mới.

**API surface** (tiền tố `/api/v1`; `:id` ở route đầu là UUID của tin, `:id` ở ba route sau là id của báo cáo):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/listings/:id/reports` | POST | `id`, `reason` (một trong năm, bắt buộc), `note` (string hoặc null, tùy chọn; bắt buộc khi `reason` là `other`) | 201 báo cáo của người báo | `report:create`, `@FreshAuth` | 400 `INVALID_ID`, 400 `VALIDATION_FAILED`, 404 `LISTING_NOT_FOUND`, 409 `CANNOT_REPORT_OWN_LISTING`, 409 `LISTING_REPORT_ALREADY_OPEN`, 403, 401, 429 |
| `/me/reports` | GET | `page`, `pageSize`, `status?`, `listingId?` | `{ items, total, page, pageSize }` | `report:read` | 400 `VALIDATION_FAILED`, 403, 401, 429 |
| `/moderation/listing-reports` | GET | `page`, `pageSize`, `status?`, `reason?`, `listingId?`, `reporterId?` | `{ items, total, page, pageSize }` phần tử admin | `report:moderate` | 400 `VALIDATION_FAILED`, 403, 401 |
| `/moderation/listing-reports/:id` | GET | `id` | 200 phần tử admin thêm `listing.description` | `report:moderate` | 400 `INVALID_ID`, 404 `LISTING_REPORT_NOT_FOUND`, 403, 401 |
| `/moderation/listing-reports/:id/resolve` | POST | `id`, `reason` | 200 phần tử admin thêm `listing.description` | `report:moderate`, `@FreshAuth` | 400, 404 `LISTING_REPORT_NOT_FOUND`, 409 `LISTING_REPORT_STATE_INVALID`, 403, 401 |
| `/moderation/listing-reports/:id/dismiss` | POST | `id`, `reason` | 200 phần tử admin thêm `listing.description` | `report:moderate`, `@FreshAuth` | như `resolve` |

Hình dạng trả về. Báo cáo của người báo (`POST` và phần tử của `GET /me/reports`):

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21",
  "reason": "scam",
  "note": "Chủ trọ đòi chuyển cọc trước khi cho xem phòng.",
  "status": "open",
  "listing": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09",
    "code": "k7m2xq9a",
    "slug": "phong-20m2-gan-dh-bach-khoa",
    "title": "Phòng 20m² gần ĐH Bách Khoa"
  },
  "createdAt": "2026-11-30T03:10:00.000Z",
  "updatedAt": "2026-11-30T03:10:00.000Z"
}
```

Phần tử admin (danh sách; chi tiết, `resolve` và `dismiss` thêm `listing.description`):

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21",
  "reason": "scam",
  "note": "Chủ trọ đòi chuyển cọc trước khi cho xem phòng.",
  "status": "resolved",
  "reporter": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "name": "Bạn Lan", "email": "lan@example.com" },
  "listing": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09",
    "code": "k7m2xq9a",
    "slug": "phong-20m2-gan-dh-bach-khoa",
    "title": "Phòng 20m² gần ĐH Bách Khoa",
    "status": "hidden_by_admin",
    "isDeleted": false,
    "moderationReason": "Nghi lừa đảo, đã xác minh với người báo.",
    "updatedAt": "2026-11-30T04:00:00.000Z",
    "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d77", "name": "Chú Ba" }
  },
  "openReportCount": 0,
  "resolution": {
    "reason": "Đã ẩn tin và nhắc chủ trọ.",
    "resolvedBy": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Quản trị viên" },
    "resolvedAt": "2026-11-30T04:05:00.000Z"
  },
  "createdAt": "2026-11-30T03:10:00.000Z",
  "updatedAt": "2026-11-30T04:05:00.000Z"
}
```

`name` của người báo, chủ trọ và admin có thể là `null` (cùng ánh xạ tên của 0014). `listing.status` là một trong `visible`, `hidden_by_owner`, `hidden_by_admin`. Năm mã lý do cho FE: `false_info` (thông tin hoặc ảnh sai sự thật), `scam` (nghi lừa đảo), `unavailable` (phòng đã cho thuê mà tin vẫn hiện), `inappropriate` (nội dung không phù hợp), `other` (khác, bắt buộc ghi chú); nhãn tiếng Việt do FE đặt.

Mã lỗi mới (bốn mã, thêm vào bảng `ErrorCode`, tiếng Việt như các mã khác): `LISTING_REPORT_NOT_FOUND` (404, "Không tìm thấy báo cáo."), `LISTING_REPORT_ALREADY_OPEN` (409, "Bạn đã báo cáo tin này và báo cáo đang chờ xử lý."), `LISTING_REPORT_STATE_INVALID` (409, "Báo cáo này đã được xử lý."), `CANNOT_REPORT_OWN_LISTING` (409, "Bạn không thể báo cáo tin của chính mình."). Dùng lại `LISTING_NOT_FOUND`, `INVALID_ID`, `VALIDATION_FAILED`, `PERMISSION_DENIED`, `PERMISSION_ADMIN_ONLY`, `ACCOUNT_LOCKED`, `TOKEN_MISSING`, `RATE_LIMITED`.

**Quy tắc đầu vào, đầu ra và biên**:
- **Thứ tự kiểm lỗi** của `POST`: các guard (đăng nhập, quyền, `@FreshAuth`, giới hạn tần suất), rồi các pipe (`INVALID_ID`, `VALIDATION_FAILED`), rồi Service: loại tài khoản admin (403 `PERMISSION_DENIED`) trước; rồi tin đang hiện công khai (404); rồi chủ trọ của tin (409 `CANNOT_REPORT_OWN_LISTING`, so `ListingsRepository.findLandlordIdOf` với người gọi); rồi ghi (409 `LISTING_REPORT_ALREADY_OPEN` nếu trùng). Vì pipe chạy trước Service, admin gửi id hay body sai nhận 400 chứ không phải 403 (cùng tiền lệ 0014, 0015, `follow`, `favorites`, chat). `GET /me/reports` cũng chặn admin ở Service.
- **Tin hiện công khai**: gọi `ListingsRepository.isPubliclyVisible(listingId, visibility)` với `now` là đồng hồ ứng dụng do controller lấy một lần mỗi request (`new Date()`) và `trial_listing_limit` đọc từ `SettingsService`, đúng như `FavoritesService` và `ListingReviewsService`; một tin mở được ở chi tiết công khai khi và chỉ khi `POST` không 404.
- **`POST`**: một câu `INSERT ... ON CONFLICT (listing_id, reporter_id) WHERE status = 'open' DO NOTHING RETURNING`; không trả dòng nào nghĩa là người này đã có báo cáo `open` cho tin, thành 409 `LISTING_REPORT_ALREADY_OPEN`. Không cần giao dịch. Nếu tin bị ẩn đúng giữa lúc kiểm và lúc ghi thì dòng vẫn được ghi; vô hại vì admin vẫn thấy báo cáo (kèm `listing.status`) và người báo thấy nó ở `GET /me/reports`. Kết quả trả về dựng từ dòng vừa chèn cộng tiêu đề và mã của tin.
- **Danh sách của người báo** (`GET /me/reports`): lọc `reporter_id` là người trong token, thêm `status` và `listingId` nếu có, sắp (`created_at` giảm dần, `id` giảm dần), phân trang bằng `PaginationQueryDto` và `Page<T>` có sẵn. `listing` đọc qua quan hệ, không áp luật hiển thị công khai (báo cáo là hồ sơ của chính người báo), nên tin đã ẩn hay xóa mềm vẫn có đủ `id`, `code`, `slug`, `title`. `slug` tính lúc đọc bằng `toSlug(title)`. FE muốn biết "mình đã báo tin này chưa" gọi `?listingId=...&status=open`.
- **Danh sách và chi tiết của admin**: `ListingReportsRepository` đọc `listing_reports` cùng người báo (`id`, `name`, `email`) và tin (`id`, `code`, `title`, `status`, `updated_at`, `deleted_at`, chủ trọ qua nhà trọ, `description` chỉ ở chi tiết) qua quan hệ Prisma, không lọc tin đã xóa mềm; `isDeleted` là `deleted_at` khác `NULL`. Ba lần đọc thêm, mỗi lần một truy vấn cho cả trang: `openReportCount` bằng một truy vấn nhóm `count(*)` theo `listing_id` với `status = 'open'` và `listing_id` thuộc các tin của trang (dùng chỉ mục duy nhất một phần); `moderationReason` bằng `ModerationLogsRepository.findLatestListingHideReasons` chỉ cho các tin đang `hidden_by_admin`; `resolution` bằng hàm mới `ModerationLogsRepository.findLatestReportResolutions(ids)` (lọc `target_type = 'listing_report'` và hành động `resolve_listing_report` hay `dismiss_listing_report`, kèm tên người thao tác), chỉ cho các báo cáo không còn `open`.
- **`resolve` và `dismiss`** theo khuôn `ListingReviewModerationService` của 0015: trong một giao dịch, một `UPDATE ... WHERE id = $id AND status = 'open'` đặt `status` mới và `updated_at` bằng `now` do controller lấy một lần mỗi request, rồi một dòng `moderation_logs` chỉ khi đổi đúng một dòng; không đổi dòng nào thì tra thêm: không có báo cáo là 404 `LISTING_REPORT_NOT_FOUND`, còn lại 409 `LISTING_REPORT_STATE_INVALID`. Đọc lại phần tử SAU giao dịch. Đóng báo cáo không chạm bảng `listings`.
- **Cache**: `POST /listings/:id/reports` và `GET /me/reports` trả `Cache-Control: private, no-store` (nội dung riêng của từng người). Bốn route admin theo cách các route kiểm duyệt khác đang làm.
- **Module**: `src/listing-reports/` gồm `ListingReportsRepository` (nơi duy nhất chạm bảng `listing_reports`), `ListingReportsService` (người báo), `ListingReportModerationService` (admin), `ListingReportsController` (hai route người báo, không tiền tố, đường dẫn hai đoạn nên không đụng `GET /listings/:slugCode`), `ListingReportModerationController` (`@Controller('moderation/listing-reports')`), DTO `CreateListingReportDto`, `MyListingReportsQueryDto`, `ListingReportModerationQueryDto` (đều kế thừa `PaginationQueryDto`), kiểu phản hồi và hàm ánh xạ; lý do của admin dùng lại `ModerationReasonDto`; hai hằng `LISTING_REPORT_REASONS` và `LISTING_REPORT_STATUSES` dùng chung cho DTO, CHECK và test. `ListingReportsModule` import `ListingsDataModule` (đọc `isPubliclyVisible`, `findLandlordIdOf`), `SettingsModule` và `ModerationModule`, rồi vào `AppModule`. Ngoài thư mục này chỉ sửa các sổ đăng ký chung mà mỗi tính năng đều sửa: `schema.prisma`, `permission-catalog.ts`, `error-code.ts`, `rate-limits.ts`, `app.module.ts`, `src/moderation/moderation-logs.repository.ts` (thêm loại đích `listing_report`, hai hành động và `findLatestReportResolutions`) và `deleteDemoData` ở `src/database/seed-demo.ts` (bạn đã đồng ý ngày 2026-11-30, chỉ thêm bước xóa). Không sửa `src/listings/`.

**Giới hạn tần suất** (một nhóm mới, dùng `@RateLimited`):

| Nhóm | Route | Bộ đếm |
|---|---|---|
| `reportWrite` (mới) | `POST /listings/:id/reports` | `user`: 10 lần mỗi giờ (con số bạn chốt ngày 2026-11-30) |
| `publicRead` (có sẵn) | `GET /me/reports` | `ip`: 300 lần mỗi phút |
| không | bốn route admin | chỉ admin gọi, như các route kiểm duyệt khác |

**Value sourcing** (mọi giá trị mỗi hành động tạo ra hoặc hiển thị đều có nguồn):

| Hành động | Giá trị | Nguồn |
|---|---|---|
| Mọi route | người gọi và loại tài khoản | `userId` và `accountType` trong `RequestUser` (từ token) |
| `POST` | tin (`listing_id`) | tham số đường dẫn `:id` qua `uuidParam()`, rồi `isPubliclyVisible` |
| `POST` | đồng hồ và hạn mức dùng thử cho luật hiển thị | `new Date()` do controller lấy một lần mỗi request; `trial_listing_limit` từ `SettingsService` |
| `POST` | chủ trọ của tin (để chặn tự báo) | `ListingsRepository.findLandlordIdOf(:id)` |
| `POST` | người báo (`reporter_id`) | `userId` trong token, không nhận từ đường dẫn hay body |
| `POST` | `reason`, `note` | body của request, qua `CreateListingReportDto` (`@IsIn`, `@Trim()`, kiểm độ dài, `note` bắt buộc khi `reason` là `other`) |
| `POST` | `id`, `created_at`, `updated_at`, `status` ban đầu | `uuidv7()`, `now()` của DB, mặc định `open` |
| `POST`, `GET /me/reports` | `listing { id, code, slug, title }` | `listings.id`, `listings.code`, `listings.title` của `listing_id`; `slug` là `toSlug(title)` tính lúc đọc |
| `GET /me/reports` | tập báo cáo | `reporter_id` bằng `userId` trong token; bộ lọc `status`, `listingId` từ query qua `@IsIn` và `@IsUUID` |
| Hai danh sách | thứ tự, `total`, `page`, `pageSize` | `created_at` giảm dần rồi `id` giảm dần; `count(*)` cùng điều kiện; query qua `PaginationQueryDto` |
| Danh sách và chi tiết admin | `reporter { id, name, email }` | `users.id`, `users.name`, `users.email` của `reporter_id` |
| Danh sách và chi tiết admin | `listing.status`, `updatedAt`, `isDeleted`, `landlord { id, name }`, `description` (chỉ chi tiết) | `listings.status`, `listings.updated_at`, `listings.deleted_at IS NOT NULL`, chủ trọ qua nhà trọ của tin, `listings.description` |
| Danh sách và chi tiết admin | `listing.moderationReason` | `moderation_logs` mới nhất với `target_type = 'listing'`, `action = 'hide_listing'`, `target_id` là id tin, khi `listing.status = 'hidden_by_admin'`; ngược lại `null` |
| Danh sách và chi tiết admin | `openReportCount` | `count(*)` các dòng `listing_reports` có cùng `listing_id` và `status = 'open'` |
| Danh sách và chi tiết admin | `resolution` | `moderation_logs` mới nhất với `target_type = 'listing_report'`, `action` là `resolve_listing_report` hay `dismiss_listing_report`, `target_id` là id báo cáo: `reason`, `created_at` (là `resolvedAt`), `actor_id` và tên người thao tác; `null` khi `status = 'open'` |
| Danh sách admin | bộ lọc | `status`, `reason`, `listingId`, `reporterId` từ query qua `@IsIn` và `@IsUUID` |
| `resolve`, `dismiss` | người thao tác, ghi chú, đồng hồ | `userId` trong token; `reason` trong body qua `ModerationReasonDto`; `now` do controller lấy một lần mỗi request |
| `resolve`, `dismiss` | dòng `moderation_logs` | `target_type = 'listing_report'`, `target_id` là `:id`, `action` là `resolve_listing_report` hay `dismiss_listing_report`, `reason`, `actor_id` là người thao tác |

**Key invariants**:
- Mỗi cặp (`listing_id`, `reporter_id`) có tối đa một dòng `open` (DB, kể cả khi gửi đồng thời); `reason` thuộc năm giá trị, `note` là `NULL` hoặc 1 đến 500 ký tự và bắt buộc khi `reason` là `other`, `status` thuộc ba giá trị (DB).
- `reporter_id` luôn lấy từ token, `listing_id` luôn lấy từ đường dẫn rồi qua kiểm tin hiện công khai; không bao giờ từ body.
- Chỉ `POST` đưa báo cáo vào, chỉ `resolve` và `dismiss` đổi `status`, và chỉ từ `open`. Mỗi lần đổi có đúng một dòng `moderation_logs` cùng lý do, trong cùng giao dịch; mỗi báo cáo đã đóng có đúng một dòng log đóng.
- Báo cáo không bao giờ đổi `listings`: không ẩn, không hiện, không đổi `updated_at` của tin. Ngược lại việc ẩn tin không đổi báo cáo.
- Chỉ admin thấy người báo của một báo cáo và ghi chú của admin; phản hồi cho người báo không có hai thứ đó. Chủ trọ của tin không có đường nào thấy báo cáo về tin của mình.
- `openReportCount` đếm đúng các dòng `open` của tin, không loại người báo bị khóa.

**Security model**:
- Hai route của người báo cần đăng nhập; bốn route admin cần `report:moderate`. Module quyền mới `report` trong `PERMISSION_CATALOG`: `actions: ['read', 'create', 'moderate']`, `ownerScoped: true`, `adminActions: ['moderate']`. `report:create` canh `POST`; `report:read` canh `GET /me/reports`; `report:moderate` canh bốn route admin và chỉ admin giữ được (cấp cho loại khác bị 400 `PERMISSION_ADMIN_ONLY`).
- Quyền mặc định đi bằng migration dữ liệu của spec này (không dùng seed): `tenant` và `landlord` cùng nhận `report:create` và `report:read`, mỗi loại một câu `UPDATE` chỉ thêm khóa còn thiếu theo mẫu `20261116100000_landlord_statistic_permission`. Không loại nào giữ cả ba hành động nên token của họ không bao giờ gộp thành `report:manage`, và không có hành động nào thêm vào một module đã có, nên không gặp bẫy "`manage` bung ra hành động mới" của `order:report` và `statistic:report`. Admin chỉnh hai khóa mặc định cho hai loại bằng API quyền có sẵn.
- **Admin**: `ADMIN_PERMISSIONS` là `manage` mọi module nên admin qua được guard `report:create` và `report:read`. Service chặn `accountType === 'admin'` bằng 403 `PERMISSION_DENIED` ở `POST` và `GET /me/reports`; admin chỉ đọc và đóng bằng bốn route admin. Admin không báo cáo vì ẩn thẳng được.
- Chủ trọ được báo cáo tin của chủ trọ khác nhưng không báo cáo tin của mình (409). Chủ trọ của tin không có route nào thấy báo cáo về tin của mình, kể cả số báo cáo.
- `POST`, `resolve` và `dismiss` dùng `@FreshAuth` (đọc lại trạng thái và quyền từ DB), nên tài khoản vừa bị khóa dừng ngay; các route `GET` theo quyền trong token như thường (cửa sổ tối đa một vòng token đã được chấp nhận ở nơi khác). Token cấp trước migration chưa có khóa `report:*`: người dùng và admin phải refresh token mới dùng được route mới.
- `note` và ghi chú của admin là chữ do người dùng nhập, lưu nguyên dạng thô: API không lọc HTML hay liên kết, FE phải escape khi hiện. Email của người báo chỉ có ở phản hồi của admin. Không đụng dữ liệu thuộc phạm vi tuân thủ riêng của bản demo (không thanh toán, không giấy tờ). Mọi đổi trạng thái của admin có nhật ký trong `moderation_logs`.

**Configuration required**: không có biến môi trường, không dịch vụ ngoài, không thư viện mới, không seed bắt buộc. Một migration (bảng, bốn CHECK, chỉ mục duy nhất một phần, hai chỉ mục, hai FK, và phần dữ liệu thêm `report:create`, `report:read` cho `tenant` và `landlord`); test `migration-defaults.spec.ts` đọc các mảng `ARRAY` của migration quyền theo dạng "mỗi khóa một dòng, tên loại ở `WHERE "key"`" nên phần dữ liệu viết đúng dạng đó. DB dev cần `npm run migration:deploy`. Một nhóm giới hạn tần suất mới (`reportWrite`) và bốn mã lỗi mới trong code.

**Critical test scenarios** (mỗi dòng ứng với một AC):
- Happy path: tenant báo một tin đang hiện với `reason` `scam` kèm `note`, nhận 201 `open`; thấy nó ở `GET /me/reports` (`?listingId=...&status=open` ra đúng một dòng); admin thấy nó ở `GET /moderation/listing-reports` với `reporter.email`, `listing.status`, `openReportCount` 1 và `resolution` là `null`; admin `resolve` kèm ghi chú, `GET` chi tiết ra `status` `resolved` và `resolution` đủ ba trường, người báo thấy `status` `resolved` mà không thấy ghi chú; tin vẫn `visible`, verifies **AC-1**, **AC-4**, **AC-5**, **AC-6**, **AC-7**, **AC-9**, **AC-10**
- Failure case: `reason` lạ, thiếu hay sai kiểu; `note` rỗng, toàn khoảng trắng, 501 ký tự, số, chứa `\u0000`; `reason` `other` không `note`: 400 `VALIDATION_FAILED`, không dòng nào; `note` 500 ký tự và có xuống dòng ở giữa thì được; `reason` khác `other` không `note` thì được, verifies **AC-1**
- Failure case: tin bị chủ trọ ẩn, admin ẩn, xóa mềm, chủ trọ bị khóa, hết dùng thử và hết gói, hoặc vượt hạn mức: 404 `LISTING_NOT_FOUND`; id `abc` 400 `INVALID_ID`; chủ trọ báo tin của chính mình 409 `CANNOT_REPORT_OWN_LISTING`; admin 403 mà không ghi dòng nào, và id sai của admin vẫn 400; khách 401; người bị khóa mà token còn hạn 403 `ACCOUNT_LOCKED`, verifies **AC-2**
- Failure case: 20 lần `POST` đồng thời cùng một cặp ra đúng một 201 và 19 lần 409 `LISTING_REPORT_ALREADY_OPEN`; sau khi admin đóng thì báo lại được và ra dòng thứ hai; hai người khác nhau cùng báo một tin đều được, `openReportCount` là 2, verifies **AC-3**, **AC-5**
- Happy path: `GET /me/reports` đúng thứ tự mới nhất trước, `page` và `pageSize` ở các biên, lọc `status` và `listingId`, tham số lạ hay giá trị lọc sai 400, báo cáo của tin đã ẩn hay xóa mềm vẫn hiện, không có `reporter`, `resolution`, ghi chú hay tên admin, verifies **AC-4**, **AC-10**
- Happy path: admin lọc theo `status`, `reason`, `listingId`, `reporterId` và kết hợp, thấy báo cáo của tin đã xóa mềm với `isDeleted: true`, `moderationReason` đúng lý do ẩn gần nhất, báo cáo của người báo đã bị khóa vẫn hiện và vẫn được đếm; người không phải admin 403; giá trị lọc sai 400, verifies **AC-5**, **AC-9**
- Failure case: `resolve` rồi `resolve` hay `dismiss` lần hai 409 `LISTING_REPORT_STATE_INVALID`; id không có 404 `LISTING_REPORT_NOT_FOUND`; `reason` của admin thiếu, rỗng, 501 ký tự 400; hai admin đóng cùng lúc ra đúng một 200, một 409 và đúng một dòng `moderation_logs` (hai điều khiển âm: bỏ điều kiện `status = 'open'` trong câu `UPDATE`, bỏ kiểm số dòng đổi trước khi ghi log); admin bị khóa mà token còn hạn 403 `ACCOUNT_LOCKED`, verifies **AC-7**, **AC-8**
- Auth/permission: chủ trọ của tin gọi `GET /me/reports` không thấy báo cáo về tin của mình; người báo A không thấy báo cáo của người báo B; tenant và landlord 403 ở bốn route admin; sau migration `tenant` và `landlord` giữ đúng hai khóa `report:create` và `report:read`; cấp `report:moderate` hay `report:manage` cho `landlord` 400 `PERMISSION_ADMIN_ONLY`; test duyệt route thấy sáu route khai báo đủ, verifies **AC-10**, **AC-11**
- Failure case: 10 lần `POST` trong một giờ qua, lần 11 429 kèm `Retry-After`, route khác không bị đếm chung; 300 lần mỗi phút ở `GET /me/reports`, verifies **AC-12**
- Failure case: `INSERT` thẳng vào DB `reason` lạ, `status` lạ, `note` rỗng, `note` dài 501, `reason` `other` không `note`, `listing_id` hay `reporter_id` không tồn tại, hai dòng `open` cùng cặp: DB từ chối cả tám; hai dòng đã đóng cùng cặp và một dòng đã đóng cộng một dòng `open` thì được, verifies **AC-13**
- Happy path: sau khi FE tạo báo cáo trên tin demo và người thật báo một tin demo, `seed:demo -- --reset` chạy hai lần liên tiếp không lỗi, các báo cáo và nhật ký `listing_report` đó biến mất, một báo cáo về tin không phải demo còn nguyên, verifies **AC-14**
- Happy path: Newman và các script kiểm của 0002, 0014, 0015 chạy lại không lỗi (chi tiết tin, `GET /moderation/listings` và `hide`, hai danh sách đánh giá, hồ sơ chủ trọ không đổi trường nào), `GET /permissions` thêm đúng module `report`, verifies **AC-15**
- Kiểm bằng `EXPLAIN` (không phải test tự động): `GET /moderation/listing-reports` với 5 nghìn báo cáo trong bảng, một trang có 20 dòng; đo một lần, ghi số vào `verify.md`, không chỉnh nếu chậm vì đây là bản demo.

## Build plan

Hướng build theo Skateboard (bản mỏng nhất dùng được trước, rồi mới mở rộng): mốc 1 làm trọn vòng mà hàng 29 đòi, tức một báo cáo đi vào, admin thấy và ghi nhận kết quả; mốc 2 thêm chỗ để người báo xem lại báo cáo của mình. Bảng và mọi ràng buộc nằm trong một migration ở mốc 1. Giữa hai mốc người báo chưa có cách xem lại báo cáo nên FE chưa hiện được "đã báo" ở tin, nên làm mốc 2 ngay sau khi bạn review mốc 1. Hai mốc, mỗi mốc một lần `/develop` rồi dừng cho bạn review. Mỗi mốc đổi API thì cập nhật `docs/api/api-for-frontend.md` ngay trong mốc đó (quy tắc tài liệu sống; bộ Postman đã bỏ từ 2026-11-16 nên không có file đó để cập nhật), và gắn `@RateLimited` ngay khi tạo route.

**Mốc 1: báo cáo đi vào, admin xem và ghi nhận**
1. Thêm model `ListingReport` vào `schema.prisma` (quan hệ `reports` trên `Listing`, quan hệ tên riêng `ListingReportReporter` trên `User`) và một migration tạo bảng, hai chỉ mục, hai FK, bốn CHECK viết tay, chỉ mục duy nhất một phần viết tay, và phần dữ liệu thêm `report:create` và `report:read` cho `tenant` và `landlord`; áp lên DB thử, hỏi schema thật, `migrate diff` không lệch (chỉ mục một phần viết tay không được làm hiện lệch), satisfies **AC-11**, **AC-13**
2. Module quyền `report` trong `PERMISSION_CATALOG`; bốn mã lỗi kèm bảng ánh xạ; nhóm `reportWrite` trong `RATE_LIMITS` kèm test bảng giới hạn; `NewModerationLog` thêm loại đích `listing_report` và hai hành động, `ModerationLogsRepository.findLatestReportResolutions`, satisfies **AC-7**, **AC-11**, **AC-12**
3. `src/listing-reports/` phía người báo: `ListingReportsRepository` (`INSERT ... ON CONFLICT ... DO NOTHING RETURNING`), `ListingReportsService.create` (kiểm admin, rồi tin hiện công khai bằng `isPubliclyVisible`, rồi chủ trọ của tin, rồi ghi, theo mục "Quy tắc"), `CreateListingReportDto` (`@IsIn`, `@Trim()`, `note` bắt buộc khi `reason` là `other`, không NUL), route `POST /listings/:id/reports` (`@RequirePermissions('report:create')`, `@FreshAuth`, `@RateLimited('reportWrite')`, `uuidParam()`, `Cache-Control: private, no-store`), `ListingReportsModule` vào `AppModule`, satisfies **AC-1**, **AC-2**, **AC-3**, **AC-12**
4. Phía admin: trang danh sách có lọc, chi tiết, `openReportCount` bằng một truy vấn nhóm, `moderationReason` và `resolution` bằng hai lần đọc `moderation_logs`, `ListingReportModerationService` (`resolve` và `dismiss` trong một giao dịch theo khuôn `ListingReviewModerationService`), `ListingReportModerationController` với bốn route (`report:moderate`, `@FreshAuth` ở hai route ghi, `ModerationReasonDto`, `uuidParam()`), `ListingReportModerationQueryDto`, ánh xạ phần tử admin kèm tin đã xóa mềm, satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-10**
5. Thêm bước xóa `listing_reports` vào `deleteDemoData` trong `src/database/seed-demo.ts` (xóa mọi dòng có `reporter_id` là tài khoản demo hoặc `listing_id` là tin demo, kể cả báo cáo của người thật về tin demo, cùng các dòng `moderation_logs` loại đích `listing_report` của chúng, trước khi xóa tin và tài khoản; chỉ thêm bước xóa, không thêm dữ liệu mẫu), satisfies **AC-14**
6. Test đơn vị (Service, Repository, controller, DTO, bảng mã lỗi, duyệt route khai báo quyền và giới hạn, migration mặc định), kiểm thật trên DB thử (các tình huống tin biến mất theo từng lý do, 20 lần `POST` đồng thời, hai admin đóng cùng lúc, giá trị biên, quyền và quyền mặc định sau migration, báo cáo của người báo bị khóa vẫn hiện, tin đã xóa mềm, ràng buộc DB bằng `INSERT` thẳng, 429, `seed:demo --reset` hai lần có báo cáo, chạy lại script kiểm của 0002, 0014, 0015), điều khiển âm (bỏ kiểm tin hiện công khai, bỏ kiểm chủ trọ của tin, bỏ kiểm admin, bỏ điều kiện `status = 'open'` trong câu đóng, bỏ kiểm số dòng đổi trước khi ghi log, `openReportCount` đếm cả dòng đã đóng, `resolution` lấy từ log của loại đích khác; mỗi điều khiển phải đổi hành vi thật, không chỉ đổi chữ), `EXPLAIN` một lần theo kịch bản ở mục test (ghi số, không chỉnh), `api-for-frontend.md` (mục mới 6.44 cho báo cáo tin, bảng mã lỗi và giới hạn tần suất, quyền, màn hình, quy tắc, nhật ký, phụ lục; ghi rõ `:id` của `POST` là UUID của tin, không phải `slug-mã`), `verify.md`, satisfies **AC-1** đến **AC-14**

**Mốc 2: người báo xem lại báo cáo của mình**
7. `GET /me/reports` (`report:read`, `@RateLimited('publicRead')`, `Cache-Control: private, no-store`, chặn admin ở Service), `MyListingReportsQueryDto` (`status`, `listingId`), trang đọc theo `reporter_id` và hàm ánh xạ phần tử người báo (không có `reporter`, `resolution`, ghi chú admin), satisfies **AC-4**, **AC-10**
8. Test đơn vị, kiểm thật trên DB thử (thứ tự, biên `page` và `pageSize`, lọc `status` và `listingId`, tham số lạ, tin đã ẩn hay xóa mềm vẫn hiện, chủ trọ của tin không thấy báo cáo về tin mình, người này không thấy báo cáo người kia, 429, `Cache-Control`), điều khiển âm (bỏ lọc `reporter_id`, thêm trường `resolution` vào phần tử người báo), mở rộng `api-for-frontend.md` và `verify.md`, chạy lại **AC-1**, **AC-3**, **AC-5**, **AC-7** với báo cáo vừa đóng, satisfies **AC-4**, **AC-10**, **AC-15**

## Consequences

**Positive**:
- Một bảng, sáu route, một module quyền, không thư viện, không biến môi trường, không việc chạy nền: gọn đúng tinh thần MVP, và khớp cách kiểm bằng script thật đang dùng.
- Dùng lại nguyên khuôn của kiểm duyệt đánh giá (0014, 0015): `moderation_logs` cho mọi hành động admin, `ModerationReasonDto`, `isPubliclyVisible`, `@FreshAuth`, chặn admin ở Service; không phải học thêm khuôn nào.
- Báo cáo tách rời việc ẩn tin nên không sửa `src/listings/`, không đụng luật hiển thị công khai, và không ai dùng báo cáo để hạ tin của đối thủ mà không qua mắt admin.
- Chỉ mục duy nhất một phần để DB giữ luật "một báo cáo đang mở cho mỗi người mỗi tin" kể cả khi gửi đồng thời, và vẫn cho báo lại sau khi đã đóng.
- Người báo vô danh với chủ trọ, và thấy được trạng thái báo cáo của mình mà không lộ ghi chú nội bộ của admin.

**Negative / tradeoffs**:
- Không lưu bản chụp nội dung tin lúc bị báo. Chủ trọ sửa tin sau khi bị báo thì admin chỉ thấy bản hiện tại. Cột `listing.updatedAt` cũng không phân biệt "chủ trọ sửa" với "bị ẩn hay gỡ ẩn", vì `ListingsRepository.transition` cũng đặt `updated_at`; nên nó chỉ là tín hiệu thô để admin cân nhắc.
- Báo cáo và việc ẩn là hai thao tác riêng: admin có thể ẩn tin mà quên đóng báo cáo, hoặc đóng mà quên ẩn. Một tin có N báo cáo thì đóng N lần (đã có `openReportCount` và bộ lọc `listingId` để đỡ), chưa có thao tác đóng hàng loạt.
- Không có thông báo cho ai cả (admin, người báo hay chủ trọ), vì cần việc chạy nền. Admin phải mở màn hình báo cáo mới biết, người báo phải gọi lại `GET /me/reports`. Nếu admin không xem thì tin vi phạm vẫn hiện.
- Chủ trọ cũng báo cáo được, nên một chủ trọ có thể báo tin của đối thủ cho admin. Chỉ có giới hạn 10 báo cáo mỗi giờ và việc báo cáo đã bác bỏ vẫn cho báo lại; chưa có điểm uy tín của người báo, admin chỉ có bộ lọc `reporterId` để nhận ra người báo bừa.
- Người báo không rút lại hay sửa được báo cáo `open`; báo cáo mà admin không đóng giữ cặp (người, tin) ở 409 cho tới khi đóng.
- Ảnh của tin bị ẩn không còn phục vụ qua `/media/public` (cùng luật hiển thị), nên sau khi admin ẩn tin, màn hình báo cáo không còn xem được ảnh của tin đó; chỉ còn tiêu đề, mô tả và ảnh bìa dạng đường dẫn đã hỏng.
- Lọc `listingId` trên mọi trạng thái không có chỉ mục riêng, và danh sách admin đọc tin và người báo qua quan hệ rồi thêm ba lần đọc; ở mức demo thì chấp nhận (đo `EXPLAIN` một lần, không chỉnh nếu chậm).
- Dùng module quyền mới nên token cấp trước migration chưa có `report:*` cho tới lần refresh kế tiếp; route admin mới trả 403 với admin đang cầm token cũ cho tới lúc đó.
- Nội dung là chữ thô lưu nguyên: FE phải escape khi hiện, backend không lọc HTML hay liên kết. Email của người báo hiện cho admin.
- Sửa ba nơi ngoài module: `src/moderation/` (kiểu và một hàm đọc), `deleteDemoData` (một bước xóa) và các sổ đăng ký chung; quên bước xóa trong `deleteDemoData` thì `--reset` hỏng với `listing_reports_listing_id_fk`.

**Neutral**:
- Thêm module `src/listing-reports/`, một bảng, một module quyền, một nhóm giới hạn, bốn mã lỗi, một phương thức ở `ModerationLogsRepository`; hợp đồng các API đang chạy không đổi trường nào.
- DB dev cần `npm run migration:deploy`; phần dữ liệu của migration chỉ thêm khóa còn thiếu nên không ghi đè chỉnh sửa quyền nào của admin. Không có dữ liệu mẫu trong `seed:demo` (bạn chọn ngày 2026-11-30): FE tự tạo báo cáo bằng API khi demo.
- Số `0019` không trùng ai vì mỗi spec nằm trong thư mục riêng.

## Follow-up

- [ ] FE (không thuộc backend, ghi vào `api-for-frontend.md`): `:id` của `POST` là UUID `id` của chi tiết tin, không phải `slug-mã`; hiện nút "báo cáo tin" chỉ cho người đã đăng nhập không phải chủ tin và không phải admin; biết "đã báo tin này chưa" bằng `GET /me/reports?listingId=...&status=open`; escape `note` và ghi chú của admin; màn admin đặt nút ẩn tin cạnh nút đóng báo cáo (gọi `POST /moderation/listings/:id/hide` rồi `resolve`); `listing.updatedAt` sau `createdAt` của báo cáo chỉ là tín hiệu thô (có thể do ẩn); người dùng phải refresh token để có khóa `report:*` sau khi triển khai.
- [ ] Hoãn, thêm lại bằng `/scope` khi cần: bản chụp nội dung tin lúc bị báo, thông báo cho admin, người báo hay chủ trọ (cần việc nền), rút lại báo cáo, đóng hàng loạt mọi báo cáo `open` của một tin, tự ẩn tin khi đủ N người báo, báo cáo đánh giá, tin nhắn hay người dùng, dữ liệu mẫu trong `seed:demo`, điểm uy tín của người báo (số báo cáo bị bác bỏ), đếm báo cáo trong thống kê tổng quan của admin, chỉ mục cho `listingId` trên mọi trạng thái, tham số `sort`, cờ "đã báo" ngay trên chi tiết tin, mở lại báo cáo đã đóng, và cho chủ trọ biết tin của họ bị báo.
- [ ] Sau khi build, `/sync` tạo `src/listing-reports/AGENTS.md` và thêm dòng trỏ tới nó ở `AGENTS.md` gốc, ghi module quyền `report` và nhóm `reportWrite` vào `src/common/AGENTS.md`, ghi bước `listing_reports` vào ghi chú về `deleteDemoData` ở `src/database/AGENTS.md` và `src/database/demo/AGENTS.md`, và ghi `listing_reports` cùng khóa `report:*` vào các spec nền móng nếu còn lệch (`0001/0003-authorization-rbac.md`, `0001/0005-postgres-data-conventions.md`).
- [ ] `/develop` đánh dấu hàng 29 và đưa spec này sang `In Progress` rồi `Accepted` theo vòng đời tính năng; mục "Hoãn khỏi MVP" của `docs/scope/scope.md` đã trỏ sang hàng 29, không cần sửa thêm.

## Rationale

Lý giải và các phương án: xem [rationale.md](rationale.md).
