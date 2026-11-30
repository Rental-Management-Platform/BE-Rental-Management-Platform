# 0020. Lý giải: Admin xuất file Excel doanh thu theo gói

Build spec: [index.md](index.md). Bản ghi quyết định này dành cho người đọc về sau và cho `/architect` khi cập nhật spec; `/develop` bỏ qua nó.

## Context

Hàng 17 đã cho admin xem doanh thu trên màn hình (`GET /orders/revenue`, spec 0010): tổng, theo gói, theo ngày hoặc tháng. Ngày 2026-11-30 bạn yêu cầu mang số đó ra một file Excel, theo bốn kỳ chọn sẵn là 7, 30, 90 và 365 ngày gần nhất. File cần có số đơn đã thanh toán của kỳ, mỗi gói một dòng với số lượt mua và doanh thu, và một dòng tổng. Admin thêm, sửa và tắt gói được, nên danh sách gói trong file không thể là ba gói mẫu viết cứng, và một gói đã tắt vẫn có thể còn doanh thu trong kỳ (gói có đơn không xóa được).

Bốn điều ràng buộc cách làm. Thứ nhất, số trong file phải bằng số trên màn hình của cùng kỳ, nếu không admin sẽ phải đối chiếu hai nguồn. Thứ hai, file đi ra khỏi ứng dụng nên mất lưu ý "thanh toán thử, chưa phải tiền thật" mà màn hình FE vẫn mang, trong khi `paid` chỉ là chủ trọ tự bấm. Thứ ba, đăng nhập hiện là token trong header `Authorization` (kèm cookie làm mới), nên một liên kết trần trong trang không thể tải file được; và cấu hình CORS chưa phơi header nào cho trình duyệt đọc. Thứ tư, dự án chưa có thư viện nào ghi file Excel, còn ranh giới ngày của mọi thống kê đã được chốt là ngày giờ Việt Nam.

Không quyết định thì admin tiếp tục chép số bằng tay từ màn hình sang bảng tính, dễ sai và không đối chiếu được với dòng thô.

## Options considered

### Option 1: Route chỉ đọc mới ở BE, dựng `.xlsx` bằng `exceljs` từ `findRevenue` và danh sách gói đang bán

Một route `GET /orders/revenue/export?days=N` gọi lại `OrdersRepository.findRevenue` (cùng câu SQL với màn hình) cộng danh sách gói đang bán, rồi một hàm thuần dựng workbook trong bộ nhớ.

**Pros**:
- Số khớp màn hình theo cấu trúc, không bằng cách kiểm: không có SQL doanh thu thứ hai để lệch.
- Một nơi chốt quyền, ranh giới ngày và nội dung file; file lấy từ cùng dữ liệu mà FE không cần biết.
- Hàm dựng file thuần, nên đổi thư viện sau này chỉ sửa một file.

**Cons**:
- Thêm một phụ thuộc npm lớn vào BE.
- Chạm thêm hai module ngoài `src/orders` (một hàm đọc gói, hai hàm ngày dời chỗ).
- `findRevenue` tính cả `series` mà file không dùng.

### Option 2: FE tự dựng file Excel từ JSON của `GET /orders/revenue`

BE không đổi gì. FE gọi màn hình doanh thu cho kỳ đã chọn rồi dùng một thư viện trong trình duyệt để ghi file.

**Pros**:
- Không có mã BE mới, không phụ thuộc mới ở BE, không CORS hay tải file.
- Số khớp màn hình tuyệt đối vì chính là dữ liệu đang hiện.

**Cons**:
- Đẩy việc sang repo FE, trong khi hàng này yêu cầu BE và `AGENTS.md` nói FE nằm ở repo riêng.
- `byPlan` chỉ có gói đã bán: FE phải gọi thêm danh sách gói để có dòng 0 và trạng thái, và tự tính hai ngày của "N ngày gần nhất" theo giờ Việt Nam (dễ lệch múi giờ của máy người dùng).
- Mỗi nơi cần file (FE, công cụ khác) phải làm lại; không có bước kiểm thật nào ở BE cho nội dung file.

### Option 3: Route BE trả file CSV

Cùng route nhưng ghi văn bản CSV, không cần thư viện.

**Pros**:
- Không thêm phụ thuộc, đơn giản nhất, nhanh nhất.
- Excel mở được.

**Cons**:
- Bạn đã chọn Excel; CSV mất định dạng số, độ rộng cột, chữ đậm, và tiếng Việt cần dấu BOM để Excel mở đúng.
- Một ô văn bản bắt đầu bằng `=`, `+`, `-`, `@` bị Excel đọc thành công thức khi mở CSV (rủi ro chèn công thức), cần chặn riêng.

