# 0020. Admin xuất file Excel doanh thu theo gói

**Date**: 2026-11-30
**Status**: Accepted

## Summary

Admin đã xem được doanh thu trên màn hình (`GET /orders/revenue`) nhưng chưa mang được số đó ra một file. Spec này thêm một route chỉ đọc `GET /orders/revenue/export?days=N` (N là 7, 30, 90 hoặc 365 ngày gần nhất, tính cả hôm nay) trả về một file Excel: số đơn đã thanh toán của kỳ, mỗi gói một dòng với số lượt mua và doanh thu, và một dòng tổng. Số trong file lấy từ đúng câu SQL của `GET /orders/revenue` nên luôn khớp màn hình. Không bảng, cột hay migration mới, chỉ thêm thư viện `exceljs`. Tiền vẫn là tiền của thanh toán thử và file tự ghi rõ điều đó.

## Requirements

**User stories**:
- Là admin, tôi muốn chọn một trong bốn kỳ (7, 30, 90, 365 ngày gần nhất) và tải về một file Excel doanh thu theo gói, để lưu hay gửi đi mà không phải chép số từ màn hình.
- Là admin, tôi muốn số trong file bằng đúng số trên màn hình doanh thu của cùng kỳ, để không phải đối chiếu hai nguồn.
- Là admin, tôi muốn file tự nói rõ nó là kỳ nào, xuất lúc nào và tiền là của thanh toán thử, để file đi xa khỏi ứng dụng vẫn không bị hiểu nhầm.

