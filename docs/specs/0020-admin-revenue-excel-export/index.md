# 0020. Admin xuất file Excel doanh thu theo gói

**Date**: 2026-11-30
**Updated**: 2026-12-01 (đổi cách chọn kỳ xuất, bỏ `days`; Mốc 3 và 4)
**Status**: Accepted

## Summary

Admin đã tải được file Excel doanh thu theo gói, nhưng chỉ chọn được bốn kỳ cố định (7, 30, 90, 365 ngày gần nhất). Spec này bỏ cách đó và cho chọn kỳ theo sáu cách: khoảng ngày, một tháng, một quý, khoảng tháng, một năm, khoảng năm. Server tự đổi mỗi cách thành hai ngày giờ Việt Nam (tính cả tháng nhuận và quý dương lịch) rồi dùng đúng câu SQL của `GET /orders/revenue`, nên số trong file vẫn khớp màn hình. File vẫn là một bảng doanh thu theo gói cho cả kỳ; chỉ dòng `Kỳ` và tên file đổi theo cách chọn. Đây là thay đổi phá vỡ: `days` không còn được nhận, FE phải gửi `type`. Không bảng, cột hay migration mới, không thư viện mới. Tiền vẫn là tiền của thanh toán thử và file tự ghi rõ điều đó.

## Requirements

**User stories**:
- Là admin, tôi muốn chọn kỳ xuất theo khoảng ngày, một tháng, một quý, khoảng tháng, một năm hoặc khoảng năm và tải về một file Excel doanh thu theo gói, để lấy đúng kỳ báo cáo mà không phải tự tính ngày đầu và ngày cuối.
- Là admin, tôi muốn số trong file bằng đúng số trên màn hình doanh thu của cùng kỳ, để không phải đối chiếu hai nguồn.
- Là admin, tôi muốn file tự nói rõ nó là kỳ nào, xuất lúc nào và tiền là của thanh toán thử, để file đi xa khỏi ứng dụng vẫn không bị hiểu nhầm.

