# 0022. Admin xem doanh thu theo từng chủ trọ, đơn chờ và đơn hủy, kèm so sánh với kỳ trước

**Date**: 2026-12-01
**Status**: Accepted

## Summary

Admin đã xem được doanh thu tổng, theo gói và theo ngày hay tháng (hàng 17), và tải được file Excel theo gói (hàng 30), nhưng chưa biết chủ trọ nào trả nhiều nhất, còn bao nhiêu đơn chờ và đơn hủy, hay kỳ này hơn kém kỳ trước bao nhiêu. Spec này thêm hai route chỉ đọc cho admin: `GET /orders/statistics` (bốn con số là doanh thu, đơn đã trả, đơn chờ, đơn hủy, mỗi số kèm số của kỳ liền trước và phần trăm đổi) và `GET /orders/revenue/landlords` (xếp hạng chủ trọ theo doanh thu, có phân trang, mỗi dòng kèm kỳ trước, tỉ trọng, lần trả gần nhất và gói đang dùng). Hai route cũ và file Excel không đổi một trường nào. Không bảng, cột hay migration mới: mọi số tính lúc đọc từ bảng `orders` có sẵn. Hai file hàm thuần về khoảng ngày và số theo kỳ của `src/statistics/` chuyển sang `src/common/statistics/` để dùng chung. Tiền vẫn là tiền của thanh toán thử.

## Requirements

**User stories**:
- Là admin, tôi muốn thấy doanh thu, số đơn đã trả, số đơn chờ và số đơn hủy của một khoảng ngày, mỗi số kèm kỳ trước và phần trăm đổi, để biết việc bán gói đang đi lên hay đi xuống mà không phải tự trừ.
- Là admin, tôi muốn xem chủ trọ nào trả nhiều tiền nhất trong khoảng ngày đó, chiếm bao nhiêu phần trăm doanh thu, đang dùng gói nào và trả lần cuối khi nào, để biết khách hàng nào quan trọng.
- Là admin, tôi muốn tổng của bảng xếp hạng bằng đúng doanh thu trên màn hình tổng, để không phải đối chiếu hai nguồn.

