# 0021. Thông báo trong app cho chủ trọ và admin: lý giải và các phương án

Phần ghi lại vì sao chọn cách này. `/develop` không đọc file này; bản dùng để build nằm ở [index.md](index.md).

## Context

> ⚠️ Premise note: scope hàng 31 nói đúng rằng mọi sự kiện ở đây xảy ra ngay trong một request có sẵn, nên ghi thông báo cùng lúc được mà không cần việc chạy nền. Nhưng "cùng lúc" không miễn phí: bốn trong sáu nơi phát sinh sự kiện (theo dõi, đánh giá chủ trọ, đánh giá phòng, báo cáo tin) hiện ghi bằng một câu SQL không giao dịch, có chủ ý (các spec 0005, 0014, 0015, 0019 đều ghi "không cần giao dịch"), nên muốn thông báo đi cùng sự kiện thì phải bọc từng nơi vào giao dịch và đổi chữ ký Repository của bốn module đã xong. Điều thứ hai: thông báo trong app chỉ có ích khi người nhận mở app. Không có email hay đẩy, nên chủ trọ vắng vài ngày vẫn không biết tin bị ẩn cho tới lúc quay lại. Đó là mức bạn đã chọn cho bản demo; nếu chạy thật thì kênh đẩy là thứ cần thêm kế tiếp. Không có tiền đề nào khác thiếu spec: tin và kiểm duyệt (0002), phân quyền (0003), đơn (0004), theo dõi (0005), đánh giá (0014, 0015), báo cáo (0019) đều đã Accepted.

Hiện chủ trọ chỉ biết tin bị ẩn, có người theo dõi hay có đánh giá mới khi tự mở từng trang, và admin chỉ biết có báo cáo hay đơn mua gói khi tự mở màn hình quản lý. Tính năng "thông báo" từng bị hoãn ở năm spec (0005, 0006, 0013, 0014, 0019) với cùng một lý do là "cần việc nền". Lý do đó đúng với thông báo theo thời gian (sắp hết gói) hay thông báo gửi cho nhiều người (chủ trọ đăng tin mới cho mọi người theo dõi), nhưng sai với các sự kiện của hàng 31, vì mỗi sự kiện có đúng một request gây ra và một hay vài người nhận.

Trong code, mọi nơi phát sinh sự kiện đều đã có Service và Repository riêng. Hai nơi đã nằm trong giao dịch (`ListingModerationService.hide` ghi `moderation_logs`, `OrdersService.pay` đổi đơn và tạo kỳ gói). Bốn nơi còn lại dùng một câu `INSERT ... ON CONFLICT DO NOTHING RETURNING` (hay `createMany` với `skipDuplicates`), nên biết được dòng gốc "mới được ghi" hay "đã có". `TransactionRunner` chạy giao dịch ReadCommitted và thử lại tối đa 3 lần khi gặp P2034. Khóa ngoại luôn `RESTRICT` vì tài khoản và tin chỉ xóa mềm. Quyền theo `module:action` kèm migration dữ liệu. Danh tính người theo dõi không được lộ cho chủ trọ (spec 0005) và người báo cáo không lộ cho chủ trọ (spec 0019). Dự án là bản MVP để demo: ưu tiên gọn, phần đúng sai kiểm thật đầy đủ, phần quy mô thì đo một lần rồi bỏ qua.

Nếu không quyết, chủ trọ và admin tiếp tục phải tự mở trang để biết chuyện xảy ra, và FE không có gì để vẽ một cái chuông.

## Options considered

Đây là quyết định lớn nhất của tính năng: thông báo được ghi thế nào so với sự kiện gốc. Các quyết định nhỏ hơn nằm ở bảng sau phần Rationale.

### Option 1: Ghi trong cùng giao dịch với sự kiện gốc

Mỗi nơi phát sinh sự kiện gọi `NotificationsWriter` bên trong giao dịch của mình, ngay sau khi dòng gốc được ghi và chỉ khi dòng đó mới. Bốn nơi chưa có giao dịch được bọc vào một giao dịch ngắn.