**Acceptance criteria** (hợp đồng build, mỗi điều kiểm được riêng):
- **AC-1**: `GET /orders/revenue/export?days=N` với `N` là một trong `7`, `30`, `90`, `365` trả 200 và thân là các byte của một file `.xlsx` mở được (một workbook, một sheet tên `Doanh thu`). Phản hồi có `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="doanh-thu-<N>-ngay-<to>.xlsx"` (ví dụ `doanh-thu-30-ngay-2026-11-30.xlsx`, chỉ ký tự ASCII, `<to>` là ngày cuối của kỳ), `Content-Length` bằng đúng số byte của file, và `Cache-Control: private, no-store`. Thân không phải JSON.
- **AC-2**: `days` là tùy chọn và mặc định 30. Chỉ bốn chuỗi `7`, `30`, `90`, `365` đúng từng ký tự được nhận. Mọi giá trị khác (`14`, `0`, `-7`, `7.5`, `abc`, rỗng, `030`, `3e1`, `0x1E`, ` 30`, gửi hai lần `days=7&days=30`) hay tham số lạ (ví dụ `from`, `to`, `groupBy`) bị 400 `VALIDATION_FAILED` kèm tên trường sai. Thân của lỗi là JSON như mọi lỗi khác và không mang `Content-Type` hay `Content-Disposition` của file.
- **AC-3**: Kỳ là `N` ngày lịch giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7) tính cả hai đầu, kết thúc hôm nay. `to` là ngày hôm nay giờ Việt Nam của thời điểm gọi (cả ngày, dù mới qua một phần), `from` là `to` lùi `N` trừ 1 ngày. Ví dụ gọi ngày 2026-11-30 với `days=7` thì kỳ là 2026-11-24 đến 2026-11-30. Đơn được tính khi là đơn `paid` có `paid_at` từ 00:00:00.000 giờ Việt Nam của `from` (gồm) đến 00:00:00.000 giờ Việt Nam của ngày sau `to` (không gồm). Gọi lúc `2026-11-30T16:59:59.999Z` thì `to` là 2026-11-30, gọi lúc `2026-11-30T17:00:00.000Z` thì `to` là 2026-12-01. Kết quả không đổi dù múi giờ phiên của database là gì.
- **AC-4**: Sheet `Doanh thu` có bố cục cố định, dùng nhãn tiếng Việt, và các ô sau luôn ở đúng chỗ: `A1` là `Doanh thu theo gói`; `A2` là `Số liệu từ thanh toán thử, chưa phải tiền thật`; `A3` là `Kỳ: dd/MM/yyyy đến dd/MM/yyyy (N ngày, giờ Việt Nam)`; `A4` là `Xuất lúc: dd/MM/yyyy HH:mm (giờ Việt Nam)`; `A5` là `Số đơn đã thanh toán trong kỳ` và `C5` là số đó; dòng 6 trống; dòng 7 là tiêu đề cột `Gói`, `Trạng thái`, `Số lượt mua`, `Doanh thu (đồng)` ở các cột A đến D; từ dòng 8 mỗi gói một dòng; dòng ngay sau dòng gói cuối là `Tổng doanh thu` ở cột A, tổng lượt mua ở cột C, tổng doanh thu ở cột D. Không có ô gộp.
- **AC-5**: Mỗi gói đang bán (`is_active`) có một dòng, kể cả khi không bán được lượt nào (số 0 và 0). Mỗi gói đã tắt có một dòng khi và chỉ khi có ít nhất một đơn `paid` của nó trong kỳ. Cột `Trạng thái` là `Đang bán` hoặc `Đã tắt`. Tên là tên hiện tại của gói. `Số lượt mua` đếm và `Doanh thu` cộng `price` đã chốt trên từng đơn, như `byPlan` của `GET /orders/revenue`, nên admin sửa giá hay tên gói về sau không làm số cũ đổi. Các dòng sắp `Doanh thu` giảm dần, rồi tên tăng dần (theo thứ tự ký tự), rồi id của gói, nên gói không bán được nằm cuối.
- **AC-6**: Ba con số tổng luôn bằng nhau và bằng số của màn hình: ô `C5`, tổng lượt mua ở dòng tổng và `paidCount` của `GET /orders/revenue?from=<from>&to=<to>` (cùng hai ngày của kỳ); tổng doanh thu ở dòng tổng, tổng cộng các dòng gói và `paidAmount` của cùng lời gọi đó. Cả hai cũng khớp phép cộng tay `price` các đơn `paid` từ dòng thô trong cùng khoảng. Tổng vượt 2,1 tỷ đồng vẫn đúng. Kể cả khi có thanh toán đang diễn ra lúc gọi, các tổng vẫn bằng nhau.
- **AC-7**: Kỳ không có đơn `paid` nào vẫn trả 200 một file hợp lệ: `C5` là 0, mỗi gói đang bán một dòng với 0 và 0, dòng tổng là 0 và 0. Kể cả khi không có gói đang bán nào và không có đơn nào, file vẫn hợp lệ: đủ khối đầu, dòng tiêu đề cột và dòng tổng bằng 0, không có dòng gói.
- **AC-8**: `C5`, cột `Số lượt mua` và cột `Doanh thu (đồng)` là ô số thật (số nguyên, không phải chữ) có định dạng hiển thị `#,##0`. Tên gói luôn là ô chữ: tên bắt đầu bằng `=`, `+`, `-` hay `@` (ví dụ `=1+1`) vẫn hiện nguyên văn và không thành công thức. File không có công thức nào: các tổng là số đã tính ở server.
- **AC-9**: File chỉ có số tổng hợp. Không có email, tên, số điện thoại hay id của người dùng nào, không có mã đơn, id đơn hay id gói, không có mật khẩu hay mã băm, ở bất kỳ ô hay thuộc tính nào của file. Thuộc tính tài liệu (người tạo, người sửa) là hằng `Rental Management Platform`, không chứa danh tính của admin hay của máy chủ.
- **AC-10**: Phân quyền, như hai route của spec 0010. Không đăng nhập: 401 `TOKEN_MISSING`. `tenant` và `landlord`: 403 `PERMISSION_DENIED`, kể cả khi gửi `days` sai (quyền được kiểm trước tham số), kể cả khi mang token cấp trước có `order:manage`. Quyền cần là `order:report` và route gắn `@FreshAuth()`: admin vừa bị khóa với token còn hạn bị 403 `ACCOUNT_LOCKED`, admin đã bị xóa mềm bị 401 `TOKEN_INVALID`. Các trường hợp bị từ chối không đọc bảng `orders` hay `plans` và không dựng file.
- **AC-11**: Route chỉ đọc (không ghi dòng nào vào database, không khóa dòng) và không bị `GET /orders/:id` bắt nhầm (không có 400 `INVALID_ID`). Phản hồi của `GET /orders/revenue` và `GET /orders/all`, và mọi route chủ sở hữu của `src/orders/`, giữ nguyên.
- **AC-12**: Hai hàm `localDateOf` và `addDays` chuyển sang `src/common/time/app-time-zone.ts`, cạnh `startOfDay` và `startOfNextDay`, để chỉ còn một định nghĩa của "một ngày giờ Việt Nam". `GET /me/statistics` và `GET /statistics/overview` cho kết quả y như trước: test của `src/statistics` chạy lại xanh mà không sửa kỳ vọng nào.

## Decision

**Chosen option**: Option 1: Một route chỉ đọc mới trong `AdminOrdersController`, dựng file bằng `exceljs` từ đúng kết quả của `findRevenue` (cùng câu SQL với màn hình doanh thu) cộng danh sách gói đang bán