**Acceptance criteria** (hợp đồng build, mỗi điều kiểm được riêng):
- **AC-1**: `GET /orders/revenue/export` với `type` là một trong sáu giá trị `dayRange`, `month`, `quarter`, `monthRange`, `year`, `yearRange` cùng các tham số của loại đó (AC-2) trả 200 và thân là các byte của một file `.xlsx` mở được (một workbook, một sheet tên `Doanh thu`). Phản hồi có `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `Content-Disposition: attachment; filename="<tên>"` với `<tên>` theo bảng tên file ở mục Feature design (chỉ ký tự ASCII, ví dụ `doanh-thu-quy-2026-Q4.xlsx`), `Content-Length` bằng đúng số byte của file, và `Cache-Control: private, no-store`. Thân không phải JSON.
- **AC-2**: Tham số của từng loại, mọi tham số là chuỗi và phải đúng mẫu từng ký tự:
  - `dayRange`: `from` và `to` (`YYYY-MM-DD`, ngày có thật trên lịch, năm 2000 đến 2100, `from` không sau `to`).
  - `month`: `month` (`YYYY-MM`, tháng 01 đến 12, năm 2000 đến 2100).
  - `quarter`: `year` (`YYYY`, 2000 đến 2100) và `quarter` (`1`, `2`, `3` hoặc `4`).
  - `monthRange`: `fromMonth` và `toMonth` (`YYYY-MM`, `fromMonth` không sau `toMonth`).
  - `year`: `year`.
  - `yearRange`: `fromYear` và `toYear` (`YYYY`, 2000 đến 2100, `fromYear` không sau `toYear`).

  Hai đầu bằng nhau là hợp lệ (một ngày, một tháng, một năm). Không ép sang số: `2026-1`, `026`, ` 2026`, `2026.0`, `1e3`, `0x7EA`, `Q4`, `quarter=04` và gửi hai lần một tham số đều bị từ chối. Thiếu `type`, `type` lạ hay rỗng, thiếu tham số của loại, tham số của loại khác (ví dụ `type=month&year=2026`), hay tham số lạ (`groupBy`, `status`) bị 400 `VALIDATION_FAILED` kèm tên trường sai (thiếu hay sai `type` thì báo ở `type`). Kỳ ngược bị 400 ở trường kết thúc: `to`, `toMonth` hoặc `toYear`. `days` không còn được nhận: `days=30` bị 400 ở trường `days`, và gọi không tham số nào bị 400 ở trường `type`. Thân của lỗi là JSON như mọi lỗi khác và không mang `Content-Type` hay `Content-Disposition` của file.
- **AC-3**: Kỳ là các ngày lịch giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7) tính cả hai đầu, suy ra từ tham số bằng lịch, không phụ thuộc đồng hồ của máy chủ:
  - `dayRange`: `from` đến `to`.
  - `month`: ngày 1 đến ngày cuối của tháng (28, 29 khi năm nhuận, 30 hoặc 31). Ví dụ `month=2028-02` là 2028-02-01 đến 2028-02-29 (29 ngày).
  - `quarter` (quý dương lịch): quý 1 là 01/01 đến 31/03, quý 2 là 01/04 đến 30/06, quý 3 là 01/07 đến 30/09, quý 4 là 01/10 đến 31/12. Ví dụ `year=2026&quarter=4` là 2026-10-01 đến 2026-12-31 (92 ngày).
  - `monthRange`: ngày 1 của `fromMonth` đến ngày cuối của `toMonth`. Ví dụ `2026-11` đến `2027-02` là 2026-11-01 đến 2027-02-28 (120 ngày).
  - `year`: 01/01 đến 31/12.
  - `yearRange`: 01/01 của `fromYear` đến 31/12 của `toYear`.

  Kỳ đang diễn ra (có cả hôm nay) hay nằm hoàn toàn ở tương lai đều hợp lệ: đơn chỉ được tính tới lúc xuất, kỳ ở tương lai ra file hợp lệ toàn 0. Đơn được tính khi là đơn `paid` có `paid_at` từ 00:00:00.000 giờ Việt Nam của ngày đầu (gồm) đến 00:00:00.000 giờ Việt Nam của ngày sau ngày cuối (không gồm). Ví dụ đơn trả lúc `2026-09-30T17:00:00.000Z` (00:00 ngày 01/10 giờ Việt Nam) thuộc quý 4 và không thuộc quý 3 của 2026; đơn trả lúc `2026-12-31T16:59:59.999Z` thuộc năm 2026 còn đơn lúc `2026-12-31T17:00:00.000Z` thuộc năm 2027. Kết quả không đổi dù múi giờ phiên của database là gì.
- **AC-4**: Sheet `Doanh thu` có bố cục cố định, dùng nhãn tiếng Việt, và các ô sau luôn ở đúng chỗ: `A1` là `Doanh thu theo gói`; `A2` là `Số liệu từ thanh toán thử, chưa phải tiền thật`; `A3` là dòng kỳ theo loại (bên dưới); `A4` là `Xuất lúc: dd/MM/yyyy HH:mm (giờ Việt Nam)`; `A5` là `Số đơn đã thanh toán trong kỳ` và `C5` là số đó; dòng 6 trống; dòng 7 là tiêu đề cột `Gói`, `Trạng thái`, `Số lượt mua`, `Doanh thu (đồng)` ở các cột A đến D; từ dòng 8 mỗi gói một dòng; dòng ngay sau dòng gói cuối là `Tổng doanh thu` ở cột A, tổng lượt mua ở cột C, tổng doanh thu ở cột D. Không có ô gộp. Dòng kỳ ở `A3` luôn kết thúc bằng hai ngày thật của kỳ để đối chiếu với màn hình doanh thu:
  - `dayRange`: `Kỳ: dd/MM/yyyy đến dd/MM/yyyy (N ngày, giờ Việt Nam)`.
  - `month`: `Kỳ: tháng MM/yyyy (dd/MM/yyyy đến dd/MM/yyyy, N ngày, giờ Việt Nam)`, ví dụ `Kỳ: tháng 11/2026 (01/11/2026 đến 30/11/2026, 30 ngày, giờ Việt Nam)`.
  - `quarter`: `Kỳ: quý Q/yyyy (dd/MM/yyyy đến dd/MM/yyyy, N ngày, giờ Việt Nam)`.
  - `monthRange`: `Kỳ: tháng MM/yyyy đến tháng MM/yyyy (dd/MM/yyyy đến dd/MM/yyyy, N ngày, giờ Việt Nam)`.
  - `year`: `Kỳ: năm yyyy (dd/MM/yyyy đến dd/MM/yyyy, N ngày, giờ Việt Nam)`.
  - `yearRange`: `Kỳ: năm yyyy đến năm yyyy (dd/MM/yyyy đến dd/MM/yyyy, N ngày, giờ Việt Nam)`.
- **AC-5**: Mỗi gói đang bán (`is_active`) có một dòng, kể cả khi không bán được lượt nào (số 0 và 0). Mỗi gói đã tắt có một dòng khi và chỉ khi có ít nhất một đơn `paid` của nó trong kỳ. Cột `Trạng thái` là `Đang bán` hoặc `Đã tắt`. Tên là tên hiện tại của gói. `Số lượt mua` đếm và `Doanh thu` cộng `price` đã chốt trên từng đơn, như `byPlan` của `GET /orders/revenue`, nên admin sửa giá hay tên gói về sau không làm số cũ đổi. Các dòng sắp `Doanh thu` giảm dần, rồi tên tăng dần (theo thứ tự ký tự), rồi id của gói, nên gói không bán được nằm cuối.
- **AC-6**: Ba con số tổng luôn bằng nhau và bằng số của màn hình: ô `C5`, tổng lượt mua ở dòng tổng và `paidCount` của `GET /orders/revenue?from=<from>&to=<to>` (cùng hai ngày của kỳ); tổng doanh thu ở dòng tổng, tổng cộng các dòng gói và `paidAmount` của cùng lời gọi đó. Cả hai cũng khớp phép cộng tay `price` các đơn `paid` từ dòng thô trong cùng khoảng. Tổng vượt 2,1 tỷ đồng vẫn đúng. Kể cả khi có thanh toán đang diễn ra lúc gọi, các tổng vẫn bằng nhau.
- **AC-7**: Kỳ không có đơn `paid` nào vẫn trả 200 một file hợp lệ: `C5` là 0, mỗi gói đang bán một dòng với 0 và 0, dòng tổng là 0 và 0. Kể cả khi không có gói đang bán nào và không có đơn nào, file vẫn hợp lệ: đủ khối đầu, dòng tiêu đề cột và dòng tổng bằng 0, không có dòng gói.
- **AC-8**: `C5`, cột `Số lượt mua` và cột `Doanh thu (đồng)` là ô số thật (số nguyên, không phải chữ) có định dạng hiển thị `#,##0`. Tên gói luôn là ô chữ: tên bắt đầu bằng `=`, `+`, `-` hay `@` (ví dụ `=1+1`) vẫn hiện nguyên văn và không thành công thức. File không có công thức nào: các tổng là số đã tính ở server.
- **AC-9**: File chỉ có số tổng hợp. Không có email, tên, số điện thoại hay id của người dùng nào, không có mã đơn, id đơn hay id gói, không có mật khẩu hay mã băm, ở bất kỳ ô hay thuộc tính nào của file. Thuộc tính tài liệu (người tạo, người sửa) là hằng `Rental Management Platform`, không chứa danh tính của admin hay của máy chủ.
- **AC-10**: Phân quyền, như hai route của spec 0010. Không đăng nhập: 401 `TOKEN_MISSING`. `tenant` và `landlord`: 403 `PERMISSION_DENIED`, kể cả khi gửi tham số sai (quyền được kiểm trước tham số), kể cả khi mang token cấp trước có `order:manage`. Quyền cần là `order:report` và route gắn `@FreshAuth()`: admin vừa bị khóa với token còn hạn bị 403 `ACCOUNT_LOCKED`, admin đã bị xóa mềm bị 401 `TOKEN_INVALID`. Các trường hợp bị từ chối không đọc bảng `orders` hay `plans` và không dựng file.
- **AC-11**: Route chỉ đọc (không ghi dòng nào vào database, không khóa dòng) và không bị `GET /orders/:id` bắt nhầm (không có 400 `INVALID_ID`). Phản hồi của `GET /orders/revenue` và `GET /orders/all`, và mọi route chủ sở hữu của `src/orders/`, giữ nguyên.
- **AC-12**: Hai hàm `localDateOf` và `addDays` chuyển sang `src/common/time/app-time-zone.ts`, cạnh `startOfDay` và `startOfNextDay`, để chỉ còn một định nghĩa của "một ngày giờ Việt Nam". `GET /me/statistics` và `GET /statistics/overview` cho kết quả y như trước: test của `src/statistics` chạy lại xanh mà không sửa kỳ vọng nào. (Đã xong ở Mốc 1.)
- **AC-13**: Mọi kỳ chọn bằng `month`, `quarter`, `monthRange`, `year` hay `yearRange` cho đúng số liệu (`C5`, từng dòng gói, dòng tổng) như `dayRange` của hai ngày tương ứng; chỉ ô `A3` và tên file khác. Ví dụ `type=month&month=2026-11` giống `type=dayRange&from=2026-11-01&to=2026-11-30` ở mọi ô số và mọi dòng gói.

## Decision

**Chosen option**: Option 1: Một route chỉ đọc mới trong `AdminOrdersController`, dựng file bằng `exceljs` từ đúng kết quả của `findRevenue` (cùng câu SQL với màn hình doanh thu) cộng danh sách gói đang bán

