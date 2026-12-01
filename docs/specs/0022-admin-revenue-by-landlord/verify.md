# Verify: Doanh thu theo chủ trọ, đơn chờ và đơn hủy · spec 0022 · updated 2026-12-01
_Steps derived from spec 0022 acceptance criteria. `/check verify` runs these; `/test` locks the durable ones._

Phạm vi của lần ghi này: **cả hai mốc**. Mốc 1: `GET /orders/statistics`, và chuyển `stat-period.ts`, `stat-metric.ts` sang `src/common/statistics/`. Mốc 2: `GET /orders/revenue/landlords` (AC-7 đến AC-11, rà lại AC-12, AC-13, AC-14, AC-16 cho route thứ hai). Đã chạy thật ngày 2026-12-01 trên database thử `rental_management_verify`, không có giao diện nên không có bước thủ công trên màn hình.

## UI / manual
Không có (spec này chỉ thêm API cho admin).

## Commands
Bộ script kiểm nằm ở thư mục ghi nhớ `verify-scripts-0022/` (xem "Chạy lại" ở cuối). Mọi bước dưới đây đã chạy và qua.

- [x] `node run.js --label=clean` (reset database thử, migrate, seed, dựng 411 đơn, kiểm đầy đủ) → 65 trên 65 kiểm tra qua trong một lượt → AC-1 đến AC-6, AC-12 đến AC-14, AC-16
- [x] `GET /orders/statistics` không tham số: 200, đúng năm khóa, `period` sáu trường, `to` là hôm nay giờ Việt Nam, `from` lùi 29 ngày, bốn khối khớp oracle → AC-1, AC-2
- [x] Chín khoảng tường minh (30 ngày, 7 ngày, một ngày, hôm qua, 366 ngày, 90 ngày kết thúc 20 ngày trước, kỳ 30 ngày trước đó, qua năm nhuận 2028-02-20 đến 2028-03-10, ngày 2028-02-29): bốn khối và `period` khớp oracle độc lập (đọc dòng thô bằng `SELECT` đơn giản, mọi luật áp bằng JavaScript, phần trăm đổi tính bằng `BigInt`) → AC-1, AC-3, AC-4, AC-5
- [x] Cụm số tính tay: kỳ này có mà kỳ trước không (`null`, không phải 0 hay 100), kỳ này không có mà kỳ trước có (`-100`), 4000 lên 4490 (12,3), 4000 xuống 3510 (-12,3), 3 lên 4 (33,3), 3 lên 5 (66,7), 0 lên 1 (`null`), hai kỳ bằng nhau (0, không phải `-0`) → AC-1, AC-6
- [x] Kỳ không có đơn nào (hai kỳ trống): 200, mọi `value` và `previous` bằng 0, mọi `changePercent` là `null` → AC-6
- [x] Khớp `GET /orders/revenue` ở chín khoảng: `revenue.value` bằng `paidAmount`, `paidOrders.value` bằng `paidCount`, và hai `previous` bằng cùng phép tính ở kỳ trước → AC-3
- [x] Cộng tay bằng SQL: tổng `price` các đơn `paid` theo `paid_at`; đơn có giá chốt 150.000 khác giá hiện tại 199.000 của gói vẫn cộng 150.000 → AC-3
- [x] 30 đơn 100.000.000 đồng ở kỳ này (3 tỷ) và 25 đơn ở kỳ trước (2,5 tỷ): không tràn `int4`, phần trăm đúng; ở quy mô 50 nghìn đơn tổng 13,6 tỷ vẫn đúng → AC-3
- [x] Hai trục ngày: đơn trả có ngày tạo ở kỳ trước nhưng ngày trả ở kỳ này chỉ vào kỳ này, không vào đơn chờ hay đơn hủy; ngược lại vào kỳ trước; đơn chờ đếm theo ngày tạo; đơn tạo trong kỳ rồi đã trả không còn là đơn chờ, nằm ở đơn đã trả theo ngày trả → AC-3, AC-4
- [x] Đơn chờ chuyển thành `cancelled` (đơn chờ cũ tự hủy khi chủ trọ mua đơn mới) được đếm là đơn hủy theo ngày tạo; hai lý do hủy không tách → AC-4
- [x] Chủ trọ bị khóa và chủ trọ bị xóa mềm: đơn của họ vẫn tính → AC-3
- [x] Ranh giới đúng từng mili giây: ví dụ của spec (đơn trả `2040-10-31T17:30:00Z` có mặt khi `from=2040-11-01`, vắng khi `to=2040-10-31`; đơn tạo `16:59:59.999Z` thuộc ngày trước, `17:00:00.000Z` thuộc ngày sau) và 62 mốc biên sát bốn cạnh của mọi kỳ cho đơn trả, đơn hủy và đơn chờ → AC-5
- [x] Câu SQL của `dist` chạy trên bốn kết nối có múi giờ phiên `UTC`, `America/Los_Angeles`, `Pacific/Kiritimati`, `Asia/Ho_Chi_Minh`: mọi khoảng và mọi cụm ra cùng kết quả với oracle → AC-5
- [x] Điều trung tính: vá `dist` để chính server chạy với múi giờ phiên `America/Los_Angeles`, `Pacific/Kiritimati`, `Asia/Ho_Chi_Minh`: bộ kiểm xanh hết (0 test đỏ cả ba) → AC-5
- [x] Đồng hồ giả của server ở năm đồng hồ (23:59:59.999 và 00:00:00.000 ngày 30/11 và 01/12/2027, cả hai phía ngày 29/02/2028 năm nhuận, cuối năm 2027): `to` là hôm nay giờ Việt Nam của đồng hồ giả, `from` lùi 29 ngày; gửi riêng `from` thì `to` vẫn là hôm nay → AC-2, AC-5
- [x] Mười chín ca tham số sai hay tham số lạ (`from=2026-02-30`, `1999-12-31`, `2101-01-01`, `to=21/10/2026`, `from=` rỗng, gửi `from` hai lần, `groupBy`, `status`, `sort`, `days`, `page`, `pageSize`, `landlordId`, `planId`, hai tham số sai cùng lúc): 400 `VALIDATION_FAILED` ở đúng tên trường → AC-2
- [x] `from` sau `to`, và `from` đứng sau hôm nay khi không gửi `to`: 400 ở trường `to`; khoảng 367 ngày: 400 `rangeTooLong` ở trường `to`; đúng 366 ngày: 200 → AC-2
- [x] Khách: 401 `TOKEN_MISSING`, kể cả khi tham số sai; token rác: 401 `TOKEN_INVALID` → AC-12
- [x] Người tìm trọ và chủ trọ (token mới): 403 `PERMISSION_DENIED`, kể cả khi gửi tham số sai hay lạ (quyền kiểm trước tham số) → AC-12
- [x] Chủ trọ mang token cũ ký tay có `order:manage`: vẫn 403 nhờ `@FreshAuth()`, kể cả tham số sai; `GET /orders` của chính họ vẫn 200 → AC-12
- [x] Admin vừa bị khóa mang token còn hạn: 403 `ACCOUNT_LOCKED`; admin đã xóa mềm: 401 `TOKEN_INVALID`; cùng mã với `GET /orders/revenue`; mở khóa thì lại 200 → AC-12
- [x] Các ca bị từ chối (khách, tenant, chủ trọ token mới và cũ, tham số sai) không đọc bảng `orders` (bộ đếm `pg_stat`, chờ 11,5 giây để bộ đếm ổn định, có điều khiển dương: admin gọi hợp lệ thì bộ đếm tăng); các ca 400 của admin cũng không đọc → AC-12, AC-2
- [x] Phản hồi 200 có `Cache-Control: private, no-store` và thân JSON → AC-12
- [x] Phản hồi chỉ có năm khóa đã liệt kê, mỗi khối đúng `value`, `previous`, `changePercent`; không có email, số điện thoại, mật khẩu băm, `trialEndsAt`, mã đơn hay id nào (quét chữ trong thân) → AC-13
- [x] Chỉ đọc: băm `md5` mọi dòng của mọi bảng trước và sau nhiều lời gọi hợp lệ, sai và bị từ chối: không đổi; mã đã biên dịch của câu SQL, `findStatistics` và Service không có khóa dòng, giao dịch hay câu ghi → AC-14
- [x] `GET /orders/statistics` ra 200 chứ không phải 400 `INVALID_ID`; `GET /orders/:id` vẫn trả `INVALID_ID` cho chuỗi không phải UUID; route đơn của chủ sở hữu giữ nguyên; chủ trọ gọi route mới nhận 403 → AC-14
- [x] `node ac14.js`: hai bản server (bản `HEAD` trước thay đổi ở worktree, bản hiện tại), cùng đồng hồ đóng băng, cùng dữ liệu (fixtures và `seed:demo`): 37 phản hồi giống hệt (`GET /orders/revenue` bảy kiểu gọi, `GET /orders/all` tám kiểu, bốn file `GET /orders/revenue/export` giống từng byte theo băm sha256, `GET /statistics/overview` và `GET /me/statistics` sáu kỳ, `GET /orders` hai kiểu, `GET /plans`, các ca 400, 401, 403); 29 phản hồi có dữ liệu; riêng `GET /orders/statistics` trên bản `HEAD` là 400 `INVALID_ID` (đúng dự đoán của spec) và trên bản hiện tại là 200 → AC-14, AC-15
- [x] `npm test -- src/statistics src/common/statistics`: 11 suite, 369 test xanh sau khi chuyển hai file, không sửa kỳ vọng nào (chỉ đường dẫn `import`) → AC-15
- [x] Ghi đồng thời: bốn kết nối liên tục chèn một cặp (một đơn `paid`, một đơn `cancelled`, cùng ngày) trong MỘT giao dịch trong khi gọi lặp `GET /orders/statistics` sáu giây: mọi phản hồi có `paidOrders` bằng `cancelledOrders` và `revenue` bằng 1000 lần `paidOrders` (một câu SQL, một ảnh chụp); thấy từ năm giá trị khác nhau của `paidOrders` nên bộ kiểm đã chạm vào lúc đang ghi → AC-16
- [x] `node controls.js`: 15 điều khiển âm, mỗi cái đổi hành vi thật, **cả 15 bị bắt** (xem bảng dưới) → AC-3, AC-4, AC-5, AC-6, AC-12, AC-16
- [x] `node setup.js && node fixtures.js && node scale.js`: 50.411 đơn, tám con số khớp phép đếm SQL độc lập, `EXPLAIN` và thời gian (xem bảng dưới); không chỉnh vì là bản demo → AC-1