Route nhận `days` (7, 30, 90, 365), đổi thành hai ngày giờ Việt Nam, gọi lại `OrdersRepository.findRevenue` để lấy số theo gói, ghép thêm các gói đang bán chưa bán được lượt nào (từ `PlansRepository.findAllActive()`), cộng tổng từ chính các dòng gói, rồi một hàm thuần duy nhất (`revenue-workbook.ts`) dựng workbook trong bộ nhớ và trả về `Buffer`. Không migration, không biến môi trường, không mã lỗi mới, không quyền mới.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.agents/skills/nestjs-best-practices/`)

## Feature design

Quy ước chung theo 0001 đến 0019: Repository bọc Prisma, id `uuidv7()`, `timestamptz`, tiền là số nguyên đồng, tiền tố `/api/v1`, mã lỗi trong `ErrorCode`, mỗi request một đồng hồ `now` lấy ở controller. File này dùng lại `OrdersRepository` (nơi duy nhất chạm bảng `orders`) và `AdminOrdersService` của spec 0010; không có Service hay Controller mới.

**Data model**: không bảng, không cột, không chỉ mục, không migration; `schema.prisma` không đổi. Route đọc `orders` nối `plans` qua `findRevenue` (đã có) và đọc `plans` đang bán qua một hàm đọc mới.

**State transitions**: không có. Chỉ đọc.

**API surface** (tiền tố `/api/v1`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/orders/revenue/export` | GET | query tùy chọn `days`: `7`, `30`, `90`, `365` (mặc định `30`) | 200, thân là file `.xlsx`, header `Content-Type`, `Content-Disposition`, `Content-Length`, `Cache-Control` | `order:report` (chỉ admin) và `@FreshAuth()` | 400 `VALIDATION_FAILED`, 401 `TOKEN_MISSING`, 401 `TOKEN_INVALID`, 403 `PERMISSION_DENIED`, 403 `ACCOUNT_LOCKED` |

Không có mã lỗi mới. Phản hồi lỗi là JSON chuẩn của dự án.

**Bố cục sheet `Doanh thu`** (ví dụ gọi lúc 14:05 ngày 2026-11-30 với `days=7`; có ba gói đang bán):

| Ô | Nội dung |
|---|---|
| `A1` | `Doanh thu theo gói` (chữ đậm, cỡ lớn hơn) |
| `A2` | `Số liệu từ thanh toán thử, chưa phải tiền thật` |
| `A3` | `Kỳ: 24/11/2026 đến 30/11/2026 (7 ngày, giờ Việt Nam)` |
| `A4` | `Xuất lúc: 30/11/2026 14:05 (giờ Việt Nam)` |
| `A5`, `C5` | `Số đơn đã thanh toán trong kỳ`, `30` |
| dòng 6 | trống |
| dòng 7 | `Gói`, `Trạng thái`, `Số lượt mua`, `Doanh thu (đồng)` (chữ đậm, có nền) |
| dòng 8 | `Nâng cao`, `Đang bán`, `20`, `3.980.000` |
| dòng 9 | `Cơ bản`, `Đang bán`, `10`, `990.000` |
| dòng 10 | `Chuyên nghiệp`, `Đang bán`, `0`, `0` |
| dòng 11 | `Tổng doanh thu`, (trống), `30`, `4.970.000` (chữ đậm) |

Dòng tổng nằm ở dòng `8 + K` với `K` là số dòng gói. Độ rộng cột A đến D cố định (khoảng 34, 14, 16, 22 ký tự) để tên gói dài không bị cắt. Dấu chấm ngăn nghìn trong ví dụ là cách hiển thị của Excel tiếng Việt; trong file giá trị là số, định dạng `#,##0`, nên dấu ngăn thay đổi theo máy người mở.