Route nhận `type` cùng các tham số của loại đó (sáu loại ở AC-2), một hàm lịch thuần (`resolveExportPeriod`) đổi chúng thành hai ngày giờ Việt Nam kèm nhãn kỳ và tên file, gọi lại `OrdersRepository.findRevenue` để lấy số theo gói, ghép thêm các gói đang bán chưa bán được lượt nào (từ `PlansRepository.findAllActive()`), cộng tổng từ chính các dòng gói, rồi một hàm thuần duy nhất (`revenue-workbook.ts`) dựng workbook trong bộ nhớ và trả về `Buffer`. Cách chọn kỳ do server tính (không để FE tự tính tháng, quý, năm nhuận) và thay hẳn cách `days` cũ. Không migration, không biến môi trường, không mã lỗi mới, không quyền mới.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.agents/skills/nestjs-best-practices/`)

## Feature design

Quy ước chung theo 0001 đến 0019: Repository bọc Prisma, id `uuidv7()`, `timestamptz`, tiền là số nguyên đồng, tiền tố `/api/v1`, mã lỗi trong `ErrorCode`, mỗi request một đồng hồ `now` lấy ở controller. File này dùng lại `OrdersRepository` (nơi duy nhất chạm bảng `orders`) và `AdminOrdersService` của spec 0010; không có Service hay Controller mới.

**Data model**: không bảng, không cột, không chỉ mục, không migration; `schema.prisma` không đổi. Route đọc `orders` nối `plans` qua `findRevenue` (đã có) và đọc `plans` đang bán qua một hàm đọc mới.

**State transitions**: không có. Chỉ đọc.

**API surface** (tiền tố `/api/v1`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/orders/revenue/export` | GET | query: `type` (bắt buộc, một trong `dayRange`, `month`, `quarter`, `monthRange`, `year`, `yearRange`) và tham số của loại đó (bảng dưới) | 200, thân là file `.xlsx`, header `Content-Type`, `Content-Disposition`, `Content-Length`, `Cache-Control` | `order:report` (chỉ admin) và `@FreshAuth()` | 400 `VALIDATION_FAILED`, 401 `TOKEN_MISSING`, 401 `TOKEN_INVALID`, 403 `PERMISSION_DENIED`, 403 `ACCOUNT_LOCKED` |

Không có mã lỗi mới. Phản hồi lỗi là JSON chuẩn của dự án.

**Tham số theo loại kỳ** (mỗi loại chỉ nhận đúng các tham số của nó, tham số nào khác là 400):

| `type` | Tham số bắt buộc | Mẫu | Kỳ |
|---|---|---|---|
| `dayRange` | `from`, `to` | `YYYY-MM-DD` | `from` đến `to` |
| `month` | `month` | `YYYY-MM` | cả tháng đó |
| `quarter` | `year`, `quarter` | `YYYY`, `1` đến `4` | cả quý đó (quý dương lịch) |
| `monthRange` | `fromMonth`, `toMonth` | `YYYY-MM` | từ ngày 1 của `fromMonth` đến ngày cuối của `toMonth` |
| `year` | `year` | `YYYY` | cả năm đó |
| `yearRange` | `fromYear`, `toYear` | `YYYY` | từ 01/01 của `fromYear` đến 31/12 của `toYear` |

**Tên file** (chỉ ASCII; `<d>` là ngày `YYYY-MM-DD`):

| `type` | Tên file | Ví dụ |
|---|---|---|
| `dayRange` | `doanh-thu-<from>-den-<to>.xlsx` | `doanh-thu-2026-11-01-den-2026-11-30.xlsx` |
| `month` | `doanh-thu-thang-<YYYY-MM>.xlsx` | `doanh-thu-thang-2026-11.xlsx` |
| `quarter` | `doanh-thu-quy-<YYYY>-Q<q>.xlsx` | `doanh-thu-quy-2026-Q4.xlsx` |
| `monthRange` | `doanh-thu-thang-<fromMonth>-den-<toMonth>.xlsx` | `doanh-thu-thang-2026-10-den-2026-12.xlsx` |
| `year` | `doanh-thu-nam-<YYYY>.xlsx` | `doanh-thu-nam-2026.xlsx` |
| `yearRange` | `doanh-thu-nam-<fromYear>-den-<toYear>.xlsx` | `doanh-thu-nam-2024-den-2026.xlsx` |

**Bố cục sheet `Doanh thu`** (ví dụ `type=dayRange`, `from=2026-11-24`, `to=2026-11-30`, xuất lúc 14:05 ngày 2026-11-30; có ba gói đang bán):

| Ô | Nội dung |
|---|---|
| `A1` | `Doanh thu theo gói` (chữ đậm, cỡ lớn hơn) |
| `A2` | `Số liệu từ thanh toán thử, chưa phải tiền thật` |
| `A3` | `Kỳ: 24/11/2026 đến 30/11/2026 (7 ngày, giờ Việt Nam)` (với `type=quarter&year=2026&quarter=4` là `Kỳ: quý 4/2026 (01/10/2026 đến 31/12/2026, 92 ngày, giờ Việt Nam)`) |
| `A4` | `Xuất lúc: 30/11/2026 14:05 (giờ Việt Nam)` |
| `A5`, `C5` | `Số đơn đã thanh toán trong kỳ`, `30` |
| dòng 6 | trống |
| dòng 7 | `Gói`, `Trạng thái`, `Số lượt mua`, `Doanh thu (đồng)` (chữ đậm, có nền) |
| dòng 8 | `Nâng cao`, `Đang bán`, `20`, `3.980.000` |
| dòng 9 | `Cơ bản`, `Đang bán`, `10`, `990.000` |
| dòng 10 | `Chuyên nghiệp`, `Đang bán`, `0`, `0` |
| dòng 11 | `Tổng doanh thu`, (trống), `30`, `4.970.000` (chữ đậm) |

Dòng tổng nằm ở dòng `8 + K` với `K` là số dòng gói. Độ rộng cột A đến D cố định (khoảng 34, 14, 16, 22 ký tự) để tên gói dài không bị cắt. Dấu chấm ngăn nghìn trong ví dụ là cách hiển thị của Excel tiếng Việt; trong file giá trị là số, định dạng `#,##0`, nên dấu ngăn thay đổi theo máy người mở. Với kỳ dài, cột `A3` dài hơn cột A nhưng chữ tràn sang các ô bên phải (ô trống, không gộp).

