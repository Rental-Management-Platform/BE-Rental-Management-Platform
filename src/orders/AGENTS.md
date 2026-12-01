# Đơn mua gói (`src/orders/`)

## Overview

Chủ trọ mua gói bằng thanh toán thử, mỗi lần mua thêm một kỳ gói nối tiếp, và gói quyết định hạn mức tin. Admin xem đơn và doanh thu của mọi chủ trọ, tải file Excel doanh thu theo gói, xem bốn con số kèm kỳ liền trước và bảng xếp hạng chủ trọ theo doanh thu. Kỳ gói (`src/subscriptions/`), hạn mức (`src/memberships/`) và bảng giá (`src/plans/`) là các phần mà luồng này chạm tới.

## Key files

| File | Owns |
|---|---|
| `orders.service.ts` | Tạo đơn, thanh toán thử, hủy, đọc đơn của chính mình |
| `orders.repository.ts` | Nơi duy nhất chạm bảng `orders` |
| `admin-orders.*` | `GET /orders/all`, `GET /orders/revenue` và `GET /orders/revenue/export` (file Excel) cho admin (quyền `order:report`) |
| `admin-order-statistics.service.ts` | `GET /orders/statistics` (doanh thu, đơn đã trả, đơn chờ, đơn hủy, mỗi số kèm kỳ trước) và `GET /orders/revenue/landlords` (xếp hạng chủ trọ theo doanh thu, phân trang). Hai route nằm ở `AdminOrdersController` nhưng logic ở Service riêng để `AdminOrdersService` giữ nguyên; dùng `resolveStatPeriod` và `toMetric` của `src/common/statistics/` |
| `revenue-workbook.ts` | **Nơi duy nhất `import` `exceljs`**: `buildRevenueWorkbook(data): Promise<Buffer>`, hàm thuần dựng file doanh thu theo gói (ô cố định, font Times New Roman 13, khung đen quanh bảng). `xlsx.fixtures.ts` là bộ đọc zip cho test, loại khỏi build |
| `revenue-export-period.ts` | `resolveExportPeriod(selection)`: đổi sáu loại kỳ (`dayRange`, `month`, `quarter`, `monthRange`, `year`, `yearRange`) thành hai ngày lịch giờ Việt Nam kèm số ngày, nhãn kỳ và tên file. Hàm thuần theo lịch, không dùng đồng hồ, nên kỳ đang diễn ra hay ở tương lai đều hợp lệ |
| `order-code.ts` | Mã đơn duy nhất; trùng thì sinh lại, thử tối đa 5 lần ngoài giao dịch |
| `../subscriptions/subscriptions.repository.ts` | Nơi duy nhất chạm bảng `subscriptions` (kỳ gói) |
| `../memberships/memberships.service.ts` | `resolve`: hạn mức hiện hành của một chủ trọ (kỳ gói, dùng thử, hết hạn) |
| `../plans/` | Bảng giá; chỉ admin sửa (`plan:*`) |

## Conventions

