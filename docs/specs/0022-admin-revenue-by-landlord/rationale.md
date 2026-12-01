# 0022. Lý giải: admin xem doanh thu theo từng chủ trọ, đơn chờ và đơn hủy, kèm so sánh với kỳ trước

Bản build nằm ở [index.md](index.md). File này giữ lý do và các phương án, `/develop` không đọc khi build.

## Context

> ⚠️ Premise note: một màn hình sẽ cho thấy doanh thu và đơn đã trả theo ngày trả, nhưng đơn chờ và đơn hủy theo ngày tạo (đúng như hàng 28 viết). Hai trục ngày khác nhau nên bốn con số không cộng lại thành "đơn tạo trong kỳ": đơn tạo trong kỳ rồi đã trả nằm ở `paidOrders` (có thể ở kỳ khác), và đơn hủy gồm cả đơn chờ cũ tự hủy khi chủ trọ bắt đầu một đơn mới (spec 0004). Người đọc dễ hiểu nhầm đây là phễu "tạo, trả, hủy" của cùng một nhóm đơn. Cách đúng là giữ hai trục như bạn đã chọn, vì doanh thu phải theo ngày tiền vào, và ghi rõ trong tài liệu FE. Muốn một phễu thật thì cần một thiết kế khác (nhóm theo ngày tạo, đi theo từng đơn đến trạng thái cuối).

Admin hiện có ba thứ về tiền: danh sách đơn của mọi chủ trọ (`GET /orders/all`), doanh thu tổng, theo gói và theo ngày hay tháng (`GET /orders/revenue`, spec 0010), và file Excel theo gói (spec 0020). Ba thứ đó chưa trả lời được ba câu: chủ trọ nào trả nhiều nhất, còn bao nhiêu đơn chờ và đơn hủy, và kỳ này hơn hay kém kỳ liền trước bao nhiêu. Cả ba mục đã bị hoãn ở spec 0010 và được xếp thành hàng 28 của scope, kèm lời dặn rằng FE chỉ hiển thị, không tự tính, và những trường FE đang dùng ở hai route cũ không được đổi.

`GET /orders/revenue` cho `from` và `to` tùy chọn và mở một phía (không gửi là không chặn phía đó), nên có khoảng "từ đầu đến nay" và không có "kỳ liền trước". Spec 0010 và 0020 đã Accept; file Excel dùng chung đúng câu SQL `findRevenue` của route đó, nên đổi câu này kéo theo cả file. Mặt khác, hai hàm thuần `resolveStatPeriod` (khoảng ngày giờ Việt Nam, mặc định 30 ngày, tối đa 366, kỳ liền trước) và `toMetric` (`value`, `previous`, `changePercent`) đã có ở `src/statistics/` cho hai màn thống kê (spec 0017, 0018), và ghi chú của thư mục đó dặn chuyển chúng sang `src/common/` khi một khu khác cần.

Theo quy ước dự án, `OrdersRepository` là nơi duy nhất chạm bảng `orders`, và mọi "một ngày" là ngày giờ Việt Nam từ một định nghĩa duy nhất. Dự án là bản MVP để demo: số đo quy mô được đo một lần, ghi vào `verify.md` rồi bỏ qua; phần đúng sai thì kiểm thật đầy đủ. Doanh thu ở đây là tiền thanh toán thử.

## Options considered

### Option 1: Hai route mới, cả hai chỉ đọc, route cũ không đổi

`GET /orders/statistics` cho bốn con số kèm kỳ trước, `GET /orders/revenue/landlords` cho bảng xếp hạng có phân trang. Khoảng ngày theo luật của `GET /me/statistics`, nên kỳ trước luôn xác định. Mỗi route một câu SQL.

**Pros**:
- Không đụng hai route cũ, file Excel và FE đang chạy: phần "những trường FE đang dùng không đổi" đúng theo cấu trúc, không phải nhờ cẩn thận.
- Bảng xếp hạng là một danh sách nên phân trang tự nhiên, và tổng các trang vẫn bằng tổng ở màn hình (không phải cắt top N rồi mất tổng).
- Khoảng ngày, kỳ trước và phần trăm đổi dùng lại đúng hàm đã kiểm kỹ.