**Quy tắc đầu vào, đầu ra và biên**:
- **Thứ tự kiểm lỗi** (như 0010): token (401), `@FreshAuth` đọc lại admin trong database (403 `ACCOUNT_LOCKED` hoặc 401 `TOKEN_INVALID`), quyền `order:report` (403), rồi tham số (400, gồm cả kỳ ngược), và luôn trước mọi lần đọc `orders` hay `plans`.
- **Định tuyến**: `AdminOrdersController` đã đứng trước `OrdersController`. Đường `/orders/revenue/export` có hai đoạn nên `GET /orders/:id` (một đoạn) không bắt nhầm; test vẫn gọi thật để giữ điều đó.
- **Tham số của kỳ**: DTO `RevenueExportQueryDto` giữ mọi tham số là chuỗi và kiểm bằng mẫu đúng từng ký tự, không ép sang số trước khi kiểm (ép kiểu `Number` cho `3e1`, `0x7EA` và ` 2026` lọt qua). `type` kiểm bằng danh sách trắng sáu giá trị. Tham số của loại khác bị từ chối ở chính DTO (loại nào nhận tham số nào nằm ở bảng trên). Hai lần một tham số thành mảng, không khớp mẫu, nên 400. Năm nằm trong 2000 đến 2100 (cùng khoảng với `IsCalendarDate` của các route thống kê). Kỳ ngược báo ở trường kết thúc (`to`, `toMonth`, `toYear`).
- **Kỳ**: hàm thuần `resolveExportPeriod(query)` trong `revenue-export-period.ts`, không dùng đồng hồ: `dayRange` lấy nguyên; `month` là ngày 1 đến ngày liền trước ngày 1 của tháng sau (`addDays(…, -1)`, nên tháng 2 nhuận và tháng 30 hay 31 ngày đúng theo lịch); `quarter` là tháng đầu `3 × (q − 1) + 1` đến tháng cuối `3 × q`; `monthRange`, `year`, `yearRange` theo cùng cách. Trả `from`, `to`, `days` (số ngày lịch tính cả hai đầu), cùng nhãn kỳ và tên file của loại đó. Hai ngày đi vào `findRevenue` bằng `startOfDay(from)` và `startOfNextDay(to)` như `AdminOrdersService.revenue`; `findRevenue` đổi sang chuỗi ISO có `Z` bên trong (không truyền `Date` vào SQL thô).
- **Kỳ không bị chặn theo thời gian**: kỳ đang diễn ra hoặc ở tương lai đều hợp lệ (không giới hạn thêm độ dài kỳ ngoài khoảng năm 2000 đến 2100, vì file chỉ có số tổng hợp). `Xuất lúc` ở `A4` cho biết file chụp lúc nào.
- **Số liệu**: `findRevenue(range, 'month')` trả `byPlan` (và một `series` mà file không dùng; chấp nhận để dùng đúng một câu SQL và không sửa mã của 0010). Service chạy song song `findRevenue` và `PlansRepository.findAllActive()`. Một gói có trong `byPlan` mà không có trong danh sách đang bán là gói đã tắt. Mỗi gói đang bán không có trong `byPlan` thêm một dòng 0 và 0. Sắp bằng `compareByPlan` của service. `C5`, tổng lượt mua và tổng doanh thu đều cộng từ chính các dòng đó (`sumOf`), nên ba con số luôn bằng nhau và bằng `paidCount` và `paidAmount` mà `revenue()` cộng từ cùng `byPlan`.
- **Dựng file**: `revenue-workbook.ts` là nơi duy nhất `import` `exceljs`. Hàm `buildRevenueWorkbook(data): Promise<Buffer>` nhận dữ liệu thuần (kỳ kèm nhãn, số dòng, `exportedAt`), không biết Prisma hay Nest, nên đổi thư viện chỉ sửa một file. Tên gói luôn gán là chuỗi, không bao giờ là đối tượng công thức. Ngày hiển thị đổi từ chuỗi `YYYY-MM-DD` bằng cắt chuỗi, không dùng `Date`; `Xuất lúc` đổi `now` sang giờ Việt Nam bằng `APP_UTC_OFFSET_MS`. File dựng hết trong bộ nhớ rồi mới gửi (vài dòng, vài kilobyte), nên lỗi giữa chừng không bao giờ gửi nửa file.
- **Header phản hồi**: `Content-Type`, `Content-Disposition` và `Content-Length` chỉ đi qua tùy chọn của `StreamableFile` (`type`, `disposition`, `length`) sau khi dựng file thành công, không qua `@Header`: `@Header` đặt header cả khi handler ném lỗi, và `res.json` của lỗi giữ nguyên `Content-Type` đã có, nên lỗi 400 sẽ mang nhãn xlsx (cùng bài học của `MediaController`). `Cache-Control: private, no-store` đi qua `@Header` như hai route của 0010 (đúng cả với lỗi).
- **Tên file**: theo bảng ở trên, chỉ ASCII nên không cần mã hóa tên. FE tự đặt tên khi lưu (xem Consequences); header chỉ là gợi ý cho công cụ khác như `curl`.
- **Giới hạn tần suất**: không gắn `@RateLimited`, như hai route của 0010 và `GET /statistics/overview`.

**Value sourcing** (mọi giá trị mà route tạo ra hay hiển thị đều có nguồn):

| Hành động | Giá trị | Nguồn |
|---|---|---|
| Route | người gọi có phải admin | `order:report` trong quyền đọc lại từ database nhờ `@FreshAuth` (admin giữ mọi quyền tính trong code) |
| Route | loại kỳ | query `type`, danh sách trắng `dayRange`, `month`, `quarter`, `monthRange`, `year`, `yearRange`, bắt buộc |
| Route | tham số của kỳ (`from`, `to`, `month`, `year`, `quarter`, `fromMonth`, `toMonth`, `fromYear`, `toYear`) | query, mẫu chuỗi đúng từng ký tự, chỉ những tham số của loại đã chọn |
| Route | ngày `from` và `to` của kỳ | `resolveExportPeriod(query)`: tính bằng lịch từ tham số (ngày đầu của tháng, quý hay năm đầu tiên; ngày cuối của tháng, quý hay năm cuối cùng); `dayRange` lấy nguyên; không dùng đồng hồ |
| Route | số ngày `N` của kỳ | số ngày lịch từ `from` đến `to` tính cả hai đầu |
| Route | nhãn kỳ ở `A3` (`tháng MM/yyyy`, `quý Q/yyyy`, `năm yyyy`) | hằng chữ của từng loại cộng giá trị tham số |
| Route | thời điểm `now` | `new Date()` gọi một lần ở controller, truyền xuống Service rồi xuống hàm dựng file; chỉ dùng cho `A4` và thuộc tính `created`, `modified` |
| Route | cận thời gian của SQL | `startOfDay(from)` và `startOfNextDay(to)` (`src/common/time`), `findRevenue` đổi sang chuỗi ISO có `Z` |
| Route | số lượt mua và doanh thu mỗi gói | `findRevenue(...).byPlan` (đơn `paid`, `paid_at` trong khoảng, tổng `orders.price` đã chốt, đếm đơn) |
| Route | tên mỗi gói | `plans.name` hiện tại (qua `byPlan.planName`, hoặc `Plan.name` của gói đang bán chưa có đơn) |
| Route | danh sách gói đang bán | `PlansRepository.findAllActive()` (`plans.is_active = true`) |
| Route | cột `Trạng thái` | `Đang bán` nếu id gói có trong danh sách gói đang bán, ngược lại `Đã tắt` |
| Route | thứ tự dòng gói | `compareByPlan`: `paidAmount` giảm dần, tên tăng dần, id tăng dần |
| Route | `C5` và tổng lượt mua | cộng `paidCount` của các dòng gói (`sumOf`) |
| Route | tổng doanh thu | cộng `paidAmount` của các dòng gói (`sumOf`) |
| Route | ô `A3` | nhãn kỳ, `from`, `to`, `N` đổi sang `dd/MM/yyyy` |
| Route | ô `A4` | `now` đổi sang giờ Việt Nam, `dd/MM/yyyy HH:mm` |
| Route | ô `A1`, `A2`, nhãn cột, `Tổng doanh thu`, tên sheet | hằng chuỗi trong `revenue-workbook.ts` |
| Route | định dạng số `#,##0`, độ rộng cột | hằng trong `revenue-workbook.ts` |
| Route | `creator` và `lastModifiedBy` của file | hằng `Rental Management Platform`; `created` và `modified` là `now` |
| Route | tên file | bảng tên file ở trên, dựng từ `type` và tham số của kỳ |
| Route | `Content-Type`, `Content-Disposition`, `Content-Length`, `Cache-Control` | hằng loại xlsx, tên file, `buffer.length`, hằng `private, no-store` |