**Mốc 2: `GET /orders/revenue/landlords`** (script mới `fixtures2.js`, `windows2.js`, `check2.js`, `patches2.js`, `run2.js`, `controls2.js`, `scale2.js`, cùng thư mục)

- [x] `node run2.js --label=full2` (reset database thử, migrate, seed, dựng 411 đơn của mốc 1 và 497 đơn của mốc 2, kiểm đầy đủ gồm các bước chờ `pg_stat`) → 104 trên 104 kiểm tra qua trong một lượt sạch, trên mã cuối cùng → AC-2, AC-3, AC-5 đến AC-14, AC-16
- [x] Mặc định (không gửi gì), chỉ gửi `from`, chỉ gửi `to`: 200, `period` đúng, bảng khớp oracle → AC-2, AC-7
- [x] 23 khoảng (chín khoảng quanh hôm nay gồm 366 ngày và qua năm nhuận, 11 cụm của mốc 1, ba cụm của mốc 2): một trang chứa hết (pageSize 50) và mọi trang (pageSize 7, kể cả trang quá cuối) khớp từng trường với oracle độc lập (đọc dòng thô của `orders`, `users`, `subscriptions` bằng `SELECT` đơn giản; nhóm theo chủ trọ, ba tầng sắp xếp, phần trăm bằng `BigInt` và kỳ gói đang chạy đều áp bằng JavaScript); ghép mọi trang ra đúng bảng đầy đủ, cộng tay mọi trang ra đúng `summary` → AC-3, AC-5, AC-7 đến AC-11
- [x] Cụm RK (số tính tay, 12 dòng): thứ tự ba tầng (tiền, số đơn, id), `rkB` trước `rkC` khi cùng tiền, `rkD` và `rkE` theo id, `total` 12, `summary` 15 đơn và 2.741.000 đồng → AC-7, AC-9
- [x] Chủ trọ chỉ trả ở kỳ trước (`rkF`, `rkM`) và đơn đúng 00:00:00.000 của ngày sau `to` (`rkL`) KHÔNG có dòng; đơn đúng 00:00:00.000 đầu kỳ (`rkN`) có dòng → AC-5, AC-7
- [x] `revenue` kỳ này, kỳ trước và `changePercent` của từng dòng (`rkG` +100; `rkH` và `rkA` kỳ trước 0 là `null`); đơn hủy 777.000 và đơn chờ trong kỳ không vào doanh thu hay số đơn → AC-3, AC-8
- [x] `sharePercent` ở 12 dòng (32,8 · 18,2 · 18,2 · 7,3 · 5,5 · 4,4 · 4,0 · 3,6 · 3,6 · 2,2 · 0,0 · 0), tổng lệch 100 dưới một điểm → AC-10
- [x] `lastPaidAt` là `paid_at` lớn nhất của chính chủ trọ trong kỳ này, chuỗi ISO có `Z` → AC-8
- [x] Chủ trọ bị khóa (`rkI`) và bị xóa mềm (`rkJ`) có dòng với tên và email; tên `null` (`rkK`) giữ `null` → AC-8
- [x] Phân trang pageSize 5 qua bốn trang (5, 5, 2 và 0 dòng); trang 1.000.000 rỗng; `total` và `summary` giống nhau ở mọi trang → AC-7, AC-9
- [x] Gói giá 0: `rkZ` chỉ có đơn giá 0 vẫn có dòng với `sharePercent` 0; cụm ZERO (cả bảng chỉ có đơn giá 0): `summary.paidAmount` 0, mọi `sharePercent` và `changePercent` là `null` → AC-10
- [x] Tổng vượt 2,1 tỷ: 30 đơn 100.000.000 là 3.000.000.000 ở dòng và `summary`, kỳ trước 2,5 tỷ không tràn, `-96` phần trăm, tỉ trọng 96,8 và 3,2 → AC-3, AC-9
- [x] `currentPlan` ở năm ca: đang chạy; đang chạy kèm kỳ nối tiếp chưa bắt đầu (hiện kỳ đang chạy); chỉ kỳ chưa bắt đầu (`null`); kỳ đã hết (`null`); không có kỳ (`null`) → AC-11
- [x] Tên gói lấy từ `plans`, không từ đơn (đơn của `pRun` chốt "Tên cũ của Nâng cao" mà phản hồi hiện "Nâng cao"); admin đổi tên gói thì tên mới hiện ngay, trả lại thì về tên cũ; xem một kỳ ở năm 2038 vẫn hiện gói của hôm nay → AC-11
- [x] Biên kỳ gói: chạy câu SQL của `dist` với `now` chọn tay ở sáu mốc quanh `starts_at` và `ends_at` của hai kỳ nối tiếp: `starts_at` tính, `ends_at` không tính, kỳ nối tiếp bắt đầu đúng lúc kỳ trước hết → AC-11
- [x] Khớp ba route ở 11 khoảng: `summary.paidAmount` bằng `paidAmount` của `GET /orders/revenue` và bằng `revenue.value` của `GET /orders/statistics`, `summary.paidCount` bằng `paidCount` và `paidOrders.value`, `period` của hai route mới giống nhau → AC-3, AC-9
- [x] 19 ca tham số sai hay lạ (`from`, `to`, `page`, `pageSize` sai; `sort`, `landlordId`, `planId`, `status`, `groupBy`, `days`; ba tham số sai cùng lúc): 400 `VALIDATION_FAILED` ở đúng tên trường; `from` sau `to`, 367 ngày, `from` sau hôm nay: 400 ở `to`; 366 ngày: 200; `pageSize` 1 và 50, `page` 1 và 1.000.000 hợp lệ; mặc định 1 và 20; lỗi 400 có `Cache-Control: private, no-store` → AC-2, AC-7, AC-12
- [x] Đồng hồ giả của server ở năm đồng hồ: `to` là hôm nay giờ Việt Nam của đồng hồ giả, bảng khớp oracle; gửi riêng `from` thì `to` vẫn là hôm nay → AC-2, AC-5
- [x] Câu SQL của `dist` chạy trên bốn kết nối có múi giờ phiên `UTC`, `America/Los_Angeles`, `Pacific/Kiritimati`, `Asia/Ho_Chi_Minh`: 23 khoảng ra cùng dòng, `total`, `summary` và gói như oracle → AC-5
- [x] Điều trung tính: vá `dist` để chính server chạy với múi giờ phiên `America/Los_Angeles`, `Pacific/Kiritimati`, `Asia/Ho_Chi_Minh`: bộ kiểm xanh hết (0 test đỏ cả ba). **Lượt đầu cả ba đỏ** (22 test mỗi cái): xem "Phát hiện" ở phần kết quả; đã sửa gốc rồi chạy lại xanh → AC-5
- [x] Phân quyền như mốc 1, cho route thứ hai: khách 401 `TOKEN_MISSING` và token rác 401 `TOKEN_INVALID`; người tìm trọ và chủ trọ 403 `PERMISSION_DENIED` kể cả khi gửi tham số sai; chủ trọ mang token cũ có `order:manage` vẫn 403; admin 200 kèm `Cache-Control: private, no-store`; admin vừa bị khóa 403 `ACCOUNT_LOCKED`, đã xóa mềm 401 `TOKEN_INVALID`, cùng mã với `GET /orders/revenue`; các ca bị từ chối và các ca 400 của admin không đọc bảng `orders` (`pg_stat`, chờ 11,5 giây, có điều khiển dương) → AC-2, AC-12
- [x] Phản hồi chỉ có sáu khóa gốc, mỗi dòng sáu khóa, `landlord` ba khóa, `revenue` ba khóa; quét chữ ở mọi phản hồi không có `phone`, `password`, `trialEndsAt`, `code`, `orderId`, số điện thoại → AC-13
- [x] Chỉ đọc: băm `md5` mọi dòng của mọi bảng trước và sau nhiều lời gọi hợp lệ, sai và bị từ chối: không đổi; mã đã biên dịch của `landlordRevenueQuery`, `findRevenueByLandlord` và Service không có khóa dòng, giao dịch hay câu ghi → AC-14
- [x] `GET /orders/revenue/landlords` ra 200; `GET /orders/:id` vẫn trả `INVALID_ID` cho chuỗi không phải UUID; các route admin cũ và file Excel vẫn chạy → AC-14
- [x] `node ac14.js` (đã thêm kiểm tra route mới): hai bản server (bản `HEAD` trước mọi thay đổi của hàng 28, bản hiện tại), cùng đồng hồ đóng băng, cùng dữ liệu (fixtures và `seed:demo`): 37 phản hồi giống hệt, gồm bốn file Excel giống từng byte theo băm sha256; `GET /orders/revenue/landlords` ở bản `HEAD` là 404 `NOT_FOUND` (đường dẫn hai đoạn không bao giờ khớp `GET /orders/:id`, nên khác `GET /orders/statistics` vốn bị bắt thành 400 `INVALID_ID`) và ở bản hiện tại là 200 với 15 dòng → AC-14, AC-15
- [x] `npm test`: 136 suite, 3608 test xanh; `npx tsc --noEmit` sạch; lint sạch trên 25 file đã đổi → AC-14, AC-15
- [x] Ghi đồng thời: bốn kết nối liên tục chèn đơn `paid` cho hai chủ trọ khác nhau trong MỘT giao dịch trong khi gọi lặp route sáu giây (pageSize 50): mọi phản hồi có tổng các dòng bằng `summary`, số dòng bằng `total`, số đơn luôn chẵn và tiền bằng 1000 lần số đơn; thấy từ năm giá trị khác nhau của `summary.paidCount` nên bộ kiểm đã chạm vào lúc đang ghi → AC-16
- [x] `node controls2.js`: 23 điều khiển âm, mỗi cái đổi hành vi thật, **cả 23 bị bắt** (bảng ở phần kết quả) → AC-3, AC-5, AC-7 đến AC-12, AC-16
- [x] `node scale2.js`: 50.497 đơn của 1.010 chủ trọ rải 800 ngày, bốn kiểu gọi khớp phép gom SQL độc lập về `total`, `summary` và từng dòng của trang; đo thời gian và `EXPLAIN` (bảng ở phần kết quả), không chỉnh vì là bản demo → AC-7