**Acceptance criteria** (hợp đồng build, mỗi điều kiểm được riêng):
- **AC-1**: `GET /orders/statistics` trả 200 `{ period, revenue, paidOrders, pendingOrders, cancelledOrders }`. `period` có sáu trường `from`, `to`, `days`, `previousFrom`, `previousTo`, `timeZone` (luôn `Asia/Ho_Chi_Minh`), cùng nghĩa với `period` của `GET /me/statistics`. Bốn khối còn lại mỗi khối là `{ value, previous, changePercent }`: `value` của kỳ này, `previous` của kỳ liền trước cùng độ dài, `changePercent` là phần trăm đổi `(value − previous) ÷ previous × 100` làm tròn một chữ số thập phân, `null` khi `previous` bằng 0 (kể cả khi `value` cũng bằng 0).
- **AC-2**: Khoảng ngày của cả hai route theo đúng luật của `GET /me/statistics`. `from` và `to` tùy chọn, có dạng `YYYY-MM-DD`, là ngày có thật trên lịch, năm từ 2000 đến 2100. Không gửi `to` thì `to` là ngày hôm nay giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7) của thời điểm gọi, tính cả ngày dù mới qua một phần (gọi lúc `2026-11-30T16:59:59.999Z` thì `to` là 2026-11-30, gọi lúc `2026-11-30T17:00:00.000Z` thì `to` là 2026-12-01). Không gửi `from` thì `from` là `to` lùi 29 ngày. Khoảng dài từ 1 đến 366 ngày tính cả hai đầu; `from` sau `to` hoặc khoảng quá 366 ngày bị 400 `VALIDATION_FAILED` ở trường `to`. Sai dạng hay ngày không có thật bị 400 ở đúng trường của nó; tham số lạ (`groupBy`, `status`, `sort`, `days`) bị 400. Kỳ trước là `days` ngày liền sát trước `from`: cùng độ dài, không chồng, không hở. Khác `GET /orders/revenue`, hai route này luôn có khoảng đóng.
- **AC-3**: `revenue.value` là tổng `price` (số nguyên đồng) và `paidOrders.value` là số đơn của các đơn `status = 'paid'` có `paid_at` từ 00:00:00.000 giờ Việt Nam của `from` (gồm) đến 00:00:00.000 giờ Việt Nam của ngày sau `to` (không gồm). `previous` của hai khối là cùng phép tính trên kỳ trước. Đơn `pending` và `cancelled` không bao giờ vào hai số này. Số tiền lấy từ `price` đã chốt trên đơn nên admin sửa giá gói về sau không làm số cũ đổi. Với cùng `from` và `to`, `revenue.value` bằng `paidAmount` và `paidOrders.value` bằng `paidCount` của `GET /orders/revenue`, và khớp phép cộng tay từ dòng thô. Tổng vượt 2,1 tỷ đồng vẫn đúng.
- **AC-4**: `pendingOrders.value` và `cancelledOrders.value` đếm các đơn có `created_at` trong kỳ (cùng ranh giới ngày giờ Việt Nam như AC-3) mà trạng thái HIỆN TẠI là `pending` hay `cancelled`; `previous` đếm cùng cách trên kỳ trước. Hệ quả cần ghi rõ cho FE: đơn tạo trong kỳ rồi đã trả không còn là đơn chờ, nó nằm ở `paidOrders` theo ngày trả (có thể là kỳ khác); đơn bị hủy vì chủ trọ bắt đầu một đơn mới (đơn chờ cũ tự hủy trong cùng giao dịch, spec 0004) cũng là đơn hủy, hai lý do hủy không được tách.
- **AC-5**: Ranh giới đúng từng mili giây và không phụ thuộc múi giờ phiên của database. Đơn trả lúc `2026-10-31T17:30:00Z` (00:30 ngày 01/11 giờ Việt Nam) có mặt khi `from=2026-11-01` và vắng khi `to=2026-10-31`. Đơn chờ tạo lúc `2026-10-31T16:59:59.999Z` vào kỳ có `to=2026-10-31`, đơn tạo lúc `2026-10-31T17:00:00.000Z` thì không. Ranh giới giữa hai kỳ cũng vậy: đơn trả lúc 00:00:00.000 giờ Việt Nam của `from` thuộc kỳ này, đơn trả trước đó một mili giây thuộc kỳ trước.
- **AC-6**: Kỳ không có đơn nào vẫn trả 200: ở `GET /orders/statistics` mọi `value` và `previous` bằng 0 và `changePercent` là `null`; ở `GET /orders/revenue/landlords` là `items: []`, `total: 0`, `summary` bằng 0 và 0. Kỳ này có số mà kỳ trước bằng 0 thì `changePercent` là `null`. Kỳ này bằng 0 mà kỳ trước lớn hơn 0 thì `changePercent` là `-100`.
- **AC-7**: `GET /orders/revenue/landlords` trả 200 `{ period, items, total, page, pageSize, summary }`. `items` có một phần tử cho mỗi chủ trọ có ít nhất một đơn `paid` với `paid_at` trong kỳ này; chủ trọ chỉ trả ở kỳ trước thì không có dòng. Sắp `revenue.value` giảm dần, rồi `paidCount` giảm dần, rồi `landlord.id` tăng dần. `page` mặc định 1, `pageSize` mặc định 20 và tối đa 50 như các danh sách khác. Trang quá cuối trả 200 với `items: []`, còn `total` và `summary` vẫn đúng. `total` là số chủ trọ có dòng, không phụ thuộc trang. Tham số lạ (`sort`, `landlordId`, `planId`, `status`) bị 400 `VALIDATION_FAILED`.
- **AC-8**: Mỗi phần tử của `items` có `landlord: { id, name, email }` (`name` có thể `null`), `paidCount` (số đơn `paid` của chủ trọ đó trong kỳ này), `revenue: { value, previous, changePercent }` (`value` là tổng `price` các đơn `paid` của chính chủ trọ đó trong kỳ này, `previous` là tổng của chính họ trong kỳ trước và bằng 0 khi họ không có đơn trả nào ở kỳ trước, `changePercent` theo luật của AC-1), `sharePercent`, `lastPaidAt` (`paid_at` lớn nhất của chủ trọ đó trong kỳ này, chuỗi ISO có `Z`) và `currentPlan`. `landlord` lấy từ `users` kể cả khi chủ trọ đã bị khóa hay xóa mềm, và chỉ có ba trường đó.
- **AC-9**: `summary` là `{ paidCount, paidAmount }`: số đơn `paid` và tổng `price` của MỌI chủ trọ có dòng trong kỳ này, không phụ thuộc trang. Cộng tay `revenue.value` của các dòng qua mọi trang ra đúng `summary.paidAmount`, cộng `paidCount` ra đúng `summary.paidCount`. Hai số này bằng `revenue.value` và `paidOrders.value` của `GET /orders/statistics` và bằng `paidAmount` và `paidCount` của `GET /orders/revenue` cùng `from` và `to` (khi không có thanh toán đang diễn ra giữa các lần gọi). Tổng vượt 2,1 tỷ đồng vẫn đúng.
- **AC-10**: `sharePercent` là `revenue.value ÷ summary.paidAmount × 100`, một chữ số thập phân, nửa làm tròn lên, tính bằng số nguyên (cùng hàm `ratePercent` của spec 0017). Nó là `null` khi `summary.paidAmount` bằng 0 (có thể xảy ra vì gói giá 0 được phép và một chủ trọ chỉ có đơn giá 0 vẫn có dòng). Tổng các `sharePercent` có thể lệch 100 vài phần mười do làm tròn; tài liệu FE ghi rõ.
- **AC-11**: `currentPlan` là `{ id, name }` của gói thuộc kỳ gói đang chạy tại thời điểm gọi (`starts_at <= now < ends_at`, spec 0004), `name` là tên HIỆN TẠI của gói. Nó là `null` khi chủ trọ không có kỳ gói nào chạy lúc đó (đang dùng thử, đã hết kỳ, hoặc kỳ mới chưa bắt đầu). Đây là trạng thái của lúc gọi chứ không phải của kỳ đang xem: xem một kỳ trong quá khứ vẫn hiện gói hiện tại. Ràng buộc loại trừ của spec 0004 bảo đảm tối đa một kỳ đang chạy nên không bao giờ có hai gói.
- **AC-12**: Phân quyền và tiêu đề cho cả hai route, như ba route admin hiện có. Không đăng nhập: 401 `TOKEN_MISSING`. `tenant` và `landlord`: 403 `PERMISSION_DENIED`, kể cả khi gửi tham số sai (quyền được kiểm trước tham số), kể cả khi mang token cấp trước có `order:manage`. Quyền cần là `order:report` (chỉ admin giữ) và route gắn `@FreshAuth()`: admin vừa bị khóa với token còn hạn bị 403 `ACCOUNT_LOCKED`, admin đã bị xóa mềm bị 401 `TOKEN_INVALID`. Các ca bị từ chối không đọc bảng `orders`. Phản hồi 200 có `Cache-Control: private, no-store`.
- **AC-13**: Phản hồi chỉ chứa các trường đã liệt kê. Từ `users` chỉ có `id`, `name`, `email`: không có `phone`, mật khẩu băm, `trialEndsAt` hay cột nào khác ở bất kỳ chỗ nào. Không có mã đơn hay id đơn. `GET /orders/statistics` chỉ có số đếm và số tiền, không có dữ liệu cá nhân.
- **AC-14**: Hai route cũ và route xuất file giữ nguyên: `GET /orders/revenue`, `GET /orders/all`, `GET /orders/revenue/export` và mọi route chủ sở hữu của `src/orders/` cho phản hồi y như trước (test hiện có của chúng chạy lại xanh mà không sửa kỳ vọng nào; `findRevenue` và `revenueQuery` không đổi). Hai route mới không bị `GET /orders/:id` bắt nhầm (không có 400 `INVALID_ID`). Cả hai chỉ đọc: không ghi dòng nào, không khóa dòng.
- **AC-15**: `stat-period.ts`, `stat-metric.ts` và hai file spec của chúng chuyển sang `src/common/statistics/` mà không đổi hành vi; `src/statistics/` chỉ đổi đường dẫn `import`. `GET /me/statistics` và `GET /statistics/overview` cho kết quả y như trước: test của `src/statistics` chạy lại xanh mà không sửa kỳ vọng nào.
- **AC-16**: Mỗi route đọc bằng đúng một câu SQL nên trong một phản hồi mọi số cùng một ảnh chụp dữ liệu. Ở `GET /orders/revenue/landlords`, khi một trang chứa hết các dòng thì cộng các dòng ra đúng `summary` và số dòng bằng `total`, kể cả khi có thanh toán đang diễn ra lúc gọi.