**Key invariants**:
- Route chỉ đọc: không ghi, không khóa dòng, không đổi `updated_at` của ai.
- Số theo gói của file đến từ `findRevenue`, cùng câu SQL với `GET /orders/revenue`: đổi cách tính doanh thu ở đó thì file đi theo mà không sửa gì thêm. File không có SQL doanh thu riêng.
- Ba con số tổng (`C5`, dòng tổng, tổng các dòng gói) đều cộng từ cùng một mảng dòng gói nên luôn bằng nhau. Dòng 0 của gói chưa bán được cộng thêm 0 nên không làm lệch tổng.
- Mọi cách chọn kỳ chỉ là cách viết hai ngày: cùng hai ngày thì cùng số liệu, bất kể chọn bằng `dayRange`, tháng, quý hay năm. Phần lịch (tháng nhuận, quý dương lịch) nằm ở một hàm thuần duy nhất.
- Một "ngày" ở mọi nơi là ngày giờ Việt Nam, từ một định nghĩa duy nhất (`src/common/time/app-time-zone.ts`). Kỳ không phụ thuộc đồng hồ máy chủ.
- Tiền chỉ là số nguyên đồng, tổng không bao giờ ép về `int4`; ô Excel là số thực 64 bit nên giữ chính xác mọi tổng dưới 2^53.
- File không có công thức, không có ô gộp, không có dữ liệu cá nhân: chỉ tên gói, trạng thái, hai số đếm và cộng.
- `exceljs` chỉ được `import` ở `revenue-workbook.ts`.

**Security model**:
- Cần quyền `order:report` (chỉ admin giữ, spec 0010) và `@FreshAuth()`. `@FreshAuth()` không được bỏ: token chủ trọ cấp trước spec 0010 mang `order:manage`, và `order:manage` bung ra cả `order:report`, nên chỉ quyền đọc lại từ database giữ route này ở 403 cho đến khi token cũ hết hạn.
- Không quyền mới, không migration quyền.
- Không có dữ liệu cá nhân trong file (khác `GET /orders/all`, nơi có tên và email chủ trọ): route chỉ đưa ra số tổng hợp theo gói. Dự án chưa khai phạm vi tuân thủ riêng.
- Không có nhật ký đọc và không có giới hạn tần suất (cùng lựa chọn của 0010); rủi ro nhỏ hơn danh sách vì file chỉ chứa số tổng hợp. Kỳ dài (tới 101 năm) chỉ làm câu SQL quét nhiều đơn hơn, không làm file to hơn, và chỉ admin gọi được.
- File rời khỏi ứng dụng nên tự mang dòng ghi chú thanh toán thử (`A2`), vì lưu ý của FE không đi theo file.

**Configuration required**:
- Một phụ thuộc npm mới: `exceljs` (vào `dependencies`, kèm `package-lock.json`). Không biến môi trường, không dịch vụ ngoài, không seed, không migration. `Dockerfile` không đổi vì đã cài bằng `npm ci`; ảnh lớn thêm vài megabyte, bước kiểm xác nhận ảnh vẫn build được. (Đã có từ Mốc 1; cách chọn kỳ mới không thêm gì.)

**Critical test scenarios** (mỗi dòng ứng với một AC):
- Happy path: chèn tay đơn của ba chủ trọ ở ba trạng thái, ba gói (một gói đã tắt có đơn trong kỳ, một gói đang bán chưa bán được lượt nào); gọi từng trong sáu loại kỳ; đọc file bằng hai cách (thư viện đọc và giải nén rồi đọc XML của sheet); các ô `A1` đến `A5`, `C5`, dòng tiêu đề, dòng gói đúng thứ tự, `Trạng thái`, dòng tổng; `A3` đúng nhãn của từng loại; header phản hồi và tên file đúng từng loại, verifies **AC-1**, **AC-4**, **AC-5**
- Happy path: biên lịch. Tháng 2 năm nhuận (`2028-02` là 29 ngày, `2026-02` là 28 ngày) kèm đơn lúc 12:00 ngày 29/02/2028 giờ Việt Nam (vào) và đúng 00:00:00.000 ngày 01/03/2028 (không vào); tháng 30 và 31 ngày; bốn quý (đơn lúc `2026-09-30T17:00:00.000Z` thuộc quý 4 không thuộc quý 3, đơn lúc `2026-12-31T16:59:59.999Z` thuộc năm 2026 còn `2026-12-31T17:00:00.000Z` thuộc năm 2027); khoảng tháng qua năm (`2026-11` đến `2027-02`); khoảng năm hai năm; hai đầu bằng nhau; đơn đúng mili giây quanh 00:00 giờ Việt Nam của hai đầu (vào và không vào); chạy lại với múi giờ phiên `UTC`, `America/Los_Angeles` và `Pacific/Kiritimati`, verifies **AC-3**
- Happy path: mỗi kỳ tháng, quý, năm, khoảng tháng, khoảng năm cho cùng mọi ô số và mọi dòng gói như `dayRange` của hai ngày tương ứng; chỉ `A3` và tên file khác, verifies **AC-13**
- Failure case: ma trận tham số sai, mỗi cái bị 400 `VALIDATION_FAILED` đúng tên trường, thân JSON, không có `Content-Disposition`: không có `type`, `type=week`, `type=` rỗng, `type` hai lần, thiếu tham số của từng loại, tham số của loại khác (`type=month&year=2026`, `type=year&month=2026-11`), `days=30` (kể cả khi có `type` đúng), `from=2026-02-30`, `month=2026-13`, `month=2026-1`, `quarter=0`, `quarter=5`, `quarter=Q4`, `quarter=04`, `year=1999`, `year=2101`, `year=026`, `year=2026&year=2027`, `fromMonth` sau `toMonth`, `fromYear` sau `toYear`, `from` sau `to` (báo ở `to`, `toMonth`, `toYear`), `groupBy=day`, verifies **AC-2**
- Failure case: kỳ ở tương lai (`year=2100`, `month=2100-12`) ra file hợp lệ toàn 0; kỳ đang diễn ra (tháng hiện tại) có đơn vừa trả một phút trước, verifies **AC-3**, **AC-7**
- Happy path: oracle độc lập tính bằng JavaScript từ dòng thô của bảng `orders`; `C5`, dòng tổng và tổng các dòng gói bằng `paidCount` và `paidAmount` của `GET /orders/revenue?from&to` cùng kỳ (hai ngày đọc ở `A3`); chèn tay 30 đơn giá 100.000.000 đồng cho 3.000.000.000, không tràn; admin sửa tên và giá gói sau khi có đơn thì tên mới, số tiền theo giá cũ từng đơn; thanh toán đồng thời trong lúc gọi lặp lại, mỗi file có ba tổng bằng nhau, verifies **AC-5**, **AC-6**
- Failure case: kỳ không có đơn nào; không có gói đang bán nào và không có đơn nào (tạm tắt hết gói trên database thử); cả hai ra file hợp lệ với 0, verifies **AC-7**
- Failure case: gói tên `=1+1` và `@SUM(A1)` đọc lại là chữ; quét `xl/worksheets/sheet1.xml` không có thẻ công thức `<f>`; ô số có kiểu số và định dạng `#,##0`; quét toàn bộ văn bản trong file không có email, số điện thoại, mã đơn, id nào của dữ liệu thử; `docProps/core.xml` có người tạo là hằng, verifies **AC-8**, **AC-9**
- Auth/permission: khách 401; `tenant` và `landlord` 403 (cả khi gửi tham số sai); chủ trọ mang token giả có `order:manage` vẫn 403 nhờ `@FreshAuth`; admin vừa bị khóa 403 `ACCOUNT_LOCKED`; admin đã xóa mềm 401 `TOKEN_INVALID`; bộ đếm đọc của PostgreSQL cho thấy ca bị từ chối (và ca 400 do tham số sai) không đọc `orders` và `plans`; phản hồi 200 có `Cache-Control: private, no-store`, verifies **AC-2**, **AC-10**
- Happy path: `GET /orders/revenue/export` ra 200 chứ không phải 400 `INVALID_ID`; bảng `orders` và `plans` trước và sau không đổi dòng nào; `GET /orders/revenue`, `GET /orders/all`, `GET /orders` và `GET /orders/:id` của chủ sở hữu giữ nguyên, verifies **AC-11**
- Happy path: test của `src/statistics` chạy lại xanh không sửa kỳ vọng; hai route thống kê cho cùng kết quả trước và sau khi chuyển hai hàm, verifies **AC-12**
- Điều khiển âm (bước kiểm thật, không phải test tự động; mỗi điều khiển phải đổi hành vi thật): quý 4 tính thành tháng 9 đến tháng 11; ngày cuối của tháng luôn là 30 hay luôn là 31; tháng 2 nhuận kết thúc ngày 28; `toMonth` hay `toYear` không gồm (thiếu tháng cuối, năm cuối); bỏ các dòng 0 của gói đang bán; tính ngày theo UTC thay vì giờ Việt Nam; ghi tên gói thành đối tượng công thức; bỏ `@FreshAuth()`; vẫn nhận `days`; mỗi thay đổi phải bị đúng kiểm tra tương ứng bắt, verifies **AC-2**, **AC-3**, **AC-5**, **AC-8**, **AC-10**
- Đo quy mô (không phải test tự động): khoảng 50 nghìn đơn trên database thử; đo thời gian `type=year` (và một khoảng năm dài) cùng cỡ file một lần, ghi số vào `verify.md`, không chỉnh nếu chậm vì đây là bản demo (`orders` chưa có chỉ mục `paid_at`, xem spec 0010), verifies **AC-1**