- Mọi lệnh ghi khóa dòng `users` của người gọi trước, rồi mới khóa dòng đơn: cùng thứ tự ở tạo, thanh toán và hủy, nên không có vòng chờ và hai lệnh của cùng một chủ trọ chạy tuần tự.
- Tạo đơn `pending` chốt giá, số tin và số ngày của gói ngay lúc tạo. Mỗi chủ trọ tối đa một đơn chờ: đơn chờ cũ thành `cancelled` trong cùng giao dịch.
- Thanh toán thử chạy trong một giao dịch: đơn `pending` thành `paid` và một kỳ gói được tạo. Đơn đã `paid` thì trả đúng kết quả lần trước, nên bấm đúp an toàn.
- Kỳ mới bắt đầu ở thời điểm lớn hơn giữa `now` và `ends_at` lớn nhất của các kỳ của chủ trọ, dài đúng số ngày đã chốt trên đơn. Mua khi đang có gói thì nối vào cuối, kể cả gói khác.
- Kỳ gói không có trạng thái lưu: đang chạy suy ra từ `starts_at <= now < ends_at`. Ràng buộc loại trừ ở database chặn hai kỳ của cùng một chủ trọ chồng nhau.
- Hạn mức chỉ có một hàm trả lời là `MembershipsService.resolve` (kỳ gói, rồi dùng thử còn hạn, rồi 0). `publicListingCondition` ở `src/listings/` là bản SQL của cùng luật, đổi một nơi thì đổi cả hai.
- Admin bị chặn ở Service (không tự mua gói rồi đăng tin) dù giữ quyền trong code. Hủy đơn đã `paid` bị từ chối vì hoàn tiền đã hoãn khỏi MVP.
- Tiền là số nguyên đồng, chốt trên đơn. Thanh toán chỉ là thanh toán thử, không có cổng ngoài và không có tiền thật.
- File Excel doanh thu (spec 0020) chỉ đọc. Số theo gói lấy từ đúng `findRevenue` của `GET /orders/revenue` (không có SQL doanh thu thứ hai), cộng một dòng 0 cho mỗi gói đang bán chưa bán được lượt nào (`PlansRepository.findAllActive()`); `C5`, dòng tổng và tổng các dòng gói cùng cộng từ một mảng nên luôn bằng nhau. Query là `type` bắt buộc cộng các tham số riêng của loại đó (`from` và `to`, `month`, `year` và `quarter`, `fromMonth` và `toMonth`, `fromYear` và `toYear`), mọi tham số là chuỗi kiểm bằng mẫu đúng từng ký tự, không ép sang số. Tham số của loại khác, `days` (đã bỏ từ 2026-12-01) hay thiếu `type` đều là 400, kỳ ngược báo ở `to`, `toMonth` hay `toYear`. Mọi loại chỉ là cách viết hai ngày, nên cùng hai ngày thì cùng số liệu (AC-13). Tên gói luôn gán là chuỗi, không bao giờ công thức. Đổi kiểu hiển thị (font, khung, độ rộng) thì sửa hằng ở `revenue-workbook.ts` và test của nó.
- Thanh toán thử còn ghi thông báo `order_paid` cho mọi admin chưa xóa mềm trong cùng giao dịch (`NotificationsWriter`, spec 0021); bấm thanh toán lại hay đồng thời vẫn chỉ một dòng cho mỗi admin.
- Thống kê của admin (spec 0022) chỉ đọc và có hai trục ngày: doanh thu và đơn đã trả theo `paid_at` của đơn `paid` với giá chốt trên đơn; đơn chờ và đơn hủy theo `created_at` và trạng thái HIỆN TẠI (nên đơn tạo trong kỳ rồi đã trả không còn là đơn chờ). Khoảng ngày luôn đóng (mặc định 30 ngày, tối đa 366, kỳ trước cùng độ dài ngay trước), ba cận là 00:00 giờ Việt Nam đổi sang chuỗi ISO có `Z`. Mỗi route đúng một câu SQL thô (CTE `bounds` giữ các cận, phép gom bằng `FILTER`) nên mọi số trong một phản hồi cùng một ảnh chụp. `findRevenue` và `revenueQuery` (nguồn của file Excel) không đổi; `summary` của bảng xếp hạng bằng `paidAmount` và `paidCount` của `GET /orders/revenue` cùng khoảng ngày.
- Bảng xếp hạng chủ trọ: chỉ chủ trọ có đơn `paid` trong kỳ NÀY có dòng (`HAVING`), chủ trọ chỉ trả ở kỳ trước thì không. Thứ tự cố định là tiền giảm dần, số đơn giảm dần, id tăng dần (`row_number()` đánh `rank`, câu cuối `ORDER BY "rank"` vì `UNION ALL` không bảo đảm thứ tự); dòng tổng của cả bảng (`total`, `summary`) lấy bằng `UNION ALL` trong cùng câu. `currentPlan` là gói của LÚC GỌI (`LEFT JOIN LATERAL` với `tstzrange(starts_at, ends_at) @> now`, tên hiện tại từ `plans`), không phải của kỳ đang xem. Chủ trọ khóa hay xóa mềm vẫn có dòng.
- Câu SQL của bảng xếp hạng trả `lastPaidAt` dưới dạng chuỗi ISO UTC dựng trong SQL (`to_char(... AT TIME ZONE 'UTC', ...)`), không trả cột `timestamptz` thô (xem Gotchas ở `src/database/AGENTS.md`).

## Gotchas

- `@FreshAuth()` ở năm route admin (`all`, `revenue`, `revenue/export`, `statistics`, `revenue/landlords`) không được bỏ: token chủ trọ cấp trước khi có `order:report` mang `order:manage`, và `manage` bung ra cả `report`.
- Route xuất file đặt `Content-Type`, `Content-Disposition`, `Content-Length` chỉ qua tùy chọn của `StreamableFile`, không qua `@Header`: `@Header` đặt cả khi handler ném lỗi nên lỗi 400 sẽ mang nhãn xlsx. `Cache-Control` thì qua `@Header`. CORS chưa có `exposedHeaders`, nên FE không đọc được `Content-Disposition` và tự đặt tên file.
- `RevenueExportQueryDto` gom hai luật (tham số phải có và đúng mẫu ở loại sở hữu, phải vắng ở loại khác) vào một validator `ExportParam` cho mỗi trường, không dùng `@ValidateIf`: nó tắt mọi kiểm tra của trường chứ không chỉ một cái, nên gửi nhầm `from` cho `type=month` sẽ lọt qua và ra file của kỳ khác.
- Gói đã tắt thì thanh toán bị 409 `PLAN_INACTIVE` và đơn vẫn `pending`.
- `AdminOrdersController` phải đứng TRƯỚC `OrdersController` trong `OrdersModule`: `GET /orders/:id` có `uuidParam()` nên bắt các đường dẫn một đoạn (`all`, `revenue`, `statistics`) thành 400 `INVALID_ID` nếu nó đăng ký trước. Đường dẫn hai đoạn như `revenue/export` và `revenue/landlords` không bao giờ khớp `:id`. Test của controller giữ thứ tự này.

## Related specs

[0004](../../docs/specs/0004-membership-packages-payment/index.md), [0010](../../docs/specs/0010-admin-order-list-revenue/index.md), [0020](../../docs/specs/0020-admin-revenue-excel-export/index.md), [0003](../../docs/specs/0003-free-trial-listing-quota/index.md), [0021](../../docs/specs/0021-in-app-notifications/index.md), [0022](../../docs/specs/0022-admin-revenue-by-landlord/index.md)

_Drafted by /audit from the repo, worth a quick human pass. Edit freely: once a line stops matching this draft, later runs treat it as curated and will flag rather than overwrite it._