**Pros**:
- Sự kiện và thông báo cùng thành công hay cùng hủy: không mất khi sập giữa chừng, không có thông báo cho sự kiện chưa xảy ra.
- Biết chắc "dòng gốc mới được ghi" nên bấm lặp, gọi đồng thời không sinh thừa; khóa duy nhất của DB là chốt cuối.
- Không thêm thư viện, không việc chạy nền, dễ kiểm bằng điều khiển âm (bỏ giao dịch thì bị bắt).

**Cons**:
- Ghi thông báo lỗi thì việc chính lỗi theo.
- Bốn nơi đã xong phải đổi (giao dịch ngắn, chữ ký Repository, test), và mỗi nơi cần bạn đồng ý lúc build.
- Nơi `hide` có thể đua khóa với `show`, cần kiểm bằng phép đua thật.

### Option 2: Ghi sau sự kiện, ngoài giao dịch, lỗi thì chỉ ghi log

Nơi phát sinh sự kiện hoàn tất việc chính như hiện nay, rồi gọi hàm ghi thông báo trong `try ... catch`; lỗi thì ghi log và bỏ qua.

**Pros**:
- Việc chính không bao giờ hỏng vì thông báo.
- Bốn nơi chưa có giao dịch gần như không phải đổi.

**Cons**:
- Sập hay lỗi giữa hai bước làm mất thông báo mà không ai biết, và không có cách bù vì không có việc nền quét lại.
- Bấm lặp phải dựa vào kiểm "dòng gốc mới" ngoài giao dịch, dễ lệch khi hai request đồng thời; phần "đúng sai" mà dự án đòi kiểm đầy đủ khó chứng minh.

### Option 3: Sự kiện nội bộ (EventEmitter của NestJS), module thông báo tự lắng nghe

Nơi phát sinh sự kiện phát một sự kiện trong tiến trình; module thông báo lắng nghe và ghi.

**Pros**:
- Sáu module cũ không phải import module thông báo, tách nhau hơn.
- Cũng không làm việc chính hỏng khi thông báo lỗi.

**Cons**:
- Thêm thư viện, và vì listener chạy sau commit nên có cùng lỗ hổng mất thông báo như Option 2.
- Phải mang đủ dữ liệu trong sự kiện hoặc đọc lại, khó kiểm hơn, và lỗi trong listener dễ bị nuốt.

### Option 4: Bảng outbox cộng việc chạy nền

Sự kiện ghi một dòng "việc cần gửi" trong giao dịch, một worker đọc dòng đó rồi ghi thông báo.

**Pros**:
- Là cách đúng khi cần gửi cho rất nhiều người hay qua kênh ngoài (email, đẩy), có thử lại và không mất.

**Cons**:
- Dự án chưa có việc chạy nền (đó chính là lý do năm spec hoãn thông báo); thêm cả worker, lịch chạy, giám sát cho vài dòng ghi mỗi sự kiện là thừa so với bản demo.

## Rationale

Các lực trong Context chỉ về Option 1. Mỗi sự kiện đã nằm trong một request và chỉ ghi vài dòng, nên không có lý do dùng việc nền hay hàng đợi; và dự án đòi phần đúng sai phải kiểm thật đầy đủ, mà chỉ Option 1 cho phép khẳng định "thông báo có khi và chỉ khi sự kiện đã ghi" bằng một điều khiển âm đơn giản (bỏ giao dịch thì bắt được). Option 2 và 3 đều có chỗ hở mất thông báo không ai biết, và không có việc nền để bù. Option 4 đúng cho tương lai (thông báo theo thời gian, gửi cho nhiều người, kênh ngoài) nhưng không đáng cho bản này, và spec ghi đúng ranh giới đó ở Follow-up.

Điểm yếu lớn nhất của Option 1 là việc chính lỗi theo khi ghi thông báo lỗi. Chấp nhận được vì câu ghi là một `INSERT` mà lỗi duy nhất có thể là lỗi DB, khi đó việc chính cũng lỗi. Điểm yếu thứ hai là bốn module phải đổi; spec giữ phạm vi đó nhỏ nhất có thể (chỉ bọc giao dịch và thêm tham số `tx`, hợp đồng API không đổi) và chia hai mốc để mốc 1 chỉ chạm hai module đã có giao dịch sẵn, đem lại chuông chạy thật cho cả hai loại tài khoản trước khi đụng bốn module còn lại. Điểm yếu thứ ba, đua khóa giữa `hide` và `show`, là một phép kiểm bắt buộc ở `verify.md` thay vì một giả định.