## Giá trị và nguồn (một bước cho mỗi hàng của bảng Value sourcing của `GET /orders/statistics`)
- [x] Người gọi có phải admin ← `order:report` đọc lại từ database nhờ `@FreshAuth` → bước phân quyền ở trên, và điều khiển âm `no-fresh-auth` bị bắt (3 test đỏ)
- [x] `now` ← `new Date()` lấy một lần ở controller → test controller (`now` là một `Date` trong khoảng gọi) và bước đồng hồ giả
- [x] `from`, `to`, `days` ← query, mặc định theo `now` giờ Việt Nam → bước không tham số, chín khoảng, đồng hồ giả, ca 366 và 367 ngày
- [x] `previousFrom`, `previousTo` ← `resolveStatPeriod` → so `period` của mọi khoảng và cụm với oracle; điều khiển âm `previous-one-day-longer` bị bắt
- [x] Ba cận cho SQL ← `startOfDay`, `startOfNextDay`, `toSqlTimestamp` → bước ranh giới mili giây và bốn múi giờ phiên; điều khiển âm `upper-inclusive`, `previous-upper-inclusive`, `tz-utc` đều bị bắt
- [x] `timeZone` ← hằng `APP_TIME_ZONE` → `period.timeZone` bằng `Asia/Ho_Chi_Minh` ở mọi khoảng
- [x] Header `Cache-Control` ← hằng → bước header
- [x] `revenue` ← `sum(price)` đơn `paid` theo `paid_at` → chín khoảng, cộng tay SQL, giá chốt khác giá gói, 3 tỷ; điều khiển âm `revenue-by-created-at`, `revenue-all-statuses`, `revenue-uses-plan-price`, `sum-int4` đều bị bắt
- [x] `paidOrders` ← `count` cùng tập đó → chín khoảng, khớp `GET /orders/revenue`, hai trục ngày
- [x] `pendingOrders`, `cancelledOrders` ← `count` theo `created_at` và trạng thái hiện tại → hai trục ngày, đơn tự hủy, ranh giới; điều khiển âm `pending-by-paid-at`, `pending-counts-cancelled` đều bị bắt
- [x] `changePercent` ← `toMetric` → cụm số tay; điều khiển âm `percent-wrong-base`, `percent-zero-instead-of-null`, `swap-periods` đều bị bắt