**Quy tắc đầu vào, đầu ra và biên**:
- **Thứ tự kiểm lỗi** (như 0010): token (401), `@FreshAuth` đọc lại admin trong database (403 `ACCOUNT_LOCKED` hoặc 401 `TOKEN_INVALID`), quyền `order:report` (403), rồi tham số (400).
- **Định tuyến**: `AdminOrdersController` đã đứng trước `OrdersController`. Đường `/orders/revenue/export` có hai đoạn nên `GET /orders/:id` (một đoạn) không bắt nhầm; test vẫn gọi thật để giữ điều đó.
- **`days`**: DTO `RevenueExportQueryDto` giữ `days` là chuỗi và kiểm bằng danh sách trắng `['7', '30', '90', '365']` (mặc định `'30'`), không ép sang số trước khi kiểm: ép kiểu `Number` sẽ cho `3e1`, `0x1E`, `030` và ` 30` lọt qua thành 30. Service mới đổi sang số bằng `Number()` sau khi đã kiểm. Hai lần `days` thành mảng, không có trong danh sách, nên 400.
- **Kỳ**: hàm thuần `resolveExportPeriod(days, now)` trong `revenue-export-period.ts`: `to = localDateOf(now)`, `from = addDays(to, -(days - 1))`. Hai ngày đi vào `findRevenue` bằng `startOfDay(from)` và `startOfNextDay(to)` như `AdminOrdersService.revenue`; `findRevenue` đổi sang chuỗi ISO có `Z` bên trong (không truyền `Date` vào SQL thô).
- **Số liệu**: `findRevenue(range, 'month')` trả `byPlan` (và một `series` mà file không dùng; chấp nhận để dùng đúng một câu SQL và không sửa mã của 0010). Service chạy song song `findRevenue` và `PlansRepository.findAllActive()`. Một gói có trong `byPlan` mà không có trong danh sách đang bán là gói đã tắt. Mỗi gói đang bán không có trong `byPlan` thêm một dòng 0 và 0. Sắp bằng `compareByPlan` của service. `C5`, tổng lượt mua và tổng doanh thu đều cộng từ chính các dòng đó (`sumOf`), nên ba con số luôn bằng nhau và bằng `paidCount` và `paidAmount` mà `revenue()` cộng từ cùng `byPlan`.
- **Dựng file**: `revenue-workbook.ts` là nơi duy nhất `import` `exceljs`. Hàm `buildRevenueWorkbook(data): Promise<Buffer>` nhận dữ liệu thuần (kỳ, số dòng, `exportedAt`), không biết Prisma hay Nest, nên đổi thư viện chỉ sửa một file. Tên gói luôn gán là chuỗi, không bao giờ là đối tượng công thức. Ngày hiển thị đổi từ chuỗi `YYYY-MM-DD` bằng cắt chuỗi, không dùng `Date`; `Xuất lúc` đổi `now` sang giờ Việt Nam bằng `APP_UTC_OFFSET_MS`. File dựng hết trong bộ nhớ rồi mới gửi (vài dòng, vài kilobyte), nên lỗi giữa chừng không bao giờ gửi nửa file.
- **Header phản hồi**: `Content-Type`, `Content-Disposition` và `Content-Length` chỉ đi qua tùy chọn của `StreamableFile` (`type`, `disposition`, `length`) sau khi dựng file thành công, không qua `@Header`: `@Header` đặt header cả khi handler ném lỗi, và `res.json` của lỗi giữ nguyên `Content-Type` đã có, nên lỗi 400 sẽ mang nhãn xlsx (cùng bài học của `MediaController`). `Cache-Control: private, no-store` đi qua `@Header` như hai route của 0010 (đúng cả với lỗi).
- **Tên file**: `doanh-thu-<days>-ngay-<to>.xlsx`, chỉ ASCII nên không cần mã hóa tên. FE tự đặt tên khi lưu (xem Consequences); header chỉ là gợi ý cho công cụ khác như `curl`.
- **Giới hạn tần suất**: không gắn `@RateLimited`, như hai route của 0010 và `GET /statistics/overview`.

**Value sourcing** (mọi giá trị mà route tạo ra hay hiển thị đều có nguồn):

| Hành động | Giá trị | Nguồn |
|---|---|---|
| Route | người gọi có phải admin | `order:report` trong quyền đọc lại từ database nhờ `@FreshAuth` (admin giữ mọi quyền tính trong code) |
| Route | `days` | query `days`, danh sách trắng `7`, `30`, `90`, `365`, mặc định `30` |
| Route | thời điểm `now` | `new Date()` gọi một lần ở controller, truyền xuống Service rồi xuống hàm dựng file |
| Route | ngày `to` của kỳ | `localDateOf(now)` (ngày giờ Việt Nam, từ `APP_UTC_OFFSET_MS`) |
| Route | ngày `from` của kỳ | `addDays(to, -(days - 1))` |
| Route | cận thời gian của SQL | `startOfDay(from)` và `startOfNextDay(to)` (`src/common/time`), `findRevenue` đổi sang chuỗi ISO có `Z` |
| Route | số lượt mua và doanh thu mỗi gói | `findRevenue(...).byPlan` (đơn `paid`, `paid_at` trong khoảng, tổng `orders.price` đã chốt, đếm đơn) |
| Route | tên mỗi gói | `plans.name` hiện tại (qua `byPlan.planName`, hoặc `Plan.name` của gói đang bán chưa có đơn) |
| Route | danh sách gói đang bán | `PlansRepository.findAllActive()` (`plans.is_active = true`) |
| Route | cột `Trạng thái` | `Đang bán` nếu id gói có trong danh sách gói đang bán, ngược lại `Đã tắt` |
| Route | thứ tự dòng gói | `compareByPlan`: `paidAmount` giảm dần, tên tăng dần, id tăng dần |
| Route | `C5` và tổng lượt mua | cộng `paidCount` của các dòng gói (`sumOf`) |
| Route | tổng doanh thu | cộng `paidAmount` của các dòng gói (`sumOf`) |
| Route | ô `A3` | `from`, `to`, `days` đổi sang `dd/MM/yyyy` |
| Route | ô `A4` | `now` đổi sang giờ Việt Nam, `dd/MM/yyyy HH:mm` |
| Route | ô `A1`, `A2`, nhãn cột, `Tổng doanh thu`, tên sheet | hằng chuỗi trong `revenue-workbook.ts` |
| Route | định dạng số `#,##0`, độ rộng cột | hằng trong `revenue-workbook.ts` |
| Route | `creator` và `lastModifiedBy` của file | hằng `Rental Management Platform`; `created` và `modified` là `now` |
| Route | tên file | `doanh-thu-${days}-ngay-${to}.xlsx` |
| Route | `Content-Type`, `Content-Disposition`, `Content-Length`, `Cache-Control` | hằng loại xlsx, tên file, `buffer.length`, hằng `private, no-store` |

