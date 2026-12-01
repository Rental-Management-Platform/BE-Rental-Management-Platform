# Báo cáo tin (`src/listing-reports/`)

Người tìm trọ và chủ trọ báo một tin đang hiện công khai là có nội dung không phù hợp, admin xem và ghi nhận kết quả, theo spec [0019](../../docs/specs/0019-listing-reports/index.md). Bảng `listing_reports`, sáu route: hai của người báo (`POST /listings/:id/reports`, `GET /me/reports`), bốn của admin ở `/moderation/listing-reports` (danh sách, chi tiết, `resolve`, `dismiss`). Báo cáo chỉ để ghi nhận: không tự ẩn tin, và không tự đóng khi tin bị ẩn. Admin ẩn tin bằng route có sẵn `POST /moderation/listings/:id/hide` rồi đóng báo cáo bằng một lần gọi riêng.

## File chính
- `listing-reports.repository.ts`: nơi duy nhất chạm bảng `listing_reports`. Hai câu ghi bằng SQL thô: `insertIfNoOpen` (một CTE `INSERT ... ON CONFLICT ... DO NOTHING RETURNING` nối `listings` lấy mã và tiêu đề) và `close` (`UPDATE ... AND status = 'open'`). Đọc bằng Prisma với `select` hẹp: `findMyPage` (người báo), `findModerationPage` và `findModerationRow` (admin), `countOpenByListing`, `findStatus`.
- `listing-reports.service.ts` (người báo: `create`, `listMine`), `listing-report-moderation.service.ts` (admin: `list`, `get`, `resolve`, `dismiss`), `listing-reports.controller.ts` (hai route, đường dẫn hai đoạn nên không đụng `GET /listings/:slugCode`), `listing-report-moderation.controller.ts`.
- `listing-reports.mapper.ts`: `buildMyListingReport` là hàm dựng chung cho kết quả `POST` và phần tử của `GET /me/reports`, chọn từng trường một nên cột thừa của dòng đọc không lọt ra người báo. `listing-report-status.ts` giữ `LISTING_REPORT_REASONS`, `LISTING_REPORT_STATUSES`, `LISTING_REPORT_LIMITS` dùng chung cho DTO, CHECK ở migration và test. `dto/` giữ DTO và kiểu phản hồi. `listing-reports.fixtures.ts` chỉ dùng cho test.
- Không có module dữ liệu riêng: không module nào khác cần `ListingReportsRepository`. Lý do ẩn lấy từ `ModerationLogsRepository.findLatestListingHideReasons`, kết quả đóng từ `findLatestReportResolutions`.

## Quy ước và ràng buộc
- **`:id` của `POST` là UUID của tin** (trường `id` của chi tiết công khai), không phải `slug-mã`; `slug-mã` hay `code` bị 400 `INVALID_ID`. **`:id` ở ba route admin là id của báo cáo.** `RejectInvalidUuidParam('id')` có ở `POST`, `resolve`, `dismiss` để `INVALID_ID` đến trước `VALIDATION_FAILED` (Nest giải tham số song song).
- Thứ tự kiểm lỗi của `create`: admin (403), tin hiện công khai (404 `LISTING_NOT_FOUND`, `ListingsRepository.isPubliclyVisible` với `now` do controller lấy một lần và `trial_listing_limit` từ `SettingsService`), chủ trọ của tin (409 `CANNOT_REPORT_OWN_LISTING`, qua `findLandlordIdOf`), ghi (409 `LISTING_REPORT_ALREADY_OPEN`). Pipe chạy trước Service nên id hay body sai vẫn là 400.
- Mỗi người một báo cáo `open` cho mỗi tin: chỉ mục duy nhất một phần `listing_reports_listing_id_reporter_id_open_unique` viết tay ở migration (Prisma không diễn đạt được, `migrate diff` vẫn rỗng). Báo cáo đã đóng thì người đó báo lại được, ra một dòng mới. `reporter_id` luôn từ token, `listing_id` luôn từ đường dẫn, không bao giờ từ body.
- Báo cáo mới ghi thông báo `listing_reported` cho mọi admin chưa xóa mềm trong cùng giao dịch với câu chèn (`NotificationsWriter`, spec 0021), và chỉ khi dòng thật sự mới được chèn: báo trùng (409) không sinh, báo lại sau khi admin đã đóng báo cáo cũ ra thông báo mới. Thông báo không chứa người báo và ghi chú của người báo.
- Đóng báo cáo: một câu `UPDATE` có điều kiện `status = 'open'` cộng một dòng `moderation_logs` (loại đích `listing_report`, hành động `resolve_listing_report` hay `dismiss_listing_report`) trong cùng giao dịch, chỉ khi đổi đúng một dòng; không đổi dòng nào thì 404 `LISTING_REPORT_NOT_FOUND` hoặc 409 `LISTING_REPORT_STATE_INVALID`. Đọc lại phần tử SAU giao dịch. Không bao giờ chạm bảng `listings`.
- Phần tử của admin có `openReportCount` (một truy vấn nhóm cho cả trang, đếm cả người báo bị khóa), `moderationReason` và `resolution` đọc từ `moderation_logs`. Báo cáo của tin ẩn hay xóa mềm và của người báo bị khóa vẫn hiện.
- `GET /me/reports`: `reporter_id` của token luôn là điều kiện đầu, query không nhận `reporterId` (400). Không áp luật hiển thị công khai nên tin ẩn hay xóa mềm vẫn hiện. Phần tử bảy trường, không có người báo, `resolution` hay ghi chú của admin. Chủ trọ của tin chỉ thấy báo cáo do chính họ gửi; không route nào cho họ thấy báo cáo về tin của mình.
- Quyền: module `report` (`read`, `create`, `moderate`), `moderate` chỉ admin giữ; `tenant` và `landlord` giữ `create` và `read` bằng migration. Admin bị chặn ở Service ở hai route của người báo. `POST`, `resolve`, `dismiss` có `@FreshAuth()`, hai route `GET` theo quyền trong token.
- Giới hạn tần suất: nhóm `reportWrite` (10 lần mỗi giờ theo người dùng, mọi lần gọi đều tính kể cả 400 và 409) cho `POST`; `GET /me/reports` dùng `publicRead`; bốn route admin không có `@RateLimited`.
- `note` và ghi chú của admin là chữ thô lưu nguyên; FE phải escape.

## Lệnh và tài liệu
- Test: `npm test -- src/listing-reports`.
- Đổi API báo cáo tin thì sửa `docs/api/api-for-frontend.md` (mục 6.44). Bộ Postman đã bỏ từ 2026-11-16.
- Phép kiểm thật trên database thử, các điều khiển âm và cách chạy lại: `docs/specs/0019-listing-reports/verify.md`.
- `seed:demo` không tạo báo cáo mẫu. `deleteDemoData` trong `src/database/seed-demo.ts` xóa báo cáo dính vào tài khoản hay tin demo (kể cả của người thật) cùng nhật ký `listing_report` của chúng, trước khi xóa tin và tài khoản; quên bước này thì `--reset` hỏng với `listing_reports_listing_id_fk`.

_Drafted by /sync from the introducing change, worth a quick human pass._