## Giá trị và nguồn của `GET /orders/revenue/landlords` (một bước cho mỗi hàng riêng của route này trong bảng Value sourcing)
Các hàng chung của hai route (quyền, `now`, khoảng ngày, ba cận, `timeZone`, header) đã ở bảng trên; ở route này `now` còn chọn gói đang chạy, nên có thêm bước biên sáu mốc ở phần Commands.
- [x] Những chủ trọ nào có dòng ← đơn `paid` có `paid_at` trong kỳ này, gom theo `user_id`, giữ nhóm có số đơn lớn hơn 0 → chủ trọ chỉ trả ở kỳ trước không có dòng; điều khiển âm `no-having` bị bắt
- [x] Thứ tự ← tiền giảm dần, số đơn giảm dần, id tăng dần → cụm RK; điều khiển âm `sort-amount-asc`, `sort-count-asc`, `sort-id-desc`, `rank-reversed` đều bị bắt
- [x] `landlord.id`, `name`, `email` ← `users` → khóa, xóa mềm, tên `null`; điều khiển âm `users-active-only`, `leak-phone` đều bị bắt
- [x] `paidCount`, `lastPaidAt` ← `count` và `max(paid_at)` của nhóm trong kỳ này → điều khiển âm `last-paid-min`, `upper-inclusive` đều bị bắt; múi giờ phiên của server đổi thì không đổi nhờ điều trung tính
- [x] `revenue.value`, `previous` ← `sum(price)` của chính chủ trọ ở kỳ này và kỳ trước → điều khiển âm `revenue-by-created-at`, `swap-periods`, `previous-upper-inclusive`, `sum-int4` đều bị bắt
- [x] `revenue.changePercent` ← `toMetric` → số tay (`rkG` +100, `null`, `-96`)
- [x] `sharePercent` ← `ratePercent(revenue.value, summary.paidAmount)` → 12 dòng RK và cụm ZERO; điều khiển âm `share-wrong-whole` bị bắt
- [x] `currentPlan` ← kỳ gói có `starts_at <= now < ends_at`, tên từ `plans.name` → năm ca, đổi tên gói, sáu mốc biên; điều khiển âm `plan-ignores-end`, `plan-from-order-name` đều bị bắt
- [x] `total` ← số nhóm của CTE `per` → pageSize 5, trang quá cuối; điều khiển âm `total-from-page`, `limit-plus-one`, `offset-zero` đều bị bắt
- [x] `summary.paidCount`, `paidAmount` ← tổng của mọi nhóm trong `per`, cùng câu SQL → cộng tay mọi trang, khớp hai route cũ, ghi đồng thời; điều khiển âm `summary-from-page`, `two-statements` đều bị bắt
- [x] `page`, `pageSize` ← query, `PaginationQueryDto` → 19 ca tham số, `skip` và `take` ở các trang