**Key invariants**:
- Route chỉ đọc: không ghi, không khóa dòng, không đổi `updated_at` của ai.
- Số theo gói của file đến từ `findRevenue`, cùng câu SQL với `GET /orders/revenue`: đổi cách tính doanh thu ở đó thì file đi theo mà không sửa gì thêm. File không có SQL doanh thu riêng.
- Ba con số tổng (`C5`, dòng tổng, tổng các dòng gói) đều cộng từ cùng một mảng dòng gói nên luôn bằng nhau. Dòng 0 của gói chưa bán được cộng thêm 0 nên không làm lệch tổng.
- Một "ngày" ở mọi nơi là ngày giờ Việt Nam, từ một định nghĩa duy nhất (`src/common/time/app-time-zone.ts`).
- Tiền chỉ là số nguyên đồng, tổng không bao giờ ép về `int4`; ô Excel là số thực 64 bit nên giữ chính xác mọi tổng dưới 2^53.
- File không có công thức, không có ô gộp, không có dữ liệu cá nhân: chỉ tên gói, trạng thái, hai số đếm và cộng.
- `exceljs` chỉ được `import` ở `revenue-workbook.ts`.

**Security model**:
- Cần quyền `order:report` (chỉ admin giữ, spec 0010) và `@FreshAuth()`. `@FreshAuth()` không được bỏ: token chủ trọ cấp trước spec 0010 mang `order:manage`, và `order:manage` bung ra cả `order:report`, nên chỉ quyền đọc lại từ database giữ route này ở 403 cho đến khi token cũ hết hạn.
- Không quyền mới, không migration quyền.
- Không có dữ liệu cá nhân trong file (khác `GET /orders/all`, nơi có tên và email chủ trọ): route chỉ đưa ra số tổng hợp theo gói. Dự án chưa khai phạm vi tuân thủ riêng.
- Không có nhật ký đọc và không có giới hạn tần suất (cùng lựa chọn của 0010); rủi ro nhỏ hơn danh sách vì file chỉ chứa số tổng hợp.
- File rời khỏi ứng dụng nên tự mang dòng ghi chú thanh toán thử (`A2`), vì lưu ý của FE không đi theo file.

**Configuration required**:
- Một phụ thuộc npm mới: `exceljs` (vào `dependencies`, kèm `package-lock.json`). Không biến môi trường, không dịch vụ ngoài, không seed, không migration. `Dockerfile` không đổi vì đã cài bằng `npm ci`; ảnh lớn thêm vài megabyte, bước kiểm xác nhận ảnh vẫn build được.