## Decision

**Chosen option**: Option 1: Hai route đọc mới trong `AdminOrdersController`, mỗi route một câu SQL, dùng lại `resolveStatPeriod` và `toMetric` (chuyển sang `src/common/statistics/`); route cũ không đổi

`GET /orders/statistics` gom bốn con số và kỳ trước của chúng bằng một câu SQL có các phép đếm và cộng theo điều kiện. `GET /orders/revenue/landlords` gom các đơn `paid` theo chủ trọ trong một câu SQL cũng trả `total` và `summary` cùng ảnh chụp với các dòng của trang. Quyền vẫn là `order:report`, vẫn `@FreshAuth()`. Không migration, không mã lỗi mới, không biến môi trường, không quyền mới.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.agents/skills/nestjs-best-practices/`) · `prisma-client-api` (`prisma/skills`, `.agents/skills/prisma-client-api/`) · `supabase-postgres-best-practices` (`supabase/agent-skills`, `.agents/skills/supabase-postgres-best-practices/`)

## Feature design

Quy ước chung như spec 0010: Repository bọc Prisma (đọc thô bằng `$queryRaw` chỉ nằm trong `*.repository.ts`, `OrdersRepository` là nơi duy nhất chạm bảng `orders`), id `uuidv7()`, `timestamptz`, tiền là số nguyên đồng, `snake_case` ở DB, tiền tố `/api/v1`, mã lỗi trong `ErrorCode`. Hai route nằm trong `AdminOrdersController` có sẵn, logic nằm ở một Service mới để `AdminOrdersService` (danh sách, doanh thu, file Excel) giữ nguyên.

**Data model**: không bảng, cột, chỉ mục hay migration mới; `schema.prisma` không đổi. Hai route chỉ đọc bốn bảng có sẵn:

| Phản hồi | Trường | Nguồn |
|---|---|---|
| `GET /orders/statistics` | `revenue`, `paidOrders` | `sum(orders.price)` và `count` của đơn `status = 'paid'` có `paid_at` trong kỳ |
| | `pendingOrders`, `cancelledOrders` | `count` của đơn có `created_at` trong kỳ và `status` hiện tại là `pending` hay `cancelled` |
| | `previous` của cả bốn | cùng phép tính trên kỳ liền trước |
| `GET /orders/revenue/landlords` mỗi dòng | `paidCount`, `revenue`, `lastPaidAt` | gom đơn `paid` có `paid_at` trong kỳ theo `orders.user_id` (`count`, `sum(price)`, `max(paid_at)`); `revenue.previous` từ cùng phép gom trên kỳ trước |
| | `landlord.id`, `name`, `email` | `users.id`, `name`, `email` qua `orders.user_id` |
| | `currentPlan` | `subscriptions` đang chạy tại `now`, qua `subscriptions.order_id` đến `orders.plan_id` đến `plans.id` và `plans.name` |
| ngoài `items` | `total`, `summary` | số nhóm và tổng của chính phép gom đó, cùng một câu SQL |

Quan hệ có sẵn: `orders` N:1 `users`, `orders` N:1 `plans`, `orders` 1:0..1 `subscriptions`. Bảng `orders` chưa có chỉ mục cho `paid_at` hay `created_at` toàn hệ thống (spec 0010 đã hoãn); hai route quét các đơn trong cửa sổ hai kỳ, xem Consequences.

**State transitions**: không có. Hai route chỉ đọc.

**API surface** (tiền tố `/api/v1`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/orders/statistics` | GET | query tùy chọn: `from`, `to` | 200 `{ period, revenue, paidOrders, pendingOrders, cancelledOrders }` | `order:report` (chỉ admin) và `@FreshAuth()` | 400 `VALIDATION_FAILED`, 401 `TOKEN_MISSING`, 401 `TOKEN_INVALID`, 403 `PERMISSION_DENIED`, 403 `ACCOUNT_LOCKED` |
| `/orders/revenue/landlords` | GET | query tùy chọn: `from`, `to`, `page`, `pageSize` | 200 `{ period, items, total, page, pageSize, summary }` | như trên | như trên |

Phản hồi của `GET /orders/statistics`:

```json
{
  "period": {
    "from": "2026-11-02", "to": "2026-12-01", "days": 30,
    "previousFrom": "2026-10-03", "previousTo": "2026-11-01", "timeZone": "Asia/Ho_Chi_Minh"
  },
  "revenue": { "value": 5970000, "previous": 4975000, "changePercent": 20 },
  "paidOrders": { "value": 30, "previous": 25, "changePercent": 20 },
  "pendingOrders": { "value": 4, "previous": 0, "changePercent": null },
  "cancelledOrders": { "value": 6, "previous": 8, "changePercent": -25 }
}
```

Một phần tử của `items` ở `GET /orders/revenue/landlords` (`period`, `total`, `page`, `pageSize` đứng ngang hàng `items`, `summary` là `{ "paidCount": 30, "paidAmount": 5970000 }`):

```json
{
  "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03", "name": "Nguyễn Văn Nam", "email": "nam@example.com" },
  "paidCount": 3,
  "revenue": { "value": 597000, "previous": 398000, "changePercent": 50 },
  "sharePercent": 10,
  "lastPaidAt": "2026-11-28T03:00:00.000Z",
  "currentPlan": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "name": "Nâng cao" }
}
```

Không có mã lỗi mới: dùng `VALIDATION_FAILED`, `TOKEN_MISSING`, `TOKEN_INVALID`, `PERMISSION_DENIED`, `ACCOUNT_LOCKED` đã có.

**Quy tắc đầu vào, đầu ra và biên**:
- **Thứ tự kiểm lỗi** (như 0010): token (401), rồi `@FreshAuth` đọc lại admin (403 `ACCOUNT_LOCKED` hoặc 401 `TOKEN_INVALID`), rồi quyền `order:report` (403 `PERMISSION_DENIED`), rồi pipe của query (400 từng trường), rồi `resolveStatPeriod` (400 ở `to`), và luôn trước mọi lần đọc dữ liệu.
- **Một đồng hồ**: controller lấy `new Date()` một lần mỗi request rồi truyền xuống Service; Service dùng nó cho `resolveStatPeriod` và cho `currentPlan`.
- **Khoảng ngày**: `resolveStatPeriod(query, now)` và `toMetric(value, previous)` từ `src/common/statistics/` (sau khi chuyển). DTO chỉ kiểm từng trường (`@IsOptional()`, `@IsCalendarDate()`); việc điền mặc định, `from` không sau `to` và không quá 366 ngày nằm ở `resolveStatPeriod`, như `StatisticsQueryDto` của spec 0017. Ba cận cho SQL: 00:00 giờ Việt Nam của `previousFrom`, của `from` và của ngày sau `to`, đổi sang chuỗi ISO có `Z` bằng `toSqlTimestamp` (không truyền `Date` vào SQL thô).
- **`GET /orders/statistics`**: một câu `$queryRaw` không có `GROUP BY` nên luôn trả đúng một dòng, gồm tám phép `count(*) FILTER (...)` và `sum(price) FILTER (...)`: đơn `paid` theo `paid_at`, đơn `pending` và `cancelled` theo `created_at`, mỗi loại cho kỳ này và kỳ trước. `WHERE` chỉ lấy các dòng có thể vào một trong tám phép (đơn `paid` có `paid_at` trong cửa sổ hai kỳ hoặc đơn `pending` và `cancelled` có `created_at` trong cửa sổ đó). Tổng tiền là `coalesce(sum(price) FILTER (...), 0)::bigint`, Repository đổi sang `number` bằng `Number()`.
- **`GET /orders/revenue/landlords`**: một câu `$queryRaw` có CTE `per` gom đơn `paid` có `paid_at` trong cửa sổ hai kỳ theo `user_id` (số đơn và `max(paid_at)` chỉ của kỳ này, tổng tiền kỳ này và tổng tiền kỳ trước bằng `FILTER`), giữ nhóm có số đơn kỳ này lớn hơn 0 (`HAVING`); CTE `page` sắp `cur_amount` giảm dần, `paid_count` giảm dần, `user_id` tăng dần rồi `LIMIT` và `OFFSET`; truy vấn ngoài nối `users` và một `LEFT JOIN LATERAL` lấy gói của kỳ gói đang chạy tại `now` (`LIMIT 1`) chỉ cho các dòng của trang, rồi `UNION ALL` một dòng tổng (số nhóm, tổng đơn, tổng tiền của cả `per`) để có `total` và `summary` cùng ảnh chụp. `UNION ALL` không bảo đảm thứ tự, nên CTE `page` đánh số `rank` bằng `row_number()` theo đúng ba khóa sắp và truy vấn ngoài cùng `ORDER BY rank`. Service dựng `revenue` bằng `toMetric`, `sharePercent` bằng `ratePercent(revenue.value, summary.paidAmount)` và đổi `lastPaidAt` sang chuỗi ISO.
- **Số nguyên an toàn**: `percentChange` nhân 2000 với chênh lệch nên chính xác đến chênh lệch khoảng 4,5 nghìn tỷ đồng, xa trên mọi số của bản demo.
- **Giới hạn tần suất**: không gắn `@RateLimited`, như ba route admin hiện có. **Không cache**: `@Header('Cache-Control', 'private, no-store')`.
- **Định tuyến**: `GET /orders/:id` có `uuidParam()` nên sẽ bắt chữ `statistics` thành 400 `INVALID_ID` nếu nó được đăng ký trước. `AdminOrdersController` đã đứng trước `OrdersController` trong `OrdersModule`; hai route mới thêm vào controller đó và test thứ tự hiện có vẫn giữ.

**Value sourcing** (mọi giá trị mỗi hành động tạo ra hoặc hiển thị đều có nguồn):