**Cons**:
- FE gọi hai route cho một màn hình.
- Hai câu SQL riêng nên hai tổng lệch nhau một đơn được nếu có thanh toán xảy ra giữa hai lần gọi.
- Có hai nơi cùng nói "đơn `paid` theo `paid_at`" (câu mới và `revenueQuery`); bù lại bằng bước đối chiếu bắt buộc với `GET /orders/revenue`.

### Option 2: Một route mới, bảng xếp hạng cắt ở N chủ trọ đầu

Một lần gọi cho cả màn hình: bốn con số và top N chủ trọ.

**Pros**:
- Một lần gọi, một câu SQL có thể dùng chung một ảnh chụp cho mọi số.
- Ít bề mặt API hơn.

**Cons**:
- Cắt ở N làm tổng các dòng nhỏ hơn doanh thu tổng, trừ khi thêm một dòng "còn lại"; hai cách đều làm phép cộng tay khó hơn so với yêu cầu "tổng vẫn bằng nhau và khớp phép cộng tay" của hàng 28.
- Không xem được chủ trọ hạng N + 1 trở đi; muốn xem phải thêm phân trang vào chính route này, và khi đó bốn con số bị tính lại ở mỗi trang.

### Option 3: Mở rộng `GET /orders/revenue` bằng các trường mới

Thêm `previous`, `byLandlord` và đơn chờ, đơn hủy vào phản hồi hiện có.

**Pros**:
- Không có route mới; một lần gọi.

**Cons**:
- `from` và `to` của route này mở một phía, nên khi mở thì không có kỳ trước; hoặc phải đổi cách hiểu tham số đang được FE dùng.
- Sửa nội dung một spec đã Accept, và đổi route mà file Excel dùng chung câu SQL.
- Phản hồi phình ra cho mọi người gọi, kể cả khi họ không cần xếp hạng; xếp hạng cần phân trang mà route này không có.

## Rationale

Chọn Option 1. Lực quyết định là yêu cầu của hàng 28 rằng trường FE đang dùng không đổi, và việc kỳ liền trước chỉ có nghĩa khi khoảng ngày đóng. Option 3 phải thương lượng cả hai (đổi nghĩa tham số hoặc có kỳ trước không đầy đủ) và kéo theo spec 0010 và file Excel. Option 2 giữ được tính đơn giản nhưng đánh đổi chính thứ bạn đòi: phép cộng tay của bảng xếp hạng ra đúng tổng. Hai route riêng làm cả hai điều kiện đúng theo cấu trúc và cho mỗi phần phân trang, kỳ trước và tổng của riêng nó. Cái giá là FE gọi hai route, chấp nhận được vì hai khối thường nằm ở hai phần khác nhau của màn hình.

Mỗi route đọc bằng đúng một câu SQL, theo bài học của spec 0010 (ba tổng của thống kê luôn bằng nhau vì cùng một câu). Với bảng xếp hạng, `total` và `summary` đến từ dòng tổng `UNION ALL` của cùng câu, nên khi một trang chứa hết các dòng thì cộng các dòng ra đúng `summary` kể cả giữa lúc có thanh toán. Với `GET /orders/statistics`, tám số đếm từ một lần quét nên số kỳ này và kỳ trước cùng một ảnh chụp.

Chuyển `stat-period.ts` và `stat-metric.ts` sang `src/common/statistics/` làm theo đúng ghi chú của `src/statistics/AGENTS.md`, và là cách duy nhất để `src/orders/` dùng hai hàm đó mà không phụ thuộc vào thư mục của module khác. Cái giá là sửa đường dẫn `import` ở tám file của `src/statistics/`; vì không đổi dòng logic nào nên rủi ro thấp, và test hiện có là bằng chứng (AC-15). Bạn đã đồng ý động vào module đó.

**Các quyết định bạn đã chọn trong buổi thiết kế** (ghi lại để tra cứu):