**Critical test scenarios** (mỗi dòng ứng với một AC):
- Happy path: chèn tay đơn của ba chủ trọ ở ba trạng thái, ba gói (một gói đã tắt có đơn trong kỳ, một gói đang bán chưa bán được lượt nào); gọi `days=7`; đọc file bằng hai cách (thư viện đọc và giải nén rồi đọc XML của sheet); các ô `A1` đến `A5`, `C5`, dòng tiêu đề, dòng gói đúng thứ tự, `Trạng thái`, dòng tổng; header phản hồi đúng, verifies **AC-1**, **AC-4**, **AC-5**
- Happy path: bốn giá trị `days` và không gửi `days` (mặc định 30) cho đúng `from`, `to`, tên file và dòng `Kỳ`; gọi lúc `2026-11-30T16:59:59.999Z` và `2026-11-30T17:00:00.000Z` cho `to` khác nhau một ngày; `paid_at` đúng mili giây quanh 00:00 giờ Việt Nam của `from` và của ngày sau `to` (vào và không vào); chạy lại với múi giờ phiên `UTC` và `America/Los_Angeles`, verifies **AC-2**, **AC-3**
- Failure case: `days=14`, `0`, `-7`, `7.5`, `abc`, rỗng, `030`, `3e1`, `0x1E`, ` 30`, `days=7&days=30`, `from=2026-11-01`, `groupBy=day` mỗi cái bị 400 `VALIDATION_FAILED` đúng tên trường, thân JSON, không có `Content-Disposition`, verifies **AC-2**
- Happy path: oracle độc lập tính bằng JavaScript từ dòng thô của bảng `orders`; `C5`, dòng tổng và tổng các dòng gói bằng `paidCount` và `paidAmount` của `GET /orders/revenue?from&to` cùng kỳ; chèn tay 30 đơn giá 100.000.000 đồng cho 3.000.000.000, không tràn; admin sửa tên và giá gói sau khi có đơn thì tên mới, số tiền theo giá cũ từng đơn; thanh toán đồng thời trong lúc gọi lặp lại, mỗi file có ba tổng bằng nhau, verifies **AC-5**, **AC-6**
- Failure case: kỳ không có đơn nào; không có gói đang bán nào và không có đơn nào (tạm tắt hết gói trên database thử); cả hai ra file hợp lệ với 0, verifies **AC-7**
- Failure case: gói tên `=1+1` và `@SUM(A1)` đọc lại là chữ; quét `xl/worksheets/sheet1.xml` không có thẻ công thức `<f>`; ô số có kiểu số và định dạng `#,##0`; quét toàn bộ văn bản trong file không có email, số điện thoại, mã đơn, id nào của dữ liệu thử; `docProps/core.xml` có người tạo là hằng, verifies **AC-8**, **AC-9**
- Auth/permission: khách 401; `tenant` và `landlord` 403 (cả khi gửi `days` sai); chủ trọ mang token giả có `order:manage` vẫn 403 nhờ `@FreshAuth`; admin vừa bị khóa 403 `ACCOUNT_LOCKED`; admin đã xóa mềm 401 `TOKEN_INVALID`; bộ đếm đọc của PostgreSQL cho thấy ca bị từ chối không đọc `orders` và `plans`; phản hồi 200 có `Cache-Control: private, no-store`, verifies **AC-10**
- Happy path: `GET /orders/revenue/export` ra 200 chứ không phải 400 `INVALID_ID`; bảng `orders` và `plans` trước và sau không đổi dòng nào; `GET /orders/revenue`, `GET /orders/all`, `GET /orders` và `GET /orders/:id` của chủ sở hữu giữ nguyên, verifies **AC-11**
- Happy path: test của `src/statistics` chạy lại xanh không sửa kỳ vọng; hai route thống kê cho cùng kết quả trước và sau khi chuyển hai hàm, verifies **AC-12**
- Điều khiển âm (bước kiểm thật, không phải test tự động): đổi `to` thành hôm qua; lùi `N` ngày thay vì `N` trừ 1; bỏ các dòng 0 của gói đang bán; tính `to` theo UTC thay vì giờ Việt Nam; ghi tên gói thành đối tượng công thức; bỏ `@FreshAuth()`; mỗi thay đổi phải bị đúng kiểm tra tương ứng bắt (nhớ rằng điều khiển âm phải đổi hành vi thật), verifies **AC-3**, **AC-5**, **AC-8**, **AC-10**
- Đo quy mô (không phải test tự động): khoảng 50 nghìn đơn trên database thử; đo thời gian `days=365` và cỡ file một lần, ghi số vào `verify.md`, không chỉnh nếu chậm vì đây là bản demo (`orders` chưa có chỉ mục `paid_at`, xem spec 0010), verifies **AC-1**

## Build plan

Theo Skateboard (bản mỏng nhất dùng được trước, rồi mới mở rộng): Mốc 1 cho admin tải được file đầy đủ nội dung ngay (đủ để kiểm bằng mắt), Mốc 2 kiểm thật trên database thử và viết tài liệu cho FE. Mỗi mốc là một lần `/develop` rồi dừng cho bạn review. Quy tắc tài liệu sống: cập nhật `docs/api/api-for-frontend.md` ngay trong lần làm (Postman đã bỏ từ 2026-11-16).