| Hành động | Giá trị | Nguồn |
|---|---|---|
| Cả hai route | người gọi có phải admin | `order:report` trong quyền đọc lại từ database nhờ `@FreshAuth` |
| Cả hai route | `now` | `new Date()` lấy một lần ở controller |
| Cả hai route | `from`, `to`, `days` của kỳ | query, mặc định theo `now` giờ Việt Nam qua `resolveStatPeriod` |
| Cả hai route | `previousFrom`, `previousTo` | `resolveStatPeriod`: `days` ngày liền trước `from` |
| Cả hai route | ba cận thời điểm cho SQL | 00:00 giờ Việt Nam của `previousFrom`, `from`, và ngày sau `to` (`startOfDay`, `startOfNextDay`, `toSqlTimestamp`) |
| Cả hai route | `timeZone` | hằng `APP_TIME_ZONE` |
| Cả hai route | header `Cache-Control` | hằng `private, no-store` |
| `/orders/statistics` | `revenue.value`, `previous` | `sum(orders.price)` đơn `paid`, `paid_at` trong kỳ này, kỳ trước |
| | `paidOrders.value`, `previous` | `count` của cùng tập đó |
| | `pendingOrders`, `cancelledOrders` | `count` đơn có `created_at` trong kỳ và `status` hiện tại tương ứng, kỳ này và kỳ trước |
| | `changePercent` của cả bốn | `toMetric`, tức `percentChange(value, previous)` |
| `/orders/revenue/landlords` | những chủ trọ nào có dòng | `orders` `paid` có `paid_at` trong kỳ này, gom theo `user_id`, giữ nhóm có số đơn lớn hơn 0 |
| | thứ tự | `revenue.value` giảm dần, `paidCount` giảm dần, `landlord.id` tăng dần |
| | `landlord.id`, `name`, `email` | `users.id`, `name`, `email` qua `orders.user_id` |
| | `paidCount`, `lastPaidAt` | `count` và `max(paid_at)` của nhóm trong kỳ này |
| | `revenue.value`, `previous` | `sum(price)` của chính chủ trọ trong kỳ này, kỳ trước |
| | `revenue.changePercent` | `toMetric` |
| | `sharePercent` | `ratePercent(revenue.value, summary.paidAmount)` |
| | `currentPlan` | `subscriptions` có `starts_at <= now < ends_at`, qua `order_id` đến `orders.plan_id`, tên từ `plans.name` hiện tại; `null` khi không có |
| | `total` | số nhóm của CTE `per`, cùng câu SQL |
| | `summary.paidCount`, `paidAmount` | tổng `paid_count` và `cur_amount` của mọi nhóm trong `per`, cùng câu SQL |
| | `page`, `pageSize` | query, `PaginationQueryDto` |

**Key invariants**:
- Hai route chỉ đọc: không ghi, không khóa dòng, không đổi `updated_at` của ai.
- Doanh thu chỉ tính đơn `paid` theo `paid_at` và `price` đã chốt trên đơn; một định nghĩa duy nhất của "kỳ" (`resolveStatPeriod`) và của "một ngày giờ Việt Nam" (`src/common/time`) cho cả hai route.
- Đơn chờ và đơn hủy đếm theo `created_at` và trạng thái hiện tại, không bao giờ theo `paid_at`.
- Trong một phản hồi, các số đến từ một câu SQL nên cùng một ảnh chụp; tổng tiền không bao giờ ép về `int4`.
- `GET /orders/revenue/landlords` có `summary.paidAmount` bằng tổng `revenue.value` của mọi dòng ở mọi trang, và bằng `paidAmount` của `GET /orders/revenue` cùng khoảng ngày.
- Phản hồi chỉ chứa các trường đã liệt kê; từ `users` chỉ có `id`, `name`, `email`, nhờ `select` liệt kê đúng cột trong câu SQL và mapper chọn từng trường.
- Hai route luôn đòi `@FreshAuth()`: token chủ trọ cấp trước khi có `order:report` mang `order:manage`, và `manage` bung ra cả `report`.

**Security model**:
- Cần quyền `order:report`, hành động chỉ admin đã có từ spec 0010; không quyền mới, không migration. Chủ trọ và người tìm trọ không cấp được qua API (`PERMISSION_ADMIN_ONLY`). `@FreshAuth()` là bắt buộc vì hai lý do như 0010: token cũ của chủ trọ mang `order:manage`, và phản hồi xếp hạng gom tên, email chủ trọ cùng số tiền họ trả.
- Dữ liệu cá nhân: tên và email chủ trọ (admin đã xem được cả hai ở `GET /users` và `GET /orders/all`). Không có số điện thoại. Dự án chưa khai phạm vi tuân thủ riêng; không có nhật ký đọc và không giới hạn tần suất (cùng lựa chọn của 0010, xem Consequences).
- `paid` ở bản này không chứng minh đã thu tiền (spec 0004): mọi số tiền là tiền của thanh toán thử. Tài liệu FE ghi rõ để màn hình không gọi nó là doanh thu thật.

**Configuration required**: không có biến môi trường, dịch vụ ngoài, seed hay migration.