| Quyết định | Chọn | Phương án còn lại |
|---|---|---|
| Xử lý với spec 0010 | spec mới 0022, không sửa 0010 ngoài một dòng trỏ sang | sửa 0010 tại chỗ; thay thế 0010 |
| Hình dạng API | hai route mới | một route cắt top N; mở rộng `GET /orders/revenue` |
| Thêm gì vào mỗi dòng xếp hạng | tỉ trọng, kỳ trước và phần trăm đổi, gói đang dùng, lần trả gần nhất | (đã chọn đủ cả bốn) |
| Đơn chờ và đơn hủy | đếm theo ngày tạo, theo trạng thái hiện tại, có kỳ trước | chờ là ảnh chụp hiện tại và hủy theo `cancelled_at`; có đếm nhưng không có kỳ trước |
| Ai có dòng | chỉ chủ trọ có đơn trả trong kỳ này | cả chủ trọ chỉ trả ở kỳ trước, với doanh thu 0 |
| Chỗ đặt code | route ở `src/orders/`, chuyển hai hàm sang `src/common/statistics/` | import thẳng từ `src/statistics/`; đặt route ở `src/statistics/` với `statistic:report` |
| Chỉ mục | không đổi schema, đo ở 50 nghìn đơn rồi ghi số | chỉ mục một phần `paid_at`; chỉ mục cả `paid_at` và `created_at` |
| Trích dẫn nguồn | không có mục References | nguồn không kèm liên kết |
| Sửa spec cũ | sửa 0003 AC-8 và dòng hoãn của 0010 khi Accept | chỉ ghi vào Follow-up |

**Các quyết định tôi tự chọn** (mỗi cái kèm lý do một dòng và phương án thay thế):
- **Tên route**: `GET /orders/statistics` và `GET /orders/revenue/landlords`, vì số đơn chờ, đơn hủy không phải doanh thu (nên không nằm dưới `/orders/revenue`), còn xếp hạng là một nhánh của doanh thu. Thay thế: `GET /orders/revenue/overview` cho cả hai.
- **Dạng một dòng xếp hạng**: `revenue` dùng đúng khối `{ value, previous, changePercent }` của hai màn thống kê, còn `paidCount` là số thường, vì bạn chỉ chọn "kỳ trước và phần trăm đổi" của doanh thu. Thay thế: trường phẳng `previousPaidAmount`, `changePercent`.
- **Tên gói của `currentPlan`**: `plans.name` hiện tại, cùng cách với `byPlan` của 0010 (gói bán hiện nay đang tên gì). Thay thế: `plan_name` chốt trên đơn, ổn định nhưng có thể khác tên đang hiển thị ở màn quản lý gói.
- **Một câu SQL mỗi route** thay cho một `Promise.all` nhiều truy vấn: để `total`, `summary` và dòng cùng ảnh chụp (xem trên). Thay thế: ba truy vấn song song như `findAdminPage`, đơn giản hơn nhưng có thể lệch một đơn.
- **Sắp xếp**: `revenue.value` giảm dần, rồi `paidCount` giảm dần, rồi `landlord.id` tăng dần, vì cần một khóa phá thế hòa duy nhất để phân trang ổn định. Thay thế: thêm `lastPaidAt` làm tầng thứ ba, ít ý nghĩa hơn so với tính ổn định.
- **`sharePercent` có thể `null`** khi tổng bằng 0 (gói giá 0 được phép): không chia cho 0, như `ratePercent`. Thay thế: ép về 0, nhưng nói sai là "chiếm 0 phần trăm".
- **Không có tham số `sort`, `planId`, `landlordId` cho bảng xếp hạng**: chỉ làm đúng điều hàng 28 nêu; xem Follow-up. Thay thế: thêm `planId` giống `GET /orders/all`, nhưng đó là phạm vi mới.
- **Service mới `admin-order-statistics.service.ts`**: để `AdminOrdersService` không đổi dòng nào, nên diff cho thấy ngay hai route cũ nguyên vẹn. Thay thế: thêm hai hàm vào `AdminOrdersService`, gọn hơn một file nhưng file đã dài.
- **Thứ tự mốc**: bốn con số trước (dựng phần dùng chung và kiểm khoảng ngày, kỳ trước), bảng xếp hạng sau (câu SQL phức tạp hơn, đứng trên phần đã kiểm). Thay thế: bảng xếp hạng trước vì nó là phần mang tên tính năng; chậm hơn vì phải dựng khoảng ngày trước dù sao.
- **Khối `period` riêng ở `src/orders/`** thay vì chuyển cả `toPeriodResponse` và kiểu phản hồi: động vào module khác ít nhất có thể. Thay thế: chuyển cả hai sang `src/common/statistics/`, sạch hơn nhưng thêm bốn file đổi ở `src/statistics/`.