## Build plan

Theo Skateboard (bản mỏng nhất dùng được trước, rồi mới mở rộng): Mốc 1 cho admin tải được file đầy đủ nội dung ngay (đủ để kiểm bằng mắt), Mốc 2 kiểm thật trên database thử và viết tài liệu cho FE. Mốc 1 và 2 đã build theo cách chọn kỳ cũ (`days`). Mốc 3 thay riêng phần chọn kỳ bằng sáu loại và Mốc 4 kiểm thật rồi viết lại tài liệu; mọi thứ khác (bố cục sheet, số liệu, quyền) giữ nguyên. Mỗi mốc là một lần `/develop` rồi dừng cho bạn review. Quy tắc tài liệu sống: cập nhật `docs/api/api-for-frontend.md` ngay trong lần làm (Postman đã bỏ từ 2026-11-16).

**Mốc 1: route trả file đầy đủ** (đã build)
1. Thử thư viện trước khi viết gì khác: cài `exceljs`, một test Jest dựng workbook ba dòng, đọc lại bằng hai cách (chính thư viện, và giải nén rồi đọc XML), chạy `nest build` và `npm audit`, ghi kết quả. Nếu `import` kiểu CommonJS dưới Jest 30 hay `nest build` hỏng, hoặc `npm audit` báo lỗ hổng mức cao trong phần phụ thuộc đi vào image, dừng và hỏi bạn có đổi sang `write-excel-file` (phương án hạng nhì) không, rồi sửa spec này, satisfies **AC-1**
2. Chuyển `localDateOf` và `addDays` từ `src/statistics/stat-period.ts` sang `src/common/time/app-time-zone.ts` kèm các ca test của chúng sang `app-time-zone.spec.ts`; `stat-period.ts` import chúng cho chính nó và xuất lại để không file nào khác của `src/statistics` phải đổi; chạy `npm test -- src/statistics src/common`, satisfies **AC-12**
3. `revenue-export-period.ts` (`REVENUE_EXPORT_DAYS`, `resolveExportPeriod(days, now)`) và `RevenueExportQueryDto` (kiểm chuỗi bằng danh sách trắng, mặc định `'30'`) kèm test đơn vị (bốn kỳ, ranh giới 16:59:59.999Z và 17:00:00.000Z, năm nhuận, mọi giá trị sai của AC-2), satisfies **AC-2**, **AC-3** (bị Mốc 3 thay)
4. `PlansRepository.findAllActive()` (mọi gói `is_active = true`, theo `PLAN_ORDER`, không phân trang) kèm test; chỉ thêm một hàm đọc, không đổi hành vi nào của `src/plans`, satisfies **AC-5**
5. `revenue-workbook.ts`: `buildRevenueWorkbook(data): Promise<Buffer>` theo bố cục ở trên (ô cố định, nhãn tiếng Việt, ô số có `#,##0`, tên gói luôn là chuỗi, người tạo là hằng, không công thức, không ô gộp) kèm test đọc lại từng ô (kể cả kỳ rỗng, không có gói nào, tên `=1+1`), satisfies **AC-4**, **AC-7**, **AC-8**, **AC-9**
6. `AdminOrdersService.revenueExport(query, now)`: kỳ, `Promise.all` của `findRevenue` và `findAllActive`, ghép dòng 0, trạng thái, sắp bằng `compareByPlan`, cộng bằng `sumOf`, gọi hàm dựng file, tên file; kèm test đơn vị (dòng 0, gói đã tắt có đơn, thứ tự, ba tổng bằng nhau, kỳ rỗng), satisfies **AC-5**, **AC-6**, **AC-7**
7. `GET /orders/revenue/export` trong `AdminOrdersController`: `@RequirePermissions('order:report')`, `@FreshAuth()`, `@Header('Cache-Control', 'private, no-store')`, không `@RateLimited`; lấy `now` một lần ở controller; trả `StreamableFile` với `type`, `disposition`, `length`; thêm vào test duyệt route của controller (quyền, `@FreshAuth`, không `@RateLimited`, header) và test HTTP thật bằng supertest (200 bytes là một file zip hợp lệ, 400 JSON không mang header của file, không bị `GET /orders/:id` bắt), satisfies **AC-1**, **AC-10**, **AC-11**