**Critical test scenarios** (mỗi dòng ứng với một AC):
- Happy path: chèn tay đơn của nhiều chủ trọ ở ba trạng thái và hai gói, rải qua kỳ này và kỳ trước; `GET /orders/statistics` ra đúng tám số so với một oracle độc lập tính bằng JavaScript từ dòng thô; `changePercent` đúng ở các ca làm tròn nửa (ví dụ 12,25 phần trăm), verifies **AC-1**, **AC-3**, **AC-4**
- Happy path: với cùng `from` và `to`, `revenue.value` và `paidOrders.value` bằng `paidAmount` và `paidCount` của `GET /orders/revenue`; cộng tay các dòng của `GET /orders/revenue/landlords` qua mọi trang ra `summary`, và `summary` bằng hai số trên, verifies **AC-3**, **AC-9**
- Failure case: ranh giới đúng từng mili giây ở bốn cạnh (đầu và cuối kỳ này, đầu và cuối kỳ trước) cho cả đơn trả và đơn tạo; chạy lại dưới các múi giờ phiên `UTC`, `America/Los_Angeles` và `Pacific/Kiritimati` ra cùng kết quả, verifies **AC-5**
- Failure case: gọi lúc `2026-11-30T16:59:59.999Z` và `2026-11-30T17:00:00.000Z` (truyền `now` qua test của Service) cho `to` khác nhau một ngày; `from` sau `to`, khoảng 367 ngày, `from=2026-02-30`, `from=1999-12-31`, `groupBy=day`, `sort=asc`, `status=paid`, `pageSize=51` mỗi cái bị 400 đúng tên trường, verifies **AC-2**, **AC-7**
- Failure case: kỳ trống cho 0, `null` và mảng rỗng; kỳ này có mà kỳ trước bằng 0 cho `changePercent` `null`; kỳ này bằng 0 mà kỳ trước có cho `-100`; trang quá cuối còn `total` và `summary`, verifies **AC-6**, **AC-7**
- Happy path: chủ trọ chỉ trả ở kỳ trước không có dòng; chủ trọ trả ở cả hai kỳ có `previous` đúng; sắp xếp đúng ở ba tầng (hai chủ trọ cùng tiền khác số đơn, cùng cả hai nên theo id), verifies **AC-7**, **AC-8**
- Happy path: chủ trọ bị khóa và bị xóa mềm vẫn có dòng với tên và email; phản hồi không có `phone`, `passwordHash`, `trialEndsAt`, `code` ở bất kỳ chỗ nào; `currentPlan` đúng ở ba ca (có kỳ chạy, đang dùng thử, kỳ nối tiếp chưa bắt đầu) và hiện tên mới của gói sau khi admin đổi tên, verifies **AC-8**, **AC-11**, **AC-13**
- Failure case: gói giá 0 (chèn tay): chủ trọ chỉ có đơn giá 0 vẫn có dòng, và khi cả nền tảng chỉ có đơn giá 0 thì `sharePercent` là `null`, verifies **AC-10**
- Failure case: 30 đơn giá 100.000.000 đồng cho `3.000.000.000` ở `revenue.value`, `summary.paidAmount` và `revenue` của dòng, không tràn, verifies **AC-3**, **AC-9**
- Failure case: bấm thanh toán đồng thời trong lúc gọi `GET /orders/revenue/landlords` lặp lại với `pageSize=50`: mỗi phản hồi có tổng các dòng bằng `summary` và số dòng bằng `total`, verifies **AC-16**
- Auth/permission: khách 401; `tenant` và `landlord` 403 (cả khi gửi tham số sai); chủ trọ mang token có `order:manage` (dựng tay) vẫn 403 nhờ `@FreshAuth`; admin vừa bị khóa 403 `ACCOUNT_LOCKED`; admin đã xóa mềm 401 `TOKEN_INVALID`; ca bị từ chối không đọc bảng `orders` (bộ đếm đọc của PostgreSQL); phản hồi 200 có `Cache-Control: private, no-store`, verifies **AC-12**
- Happy path: `GET /orders/statistics` ra 200 chứ không phải 400 `INVALID_ID`; phản hồi của `GET /orders/revenue`, `GET /orders/all` và `GET /orders/revenue/export` giống từng trường so với trước thay đổi (so hai bản build); bảng `orders` trước và sau không đổi dòng nào; test của `src/statistics` xanh sau khi chuyển hai file mà không sửa kỳ vọng, verifies **AC-14**, **AC-15**
- Điều khiển âm (bước kiểm thật, không phải test tự động): bỏ vế `status = 'paid'`, đổi cận trên `<` thành `<=`, thay múi giờ bằng `UTC`, ép `SUM` về `int4`, đổi hai cận kỳ này và kỳ trước cho nhau, đếm đơn chờ theo `paid_at` thay vì `created_at`, bỏ `HAVING` (chủ trọ chỉ trả kỳ trước xuất hiện), bỏ `@FreshAuth()`; mỗi thay đổi phải bị đúng kiểm tra tương ứng bắt, verifies **AC-3**, **AC-4**, **AC-5**, **AC-7**, **AC-12**
- Kiểm bằng `EXPLAIN` (không phải test tự động): khoảng 50 nghìn đơn trên database thử; đo một lần mỗi route ở khoảng 30 ngày và 366 ngày, ghi số vào `verify.md`, không chỉnh nếu chậm vì đây là bản demo, verifies **AC-1**, **AC-7**

## Build plan

Theo Skateboard (bản mỏng nhất dùng được trước, rồi mới mở rộng): Mốc 1 cho admin thấy bốn con số kèm kỳ trước, và dựng luôn phần dùng chung (chuyển hai file hàm thuần, khoảng ngày, số theo kỳ); Mốc 2 thêm bảng xếp hạng chủ trọ trên nền đó. Mỗi mốc là một lần `/develop` rồi dừng cho bạn review. Quy tắc tài liệu sống: cập nhật `docs/api/api-for-frontend.md` ngay trong từng mốc (Postman đã bỏ).

