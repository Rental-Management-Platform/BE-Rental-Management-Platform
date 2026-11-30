# 0019. Báo cáo tin đăng có nội dung không phù hợp: lý giải và các phương án

Phần ghi lại vì sao chọn cách này. `/develop` không đọc file này; bản dùng để build nằm ở [index.md](index.md).

## Context

> ⚠️ Premise note: báo cáo chỉ là một tín hiệu đi tới admin, không tự làm gì. Nền tảng không có thông báo (cần việc chạy nền, đang hoãn) nên nếu admin không mở màn hình báo cáo thì tin vi phạm vẫn hiện, và người báo cũng không được báo lại khi báo cáo đã xử lý. Spec này giữ đúng mức đó vì đây là bản demo; nếu chạy thật thì thông báo cho admin là thứ cần thêm đầu tiên. Không có tiền đề nào khác thiếu spec: tin đăng và kiểm duyệt (0002), phân quyền (0003), cách kiểm duyệt đánh giá (0014, 0015) đều đã Accepted.

Tin đăng hiện ngay khi đăng, không có bước duyệt (chốt 2026-10-11), nên điểm kiểm soát duy nhất là admin ẩn tin sau khi thấy nó. Hiện admin chỉ biết một tin vi phạm khi tự lướt thấy. Người tìm trọ và chủ trọ thường là những người thấy trước một tin lừa đảo, sai sự thật hay đã cho thuê, nhưng không có đường nào để nói với admin. "Báo cáo tin xấu" từng bị hoãn khỏi MVP và nay vào hàng 29 theo yêu cầu của bạn.

Trong code, admin đã có `POST /moderation/listings/:id/hide` (quyền `listing:moderate`, ghi `moderation_logs`), và đã có cùng khuôn kiểm duyệt cho đánh giá chủ trọ và đánh giá phòng. Mọi hành động của admin đều để lại một dòng `moderation_logs` chỉ thêm, không sửa (BR-13). Một tin chỉ hiện công khai khi thỏa một điều kiện dài tính lúc đọc (tin `visible`, nhà trọ và chủ trọ còn sống, chủ trọ còn dùng thử hay gói, hạng của tin nằm trong hạn mức), và hàm `isPubliclyVisible` giữ điều kiện đó ở một nơi. Tin và tài khoản chỉ xóa mềm, nên mọi khóa ngoại tới chúng đều RESTRICT. Quyền theo module `module:action`; bản MVP đã bỏ khóa `report:*` ở hàng 13 nên cần khóa mới kèm migration dữ liệu. Dự án là bản MVP để demo, ưu tiên gọn, kiểm bằng script thật, và quen đo một lần rồi bỏ qua nếu chậm.

Nếu không quyết, báo cáo vẫn chỉ đến admin qua kênh ngoài hệ thống (chat, email), không có hàng đợi, không có bằng chứng ai đã xử lý gì, và FE không có gì để dựng màn kiểm duyệt từ phía người dùng.

## Options considered

### Option 1: Bảng báo cáo riêng, tách rời việc ẩn tin, kết quả của admin ghi ở `moderation_logs`

Một bảng `listing_reports` mỗi báo cáo một dòng, trạng thái `open` rồi `resolved` hay `dismissed`. Admin đóng bằng hai route kèm ghi chú bắt buộc; ghi chú, người xử lý, thời điểm nằm ở `moderation_logs`. Báo cáo không đổi tin và việc ẩn tin không đóng báo cáo.

**Pros**:
- Đúng khuôn kiểm duyệt đánh giá đã chạy ổn (0014, 0015), nên ít thứ mới phải học và kiểm.
- Không sửa `src/listings/` hay luật hiển thị công khai; báo cáo không thể dùng như một đường tắt để hạ tin mà không qua mắt admin.
- Bảng báo cáo nhỏ, chỉ giữ trạng thái; "admin đã làm gì" nằm cùng chỗ với mọi hành động admin khác.

**Cons**:
- Admin phải làm hai bước (ẩn tin, đóng báo cáo) và có thể quên một bước.
- Một tin có nhiều báo cáo thì phải đóng từng cái.
- Đọc kết quả xử lý cần thêm một truy vấn `moderation_logs` mỗi trang, và phải mở rộng hai kiểu trong `src/moderation/`.

### Option 2: Như Option 1 nhưng kết quả nằm ngay trên bảng báo cáo

Thêm ba cột `resolved_by`, `resolved_at`, `resolution_note` vào `listing_reports`. Không sửa module `moderation`; ghi chú có thể tùy chọn.

**Pros**:
- Tự chứa: đọc một báo cáo là có đủ kết quả, không cần truy vấn thứ hai và không sửa module khác.
- Có thể sắp và lọc báo cáo đã đóng theo thời điểm xử lý.

**Cons**:
- Lệch nhật ký kiểm duyệt chung: "admin đã làm gì" nằm ở hai nơi, và quy ước BR-13 (lịch sử chỉ thêm) chỉ áp cho một nửa.
- Ba cột nullable cần thêm CHECK ràng buộc với `status` ("đã đóng thì có đủ ba cột"), nhiều ràng buộc DB hơn.
- Admin xem lại toàn bộ hành động của một tài khoản admin phải gom từ hai nguồn.