**Mốc 2: kiểm thật và tài liệu** (đã build, theo cách chọn kỳ cũ)
8. Kiểm thật trên database thử `rental_management_verify` theo Critical test scenarios (oracle độc lập từ dòng thô, file đọc bằng công cụ thứ hai: Python `openpyxl` trong một môi trường ảo tạm nếu cài được, không thì giải nén và đọc XML; ranh giới mili giây; ba múi giờ phiên; tổng vượt 2,1 tỷ; gói tắt có đơn; đổi tên và giá gói; token cũ `order:manage`; admin bị khóa và bị xóa mềm; thanh toán đồng thời; các điều khiển âm) và đo quy mô một lần ở khoảng 50 nghìn đơn (ghi số, không chỉnh); xác nhận image Docker vẫn build được với `exceljs`; viết `verify.md`, satisfies **AC-1** đến **AC-12**
9. Tài liệu: `docs/api/api-for-frontend.md` thêm mục 6.45 `Xuất Excel doanh thu (admin)` (cách tải: gọi bằng `fetch` kèm token, đọc `blob`, FE tự đặt tên file vì `Content-Disposition` không đọc được qua CORS, lỗi là JSON nên phải kiểm `response.ok` trước khi coi là file, kỳ gồm cả hôm nay nên số có thể còn tăng, file là thanh toán thử, cách đối chiếu với `GET /orders/revenue?from&to` bằng hai ngày ghi ở ô `A3`), một dòng trỏ sang mục 6.38, bảng quyền ở mục 5, mục 10 và nhật ký thay đổi, satisfies **AC-1**, **AC-3**, **AC-10**

**Mốc 3: đổi cách chọn kỳ sang sáu loại** (đã build 2026-12-01)
10. `revenue-export-period.ts`: bỏ `REVENUE_EXPORT_DAYS`, `DEFAULT_REVENUE_EXPORT_DAYS` và `resolveExportPeriod(days, now)`; thêm hàm thuần `resolveExportPeriod(query)` đổi sáu loại thành `{ from, to, days }` kèm nhãn kỳ (`tháng MM/yyyy`, `quý Q/yyyy`, `năm yyyy`) và tên file, dùng `addDays` cho ngày cuối của tháng (không dùng `Date` cục bộ), kèm test đơn vị: mỗi loại, tháng 2 nhuận và không nhuận, tháng 30 và 31 ngày, bốn quý, khoảng tháng qua năm, khoảng năm, hai đầu bằng nhau, năm 2000 và 2100, satisfies **AC-1**, **AC-3**, **AC-13**
11. `RevenueExportQueryDto`: viết lại theo bảng tham số (chuỗi, mẫu đúng từng ký tự, `type` bắt buộc trong danh sách trắng, tham số của loại khác bị từ chối, năm 2000 đến 2100, `quarter` `1` đến `4`, kỳ ngược báo ở `to`, `toMonth`, `toYear`, `days` bị 400) kèm test đơn vị cho toàn bộ ma trận sai của AC-2, satisfies **AC-2**
12. `AdminOrdersService.revenueExport(query, now)`: bỏ `Number(query.days)`, gọi `resolveExportPeriod(query)` rồi giữ nguyên phần số liệu; truyền nhãn kỳ cho `buildRevenueWorkbook` và đổi dòng `A3` theo AC-4 (các ô khác giữ nguyên); tên file theo bảng, kèm cập nhật test đơn vị của Service và của hàm dựng file (`A3` của từng loại, kỳ rỗng, kỳ tương lai), satisfies **AC-1**, **AC-4**, **AC-7**, **AC-13**
13. Controller: giữ nguyên `@RequirePermissions('order:report')`, `@FreshAuth()`, `@Header('Cache-Control', 'private, no-store')`, không `@RateLimited`; cập nhật test HTTP thật bằng supertest (200 cho mỗi loại kèm đúng `Content-Disposition`, 400 JSON cho các ca sai, không còn `days`, không bị `GET /orders/:id` bắt) và test duyệt route, satisfies **AC-1**, **AC-2**, **AC-10**, **AC-11**

**Mốc 4: kiểm thật và tài liệu cho cách chọn kỳ mới** (đã build và kiểm 2026-12-01)
14. Kiểm thật trên database thử theo Critical test scenarios mới: oracle độc lập cho từng loại kỳ, biên lịch (tháng nhuận, bốn quý, năm, qua năm), biên mili giây ở hai đầu, ba múi giờ phiên, tương đương `dayRange` (AC-13), ma trận tham số sai, kỳ tương lai và kỳ đang diễn ra, khớp `GET /orders/revenue?from&to`, tổng vượt 2,1 tỷ, phân quyền và bộ đếm đọc, các điều khiển âm mới, và đo quy mô một lần ở khoảng 50 nghìn đơn (ghi số, không chỉnh); cập nhật `verify.md` (các bước theo `days` của Mốc 1 và 2 được thay), satisfies **AC-1** đến **AC-13**
15. Tài liệu: viết lại mục 6.45 của `docs/api/api-for-frontend.md` (sáu loại và tham số của từng loại, ví dụ gọi, tên file, `A3` của từng loại, kỳ đang diễn ra và kỳ tương lai, lỗi theo trường), ghi **ĐỔI KHÁC VỚI TRƯỚC** ở nhật ký thay đổi (`days` bị bỏ, FE phải gửi `type`, không tham số là 400), sửa mục 1, 7, 8, 10 và các bảng Phụ lục A đến C, satisfies **AC-1** đến **AC-4**

## Consequences

**Positive**:
- Admin lấy đúng kỳ báo cáo (tháng, quý, năm, khoảng) mà không phải tự tính ngày đầu và ngày cuối; file ghi rõ kỳ bằng chữ ("quý 4/2026") và bằng hai ngày thật.
- Số trong file khớp màn hình vì cùng một câu SQL; đổi cách tính doanh thu ở spec 0010 (hay hàng 28) thì file tự đi theo. Mọi cách chọn kỳ chỉ là cách viết hai ngày nên không có đường tính doanh thu thứ hai.
- Việc tính lịch (tháng nhuận, quý) nằm một chỗ ở BE và không phụ thuộc đồng hồ hay múi giờ của máy người dùng.
- Không bảng, migration, biến môi trường, quyền hay mã lỗi mới. Phần dựng file vẫn là một hàm thuần nên đổi thư viện Excel chỉ sửa một file.
- File không có dữ liệu cá nhân, nên rủi ro rò rỉ thấp hơn các route đọc khác của admin.