**Mốc 1: route trả file đầy đủ**
1. Thử thư viện trước khi viết gì khác: cài `exceljs`, một test Jest dựng workbook ba dòng, đọc lại bằng hai cách (chính thư viện, và giải nén rồi đọc XML), chạy `nest build` và `npm audit`, ghi kết quả. Nếu `import` kiểu CommonJS dưới Jest 30 hay `nest build` hỏng, hoặc `npm audit` báo lỗ hổng mức cao trong phần phụ thuộc đi vào image, dừng và hỏi bạn có đổi sang `write-excel-file` (phương án hạng nhì) không, rồi sửa spec này, satisfies **AC-1**
2. Chuyển `localDateOf` và `addDays` từ `src/statistics/stat-period.ts` sang `src/common/time/app-time-zone.ts` kèm các ca test của chúng sang `app-time-zone.spec.ts`; `stat-period.ts` import chúng cho chính nó và xuất lại để không file nào khác của `src/statistics` phải đổi; chạy `npm test -- src/statistics src/common`, satisfies **AC-12**
3. `revenue-export-period.ts` (`REVENUE_EXPORT_DAYS`, `resolveExportPeriod(days, now)`) và `RevenueExportQueryDto` (kiểm chuỗi bằng danh sách trắng, mặc định `'30'`) kèm test đơn vị (bốn kỳ, ranh giới 16:59:59.999Z và 17:00:00.000Z, năm nhuận, mọi giá trị sai của AC-2), satisfies **AC-2**, **AC-3**
4. `PlansRepository.findAllActive()` (mọi gói `is_active = true`, theo `PLAN_ORDER`, không phân trang) kèm test; chỉ thêm một hàm đọc, không đổi hành vi nào của `src/plans`, satisfies **AC-5**
5. `revenue-workbook.ts`: `buildRevenueWorkbook(data): Promise<Buffer>` theo bố cục ở trên (ô cố định, nhãn tiếng Việt, ô số có `#,##0`, tên gói luôn là chuỗi, người tạo là hằng, không công thức, không ô gộp) kèm test đọc lại từng ô (kể cả kỳ rỗng, không có gói nào, tên `=1+1`), satisfies **AC-4**, **AC-7**, **AC-8**, **AC-9**
6. `AdminOrdersService.revenueExport(query, now)`: kỳ, `Promise.all` của `findRevenue` và `findAllActive`, ghép dòng 0, trạng thái, sắp bằng `compareByPlan`, cộng bằng `sumOf`, gọi hàm dựng file, tên file; kèm test đơn vị (dòng 0, gói đã tắt có đơn, thứ tự, ba tổng bằng nhau, kỳ rỗng), satisfies **AC-5**, **AC-6**, **AC-7**
7. `GET /orders/revenue/export` trong `AdminOrdersController`: `@RequirePermissions('order:report')`, `@FreshAuth()`, `@Header('Cache-Control', 'private, no-store')`, không `@RateLimited`; lấy `now` một lần ở controller; trả `StreamableFile` với `type`, `disposition`, `length`; thêm vào test duyệt route của controller (quyền, `@FreshAuth`, không `@RateLimited`, header) và test HTTP thật bằng supertest (200 bytes là một file zip hợp lệ, 400 JSON không mang header của file, không bị `GET /orders/:id` bắt), satisfies **AC-1**, **AC-10**, **AC-11**

**Mốc 2: kiểm thật và tài liệu**
8. Kiểm thật trên database thử `rental_management_verify` theo Critical test scenarios (oracle độc lập từ dòng thô, file đọc bằng công cụ thứ hai: Python `openpyxl` trong một môi trường ảo tạm nếu cài được, không thì giải nén và đọc XML; ranh giới mili giây; ba múi giờ phiên; tổng vượt 2,1 tỷ; gói tắt có đơn; đổi tên và giá gói; token cũ `order:manage`; admin bị khóa và bị xóa mềm; thanh toán đồng thời; các điều khiển âm) và đo quy mô một lần ở khoảng 50 nghìn đơn (ghi số, không chỉnh); xác nhận image Docker vẫn build được với `exceljs`; viết `verify.md`, satisfies **AC-1** đến **AC-12**
9. Tài liệu: `docs/api/api-for-frontend.md` thêm mục 6.45 `Xuất Excel doanh thu (admin)` (cách tải: gọi bằng `fetch` kèm token, đọc `blob`, FE tự đặt tên file `doanh-thu-<days>-ngay-<to>.xlsx` vì `Content-Disposition` không đọc được qua CORS, lỗi là JSON nên phải kiểm `response.ok` trước khi coi là file, kỳ gồm cả hôm nay nên số có thể còn tăng, file là thanh toán thử, cách đối chiếu với `GET /orders/revenue?from&to` bằng hai ngày ghi ở ô `A3`), một dòng trỏ sang mục 6.38, bảng quyền ở mục 5, mục 10 và nhật ký thay đổi, satisfies **AC-1**, **AC-3**, **AC-10**

## Consequences

**Positive**:
- Admin mang được doanh thu theo gói ra file Excel, chọn kỳ bằng một lựa chọn, mà không phải chép số từ màn hình.
- Số trong file khớp màn hình vì cùng một câu SQL; đổi cách tính doanh thu ở spec 0010 (hay hàng 28) thì file tự đi theo.
- Không bảng, migration, biến môi trường, quyền hay mã lỗi mới. Phần dựng file là một hàm thuần nên đổi thư viện Excel chỉ sửa một file.
- File không có dữ liệu cá nhân, nên rủi ro rò rỉ thấp hơn các route đọc khác của admin.