### Option 3: Nối báo cáo với việc ẩn tin

Hoặc `resolve` có tùy chọn `hideListing` để ẩn tin trong cùng giao dịch, hoặc tự ẩn tin khi đủ N người khác nhau báo.

**Pros**:
- Một thao tác cho admin, không để lọt "ẩn mà quên đóng". Tự ẩn thì tin vi phạm biến mất nhanh, kể cả khi admin chưa kịp xem.

**Cons**:
- Một thao tác phải gọi sang `src/listings/` và dùng lại luật ẩn; phải sửa module ngoài phạm vi báo cáo.
- Tự ẩn khi đủ N báo cáo cho ai cũng hạ được tin của đối thủ trước khi admin xem, và trái nguyên tắc "admin ẩn tin sau khi đăng" của hàng 8; muốn an toàn phải thêm uy tín người báo, vượt hàng 29.
- Thêm luật phức tạp về đua nhau giữa ẩn tự động, chủ trọ gỡ ẩn, admin gỡ ẩn.

### Option 4: Gộp báo cáo theo tin

Một dòng cho mỗi tin bị báo, có bộ đếm số người báo và danh sách lý do; admin xử lý theo tin.

**Pros**:
- Admin xử lý một lần cho cả tin, không phải đóng từng báo cáo.
- Danh sách ngắn hơn khi một tin bị nhiều người báo.

**Cons**:
- Mất "mỗi dòng cho biết người báo và thời điểm" mà hàng 29 yêu cầu, hoặc phải giữ cả bảng báo cáo lẫn bảng gộp (hai bảng, hai nơi dễ lệch).
- Đổi hình dạng danh sách thành nhóm nên lọc theo lý do, phân trang và "mở từng báo cáo" khó hơn nhiều.
- Báo lại sau khi đóng cần luật riêng để mở nhóm lại.

## Rationale

Chọn Option 1. Lực chính là phạm vi và khuôn có sẵn: hàng 29 chỉ đòi báo cáo đi vào, admin thấy và ghi nhận, và dự án đã có hai bản kiểm duyệt đánh giá chạy qua cùng một bộ kiểm thật, nên cùng khuôn là con đường ít rủi ro nhất. Tách rời việc ẩn tin giữ nguyên giới hạn build (không sửa `src/listings/`) và tránh luật phức tạp về đua nhau giữa ẩn tự động và gỡ ẩn. Quan trọng hơn, không nối tự động là cách duy nhất không biến nút báo cáo thành vũ khí hạ tin của đối thủ khi chưa có điểm uy tín của người báo; đổi lại admin làm hai bước, và với một bản demo ít báo cáo thì chi phí đó rất nhỏ.

Về chỗ lưu kết quả của admin, bạn chọn `moderation_logs` thay cho ba cột trên bảng báo cáo. Hai đường đều chạy, nhưng `moderation_logs` giữ một nơi duy nhất cho mọi hành động admin (BR-13), và ghi chú bắt buộc khớp với `ModerationReasonDto` có sẵn, nên admin nào cũng phải nêu lý do khi đóng, đúng như khi ẩn tin hay ẩn đánh giá. Cái giá là sửa hai kiểu trong `src/moderation/` và đọc thêm một truy vấn mỗi trang, chấp nhận được.

Các lựa chọn nhỏ hơn đều đi theo một lực chung là "tối thiểu và kiểm được". Mỗi người một báo cáo `open` cho mỗi tin, và báo lại 409 thay vì trả báo cáo cũ, vì lý do và ghi chú người dùng gõ sẽ không bị lặng lẽ bỏ đi; chỉ mục duy nhất một phần để DB giữ luật này kể cả khi gửi đồng thời. Báo lại được sau khi đã đóng vì một tin tái phạm sau khi bị bác bỏ là chuyện thật, và bị chặn bởi giới hạn 10 báo cáo mỗi giờ. Không lưu bản chụp nội dung tin để khỏi thêm cột chữ lớn và khỏi phải quyết lưu trường nào và giữ bao lâu; rủi ro chủ trọ sửa tin để che bằng chứng được ghi ở Consequences, kèm lưu ý rằng `listing.updatedAt` cũng đổi khi tin bị ẩn nên chỉ là tín hiệu thô. Tin đã xóa mềm vẫn hiện trong báo cáo (đọc qua quan hệ, cờ `isDeleted`) để admin vẫn xử lý được báo cáo của tin vừa bị xóa, thay vì dùng `findModerationRow` vốn bỏ tin xóa mềm và bắt sửa module tin. Module quyền riêng `report` thay vì dùng chung `listing:*` hay `review:*` vì báo cáo không phải đánh giá và bạn muốn bật tắt riêng được; `moderate` chỉ admin giữ như `review:moderate`.

Bạn không chọn thêm dữ liệu mẫu cho `seed:demo`, nhưng bước xóa trong `deleteDemoData` vẫn cần vì khóa ngoại RESTRICT làm `--reset` hỏng ngay khi FE tạo một báo cáo trên tin demo; bạn đã đồng ý thêm đúng bước đó (2026-11-30).