### Option 4: Route BE có câu SQL riêng cho file, nối `plans` với `orders` bằng `LEFT JOIN`

Một câu SQL mới trả thẳng mọi gói (đang bán hay có đơn trong kỳ) kèm số đếm và tổng, không đi qua `findRevenue`.

**Pros**:
- Một lần đọc cho cả hai nguồn nên cùng một ảnh chụp dữ liệu, kể cả danh sách gói.
- Không cần hàm đọc mới ở `src/plans`.

**Cons**:
- Hai nơi cùng viết luật "đơn nào tính doanh thu": nếu 0010 hay hàng 28 đổi luật, file lệch màn hình mà không test nào tự bắt.
- Phải chứng minh lại ranh giới ngày và đơn `paid` một lần nữa ở câu SQL thứ hai.

## Rationale

Chọn Option 1 vì ràng buộc nặng nhất của Context là số trong file phải bằng số màn hình: dùng lại đúng `findRevenue` biến yêu cầu đó thành một sự thật của cấu trúc mã, không phải một điều phải nhớ kiểm. Option 4 cho một ảnh chụp tốt hơn nhưng đổi lấy hai bản của luật doanh thu, mà hàng 28 đã cho thấy luật đó còn sẽ đổi; một lệch nhỏ giữa hai ảnh chụp (dòng 0 của một gói vừa bật hay tắt) rẻ hơn nhiều so với một lệch về luật. Option 2 hợp lý nếu không có BE, nhưng nó cần FE dựng lại ngày giờ Việt Nam và danh sách gói, và hàng 30 yêu cầu việc này ở BE. Option 3 thua vì bạn đã chọn Excel và vì chi phí của nó nằm ở chỗ khác (dấu BOM, chặn công thức).

Thư viện `exceljs` được chọn dù nặng vì nó là CommonJS (Nest và Jest 30 của dự án chạy thẳng), có đủ thứ file này cần (chữ đậm, định dạng số `#,##0`, độ rộng cột, `writeBuffer`) và phổ biến nhất nên cách dùng trong Nest được ghi chép nhiều. Cái giá là cây phụ thuộc nặng và bảo trì chậm, được giảm bằng hai việc: chỉ một file `import` nó, và bước thử thư viện đứng đầu Mốc 1 có phương án hạng nhì sẵn (`write-excel-file`). File chỉ có vài dòng nên không cần stream.

Chọn tải file bằng một lời gọi GET thường có token (FE `fetch` rồi đọc `blob`) thay vì liên kết tạm hai bước, vì liên kết tạm cần lưu và hết hạn token cho một file vài kilobyte của một admin, nặng cho một bản demo.

## Quyết định đã chốt trong buổi hỏi đáp (2026-11-30)

Mỗi dòng là một câu hỏi bạn đã trả lời; cột cuối là lựa chọn còn lại bạn không chọn.

| Câu hỏi | Chọn | Lý do một dòng | Phương án còn lại |
|---|---|---|---|
| Cách xử lý spec 0010 đã Accept | Spec mới 0020, dùng lại cách tính của 0010 | Xuất file là route và định dạng mới, hàng 30 đã có spec riêng, 0010 giữ nguyên | Sửa 0010 tại chỗ; thay thế 0010 |
| Ngày quyết định đơn thuộc kỳ nào | Ngày trả (`paid_at`) | Cùng cột với `GET /orders/revenue` nên khớp màn hình | Ngày tạo đơn (`created_at`) |
| "N ngày gần nhất" có gồm hôm nay không | Có: kỳ kết thúc hôm nay | Cùng quy ước của 0017 và 0018; đơn vừa trả một phút trước vẫn vào | Kết thúc hôm qua (chỉ ngày trọn vẹn) |
| Gói nào có dòng | Mọi gói đang bán, cộng gói đã tắt nếu có đơn trong kỳ | Admin thấy cả bảng giá hiện tại, gói cũ chỉ hiện khi còn doanh thu | Chỉ gói có bán; mọi gói từng tạo |
| Số sheet và nội dung | Một sheet: tiêu đề, kỳ, số đơn, bảng gói, dòng tổng | Đúng điều bạn liệt kê, dễ in và kiểm bằng mắt | Thêm sheet doanh thu theo ngày |
| Ngôn ngữ nhãn | Tiếng Việt, số là ô số thật có định dạng đồng | Admin và FE đều dùng tiếng Việt; ô số cộng được trong Excel | Nhãn tiếng Anh |
| Cách trình duyệt nhận file | GET có token, FE lưu và tự đặt tên file | Đơn giản nhất, không đổi gì ngoài `src/orders` | Server đặt tên (thêm `exposedHeaders` ở CORS); liên kết tạm hai bước |
| Tài liệu tham khảo | Không có mục References | Lý giải vẫn đủ, tiết kiệm chi phí | Chỉ nguồn; nguồn cộng liên kết kiểm trên web |
| Thư viện ghi Excel | `exceljs` | CommonJS, đủ tính năng, nhiều người dùng; có bước thử và phương án dự phòng | `write-excel-file` (hạng nhì); SheetJS; tự viết xlsx |
| Dòng ghi chú thanh toán thử trong file | Có, ở `A2` | File đi xa khỏi ứng dụng nên cần tự nói nguồn tiền | Không ghi chú |
| Cột trạng thái gói | Có (`Đang bán` hoặc `Đã tắt`) | Giải thích vì sao một gói đã tắt vẫn có doanh thu | Chỉ ba cột |
| Cách lấy danh sách gói đang bán | Thêm `PlansRepository.findAllActive()` | Không có trần ẩn làm gói biến mất khỏi file | Gọi `findActivePage(0, 200)` |
| Hai hàm ngày | Chuyển sang `src/common/time/app-time-zone.ts`, `stat-period.ts` import | Theo ghi chú trong `src/statistics/AGENTS.md`, chỉ còn một định nghĩa của một ngày | Import thẳng từ statistics; sao chép |
| Thiếu `days` | Mặc định 30 | Cùng mặc định của 0017; file ghi rõ kỳ | Bắt buộc, thiếu là 400 |
| Agent Skills và MCP cho `exceljs` | Bỏ qua | Một hàm ghi file nhỏ, không cần | Tìm giúp; tự nêu tên; để sau |