**Negative / tradeoffs**:
- Thêm một phụ thuộc lớn (`exceljs`). Theo hiểu biết của tôi (chưa kiểm trực tiếp ngày hôm nay) nó có cây phụ thuộc nặng và bảo trì chậm, bản ổn định cuối là 4.4.0 từ năm 2023. Bước 1 của Mốc 1 kiểm điều này trước khi viết thêm gì.
- `Content-Disposition` không đọc được qua CORS khi FE gọi từ nguồn khác (cấu hình CORS chưa có `exposedHeaders`). FE phải tự đặt tên file. Muốn server đặt tên thì thêm `exposedHeaders: ['Content-Disposition']` ở `src/app.factory.ts` (ngoài `src/orders`, cần bạn đồng ý, xem Follow-up).
- Kỳ gồm cả hôm nay, nên hai lần tải trong cùng một ngày có thể ra hai số khác nhau; file ghi `Xuất lúc` để biết file chụp lúc nào.
- `findRevenue` luôn tính cả `series` dù file không dùng; chi phí thêm không đáng kể ở quy mô này, đổi lấy việc không sửa mã của 0010 và không có SQL doanh thu thứ hai.
- Hai lần đọc (`findRevenue` và `findAllActive`) không cùng một ảnh chụp dữ liệu. Nếu admin bật hay tắt một gói đúng lúc đó, một dòng 0 có thể có hay không; các tổng không bao giờ lệch vì dòng 0 cộng 0.
- Route nhận `days` còn `GET /orders/revenue` nhận `from` và `to`, nên muốn đối chiếu FE phải đọc hai ngày ở ô `A3` rồi gọi màn hình bằng chúng.
- File dựng hoàn toàn trong bộ nhớ, không stream: ổn vì chỉ vài dòng (số gói), sẽ không ổn nếu sau này file thành danh sách đơn.
- Không có nhật ký đọc và không có giới hạn tần suất; mỗi lần gọi còn đọc thêm một dòng `users` cho `@FreshAuth` và một câu SQL doanh thu quét `orders` (chưa có chỉ mục `paid_at`, xem 0010).
- Chạm hai module ngoài `src/orders` (cả hai chỉ thêm, cần bạn đồng ý): `PlansRepository.findAllActive()` và việc chuyển hai hàm ngày sang `src/common/time`.

**Neutral**:
- Thêm các file: `revenue-export-period.ts`, `revenue-workbook.ts`, `dto/revenue-export-query.dto.ts` và test cạnh chúng trong `src/orders/`; một hàm `findAllActive` trong `src/plans/`; hai hàm ngày chuyển nhà.
- Quyền `order:report` giữ nguyên, nên không migration quyền.
- Số `0020` không trùng spec nào. Spec này đóng mục "xuất CSV" mà 0010 đã hoãn, ở dạng Excel và chỉ cho mục doanh thu theo gói.

## Follow-up

- [ ] Bước 1 của Mốc 1 là cổng quyết định thư viện: nếu `exceljs` không qua (import, build, audit), hỏi bạn rồi đổi sang `write-excel-file`, và sửa lại mục Decision và Rationale của spec này.
- [ ] Sau khi build, `/sync` cập nhật: `src/orders/AGENTS.md` (route mới, `revenue-workbook.ts` là nơi duy nhất `import` `exceljs`, `exceljs` không dùng ở nơi khác), `AGENTS.md` gốc (dòng Stack nhắc `exceljs`), `src/common/AGENTS.md` (hai hàm ngày mới ở `src/common/time`), `src/statistics/AGENTS.md` (ghi chú "chuyển sang `src/common/`" nay đã làm cho hai hàm ngày, còn `stat-metric.ts` ở lại), và spec 0010 (mục Follow-up ghi xuất file đã đi vào spec này; hàng 17 vẫn `done`).
- [ ] Bạn đã từ chối tìm Agent Skills và MCP server cho `exceljs` (2026-11-30). `/sync` ghi vào dòng `Declined:` của `AGENTS.md` để các bước sau không hỏi lại.
- [ ] Hoãn, thêm lại bằng `/scope` khi cần: xuất CSV; sheet doanh thu theo từng ngày; doanh thu theo từng chủ trọ và so với kỳ trước (hàng 28, nếu làm thì cập nhật cột của file); chọn `from` và `to` tự do; server đặt tên file (cần thêm `exposedHeaders` ở `src/app.factory.ts`); xuất danh sách đơn của `GET /orders/all` (sẽ có dữ liệu cá nhân và cần quyết định riêng); nhật ký đọc và giới hạn tần suất cho route xuất.
- [ ] Khi có thanh toán thật, bỏ dòng ghi chú `A2` và đổi chữ "thanh toán thử" trong tài liệu FE.
- [ ] Hàng 30 của `docs/scope/scope.md`: `/architect` cập nhật sang dạng sẵn sàng build sau khi bạn xác nhận spec.

## Rationale

Lý giải và các phương án: xem [rationale.md](rationale.md).