## Acceptance-criteria coverage
- AC-1 … các bước không tham số, chín khoảng, cụm số tay, scale · AC-2 … đầu vào, 366 và 367 ngày, đồng hồ giả · AC-3 … chín khoảng, khớp `/orders/revenue`, cộng tay, 3 tỷ, hai trục ngày · AC-4 … hai trục ngày, đơn tự hủy · AC-5 … ranh giới mili giây, bốn múi giờ phiên, đồng hồ giả · AC-6 … kỳ trống, `null`, `-100` · AC-12 … sáu bước phân quyền, `pg_stat`, header · AC-13 … quét thân phản hồi · AC-14 … chỉ đọc, định tuyến, so hai bản build · AC-15 … test `src/statistics` và so hai bản build · AC-16 … ghi đồng thời, điều khiển âm `two-statements`
- Mốc 2: AC-7 … cụm RK, 23 khoảng và mọi trang, 19 ca tham số, `scale2` · AC-8 … cụm RK (khóa, xóa mềm, tên `null`), quét khóa · AC-9 … cộng tay mọi trang, khớp ba route, cụm BIG · AC-10 … 12 dòng RK, cụm ZERO · AC-11 … năm ca, đổi tên gói, sáu mốc biên · AC-12 và AC-13 … như mốc 1 cho route thứ hai · AC-14 … so hai bản build, chỉ đọc, định tuyến · AC-16 … ghi đồng thời nhiều chủ trọ, điều khiển âm `two-statements`