Việc gom người nhận, công tắc, xóa mềm và chống trùng vào một câu `INSERT ... SELECT` là chỗ khoảng cách giữa "đúng" và "dễ làm sai" nhỏ nhất: thông báo cho nhiều admin là một câu, không có vòng lặp ở tầng ứng dụng với nguy cơ ghi nửa chừng.

## Quyết định nhỏ

Các câu bạn trả lời trong cuộc hỏi đáp, và các điểm mình tự quyết (đánh dấu "tôi quyết").

| Quyết định | Chọn | Phương án bỏ | Vì sao |
|---|---|---|---|
| Công tắc bật tắt | Theo từng loại | Một công tắc chung; cả hai | Chủ trọ cần tắt loại ồn nhất (người theo dõi) mà vẫn nhận tin bị ẩn; công tắc chung làm mất ý nghĩa |
| Khi một loại đã tắt | Không ghi dòng nào | Vẫn ghi nhưng không tính chưa đọc | Đúng chữ "không nhận thêm thông báo mới"; bảng gọn, không thêm luật cho danh sách |
| Nhiều admin | Mỗi admin một dòng | Một hộp chung | Công tắc riêng từng người và đọc độc lập; số admin ít |
| Theo dõi lại sau khi bỏ | Chỉ báo lần đầu của mỗi cặp | Báo mỗi lần; báo lại sau N ngày | Bấm theo dõi, bỏ, theo dõi không spam được chủ trọ; không thêm tham số thời gian |
| Tên người theo dõi | Không nêu | Nêu tên hiển thị | Giữ quyết định đã Accept của 0005: chủ trọ không xem được ai theo dõi |
| Đánh giá | Chỉ báo lần đầu của mỗi cặp (người viết, đối tượng) | Báo mỗi lần tạo; báo cả khi sửa | Cùng khuôn với theo dõi; sửa không làm đầy chuông |
| Giữ thông báo cũ | Giữ mãi, đo rồi bỏ qua | Giữ M mới nhất; tự xóa quá N ngày | Chưa có việc nền; quy tắc MVP của dự án là đo, ghi số, bỏ qua |
| Xóa thông báo | Không có route xóa | Xóa từng cái; xóa hết đã đọc | Đúng danh sách việc của scope; ít route nhất |
| Nội dung đánh giá | Tên người viết và số sao | Chỉ số sao; thêm 100 ký tự nhận xét | Đúng những gì danh sách công khai đã hiện; không chép chữ thô sang bảng thông báo |
| Nội dung báo cáo cho admin | Tin, chủ trọ, mã lý do; không người báo | Nêu cả người báo | Admin đã có người báo và ghi chú ở chi tiết báo cáo (0019); không chép dữ liệu cá nhân sang bảng mới |
| Lưu công tắc | Bảng riêng chỉ ghi loại đã tắt | Cột jsonb trên `users`; bảng đủ mọi loại | Mặc định bật không cần dòng; loại mới sau này tự bật; không đụng bảng `users` của module khác |
| Lưu nội dung | `type`, id và bản chụp trong `data`; BE dựng câu lúc đọc | Lưu sẵn câu; chỉ lưu id rồi JOIN | FE chỉ hiện; sửa câu không cần migration; sống sót khi tin bị xóa mềm |
| Cách ghi | Trong cùng giao dịch | Sau sự kiện; EventEmitter | Xem Options considered |
| Lọc danh sách | `unread=true` | Không lọc; lọc thêm theo loại | Tab "Chưa đọc" cần đúng tập đó; dùng chỉ mục một phần |
| Số chưa đọc | Route riêng `unread-count` | Chỉ kèm danh sách; cả hai | FE hỏi định kỳ nên cần câu nhẹ; giữ nguyên dạng phân trang chung |
| Đánh dấu đã đọc | Từng cái và tất cả | Chỉ từng cái; thêm nhiều id | Đủ cho bấm vào và nút "đọc hết"; không cần giới hạn kích thước danh sách id |
| API công tắc | `GET` đủ loại kèm `enabled`, `PATCH` nhiều loại | `PUT` từng loại | Một màn hình đổi nhiều công tắc là một lần gọi, một giao dịch |
| Đích khi bấm | `target` gồm `kind` và `id` | Không đích; đường dẫn dựng sẵn | BE không biết URL của FE (repo riêng) |
| Người tìm trọ | 403 vì không có quyền | 200 với danh sách rỗng | Đúng scope; thêm thông báo cho họ sau này chỉ cần cấp quyền |
| Id thông báo lạ | 404 cho cả của người khác và không có | 403 theo `assertOwner` | Không lộ id nào tồn tại; id `uuidv7` không bí mật nhưng không có lý do để lộ |
| Dữ liệu demo | Có vài thông báo mẫu | Không có | Chuông của FE không trống ngay sau khi nạp demo |
| Nguồn đổi về sau | Giữ nguyên, là bản chụp | Thu hồi | Thu hồi bắt mỗi module nguồn gọi thêm một bước xóa, chạm thêm nhiều chỗ đã xong |
| Người nhận bị khóa | Vẫn ghi | Không ghi | Người được mở khóa không lỡ việc tin bị ẩn lúc bị khóa |
| Chia mốc | Hai mốc: lõi cùng hai nơi sẵn giao dịch, rồi bốn nơi còn lại | Ba mốc; theo người nhận | Mốc 1 đã có chuông thật cho cả hai loại tài khoản mà chỉ chạm hai module |