## Các quyết định tôi tự chốt (mục RECOMMEND)

- **Đường dẫn là `GET /orders/revenue/export`**, đặt cạnh `GET /orders/revenue` trong `AdminOrdersController`. Phương án còn lại: `/orders/revenue.xlsx` hoặc `/orders/export/revenue`. Chọn như vậy vì đường hai đoạn không đụng `GET /orders/:id` và gom cùng nhóm với màn hình doanh thu.
- **`days` giữ là chuỗi và kiểm bằng danh sách trắng**, không ép `Number` trước khi kiểm. Phương án còn lại: `@Type(() => Number)` rồi `@IsIn([7, 30, 90, 365])`. Lý do: ép kiểu cho `3e1`, `0x1E`, `030` và ` 30` lọt qua thành 30, còn spec muốn đúng bốn chuỗi.
- **Ngày hiển thị là `dd/MM/yyyy` dạng chữ, không phải ô ngày của Excel.** Phương án còn lại: ô ngày thật. Lý do: dạng chữ không phụ thuộc cấu hình vùng của máy người mở, và không có số học ngày nào cần làm trong file.
- **Các tổng là số đã tính ở server, không phải công thức `=SUM(...)`.** Phương án còn lại: công thức. Lý do: file ghi bằng thư viện không có giá trị đã tính sẵn, nên một trình xem không tính lại (xem trước trên điện thoại, một số công cụ) sẽ hiện ô trống; và số tĩnh cho phép kiểm đúng bằng số của `GET /orders/revenue`.
- **Không có ô gộp, ô cố định ở `A1` đến `A5`, `C5`.** Phương án còn lại: gộp ô cho tiêu đề. Lý do: bố cục phẳng đọc bằng công cụ độc lập (kiểm thật, script) không phải xử lý vùng gộp.
- **`Content-Type` và `Content-Disposition` đi qua `StreamableFile`, không qua `@Header`**, vì `@Header` đặt cả khi handler ném lỗi (bài học của `MediaController`).
- **Tên file chỉ ASCII** (`doanh-thu-30-ngay-2026-11-30.xlsx`), nên không cần mã hóa `filename*`.
- **Không `@RateLimited`**, như hai route của 0010 và `GET /statistics/overview`. Phương án còn lại: một nhóm giới hạn. Lý do: chỉ admin gọi, một câu SQL và một file vài kilobyte, và cùng lựa chọn của các route admin khác.
- **Tên sheet `Doanh thu`**; người tạo file là hằng để không lộ danh tính admin hay máy chủ.
- **Hai mốc:** Mốc 1 là toàn bộ mã (đủ dùng ngay, bước thử thư viện đứng đầu), Mốc 2 là kiểm thật cộng tài liệu. Phương án còn lại: một mốc duy nhất. Lý do: theo Skateboard và để bạn review mã trước khi tốn công kiểm thật.
- **Số mục tài liệu FE là 6.45 mới**, thay vì chèn vào 6.38 để không đánh số lại; 6.38 chỉ thêm một dòng trỏ sang.