## Kết quả lần chạy 2026-12-01 (Mốc 1)

**Tổng.** Bộ kiểm có oracle độc lập: 65 trên 65 trong một lượt sạch (lần đầu 64 trên 65: test cắt đoạn mã đã biên dịch quá rộng nên dính chữ `FOR UPDATE` của hàm khác, lỗi của test chứ không phải của code; đã sửa và chạy lại). Toàn repo: 135 suite, 3505 test xanh, `npx tsc --noEmit` sạch, lint sạch trên các file đã đổi. Migration: không có; `schema.prisma` không đổi.

**Điều khiển âm (mỗi cái vá một chỗ của `dist` sau khi seed và dựng dữ liệu, rồi bộ kiểm phải đỏ).**

| Điều khiển | Đổi gì | Test đỏ |
|---|---|---|
| `revenue-by-created-at` | doanh thu kỳ này tính theo ngày tạo thay vì ngày trả | 28 |
| `revenue-all-statuses` | doanh thu cộng cả đơn chưa trả (thay cho "bỏ vế `status = 'paid'`", xem ghi chú) | 39 |
| `upper-inclusive` | cận trên `<` thành `<=` ở mọi chỗ | 32 |
| `tz-utc` | độ lệch múi giờ về 0 (UTC) | 30 |
| `sum-int4` | `SUM` ép về `int4` (tổng 3 tỷ làm câu lỗi) | 21 |
| `swap-periods` | kỳ này và kỳ trước đổi chỗ ở cả bốn khối | 40 |
| `pending-by-paid-at` | đếm đơn chờ theo ngày trả | 32 |
| `pending-counts-cancelled` | đơn chờ cộng cả đơn hủy | 33 |
| `no-fresh-auth` | bỏ `@FreshAuth()` của route | 3 |
| `two-statements` | đọc bằng hai câu SQL cách nhau 20 mili giây (hai ảnh chụp) | 1 (bước ghi đồng thời) |
| `previous-upper-inclusive` | đơn đúng 00:00:00.000 đầu kỳ bị đếm cả ở kỳ trước | 24 |
| `previous-one-day-longer` | kỳ trước dài thêm một ngày | 19 |
| `revenue-uses-plan-price` | cộng giá hiện tại của gói thay vì giá đã chốt | 27 |
| `percent-wrong-base` | chia cho giá trị mới thay vì kỳ trước | 26 |
| `percent-zero-instead-of-null` | `0` thay vì `null` khi kỳ trước bằng 0 | 17 |
| `session-tz-la`, `session-tz-kiritimati`, `session-tz-hcm` | đổi múi giờ phiên của chính server (điều **trung tính**) | 0 (đúng: kết quả không đổi) |

Ghi chú về hai điều khiển của spec: "bỏ vế `status = 'paid'`" là **đột biến tương đương** ở bảng này, vì `CHECK orders_paid_at_check` buộc `paid_at` là `NULL` khi đơn không phải `paid`, nên bỏ vế đó không đổi kết quả nào; tôi thay bằng `revenue-all-statuses` (đổi hành vi thật). "Thay múi giờ bằng UTC" được làm bằng `tz-utc` (đổi hằng độ lệch) vì múi giờ của route này đi vào qua ba cận do Service tính, không qua câu SQL. "Ép `SUM` về `int4`" là `sum-int4`.

**Quy mô (không chỉnh, bản demo; AC-1).** Database thử có 50.411 đơn (35 nghìn đơn trả, 30 phần trăm hủy, cộng dữ liệu của bộ kiểm). **Sửa ở mốc 2:** bản ghi đầu của câu này viết "trải đều 800 ngày", nhưng công thức giãn cách 1,3824 phút một đơn chỉ trải 50.000 đơn trong 48 ngày gần nhất, nên cả ba khoảng đều chứa gần hết đơn: số dưới đây là trường hợp xấu nhất chứ không phải dữ liệu rải đều (số vẫn đúng với dữ liệu đó). Thời gian đo bằng đồng hồ phía gọi, gồm cả việc đọc lại admin của `@FreshAuth`:

| Khoảng | Lần gọi đầu | Trung vị (7 lần) | Lớn nhất | `EXPLAIN (ANALYZE)` của riêng câu SQL |
|---|---|---|---|---|
| 7 ngày | 27 ms | 39 ms | 54 ms | `Seq Scan on orders`, 8,9 ms |
| 30 ngày | 26 ms | 59 ms | 66 ms | `Seq Scan on orders`, 17,1 ms |
| 366 ngày | 21 ms | 61 ms | 72 ms | `Seq Scan on orders`, 51,2 ms |

Kế hoạch là một `Seq Scan` rồi một `Aggregate` (bảng chưa có chỉ mục cho `paid_at` và `created_at` toàn hệ thống, spec 0010 đã hoãn). Tám con số của mỗi khoảng khớp tám câu `SELECT` độc lập. Không cần chỉ mục ở bản demo; nếu sau này chậm, chỉ mục một phần theo `paid_at` khi `status = 'paid'` nằm trong Follow-up của 0010.