Các điểm tôi quyết, mỗi điểm một lựa chọn kèm phương án thay thế:
- **`dedupe_key` do nơi phát sinh dựng, bắt buộc, duy nhất theo người nhận.** Chọn thay vì mỗi loại một chỉ mục duy nhất riêng trên cột có kiểu: một khuôn cho cả sáu loại, chống trùng cả khi đồng thời. Với `listing_hidden`, khóa chứa một uuid sinh trong câu `INSERT` vì câu chuyển trạng thái có điều kiện đã bảo đảm một lần ẩn một sự kiện (không có id dòng nhật ký để dùng: `ModerationLogsRepository.add` trả `void`, và sửa nó là chạm thêm module).
- **`created_at` do DB (`now()`), `read_at` là `now` của request.** Chọn thay vì truyền `now` vào mọi lần ghi: `created_at` của các bảng sự kiện khác cũng để DB điền, và truyền `now` xuống bốn nơi chưa có `now` là sửa chữ ký không cần thiết; còn `read_at` ở route mới nên theo quy tắc "mỗi request một đồng hồ do controller lấy".
- **Không có `updated_at`.** Dòng chỉ đổi một lần, ở `read_at`; một cột nữa chỉ để trống.
- **`unread` chỉ nhận `true`.** Chọn thay vì nhận cả `false`: không ai cần "chỉ đã đọc", và tránh hiểu nhầm `unread=false` là "tất cả".
- **Ba route ghi có `@FreshAuth`, ba route đọc theo quyền trong token.** Chọn theo đúng mẫu `report:*` và `review:*`: tài khoản bị khóa dừng ngay ở route ghi, cửa sổ một vòng token ở route đọc đã được chấp nhận nơi khác.
- **`label` do BE đặt cho màn công tắc, và `read-all` trả `{ updated }`.** FE chỉ hiện; số dòng đổi giúp FE biết không còn gì để đọc.
- **Hai mã lỗi mới `NOTIFICATION_NOT_FOUND` và `NOTIFICATION_TYPE_NOT_APPLICABLE`.** Dùng `VALIDATION_FAILED` cho loại không áp dụng thì FE không phân biệt được "gửi sai dạng" với "loại này không dành cho tài khoản của bạn".
- **Mức giới hạn 120 mỗi phút cho đọc, 60 mỗi phút cho ghi theo người dùng.** Hỏi lại mỗi 30 giây chỉ tốn 2 lần mỗi phút, còn dư cho nhiều tab; con số khớp nhóm `chatRead` đang dùng.
- **Phép đua `hide` với `show` kiểm thật, không đoán.** Phương án thay thế (khóa dòng chủ trọ trước khi cập nhật tin trong `hide`) làm `hide` chậm và chạm thêm một khóa, nên chỉ dùng nếu phép đua cho thấy deadlock không ra P2034.