**Negative / tradeoffs**:
- **Thay đổi phá vỡ.** `days` bị bỏ hẳn (400 ở trường `days`) và gọi không tham số cũng bị 400 ở trường `type`. FE nào đang gọi `?days=7` hay không tham số sẽ lỗi cho tới khi cập nhật; phải báo FE trước khi triển khai Mốc 3.
- Bề mặt tham số lớn hơn (sáu loại, chín tên tham số, luật "tham số của loại khác bị từ chối"), nên DTO và ma trận test dài hơn nhiều so với một danh sách trắng bốn giá trị.
- Không giới hạn độ dài kỳ (chỉ năm 2000 đến 2100): một khoảng năm 101 năm làm câu SQL quét nhiều đơn hơn một lần gọi `days=365`, dù file vẫn nhỏ. Chấp nhận vì chỉ admin gọi và chưa có chỉ mục `paid_at`; đo ở Mốc 4.
- Kỳ đang diễn ra và kỳ ở tương lai đều được phép, nên "quý 4/2026" gọi giữa tháng 12 là số chưa đầy đủ và hai lần tải cùng ngày có thể khác nhau; `Xuất lúc` ở `A4` cho biết file chụp lúc nào và `A3` không ghi "chưa kết thúc" (giữ bố cục ô cố định).
- Một bảng theo gói cho cả kỳ: kỳ dài (một năm, khoảng năm) không cho thấy diễn biến theo tháng. Bạn đã chọn giữ như vậy (2026-12-01); việc chia theo tháng hay năm nằm ở mục hoãn.
- `Content-Disposition` không đọc được qua CORS khi FE gọi từ nguồn khác (cấu hình CORS chưa có `exposedHeaders`). FE phải tự đặt tên file theo bảng tên file. Muốn server đặt tên thì thêm `exposedHeaders: ['Content-Disposition']` ở `src/app.factory.ts` (ngoài `src/orders`, cần bạn đồng ý, xem Follow-up).
- Thêm một phụ thuộc lớn (`exceljs`, từ Mốc 1). Theo hiểu biết của tôi nó có cây phụ thuộc nặng và bảo trì chậm; Mốc 1 đã kiểm trước khi viết thêm gì.
- `findRevenue` luôn tính cả `series` dù file không dùng; chi phí thêm không đáng kể ở quy mô này, đổi lấy việc không sửa mã của 0010 và không có SQL doanh thu thứ hai.
- Hai lần đọc (`findRevenue` và `findAllActive`) không cùng một ảnh chụp dữ liệu. Nếu admin bật hay tắt một gói đúng lúc đó, một dòng 0 có thể có hay không; các tổng không bao giờ lệch vì dòng 0 cộng 0.
- Muốn đối chiếu FE với màn hình doanh thu phải đọc hai ngày ở ô `A3` rồi gọi `GET /orders/revenue?from&to` bằng chúng (`from` và `to` của màn hình là ngày, không phải tháng hay quý).
- File dựng hoàn toàn trong bộ nhớ, không stream: ổn vì chỉ vài dòng (số gói), sẽ không ổn nếu sau này file thành danh sách đơn.
- Không có nhật ký đọc và không có giới hạn tần suất; mỗi lần gọi còn đọc thêm một dòng `users` cho `@FreshAuth` và một câu SQL doanh thu quét `orders` (chưa có chỉ mục `paid_at`, xem 0010).
- Chạm hai module ngoài `src/orders` (cả hai chỉ thêm, đã có từ Mốc 1): `PlansRepository.findAllActive()` và việc chuyển hai hàm ngày sang `src/common/time`. Mốc 3 và 4 không chạm thêm module nào.

**Neutral**:
- Mốc 3 thay các file: `revenue-export-period.ts`, `dto/revenue-export-query.dto.ts` và test cạnh chúng; sửa `AdminOrdersService.revenueExport`, `revenue-workbook.ts` (chỉ dòng `A3`) và controller (chỉ test).
- Quyền `order:report` giữ nguyên, nên không migration quyền.
- Số `0020` không trùng spec nào. Spec này đóng mục "xuất CSV" mà 0010 đã hoãn, ở dạng Excel và chỉ cho mục doanh thu theo gói, rồi (2026-12-01) đóng luôn mục "chọn `from` và `to` tự do" mà chính nó đã hoãn.

## Follow-up

- [x] Mốc 3 và 4: `/develop admin revenue excel export`, mỗi lần một mốc. (Đã xong 2026-12-01, hàng 30 đóng, commit `e94cc2c`.)
- [ ] Báo FE: `days` bị bỏ, `type` bắt buộc, gọi không tham số là 400 (thay đổi phá vỡ, đã ghi ở nhật ký tài liệu FE mục 6.45). Việc này là của bạn, chưa báo.
- [x] Sau Mốc 3 và 4, `/sync` cập nhật `src/orders/AGENTS.md` (dòng `revenue-export-period.ts` đang ghi `resolveExportPeriod(days, now)` và đoạn nói `days` là chuỗi kiểm bằng danh sách trắng `7`, `30`, `90`, `365`) và rà `verify.md` của spec này (các bước theo `days` của Mốc 1 và 2 không còn đúng; Mốc 4 viết lại). (Đã xong 2026-12-01: `AGENTS.md` sửa trong `e94cc2c`, `verify.md` viết lại ở Mốc 4.)
- [x] Bước 1 của Mốc 1 là cổng quyết định thư viện: nếu `exceljs` không qua (import, build, audit), hỏi bạn rồi đổi sang `write-excel-file`, và sửa lại mục Decision và Rationale của spec này. (Đã qua ở Mốc 1.)
- [x] Sau khi build, `/sync` cập nhật: `src/orders/AGENTS.md` (route mới, `revenue-workbook.ts` là nơi duy nhất `import` `exceljs`, `exceljs` không dùng ở nơi khác), `AGENTS.md` gốc (dòng Stack nhắc `exceljs`), `src/common/AGENTS.md` (hai hàm ngày mới ở `src/common/time`), `src/statistics/AGENTS.md` (ghi chú "chuyển sang `src/common/`" nay đã làm cho hai hàm ngày, còn `stat-metric.ts` ở lại), và spec 0010 (mục Follow-up ghi xuất file đã đi vào spec này; hàng 17 vẫn `done`). (Đã xong ở lần `/sync` ngày 2026-12-01 cho Mốc 1 và 2.)
- [x] Bạn đã từ chối tìm Agent Skills và MCP server cho `exceljs` (2026-11-30). `/sync` ghi vào dòng `Declined:` của `AGENTS.md` để các bước sau không hỏi lại. (Đã ghi ở `AGENTS.md` gốc.)
- [ ] Hoãn, thêm lại bằng `/scope` khi cần: xuất CSV; sheet doanh thu theo từng ngày; sheet chia theo từng tháng hay năm cho kỳ dài (bạn chọn giữ một bảng theo gói, 2026-12-01); doanh thu theo từng chủ trọ và so với kỳ trước (hàng 28 đã làm ở màn hình, chưa vào file); server đặt tên file (cần thêm `exposedHeaders` ở `src/app.factory.ts`); xuất danh sách đơn của `GET /orders/all` (sẽ có dữ liệu cá nhân và cần quyết định riêng); nhật ký đọc và giới hạn tần suất cho route xuất; giới hạn độ dài kỳ (Mốc 4 đã đo: ở 50 nghìn đơn, kỳ một năm khoảng 190 mili giây và kỳ 2000 đến 2100 khoảng 220 mili giây, nên chưa cần).
- [ ] Khi có thanh toán thật, bỏ dòng ghi chú `A2` và đổi chữ "thanh toán thử" trong tài liệu FE.
- [x] Hàng 30 của `docs/scope/scope.md`: `/architect` cập nhật sang dạng sẵn sàng build (thêm Mốc 3 và 4) sau khi bạn xác nhận spec. (Đã xong; hàng 30 nay `done`.)

## Rationale

Lý giải và các phương án: xem [rationale.md](rationale.md).