**Mốc 1: bốn con số kèm kỳ trước**
1. Chuyển `src/statistics/stat-period.ts`, `stat-metric.ts` và hai file spec của chúng sang `src/common/statistics/` bằng `git mv`, sửa đường dẫn `import` trong chính các file đó (sang `../errors/...` và `../time/...`) và trong tám file của `src/statistics/` đang dùng chúng (`statistics.service.ts`, `statistics.mapper.ts`, `admin-overview.service.ts`, `admin-overview.mapper.ts`, `dto/statistics.response.ts`, `dto/admin-overview.response.ts`, `statistics.mapper.spec.ts`, `admin-overview.mapper.spec.ts`); không đổi dòng logic hay kỳ vọng nào. `npm test -- src/statistics` và `npx tsc --noEmit` phải xanh. Cần bạn đồng ý động vào module này (bạn đã đồng ý khi chốt spec), satisfies **AC-15**.
2. `OrderStatisticsQueryDto` (`from`, `to`, cùng cách kiểm như `StatisticsQueryDto`), kiểu phản hồi `OrderStatisticsResponse` (kèm khối `period` riêng của `src/orders/`, một hàm map tám dòng từ `ResolvedStatPeriod`), kèm test đơn vị cho DTO, satisfies **AC-1**, **AC-2**.
3. `OrdersRepository.findStatistics(bounds)` bằng một câu `$queryRaw` dựng bằng `Prisma.sql` (hàm `statisticsQuery` xuất ra để test, cận là chuỗi ISO có `Z`, `Number()` cho `bigint`), kèm test đơn vị cho hình dạng câu và tham số, satisfies **AC-3**, **AC-4**, **AC-5**, **AC-16**.
4. `AdminOrderStatisticsService.statistics(query, now)` (`resolveStatPeriod`, ba cận, `toMetric` cho bốn khối) trong file mới `admin-order-statistics.service.ts`; thêm `GET /orders/statistics` vào `AdminOrdersController` với `@RequirePermissions('order:report')`, `@FreshAuth()`, `@Header('Cache-Control', 'private, no-store')`, không `@RateLimited`, controller lấy `new Date()` một lần; khai báo service trong `OrdersModule`; kèm test đơn vị cho Service (làm tròn, kỳ trống, `-100`, `null`), test duyệt route khai báo quyền và test thứ tự controller chạy lại, satisfies **AC-1** đến **AC-6**, **AC-12**, **AC-14**.
5. Kiểm thật trên database thử (xem Critical test scenarios: oracle độc lập từ dòng thô, ranh giới mili giây ở ba múi giờ phiên, khớp `GET /orders/revenue`, tổng vượt 2,1 tỷ, token chủ trọ có `order:manage`, các điều khiển âm liên quan, so hai bản build cho route cũ) và `EXPLAIN` một lần ở khoảng 50 nghìn đơn (ghi số, không chỉnh); `verify.md`, satisfies **AC-1** đến **AC-6**, **AC-12** đến **AC-15**.
6. Tài liệu: `api-for-frontend.md` thêm mục 6.47 `Thống kê đơn mua gói (admin)` (kèm lưu ý hai trục ngày: doanh thu theo ngày trả, đơn chờ và đơn hủy theo ngày tạo; đơn hủy gồm cả đơn tự hủy khi mua đơn mới; `paid` là thanh toán thử), sửa mục 1, 7, 8 (kiểu TypeScript), 10 và nhật ký thay đổi, satisfies **AC-1** đến **AC-4**.

**Mốc 2: bảng xếp hạng chủ trọ theo doanh thu**
7. `LandlordRevenueQueryDto` (kế thừa `PaginationQueryDto`, thêm `from`, `to`), kiểu phản hồi `LandlordRevenueResponse`, `OrdersRepository.findRevenueByLandlord(bounds, now, skip, take)` bằng một câu `$queryRaw` (hàm `landlordRevenueQuery` xuất ra để test: CTE `per`, CTE `page`, `LEFT JOIN LATERAL` cho gói đang chạy, `UNION ALL` dòng tổng), kèm test đơn vị cho DTO và Repository (tham số truyền đúng, đổi `bigint`, tách dòng và dòng tổng), satisfies **AC-7**, **AC-8**, **AC-9**, **AC-11**, **AC-16**.
8. `AdminOrderStatisticsService.revenueByLandlord(query, now)` (khoảng ngày, `toMetric` cho `revenue`, `ratePercent` cho `sharePercent`, đổi `lastPaidAt` sang ISO, `toPage` và `summary`) và `GET /orders/revenue/landlords` cùng bộ decorator như bước 4; kèm test đơn vị cho Service (chia phần trăm, `null` khi tổng 0, trang rỗng) và test duyệt route, satisfies **AC-7**, **AC-8**, **AC-9**, **AC-10**, **AC-11**, **AC-12**, **AC-13**.
9. Kiểm thật trên database thử (oracle độc lập, ba tầng sắp xếp, chủ trọ chỉ trả kỳ trước, khóa và xóa mềm, ba ca `currentPlan` và đổi tên gói, gói giá 0, tổng vượt 2,1 tỷ, thanh toán đồng thời trong lúc đọc, ranh giới ở ba múi giờ phiên, các điều khiển âm còn lại) và `EXPLAIN` một lần ở khoảng 50 nghìn đơn; cập nhật `verify.md`, satisfies **AC-5** đến **AC-16**.
10. Tài liệu: `api-for-frontend.md` thêm mục 6.48 `Doanh thu theo chủ trọ (admin)` (kèm lưu ý `sharePercent` có thể không cộng đúng 100, `currentPlan` là gói của lúc gọi, chủ trọ chỉ trả kỳ trước không có dòng), sửa mục 1, 7, 8, 10 và nhật ký, satisfies **AC-7** đến **AC-11**.

## Consequences