**Chạy lại.** Chép `verify-scripts-0022/` từ thư mục ghi nhớ vào một thư mục `v22` trong scratchpad của phiên mới, đổi chuỗi session id trong `lib.js` (`SCRATCH`), tạo `<scratchpad>/uploads`, chạy `npm run build` rồi:
`node run.js [--patch=tên] [--quick] [--sections=a,b] [--label=x]` (reset database thử, dựng dữ liệu, vá `dist`, kiểm, trả `dist` nguyên trạng) · `node controls.js [tên,tên]` (điều khiển âm; `session-tz-*` là trung tính và phải xanh) · `node ac14.js` (cần một worktree `wt-head` của commit trước thay đổi, đã build; chép `src/generated` vào đó và nối `node_modules` bằng junction, gỡ junction bằng `cmd /c rmdir` TRƯỚC khi `git worktree remove`) · `node setup.js && node fixtures.js && node scale.js`. Không chạy hai script dùng database thử cùng lúc (chung cổng 3055 và `dist`).

## Kết quả lần chạy 2026-12-01 (Mốc 2)

**Tổng.** Bộ kiểm có oracle độc lập (`check2.js`): 104 trên 104 trong một lượt sạch trên mã cuối cùng, và 104 trên 104 cả ở lượt trước khi sửa lỗi `lastPaidAt` (bộ kiểm thường không bắt được lỗi đó, xem "Phát hiện"; điều trung tính mới bắt được). Toàn repo: 136 suite, 3608 test xanh (mốc 1 là 135 suite, 3505 test), `npx tsc --noEmit` sạch, lint sạch trên 25 file đã đổi. Migration: không có; `schema.prisma` không đổi.

**Phát hiện khi chạy điều khiển trung tính (đã sửa gốc).** Lượt đầu cả ba điều khiển `session-tz-*` làm 22 test đỏ: khi múi giờ phiên của server khác UTC, `lastPaidAt` lệch đúng bằng múi giờ phiên (kỳ vọng `2050-03-14T21:00:00.000Z`, nhận `2050-03-15T04:00:00.000Z` ở phiên `Asia/Ho_Chi_Minh`), vì cột `timestamptz` đọc qua `$queryRaw` bị đọc sai khi phiên không phải UTC. Cấu hình thật không bị vì `prisma.service.ts` ghim phiên về UTC, và bước `tz` (bốn kết nối `pg` trực tiếp) không bị vì `pg` đọc đúng; nhưng AC-5 đòi kết quả không phụ thuộc múi giờ phiên, và mốc 1 không lộ ra vì route đó không trả cột thời điểm nào. Sửa: câu SQL tự dựng `lastPaidAt` thành chuỗi ISO UTC có `Z` (`to_char(... AT TIME ZONE 'UTC', ...)`), Repository đổi sang `Date`, Service vẫn trả chuỗi ISO. Hai test đơn vị mới khóa hành vi này (chuỗi do SQL dựng, chuỗi thành `Date` giữ mili giây). Sau sửa cả ba điều trung tính xanh (0 test đỏ). **Bài học cho các route sau:** đừng trả cột `timestamptz` thô qua `$queryRaw`, đổi sang chuỗi ISO ngay trong SQL.

**Điều khiển âm (mỗi cái vá một chỗ của `dist` sau khi dựng dữ liệu, rồi bộ kiểm phải đỏ).**

| Điều khiển | Đổi gì | Test đỏ |
|---|---|---|
| `no-having` | bỏ `HAVING`: chủ trọ chỉ trả ở kỳ trước có dòng và vào `total` | 25 |
| `upper-inclusive` | cận trên `<` thành `<=` ở năm chỗ của kỳ này | 28 |
| `tz-utc` | độ lệch múi giờ về 0 (UTC) | 30 |
| `sum-int4` | tiền kỳ này ép về `int4` (tổng 3 tỷ làm câu lỗi) | 4 |
| `swap-periods` | `value` và `previous` của dòng đổi chỗ | 27 |
| `sort-count-asc` | tầng hai (số đơn) đảo chiều | 6 |
| `sort-id-desc` | tầng ba (id) đảo chiều | 13 |
| `sort-amount-asc` | tầng một (tiền) đảo chiều | 20 |
| `rank-reversed` | `ORDER BY "rank"` cuối câu đảo chiều | 24 |
| `share-wrong-whole` | `sharePercent` chia cho số đơn thay vì tổng tiền | 25 |
| `summary-from-page` | `summary` cộng từ các dòng của trang thay vì dòng tổng của cả bảng | 22 |
| `total-from-page` | `total` là số dòng của trang | 22 |
| `plan-ignores-end` | kỳ gói chỉ kiểm `starts_at <= now`, bỏ `ends_at` | 7 |
| `plan-from-order-name` | tên gói lấy từ `plan_name` chốt trên đơn | 9 |
| `two-statements` | đọc bằng hai câu SQL cách nhau 20 mili giây (hai ảnh chụp) | 1 (bước ghi đồng thời) |
| `no-fresh-auth` | bỏ `@FreshAuth()` của route | 3 |
| `revenue-by-created-at` | doanh thu kỳ này tính theo ngày tạo thay vì ngày trả | 25 |
| `users-active-only` | chỉ nối chủ trọ đang hoạt động và chưa xóa | 21 |
| `last-paid-min` | `lastPaidAt` lấy `paid_at` nhỏ nhất | 15 |
| `previous-upper-inclusive` | đơn đúng 00:00:00.000 đầu kỳ cộng cả vào kỳ trước | 11 |
| `offset-zero` | `OFFSET` luôn 0 | 21 |
| `limit-plus-one` | `LIMIT` lấy thừa một dòng | 5 |
| `leak-phone` | mapper trả thêm `phone` | 22 |
| `session-tz-la`, `session-tz-kiritimati`, `session-tz-hcm` | đổi múi giờ phiên của chính server (điều **trung tính**) | 0 (đúng: kết quả không đổi) |