**Positive**:
- Admin trả lời được "chủ trọ nào đáng giá nhất, còn bao nhiêu đơn chờ và đơn hủy, kỳ này hơn kém kỳ trước bao nhiêu" mà không tự trừ hay cộng; mọi số tính lúc đọc, không bảng tổng hợp phải giữ đồng bộ.
- Hai route cũ, file Excel và FE đang chạy không bị đụng: không đổi một trường nào, không đổi `findRevenue`.
- Mỗi route một câu SQL nên các số trong một phản hồi không bao giờ tự mâu thuẫn; tổng của bảng xếp hạng đối chiếu được bằng cách cộng tay và bằng `GET /orders/revenue`.
- Khoảng ngày, kỳ trước và phần trăm đổi dùng lại đúng hàm của thống kê chủ trọ và tổng quan admin, nên mọi màn thống kê cùng một luật.
- Không bảng, migration, quyền, mã lỗi hay biến môi trường mới.

**Negative / tradeoffs**:
- Một màn hình dùng hai trục ngày: doanh thu và đơn đã trả theo `paid_at`, đơn chờ và đơn hủy theo `created_at`. Bốn con số không cộng lại thành "đơn tạo trong kỳ". Tài liệu FE phải nói rõ.
- Đơn hủy lẫn hai lý do (chủ trọ tự hủy và đơn chờ cũ tự hủy khi mua đơn mới); không tách được nếu không thêm cột lý do.
- `currentPlan` là gói của lúc gọi chứ không phải của kỳ đang xem, nên một kỳ cũ hiện gói hiện tại.
- Chủ trọ chỉ trả ở kỳ trước không có dòng nên bảng không cho thấy "ai đã rời đi"; đó là một tính năng khác.
- `sharePercent` làm tròn từng dòng nên tổng có thể lệch 100 vài phần mười.
- Không có chỉ mục cho `paid_at` và `created_at` toàn hệ thống: mỗi lần gọi quét các đơn trong cửa sổ hai kỳ (tối đa 732 ngày). Ổn ở vài nghìn đơn; ở khoảng 50 nghìn sẽ đo một lần rồi giữ nguyên. Nếu chậm, chỉ mục một phần theo `paid_at` khi `status = 'paid'` nằm trong Follow-up của 0010.
- Số của `GET /orders/statistics` và của `GET /orders/revenue/landlords` đến từ hai câu SQL khác nhau nên một thanh toán xảy ra giữa hai lần gọi có thể làm hai số lệch một đơn trong khoảnh khắc đó.
- Khối `period` của `src/orders/` lặp lại tám dòng của `toPeriodResponse` ở `src/statistics/` thay vì chuyển cả mapper và kiểu phản hồi (giảm bớt chỗ phải động vào module khác). Khi có người dùng thứ ba, gộp về `src/common/statistics/`.
- Không có giới hạn tần suất và không có nhật ký đọc: token admin bị đánh cắp có thể đọc hết bảng xếp hạng (tên, email, số tiền). Giảm nhẹ bằng `@FreshAuth`, access token ngắn hạn và chỉ admin gọi được, như 0010.
- Mỗi lần gọi đọc thêm một dòng `users` để kiểm lại admin (`@FreshAuth`).
- Việc chuyển file chạm tám file của `src/statistics/` (chỉ đường dẫn `import`); lệch với một nhánh khác đang sửa các file đó sẽ gây xung đột nhỏ.

**Neutral**:
- Thêm `admin-order-statistics.service.ts`, hai hàm đọc và hai hàm dựng câu SQL của `OrdersRepository`, hai DTO, hai kiểu phản hồi, một hàm map `period`, và thư mục `src/common/statistics/` (bốn file chuyển sang).
- `order:report` không đổi; không migration.
- Số `0022` không trùng spec nào. Spec này nhận ba mục mà 0010 đã hoãn (doanh thu theo từng chủ trọ, đếm đơn chờ và đơn hủy, so với kỳ trước) và đóng hàng 28 của scope.

## Follow-up

- [ ] Khi bạn Accept spec, sửa hai spec cũ (bạn đã đồng ý): thêm `GET /orders/revenue/export` (spec 0020) và hai route của spec này vào danh sách route bắt buộc `@FreshAuth()` ở AC-8 của spec 0003 (`0003-authorization-rbac.md`), và đánh dấu dòng hoãn ở Follow-up của spec 0010 là đã chuyển sang 0022 (doanh thu theo từng chủ trọ, đơn chờ và đơn hủy, so với kỳ trước).
- [ ] Sau khi build, `/sync` cập nhật `src/orders/AGENTS.md` (hai route mới, service mới, không bỏ `@FreshAuth()`) và `src/statistics/AGENTS.md` (hai file chuyển sang `src/common/statistics/`, bỏ câu "hàng 28 sẽ dùng tiếp"), thêm một dòng cho `src/common/AGENTS.md` nếu cần; scope hàng 28 chuyển sang `done` theo `/develop`.
- [ ] Hoãn, thêm lại bằng `/scope` khi cần: thêm sheet theo chủ trọ vào file Excel của spec 0020, số chủ trọ đang trả (kèm kỳ trước) ở `GET /orders/statistics`, lọc xếp hạng theo gói, tham số `sort`, tách đơn hủy theo lý do, đơn đã trả theo từng chủ trọ ở kỳ trước nhưng không còn trả (chủ trọ rời đi), chuỗi theo ngày của đơn chờ và đơn hủy, chỉ mục `paid_at` và `created_at`, giới hạn tần suất và nhật ký đọc.
- [ ] Khối `period` lặp lại giữa `src/orders/` và `src/statistics/` (xem Consequences): gộp khi có người dùng thứ ba.

## Rationale

Lý giải và các phương án: xem [rationale.md](rationale.md).