Mười sáu điều khiển đầu chạy trước bản sửa `lastPaidAt`; chúng vá những dòng khác của câu SQL nên bản sửa không đổi kết quả của chúng; riêng `last-paid-min` (vá cạnh chỗ đã sửa) đã chạy lại sau bản sửa và vẫn bị bắt (15). Ba đột biến dự kiến là tương đương (suy luận, chưa chạy thử riêng) nên được thay bằng điều khiển đổi hành vi thật: bỏ `o.status = 'paid'` (`CHECK orders_paid_at_check` buộc `paid_at` là `NULL` khi chưa trả nên không đổi kết quả nào), bỏ tầng sắp xếp theo `paid_count` (id của `rkB` nhỏ hơn `rkC` nên thứ tự vẫn đúng; thay bằng `sort-count-asc`), và bỏ `ORDER BY "rank"` cuối câu (PostgreSQL vẫn trả đúng thứ tự; thay bằng `rank-reversed`). "Thay múi giờ bằng UTC" làm bằng `tz-utc`, "ép `SUM` về `int4`" bằng `sum-int4`, "bỏ `@FreshAuth()`" bằng `no-fresh-auth`; các điều khiển khác của spec thuộc `GET /orders/statistics` (mốc 1).

**Quy mô (không chỉnh, bản demo; AC-7).** Database thử có 50.497 đơn của 1.010 chủ trọ (35.323 đơn trả, rải đều 800 ngày). Thời gian đo bằng đồng hồ phía gọi, gồm cả việc đọc lại admin của `@FreshAuth`:

| Khoảng, kiểu gọi | Số chủ trọ có dòng | Lần gọi đầu | Trung vị (7 lần) | Lớn nhất | `EXPLAIN (ANALYZE)` của riêng câu SQL |
|---|---|---|---|---|---|
| 30 ngày, trang 1 (20 dòng) | 965 | 24 ms | 26 ms | 30 ms | 7,1 ms |
| 30 ngày, trang 10 (50 dòng) | 965 | 13 ms | 16 ms | 31 ms | 6,5 ms |
| 366 ngày, trang 1 (20 dòng) | 1.010 | 41 ms | 44 ms | 53 ms | 11,5 ms |
| 366 ngày, trang 10 (50 dòng) | 1.010 | 29 ms | 44 ms | 48 ms | 12,2 ms |

Kế hoạch: một `Seq Scan on orders` đọc cả 35.323 đơn đã trả, rồi bộ lọc của phép nối với CTE `bounds` (cận ngày không đẩy xuống được thành điều kiện của `Seq Scan`) loại phần ngoài hai kỳ (ở khoảng 30 ngày loại 32.578 đơn, còn 2.745 đơn vào phép gom), `HashAggregate` ra 965 nhóm, một `Sort` trong bộ nhớ (85 kB), và phép `LEFT JOIN LATERAL` chỉ chạy cho các dòng của trang (20 hay 50 lần) qua `Index Scan using subscriptions_user_period_excl` (chỉ mục của ràng buộc loại trừ phục vụ luôn điều kiện `tstzrange @>`); `orders so` và `plans pl` không chạy lần nào khi chủ trọ không có gói đang chạy. Chi phí tỉ lệ với tổng số đơn đã trả chứ không với độ dài khoảng ngày; bảng chưa có chỉ mục cho `paid_at` (spec 0010 đã hoãn). Không cần chỉ mục ở bản demo. **Lần đo đầu bị sai dữ liệu** (công thức giãn cách chỉ trải 50.000 đơn trong 48 ngày nên cả hai khoảng chứa gần hết đơn, trung vị 49 đến 54 ms, SQL riêng 13 ms); đã sửa công thức và đo lại, bảng trên là lần đo sau.

**Chạy lại (mốc 2).** Chép `verify-scripts-0022/` từ thư mục ghi nhớ vào thư mục `v22` trong scratchpad của phiên mới, đổi `SCRATCH` trong `lib.js`, tạo `<scratchpad>/uploads`, chạy `npm run build`, rồi:
`node setup.js && node fixtures.js && node fixtures2.js` (dựng database thử) · `node run2.js [--reuse] [--patch=tên] [--quick] [--sections=a,b] [--label=x]` (có `--reuse` thì dùng database đã dựng; không có thì dựng lại; luôn trả `dist` nguyên trạng) · `node controls2.js [tên,tên]` (điều khiển âm, dùng database đã dựng; `session-tz-*` là trung tính và phải xanh) · `node ac14.js` (cần worktree `wt-head` của commit trước mọi thay đổi của hàng 28, đã build, như đã ghi ở trên) · `node setup.js && node fixtures.js && node fixtures2.js && node scale2.js` (đo quy mô, nên chạy trên database vừa dựng).
Bẫy: (1) phần `conc` ghi hàng chục nghìn đơn mỗi lần chạy, làm database phình và chậm dần, nên `controls2.js` không chạy nó (chỉ `two-statements` cần) và phải dựng lại database trước khi đo quy mô; (2) nếu một lượt điều khiển bị cắt giữa chừng thì `dist` còn bị vá: xóa `dist`, `npm run build` lại rồi so với `<scratchpad>/dist-backup` (`diff -rq`) trước khi làm tiếp; (3) `fixtures2.js` tạo kỳ gói theo đồng hồ THẬT (vài ngày quanh hôm nay), nên dựng lại database nếu để quá vài ngày.
