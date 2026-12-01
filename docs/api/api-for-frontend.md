# Tài liệu API và nghiệp vụ cho Frontend

Cập nhật lần cuối: 2026-12-01 (xem mục [Nhật ký thay đổi](#11-nhật-ký-thay-đổi) để biết thay đổi gần nhất).

File này do đội backend giữ và **cập nhật cùng mỗi thay đổi API**. Mục đích: để bên FE hiểu hệ thống làm gì, mỗi màn hình cần gọi API nào, xử lý lỗi ra sao, và **vì sao** hệ thống quyết định như vậy (nguyên tắc nghiệp vụ ở mục 8). Đi kèm file này là bộ request thử trong Postman: [`postman-collection.json`](postman-collection.json) (import vào Postman để gọi thử từng API).

Cách đọc nhanh theo việc cần làm:

| Cần gì | Đọc ở đâu |
|---|---|
| Biết có những API nào, cần đăng nhập hay quyền gì, bị giới hạn bao nhiêu | [Phụ lục A](#phụ-lục-a-bảng-tra-nhanh-mọi-api) |
| Sao chép sẵn kiểu TypeScript của mọi phản hồi | [Phụ lục B](#phụ-lục-b-kiểu-typescript-của-phản-hồi) |
| Dựng kiểm tra nhập liệu ở FE cho khớp backend | [Phụ lục C](#phụ-lục-c-bảng-luật-nhập-liệu) |
| Xử lý đăng nhập, token, Next.js (SSR, SEO) | Mục [4](#4-đăng-nhập-token-và-phiên) |
| Ai được làm gì (khách, người tìm trọ, chủ trọ, admin) | Mục [5](#5-loại-tài-khoản-và-quyền), bảng "Ai làm được gì" |
| Hiểu luật hiển thị tin, hạn mức, gói, đơn bằng ví dụ có số | Mục [8](#8-quy-tắc-nghiệp-vụ-cần-nhớ) |

Quy ước đọc file: phần nào ghi **Chưa có** nghĩa là đã lên kế hoạch nhưng backend chưa làm, FE đừng dựng giao diện cho phần đó vội.

## Mục lục

1. [Hệ thống làm gì](#1-hệ-thống-làm-gì)
2. [Quy ước chung](#2-quy-ước-chung)
3. [Định dạng lỗi và bảng mã lỗi](#3-định-dạng-lỗi-và-bảng-mã-lỗi)
4. [Đăng nhập, token và phiên](#4-đăng-nhập-token-và-phiên)
5. [Loại tài khoản và quyền](#5-loại-tài-khoản-và-quyền)
6. [Chi tiết từng API](#6-chi-tiết-từng-api)
7. [Luồng màn hình gợi ý](#7-luồng-màn-hình-gợi-ý)
8. [Quy tắc nghiệp vụ cần nhớ](#8-quy-tắc-nghiệp-vụ-cần-nhớ)
9. [Giới hạn đã biết](#9-giới-hạn-đã-biết)
10. [Chưa có (đã lên kế hoạch)](#10-chưa-có-đã-lên-kế-hoạch)
11. [Nhật ký thay đổi](#11-nhật-ký-thay-đổi)
12. [Cách giữ file này luôn đúng](#12-cách-giữ-file-này-luôn-đúng)

Phụ lục: [A. Bảng tra nhanh mọi API](#phụ-lục-a-bảng-tra-nhanh-mọi-api) · [B. Kiểu TypeScript của phản hồi](#phụ-lục-b-kiểu-typescript-của-phản-hồi) · [C. Bảng luật nhập liệu](#phụ-lục-c-bảng-luật-nhập-liệu)

---

## 1. Hệ thống làm gì

Nền tảng quản lý và cho thuê nhà trọ. Hiện backend đã có phần **tài khoản và phân quyền**, danh mục địa chỉ và tiện ích, **nhà trọ của chủ trọ** (tạo, xem, sửa, xóa mềm) và **tin đăng** (đăng, sửa, ẩn, hiện, xóa; khách xem danh sách và chi tiết); **bảng giá gói** cùng phần admin quản lý gói (mục 6.26), **đơn mua gói và thanh toán thử** (mục 6.27); **gói đổi hạn mức tin** (mục 6.25); **ảnh của tin** (tải lên, xóa và xem ảnh, mục 6.28); **admin kiểm duyệt tin** (tìm, ẩn, gỡ ẩn kèm lý do, mục 6.29) và **admin quản lý danh mục phường và tiện ích** (mục 6.30); **hồ sơ công khai của chủ trọ** với số người theo dõi, tổng lượt xem và số tin đang hiện (mục 6.31), **theo dõi và bỏ theo dõi chủ trọ** (mục 6.32), **lưu tin yêu thích** của người tìm trọ (mục 6.33), cùng **danh sách người dùng cho admin** để tìm tài khoản cần khóa hay mở khóa (mục 6.34), và **hồ sơ cá nhân** để xem và sửa tên, số điện thoại của chính mình (mục 6.35), cùng **danh sách đơn mua gói của mọi chủ trọ** cho admin để kiểm tra ai đã mua gói nào và cộng tiền đã trả (mục 6.37), và **thống kê doanh thu** theo gói, theo ngày hoặc tháng (mục 6.38), **chat giữa người tìm trọ và chủ trọ** (mục 6.39) và **đánh giá chủ trọ** trên hồ sơ công khai (mục 6.40), cùng **thống kê cho chủ trọ** (mục 6.42) và **thống kê tổng quan cho admin** (mục 6.43: tài khoản, chủ trọ theo gói, tin, lượt xem, tương tác, việc cần xử lý), cùng **báo cáo tin có nội dung không phù hợp** (mục 6.44: người dùng báo một tin, admin xem và ghi nhận kết quả), cùng **thông báo trong app** cho chủ trọ và admin (mục 6.46: chuông thông báo, số chưa đọc, công tắc từng loại), cùng **thống kê đơn mua gói cho admin** (mục 6.47: doanh thu, đơn đã trả, đơn chờ và đơn hủy, mỗi số kèm kỳ trước và phần trăm đổi), cùng **doanh thu theo từng chủ trọ cho admin** (mục 6.48: bảng xếp hạng có phân trang, mỗi dòng kèm kỳ trước, tỉ trọng, lần trả gần nhất và gói đang dùng).

### Ba loại tài khoản

| Loại (`accountType`) | Là ai | Cách có tài khoản |
|---|---|---|
| `landlord` | Người đăng bài (chủ trọ) | Tự đăng ký, **bắt buộc có số điện thoại** |
| `tenant` | Người tìm trọ (người thuê) | Tự đăng ký |
| `admin` | Quản trị viên | Không tự đăng ký được. Tài khoản đầu tiên do backend tạo bằng lệnh seed |

Mỗi tài khoản chỉ thuộc **một** loại, chọn lúc đăng ký và **không bao giờ đổi**. Muốn làm cả hai vai trò thì phải dùng hai tài khoản.

### Mô hình kinh doanh (để FE hiểu bối cảnh)

Đăng ký miễn phí. Người tìm trọ dùng miễn phí mãi. Người đăng bài được dùng thử khoảng một tháng với khoảng 1 đến 2 tin, muốn tiếp tục phải mua gói theo tháng. Admin là người vận hành và thu tiền. **Kỳ dùng thử lúc đăng ký, việc chặn đăng và hiện tin theo hạn mức, tin biến khỏi công khai khi hết kỳ, và API xem trạng thái dùng thử (`GET /me/membership`) đã chạy** (từ 2026-10-19, mục 6.1, 6.18, 6.19, 6.23 và 6.25). **Bảng giá gói công khai và phần admin quản lý gói đã có** (từ 2026-10-19, mục 6.26); **Đơn mua gói, thanh toán thử và gia hạn nối tiếp đã có API** (từ 2026-10-19, mục 6.27), và **gói đã đổi hạn mức tin** (từ 2026-10-19, mục 6.25): mua xong, chủ trọ hết dùng thử đăng tiếp được ngay và tin của họ hiện lại ngay.

### Trạng thái các tính năng

| Tính năng | Trạng thái |
|---|---|
| Đăng ký, đăng nhập, làm mới phiên, đăng xuất | Có |
| Loại tài khoản và phân quyền, admin chỉnh quyền | Có |
| Khóa, mở khóa tài khoản, thu hồi phiên (admin) | Có |
| Quên mật khẩu, đặt lại và đổi mật khẩu | Có (mới, 2026-10-08) |
| Giới hạn tần suất (lỗi 429) | Có (mới, 2026-10-12) |
| Danh sách phường, xã, đặc khu và tiện ích (cho biểu mẫu nhà trọ) | Có (mới, 2026-10-14) |
| Nhà trọ của chủ trọ (tạo, xem danh sách và chi tiết, sửa, xóa mềm) | Có (mới, 2026-10-16) |
| Tin đăng: đăng, sửa, xóa, ẩn và hiện của chủ trọ; danh sách và chi tiết tin công khai (có lọc, số điện thoại cho người đăng nhập, đếm lượt xem) | Có (mới, 2026-10-16) |
| Ảnh tin: tải lên (tối đa 5 ảnh mỗi tin), xóa ảnh, xem ảnh công khai | Có (mới, 2026-10-19, mục 6.28) |
| Đăng tin kèm 1 đến 5 ảnh trong một lần gọi (`POST /properties/:propertyId/listings` nhận `multipart/form-data`) | Có (mới, 2026-11-02, mục 6.18). **ĐỔI KHÁC VỚI TRƯỚC**: đường JSON cũ đã bỏ |
| Admin kiểm duyệt tin (ẩn, gỡ ẩn kèm lý do) và quản lý danh mục phường, tiện ích | Có (mới, 2026-10-20, mục 6.29 và 6.30) |
| Tham số hệ thống: admin xem và đổi số ngày dùng thử, số tin dùng thử | Có (mục 6.24). Đã áp vào đăng ký (số ngày) và vào đăng, hiện tin (số tin) từ 2026-10-19 |
| Kỳ dùng thử lúc đăng ký; chặn đăng và hiện tin khi hết dùng thử hoặc đủ hạn mức | Có (mới, 2026-10-19, mục 6.1, 6.18, 6.23) |
| Tin biến khỏi công khai khi hết dùng thử hoặc vượt hạn mức (ẩn bớt theo thứ tự đăng) | Có (mới, 2026-10-19, mục 6.19, 6.20, 8) |
| Xem kỳ dùng thử và hạn mức của tôi (`GET /me/membership`); cờ `isPublic` ở tin của chủ trọ | Có (mới, 2026-10-19, mục 6.25 và 6.18) |
| Bảng giá gói (công khai); admin tạo, sửa, tắt, xóa gói | Có (mới, 2026-10-19, mục 6.26) |
| Tạo đơn mua gói, hủy đơn, thanh toán thử, gia hạn nối tiếp, lịch sử đơn | Có (mới, 2026-10-19, mục 6.27) |
| Gói đổi hạn mức tin và hiển thị công khai; `state = plan` và `subscription` trong `GET /me/membership` | Có (mới, 2026-10-19, mục 6.25) |
| Hồ sơ công khai của chủ trọ: số người theo dõi, tổng lượt xem tin, số tin đang hiện, số đánh giá và điểm trung bình (`GET /landlords/:id`) | Có (mới, 2026-10-20, mục 6.31) |
| Theo dõi và bỏ theo dõi chủ trọ (`POST` và `DELETE /landlords/:id/follow`) | Có (mới, 2026-10-20, mục 6.32) |
| Lưu tin yêu thích: lưu, bỏ lưu, danh sách đã lưu (`POST` và `DELETE /listings/:id/favorite`, `GET /me/favorites`) | Có (mới, 2026-10-21, mục 6.33) |
| Cờ `isFavorite` ở danh sách và chi tiết tin công khai | Có (mới, 2026-10-21, mục 6.19, 6.20 và 6.33) |
| Danh sách người dùng cho admin: lọc theo loại tài khoản và trạng thái, tìm theo email, tên, số điện thoại (`GET /users`) | Có (mới, 2026-10-21, mục 6.34) |
| Hồ sơ cá nhân: xem và sửa tên, số điện thoại của chính mình (`GET` và `PATCH /me/profile`) | Có (mới, 2026-10-21, mục 6.35) |
| Tin đang hiện trên hồ sơ chủ trọ: danh sách có phân trang, mỗi phần tử như tin ở danh sách tìm trọ, kể cả `isFavorite` (`GET /landlords/:id/listings`) | Có (mới, 2026-10-21, mục 6.36) |
| Admin xem đơn mua gói của mọi chủ trọ: lọc theo trạng thái, chủ trọ, gói, ngày tạo, kèm số đơn và tổng tiền đã trả của đúng tập lọc (`GET /orders/all`) | Có (mới, 2026-10-21, mục 6.37) |
| Admin xem thống kê doanh thu theo ngày trả: tổng, theo gói, theo ngày hoặc tháng giờ Việt Nam (`GET /orders/revenue`) | Có (mới, 2026-10-21, mục 6.38) |
| Admin tải file Excel doanh thu theo gói của một kỳ chọn bằng sáu cách (khoảng ngày, một tháng, một quý, khoảng tháng, một năm, khoảng năm), kèm dòng tổng, số liệu khớp màn hình doanh thu (`GET /orders/revenue/export`) | Có (mục 6.45; từ 2026-12-01 chọn kỳ bằng `type`, `days` đã bỏ) |
| Admin xem bốn con số của đơn mua gói trong một khoảng ngày giờ Việt Nam: doanh thu và đơn đã trả (theo ngày trả), đơn chờ và đơn hủy (theo ngày tạo), mỗi số kèm số của kỳ liền trước và phần trăm đổi do BE tính (`GET /orders/statistics`) | Có (mới, 2026-12-01, mục 6.47; mốc 1 của hàng 28) |
| Admin xem bảng xếp hạng chủ trọ theo doanh thu trong một khoảng ngày giờ Việt Nam, có phân trang: mỗi dòng là một chủ trọ có đơn đã trả trong kỳ, kèm doanh thu của kỳ này và kỳ liền trước, phần trăm đổi, tỉ trọng trên tổng, lần trả gần nhất và gói đang dùng, cùng tổng của cả bảng (`GET /orders/revenue/landlords`) | Có (mới, 2026-12-01, mục 6.48; mốc 2 của hàng 28) |
| Chat giữa người tìm trọ và chủ trọ: mở cuộc trò chuyện từ một tin, gửi tin, đọc tin theo con trỏ `seq`, chi tiết, hộp thư, đếm tin chưa đọc và đánh dấu đã đọc (`POST /listings/:id/conversations`, `POST` và `GET /conversations/:id/messages`, `GET /conversations/:id`, `GET /me/conversations`, `GET /me/conversations/unread-count`, `POST /conversations/:id/read`). Hỏi lại bằng REST, chưa có kênh đẩy | Có (mới, 2026-11-05, mục 6.39) |
| Đánh giá chủ trọ: người tìm trọ đã được chủ trọ trả lời trong chat viết, sửa, xóa một đánh giá (số sao 1 đến 5, nhận xét tùy chọn); danh sách đánh giá công khai; điểm trung bình và số đánh giá trên hồ sơ chủ trọ; admin tìm, ẩn và gỡ ẩn đánh giá kèm lý do (`GET /landlords/:id/reviews`, `GET`, `POST`, `PATCH`, `DELETE /landlords/:id/review`, `GET /moderation/reviews`, `POST /moderation/reviews/:id/hide` và `/unhide`) | Có (mới, 2026-11-07, mục 6.40) |
| Đánh giá từng phòng: người tìm trọ đã được chủ trọ trả lời về chính tin đó viết, sửa, xóa một đánh giá phòng (số sao 1 đến 5, nhận xét tùy chọn); danh sách đánh giá của tin; điểm trung bình và số đánh giá của phòng trên chi tiết tin (`GET /listings/:id/reviews`, `GET`, `POST`, `PATCH`, `DELETE /listings/:id/review`, hai trường `reviewCount` và `ratingAverage` ở `GET /listings/:slugCode`). Admin tìm, ẩn và gỡ ẩn đánh giá phòng kèm lý do (`GET /moderation/listing-reviews`, `POST /moderation/listing-reviews/:id/hide` và `/unhide`) | Có (mới, 2026-11-09, mục 6.41) |
| Thống kê cho chủ trọ: tin theo trạng thái và hạn mức, lượt xem và top tin, lượt lưu và người theo dõi, điểm đánh giá, chat, tiền đã chi, mỗi số theo kỳ kèm kỳ trước và phần trăm đổi, chuỗi theo ngày giờ Việt Nam (`GET /me/statistics`) | Có (mới, mục 6.42: mốc 1 ngày 2026-11-16, mốc 2 ngày 2026-11-18) |
| Thống kê tổng quan cho admin: tài khoản theo loại và trạng thái kèm đăng ký mới, chủ trọ đang có gói, đang dùng thử và hết kỳ, tin theo trạng thái kèm số đang hiện công khai và tin mới theo phường, lượt xem, tương tác (chat, tin nhắn, đánh giá, theo dõi, lưu), những gì đang bị admin ẩn cần xử lý, mỗi số theo kỳ kèm kỳ trước và phần trăm đổi, chuỗi theo ngày giờ Việt Nam (`GET /statistics/overview`) | Có (mới, 2026-11-18, mục 6.43; đủ bảy khối từ mốc 2) |
| Báo cáo tin có nội dung không phù hợp: người đã đăng nhập báo một tin đang hiện công khai bằng lý do chọn sẵn và ghi chú (`POST /listings/:id/reports`); admin xem danh sách có lọc, mở chi tiết và ghi nhận đã xử lý hay bác bỏ kèm lý do (`GET /moderation/listing-reports`, `GET /moderation/listing-reports/:id`, `POST /moderation/listing-reports/:id/resolve` và `/dismiss`); người báo xem lại báo cáo của mình và biết "đã báo tin này chưa" (`GET /me/reports`). Báo cáo không tự ẩn tin | Có (mới, 2026-11-30, mục 6.44; đủ hai mốc) |
| Thông báo trong app cho chủ trọ và admin: danh sách có phân trang, số chưa đọc cho cái chuông, đánh dấu đã đọc từng cái hoặc tất cả, bật tắt từng loại (`GET /me/notifications`, `GET /me/notifications/unread-count`, `PATCH /me/notifications/:id/read`, `POST /me/notifications/read-all`, `GET` và `PATCH /me/notification-preferences`). Có **sáu loại thông báo thật**: chủ trọ được báo khi admin ẩn tin của họ (kèm lý do), khi có người theo dõi mới, khi có đánh giá chủ trọ mới và khi có đánh giá phòng mới; mọi admin được báo khi một tin bị báo cáo và khi một đơn thành `paid`. Hỏi lại bằng REST, chưa có kênh đẩy | Có (mới, 2026-12-01, mục 6.46; mốc 1 nối hai loại, mốc 2 nối bốn loại còn lại). `npm run seed:demo` có sẵn thông báo mẫu cho chủ trọ demo và admin đầu tiên |

---

## 2. Quy ước chung

| Mục | Quy ước |
|---|---|
| Địa chỉ gốc | `http://localhost:3000/api/v1` (dev). Trên máy chủ thật (nginx, một tên miền) API nằm dưới cùng tên miền với FE: `https://<tên-miền>/api/v1`, trình duyệt gọi bằng đường dẫn tương đối `/api/v1/...` và không cần CORS (xem `docs/deployment/huong-dan-docker-cho-fe.md`). Mọi đường dẫn trong file này nằm dưới `/api/v1` |
| Định dạng | Gửi và nhận JSON, UTF-8. Header `Content-Type: application/json` khi có body. **Hai API nhận `multipart/form-data` thay vì JSON**: đăng tin (6.18, từ 2026-11-02) và tải ảnh lẻ (6.28). Với hai API đó **đừng tự đặt `Content-Type`**, trình duyệt tự thêm ranh giới (boundary) |
| Xác thực | Header `Authorization: Bearer <accessToken>` cho API cần đăng nhập |
| Cookie | Gọi từ trình duyệt phải bật gửi cookie: `fetch(..., { credentials: 'include' })` hoặc `withCredentials: true` |
| CORS | Chỉ origin của FE nằm trong `ALLOWED_ORIGINS` của backend được gọi. Cho backend biết origin FE của bạn |
| Host | Dùng `localhost` ở **cả FE lẫn API**. Đừng trộn `127.0.0.1`, cookie đăng nhập sẽ không đi |
| Id | UUID (chuỗi), ví dụ `0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9e` |
| Thời gian | ISO 8601 (UTC) khi API trả thời gian |
| Kích thước body | Tối đa 100 KB, quá thì 413 `PAYLOAD_TOO_LARGE`. Riêng hai API nhận tệp (đăng tin ở 6.18 và tải ảnh ở 6.28) giới hạn **theo từng ảnh**: mỗi ảnh tối đa `MAX_UPLOAD_BYTES` (mặc định 5 MiB), quá thì 413. Một lần đăng tin gửi tối đa 5 ảnh nên cả yêu cầu có thể đến 25 MiB |
| Trường lạ | Gửi trường không có trong mô tả bị từ chối 400 `VALIDATION_FAILED` (không âm thầm bỏ qua) |
| Ngôn ngữ | Mọi `message` trả về là tiếng Việt, hiển thị thẳng cho người dùng được. `code` là hằng số tiếng Anh, FE dùng `code` để rẽ nhánh, không so chuỗi `message` |
| Truy vết | Mỗi response có header `X-Request-Id` (trùng `requestId` trong body lỗi). Gửi kèm khi báo lỗi cho backend. **Trình duyệt chỉ cho JS đọc header này khi FE và API cùng origin** (xem dòng "Header đọc được" ngay dưới); khác origin thì lấy `requestId` trong body lỗi. FE có thể tự gửi header `X-Request-Id` (1 đến 64 ký tự chữ, số, `_`, `-`) và backend dùng lại giá trị đó, tiện để nối log FE với log backend |
| Header đọc được | Backend bật CORS với `credentials: true` nhưng **chưa khai báo `Access-Control-Expose-Headers`**. Hệ quả: khi FE ở origin khác API (cách chạy mặc định: FE `:5173`, API `:3000`), JS **không đọc được `Retry-After` và `X-Request-Id`** (trình duyệt trả `null`) dù response có chúng. Xem phần "Lỗi 429" ở mục 3 để biết cách xử lý. FE đặt API sau cùng origin (proxy `/api` của Next.js, mục 4.1) thì đọc được bình thường |
| Phân trang | Query `page` (từ 1 đến 1.000.000, mặc định 1) và `pageSize` (1 đến 50, mặc định 20). Trả `{ "items": [...], "total": 37, "page": 1, "pageSize": 20 }`. `total` là tổng số dòng thỏa điều kiện, không phải số dòng của trang này. Trang quá cuối trả `items` rỗng (không phải lỗi). `pageSize` quá 50, `page` nhỏ hơn 1 hoặc không phải số nguyên là 400 `VALIDATION_FAILED`. Các API phân trang: `GET /properties`, `GET /listings`, `GET /me/listings`, `GET /plans`, `GET /plans/all`, `GET /orders`, `GET /orders/all`, `GET /users`, `GET /moderation/listings`, `GET /me/favorites` và `GET /landlords/:id/listings` |
| Đọc đăng nhập tùy chọn | Sáu route công khai **nên gửi `Authorization: Bearer ...` nếu người dùng đã đăng nhập**: `GET /listings` (`isFavorite`), `GET /listings/:slugCode` (`phone` của chủ trọ và `isFavorite`), `GET /landlords/:id` (`isFollowing`) `GET /landlords/:id/listings` (`isFavorite`), `GET /landlords/:id/reviews` (`isMine`, để ghim đánh giá của chính mình) và `GET /listings/:id/reviews` (`isMine`, đánh giá phòng, mục 6.41). Có token hợp lệ thì các trường đó có giá trị thật; không có, sai hoặc **hết hạn** thì coi như khách (các trường là `null`) và vẫn 200, **không bao giờ 401**. Vì không có 401 nên FE **không thể dựa vào "gặp 401 rồi refresh"** cho sáu route này: phải tự refresh trước khi gọi nếu token sắp hết hạn (mục 4.1), và **không gọi khi phiên còn đang tải** (mục 4.1, bước 2). Cả sáu có `Cache-Control: private, no-store` |

Email được chuẩn hóa: cắt khoảng trắng đầu cuối và đổi thành chữ thường. `An@Example.com` và `an@example.com` là cùng một tài khoản.

### Chạy thử với backend trên máy

1. **Chạy backend.** Lần đầu: `npm run db:create`, `npm run migration:deploy`, `npm run seed`; các lần sau: `npm run start:dev`. API ở `http://localhost:3000/api/v1` (đổi cổng bằng biến `PORT`). Các bước đầy đủ nằm trong `README.md` của backend.
2. **Cổng và origin của FE.** Origin của FE phải nằm trong `ALLOWED_ORIGINS` của backend (mặc định `http://localhost:5173`), nếu không trình duyệt bị chặn CORS và `refresh` trả 403 `ORIGIN_NOT_ALLOWED`. Cẩn thận khi FE là Next.js: `next dev` mặc định chiếm cổng 3000, **trùng cổng mặc định của API**. Chạy FE ở cổng khác (ví dụ `next dev -p 5173`) hoặc đổi `PORT` của API, rồi sửa `ALLOWED_ORIGINS` và `APP_BASE_URL` (địa chỉ trong email đặt lại mật khẩu) cho khớp origin của FE.
3. **Dữ liệu có sẵn sau `seed`**: một tài khoản admin (email và mật khẩu lấy từ `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` trong `.env` của backend), 168 phường, xã, đặc khu của Thành phố Hồ Chí Minh, 13 tiện ích, ba gói mẫu và hai tham số dùng thử. **Chưa có chủ trọ, người tìm trọ, nhà trọ hay tin nào**: nạp bộ dữ liệu demo bằng `npm run seed:demo` (xem "Dữ liệu demo có sẵn" ngay bên dưới), hoặc tạo bằng màn hình đăng ký của FE, hoặc chạy folder **23 Kịch bản demo** của Postman để có sẵn một chủ trọ, một người tìm trọ và vài tin.
4. **Gọi thử không cần FE.** Import `postman-collection.json`, điền `adminEmail` và `adminPassword` ở tab Variables. Folder 23 chạy một lèo cả kịch bản demo (mục "Kịch bản demo" ở mục 7).
5. **Giới hạn tần suất khi thử tay** nằm trong bộ nhớ của backend (đăng ký 10 lần mỗi giờ theo IP, đăng nhập 10 lần mỗi 15 phút theo email, xem mục 3): bị chặn 429 thì khởi động lại backend thay vì đợi.

### Dữ liệu demo có sẵn (`npm run seed:demo`)

Sau `seed`, database mới chỉ có admin và danh mục. Để có người, nhà trọ, tin và ảnh mà dựng màn hình, backend chạy thêm `npm run seed:demo` (trước đó điền `DEMO_SEED_PASSWORD` trong `.env` của backend). Chạy lại không kèm `--reset` thì không đổi gì; `npm run seed:demo -- --reset` xóa đúng dữ liệu demo cũ rồi tạo lại với mốc thời gian mới. Lệnh từ chối chạy khi `NODE_ENV=production`.

**Đăng nhập**: mọi tài khoản dưới đây dùng chung một mật khẩu, là giá trị `DEMO_SEED_PASSWORD` trong `.env` của backend (hỏi người chạy backend). Email có đuôi `@demo.example.com`. Admin là tài khoản của `seed` (`ADMIN_SEED_EMAIL`), không nằm trong bảng.

**Có gì**: 9 chủ trọ, 10 người tìm trọ, 12 nhà trọ ở TP. Hồ Chí Minh (cả khu Bình Dương và Vũng Tàu cũ), 53 tin kèm hơn 200 ảnh minh họa (37 tin đang hiện công khai), 20 đơn (16 đã trả, tổng 3.084.000 đ trải khoảng sáu tháng), 16 kỳ gói, 16 lượt theo dõi, 42 tin đã lưu, **30 đánh giá chủ trọ** (một bị admin ẩn), **16 đánh giá phòng** trên 6 tin (một bị admin ẩn) và 51 cuộc trò chuyện (30 là bằng chứng chat cho các đánh giá chủ trọ, 16 là bằng chứng chat cho các đánh giá phòng, mở trên đúng tin được đánh giá, 5 là cảnh riêng ở các bảng bên dưới). Đánh giá chỉ tồn tại khi chủ trọ đã trả lời trong chat, nên mỗi đánh giá có sẵn cuộc trò chuyện của nó.

#### Chủ trọ (mỗi người dựng một trạng thái FE phải xử lý)

| Email | Tên | Trạng thái và nên dùng để thử |
|---|---|---|
| `khoa.tran@demo.example.com` | Trần Minh Khoa | `state` `plan`, gói Chuyên nghiệp (50 tin), **đã gia hạn trước một kỳ** nên `paidUntil` xa hơn `endsAt` của kỳ đang chạy. 3 nhà trọ, 16 tin hiện, 1 tin tự ẩn, 6 người theo dõi, 7 đơn đã trả. Dùng cho: bảng điều khiển chủ trọ đầy đủ, danh sách phân trang, lịch sử đơn, hồ sơ công khai nhiều tin. **8 đánh giá hiện công khai, trung bình 4,5**, thêm 1 đánh giá của người viết đang bị khóa (không hiện) |
| `nhung.le@demo.example.com` | Lê Thị Hồng Nhung | Gói Nâng cao (15 tin). 10 tin hiện, **1 tin bị admin ẩn kèm `moderationReason`**, 1 tin tự ẩn; có tin giá cao ở Quận 1 (8,5 đến 14,5 triệu). Dùng cho: nhãn "bị admin ẩn", nút hiện tin bị chặn (403 `LISTING_HIDDEN_BY_ADMIN`). **7 đánh giá hiện (4,3) và 1 đánh giá bị admin ẩn** (của Quân, kèm lý do): dùng để thử màn hình kiểm duyệt đánh giá |
| `bao.pham@demo.example.com` | Phạm Quốc Bảo | Gói Cơ bản (5 tin) nhưng có **7 tin hiện**: `overLimitCount` là 2 và hai tin đăng sau cùng có `isPublic` `false` (khách không thấy). Có **một tin không ảnh** (`coverImageUrl` `null`). Dùng cho: cảnh báo vượt hạn mức, ảnh trống. 4 đánh giá, trung bình 3,25 hiện là **3,3** (làm tròn nửa lên); Tuấn đã nhắn Bảo nhưng chưa được trả lời |
| `phat.nguyen@demo.example.com` | Nguyễn Hữu Phát | Gói Cơ bản còn chỗ (`remaining` 1). Có một tin chỉ một ảnh. 3 đánh giá (4,7). Lan Anh và Việt đã được Phát trả lời trong chat mà chưa đánh giá: dùng để thử viết đánh giá |
| `tam.vo@demo.example.com` | Võ Thanh Tâm | **Đang dùng thử, còn khoảng 3 ngày**, hạn mức 2 tin đã dùng hết (`remaining` 0). Có **một đơn chờ thanh toán** (gói Nâng cao) và một đơn đã hủy: dùng đơn chờ để thử `POST /orders/:id/pay`, sau đó `state` thành `plan` và đăng được tin thứ ba. Dùng cho: biểu ngữ "sắp hết dùng thử". **Đúng 1 đánh giá** (5,0): dùng để thử hiện "1 đánh giá" |
| `mai.dang@demo.example.com` | Đặng Thị Mai | **Hết dùng thử 25 ngày trước, chưa mua gói** (`state` `expired`, `listingLimit` 0). 3 tin vẫn `visible` nhưng khách không thấy; đăng thêm bị 403 `MEMBERSHIP_REQUIRED`; có đơn chờ thanh toán; **chưa có đánh giá** (`reviewCount` 0, `ratingAverage` `null`) |
| `huy.hoang@demo.example.com` | Hoàng Gia Huy | **Gói đã hết hạn khoảng 22 ngày** (`state` `expired`). 4 tin ở Vũng Tàu biến khỏi công khai; có một đơn đã hủy; 2 đánh giá (4,5), hồ sơ vẫn xem được |
| `lan.bui@demo.example.com` | Bùi Ngọc Lan | **Bị admin khóa** 6 ngày trước (gói Nâng cao vẫn còn hạn): đăng nhập 403 `ACCOUNT_LOCKED`, hồ sơ `GET /landlords/:id` trả 404, tin biến khỏi công khai. Admin mở khóa bằng `POST /users/:id/unlock` (6.11). Còn 3 đánh giá trong bảng nhưng không ai thấy; mở khóa thì hồ sơ có lại 3 đánh giá |
| `ha.ngo@demo.example.com` | Ngô Thị Thu Hà | **Mới đăng ký 2 ngày trước**: còn khoảng 28 ngày dùng thử, chưa có nhà trọ, tin hay đơn nào. Dùng cho: màn hình trống kiểu "tạo nhà trọ đầu tiên"; chưa có đánh giá |

#### Người tìm trọ

| Email | Tên | Trạng thái và nên dùng để thử |
|---|---|---|
| `lananh.nguyen@demo.example.com` | Nguyễn Thị Lan Anh | **Tài khoản nên dùng nhiều nhất.** Đã lưu 12 tin, trong đó có tin của chủ trọ hết dùng thử, hết gói và bị khóa, nên `GET /me/favorites` chỉ trả phần còn công khai (6.33): số tin trả về ít hơn số tin đã lưu. Theo dõi Khoa, Nhung, Bảo. **Đã viết 5 đánh giá** (Khoa, Nhung, Bảo, Huy và Lan đang bị khóa). **Phát đã trả lời Lan Anh mà chưa được đánh giá**: `GET /landlords/<id của Phát>/review` ra `canReview: true`, dùng để thử `POST` viết đánh giá |
| `viet.tran@demo.example.com`, `yen.le@demo.example.com`, `thinh.pham@demo.example.com`, `diep.vo@demo.example.com`, `quan.dang@demo.example.com`, `tuan.bui@demo.example.com` | Trần Quốc Việt, Lê Hoàng Yến, Phạm Đức Thịnh, Võ Ngọc Diệp, Đặng Minh Quân, Bùi Anh Tuấn | Mỗi người lưu 2 đến 7 tin và theo dõi 1 đến 2 chủ trọ; để có số liệu thật cho `followerCount`; họ cũng là người viết các đánh giá mẫu. **Quân** có đánh giá về Nhung đang bị admin ẩn (thấy `status` `hidden_by_admin` kèm `hiddenReason`, sửa bị 409 `REVIEW_HIDDEN`) và một đánh giá phòng về phòng 18m² của Khoa cũng đang bị ẩn (sửa bị 409 `LISTING_REVIEW_HIDDEN`); **Tuấn** đã nhắn Bảo nhưng chưa được trả lời (`canReview` `false`, viết bị 403 `REVIEW_NOT_ELIGIBLE`) |
| `truc.huynh@demo.example.com` | Huỳnh Thanh Trúc | Lưu 5 tin, theo dõi 3 chủ trọ, trong đó có Lan đang bị khóa |
| `linh.ngo@demo.example.com` | Ngô Khánh Linh | **Mới đăng ký 3 ngày**, chưa lưu tin nào, chưa theo dõi ai: màn hình trống. Đã nhắn Nhung và được trả lời nhưng chưa đọc (`unreadCount` 1), chưa đánh giá |
| `son.duong@demo.example.com` | Dương Văn Sơn | **Bị admin khóa** 8 ngày trước: đăng nhập 403. Có 1 đánh giá về Khoa và 1 đánh giá phòng về phòng 18m² của Khoa, không hiện công khai khi đang bị khóa |

#### Số liệu để đối chiếu khi dựng màn hình

| Màn hình | Số liệu có sẵn |
|---|---|
| Tìm trọ (khách) | `GET /listings` có 37 tin, trang 2 (với `pageSize` 20) có 17 tin. Lọc `wardCode=26890` (Phường Hạnh Thông) ra 6 tin; `q=sinh vien` (không dấu) ra tin; `maxPrice=2500000` ra tin giá rẻ; giá từ 850.000 đ (một giường ký túc xá, giá tính theo giường) đến 14,5 triệu (căn hộ 40 m² ở Quận 1) |
| Chi tiết tin | Mỗi tin có 1 đến 5 ảnh, mô tả nhiều đoạn (tiện ích, chi phí hàng tháng, vị trí), phí và tiện ích của nhà trọ, tọa độ. Khách thấy `landlord.phone` là `null`, người đã đăng nhập thấy số (ví dụ Khoa là `0901234501`) |
| Hồ sơ chủ trọ | Khoa: 6 người theo dõi, 16 tin, hơn 500 lượt xem cộng dồn. Lan (bị khóa): 404. Điểm đánh giá (số đánh giá hiện): Khoa 4,5 (8), Nhung 4,3 (7), Bảo 3,3 (4), Phát 4,7 (3), Huy 4,5 (2), Tâm 5,0 (1), Mai và Hà chưa có |
| Admin: người dùng | `GET /users` có 20 dòng (19 demo cộng admin), 2 dòng bị khóa kèm `lockedReason` |
| Admin: đơn và doanh thu | `GET /orders/all` có 20 đơn (16 `paid`, 2 `pending`, 2 `cancelled`); `GET /orders/revenue` tổng 3.084.000 đ, đủ ba gói trong `byPlan`, nhiều tháng trong `series`; `GET /orders/revenue/export` với `type=dayRange` phủ 365 ngày gần nhất ra file ba dòng gói với dòng tổng 16 lượt và 3.084.000 đ (đơn demo dựng theo ngày chạy seed, nên kỳ ngắn như 7 ngày gần nhất chỉ có vài đơn và các gói còn lại hiện `0` và `0`) |
| Admin: kiểm duyệt | `GET /moderation/listings` có 53 tin, trong đó đúng 1 tin `hidden_by_admin` |
| Admin: kiểm duyệt đánh giá | `GET /moderation/reviews` có 30 đánh giá, trong đó đúng 1 `hidden_by_admin` kèm `hiddenReason`; lọc `landlordId` của Khoa ra 9 dòng (8 hiện công khai, 1 của người viết bị khóa) |
| Chi tiết tin: điểm phòng | 16 đánh giá phòng trên 6 tin. Phòng 18m² của Khoa (tiêu đề `Phòng trọ 18m² mới xây, wifi tốc độ cao`) có **6 dòng nhưng `reviewCount` 4 và `ratingAverage` 4,3** (năm sao 5, 4, 4, 4 là 4,25 làm tròn nửa lên; một dòng bị admin ẩn, một của Sơn đang bị khóa); studio Võ Văn Ngân của Khoa 3 đánh giá (4,7); studio Pasteur của Nhung **đúng 1 đánh giá** (5); phòng gần sân bay của Nhung 3 đánh giá (đúng 3, JSON là `3`); phòng gần Aeon Mall của Bảo 2 đánh giá (4,5); `Phòng tầng 2 đã cho thuê, tạm ẩn tin` (tin đang bị chủ trọ ẩn) còn 1 đánh giá nhưng chi tiết tin 404; mọi tin khác **chưa có đánh giá** (`reviewCount` 0, `ratingAverage` `null`). Có đánh giá chỉ có sao, nhận xét nhiều dòng và đánh giá đã sửa (`updatedAt` khác `createdAt`) |
| Đánh giá phòng: ai viết được | Lan Anh và Việt đã được Phát trả lời ở tin cũ nhất của Phát (`Phòng trọ Quận 7 gần ĐH Tôn Đức Thắng, có máy lạnh`): `GET /listings/:id/review` ra `canReview: true` ở tin đó và `false` ở các tin khác của Phát. Linh được Nhung trả lời ở tin cũ nhất của Nhung nên chỉ đánh giá được tin đó. Tuấn nhắn Bảo chưa được trả lời nên viết bị 403 `LISTING_REVIEW_NOT_ELIGIBLE`. Lưu ý: mỗi người đã đánh giá một chủ trọ ở đánh giá chủ trọ (6.40) cũng có sẵn một cuộc trò chuyện đã được trả lời trên **tin cũ nhất** của chủ trọ đó, nên đánh giá phòng cho đúng tin đó được (nếu chưa viết) mà các tin khác của chủ trọ thì chưa |
| Admin: kiểm duyệt đánh giá phòng | `GET /moderation/listing-reviews` có 16 dòng, trong đó đúng 1 `hidden_by_admin` kèm `hiddenReason` (đánh giá của Quân về phòng 18m² của Khoa); lọc `listingId` của phòng 18m² ra 6 dòng; admin thấy cả đánh giá của tin đang bị chủ trọ ẩn |

#### Cần biết khi dùng

- **Mốc thời gian tính từ lúc chạy** (hạn dùng thử, kỳ gói, ngày đăng tin). Sau vài tuần các kịch bản lệch dần (Tâm hết dùng thử, kỳ gói của Khoa hết); nhờ backend chạy `npm run seed:demo -- --reset` để làm mới. Ghi vào tài khoản demo (thanh toán đơn chờ, đăng tin, khóa) cũng làm kịch bản đổi; `--reset` đưa mọi thứ về ban đầu.
- **Ảnh là hình minh họa phẳng do backend tự vẽ**, không phải ảnh thật. Đường dẫn vẫn là `/api/v1/media/public/<uuid>.png` như ảnh tải lên thật, và vẫn chỉ tải được ảnh của tin đang hiện công khai (ảnh của tin bị ẩn hay hết quyền trả 404, xem 6.28).
- **Email và số điện thoại là giả.** Email dùng tên miền dành riêng `example.com` nên thư "quên mật khẩu" của tài khoản demo không đến ai; muốn thử luồng quên mật khẩu thì đăng ký bằng email thật của bạn.
- Đăng nhập bị giới hạn 10 lần mỗi 15 phút theo email (mục 3): đổi qua lại một tài khoản nhiều lần thì giữ access token thay vì đăng nhập lại.

---

## 3. Định dạng lỗi và bảng mã lỗi

Mọi lỗi (kể cả lỗi hệ thống, route không tồn tại) đều có cùng một dạng:

```json
{
  "status": 409,
  "code": "EMAIL_TAKEN",
  "message": "Địa chỉ email này đã được sử dụng.",
  "requestId": "2d6f6a0e-6c0f-4e0b-8a53-1d1a9a7d1c11"
}
```

Lỗi nhập liệu (`VALIDATION_FAILED`) có thêm `errors`, liệt kê từng trường sai:

```json
{
  "status": 400,
  "code": "VALIDATION_FAILED",
  "message": "Dữ liệu gửi lên không hợp lệ.",
  "errors": [
    { "field": "phone", "code": "isDefined", "message": "Người đăng bài phải có số điện thoại." },
    { "field": "newPassword", "code": "minLength", "message": "Mật khẩu phải có ít nhất 8 ký tự." }
  ],
  "requestId": "..."
}
```

Lưu ý: **một trường có thể xuất hiện nhiều lần** trong `errors` nếu vi phạm nhiều luật cùng lúc (ví dụ thiếu hẳn trường thì báo cả "phải là chuỗi" lẫn "không được để trống"). Khi hiển thị dưới ô nhập, lấy dòng đầu tiên của mỗi `field`. `field` của trường lồng nhau có dạng `a.b`.

### Bảng mã lỗi

| `code` | HTTP | Khi nào | FE nên làm |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | Dữ liệu gửi lên sai (xem `errors`) | Hiện lỗi dưới từng ô theo `errors[].field` |
| `INVALID_ID` | 400 | Id trên đường dẫn không phải UUID | Lỗi lập trình, kiểm lại id |
| `BAD_REQUEST` | 400 | Yêu cầu hỏng khác (ví dụ JSON sai cú pháp; form `multipart` bị cắt hoặc thiếu ranh giới; gửi **hơn 5 tệp** ở đăng tin hoặc tải ảnh) | Hiện `message` |
| `PAYLOAD_TOO_LARGE` | 413 | Body JSON quá 100 KB, hoặc **một** ảnh (ở đăng tin 6.18 hay tải ảnh 6.28) quá dung lượng tối đa của một ảnh | Hiện `message`; với ảnh thì gợi ý chọn ảnh nhỏ hơn. Ở đăng tin thì chưa có tin nào được tạo |
| `TOKEN_MISSING` | 401 | Thiếu access token | Coi như chưa đăng nhập, chuyển trang đăng nhập |
| `TOKEN_INVALID` | 401 | Access token sai, hỏng, hoặc tài khoản đã bị xóa | Xóa token, chuyển trang đăng nhập |
| `TOKEN_EXPIRED` | 401 | Access token hết hạn (sau 15 phút) | Gọi `POST /auth/refresh` rồi thử lại request (mục 4) |
| `INVALID_CREDENTIALS` | 401 | Sai email hoặc sai mật khẩu (cố ý không phân biệt) | Hiện `message` |
| `REFRESH_TOKEN_MISSING` | 401 | Gọi refresh mà không có cookie | Chuyển trang đăng nhập |
| `SESSION_REVOKED` | 401 | Phiên đã bị hủy (đăng xuất, đổi hoặc đặt lại mật khẩu, bị khóa, bị thu hồi, hoặc phát hiện dùng lại token) | Chuyển trang đăng nhập |
| `SESSION_EXPIRED` | 401 | Phiên hết hạn (30 ngày sau lần đăng nhập) | Chuyển trang đăng nhập |
| `UNAUTHORIZED` | 401 | Lỗi 401 chung do thư viện sinh, không thuộc các mã token ở trên (hiếm gặp) | Coi như chưa đăng nhập, chuyển trang đăng nhập |
| `ACCOUNT_LOCKED` | 403 | Tài khoản bị admin khóa (ở hai API gửi của chat, 6.39, ba API ghi của đánh giá chủ trọ (6.40) và của đánh giá phòng (6.41), `POST /listings/:id/reports` và hai API đóng báo cáo của admin (6.44), là chính người gọi vừa bị khóa dù token còn hạn) | Hiện `message`, không cho dùng tiếp |
| `ORIGIN_NOT_ALLOWED` | 403 | `Origin` của request không nằm trong danh sách cho phép (chỉ ở refresh và logout) | Báo backend thêm origin của FE |
| `PERMISSION_DENIED` | 403 | Đã đăng nhập nhưng không có quyền làm việc này | Hiện thông báo không đủ quyền |
| `NOT_RESOURCE_OWNER` | 403 | Thao tác trên dữ liệu của người khác (nhà trọ, tin, đơn của người khác) | Hiện `message`, quay về danh sách của mình |
| `FORBIDDEN` | 403 | Bị từ chối khác | Hiện `message` |
| `NOT_FOUND` | 404 | Route hoặc nội dung không tồn tại (kể cả phường hoặc tiện ích không có ở API danh mục của admin, 6.30) | Hiện `message` |
| `EMAIL_TAKEN` | 409 | Email đã có tài khoản (kể cả tài khoản đã xóa) | Báo lỗi ở ô email |
| `PHONE_TAKEN` | 409 | Số điện thoại đã thuộc một tài khoản người đăng bài khác | Báo lỗi ở ô số điện thoại |
| `RESET_TOKEN_INVALID` | 400 | Liên kết đặt lại mật khẩu sai, hết hạn, đã dùng, hoặc đã bị thay bằng liên kết mới hơn | Báo liên kết không dùng được, mời xin liên kết mới |
| `CURRENT_PASSWORD_WRONG` | 400 | Đổi mật khẩu nhưng mật khẩu hiện tại sai | Báo lỗi ở ô mật khẩu hiện tại. **Không** coi là hết phiên |
| `PERMISSION_UNKNOWN` | 400 | Admin gửi khóa quyền không có trong danh mục | Lỗi lập trình, lấy danh mục từ `GET /permissions` |
| `PERMISSION_ADMIN_ONLY` | 400 | Admin cấp quyền chỉ dành cho admin (hoặc khóa `*:manage`) cho landlord hoặc tenant | Không cho chọn các quyền đó |
| `SYSTEM_TYPE_PROTECTED` | 409 | Sửa quyền của loại `admin` | Không cho sửa loại admin |
| `ACCOUNT_TYPE_NOT_FOUND` | 404 | Khóa loại tài khoản không có | Lỗi lập trình |
| `USER_NOT_FOUND` | 404 | Không có người dùng với id này | Hiện `message` |
| `WARD_UNKNOWN` | 400 | Mã phường hoặc xã (`wardCode`) không có trong `GET /wards`. `errors` có một dòng `field: "wardCode"` | Lỗi lập trình hoặc danh mục đã đổi: tải lại `GET /wards` rồi cho chọn lại |
| `AMENITY_UNKNOWN` | 400 | Có khóa tiện ích (`amenityKeys`) không có trong `GET /amenities`. `errors` có một dòng `field: "amenityKeys"` nêu các khóa lạ | Tải lại `GET /amenities` rồi cho chọn lại |
| `COORDINATE_OUT_OF_AREA` | 400 | Tạo hoặc sửa nhà trọ với cặp `latitude`, `longitude` nằm ngoài cả hai khung bao quanh Thành phố Hồ Chí Minh (từ 2026-11-05, mục 6.17). `errors` có hai dòng, `field` là `latitude` và `longitude`, cùng `code` | Đánh dấu cả hai ô tọa độ và hiện `message`; cho chủ trọ ghim lại trên bản đồ hoặc xóa tọa độ (không bắt buộc) |
| `COORDINATE_FAR_FROM_WARD` | 400 | Tạo hoặc sửa nhà trọ với cặp `latitude`, `longitude` nằm trong khung thành phố nhưng cách xa phường hoặc xã đã chọn: ngoài hộp của phường nới thêm khoảng 500 m mỗi phía (từ 2026-11-05, mục 6.17). Cũng gặp khi **chỉ đổi phường** mà tọa độ đang lưu của nhà trọ không hợp phường mới (câu lỗi khi đó nói rõ là "tọa độ đang lưu"). `errors` có hai dòng, `field` là `latitude` và `longitude`, cùng `code`, câu lỗi nêu tên phường | Đánh dấu cả hai ô tọa độ và hiện `message`; mời chủ trọ ghim lại trong hoặc sát ranh giới phường (zoom bản đồ về `bounds` của phường, mục 6.15), hoặc gửi `latitude` và `longitude` đều `null` để xóa |
| `CATALOG_CODE_TAKEN` | 409 | Admin tạo phường (mã) hoặc tiện ích (khóa) trùng với mục đã có (mục 6.30) | Báo lỗi ở ô mã hoặc khóa |
| `CATALOG_IN_USE` | 409 | Admin xóa phường hoặc tiện ích còn nhà trọ đang dùng, kể cả nhà trọ đã xóa mềm (mục 6.30) | Báo "đang có nhà trọ dùng, không xóa được", gợi ý đổi tên |
| `PROPERTY_NOT_FOUND` | 404 | Nhà trọ không có, hoặc đã xóa mềm | Quay về danh sách nhà trọ |
| `PROPERTY_HAS_LISTINGS` | 409 | Xóa nhà trọ còn tin chưa xóa | Báo "xóa các tin của nhà trọ này trước" |
| `LISTING_NOT_FOUND` | 404 | Tin không có hoặc đã xóa; ở route công khai còn gồm tin không hiển thị công khai vì bất kỳ lý do nào (đang ẩn, chủ trọ bị khóa...), kể cả với chính chủ, và đường dẫn không lấy được mã tin; ở API kiểm duyệt của admin (6.29) là tin không có hoặc đã xóa mềm; ở `POST /listings/:id/favorite` (6.33) là tin không hiện công khai vì bất kỳ lý do nào (bỏ lưu thì không bao giờ trả mã này); ở `POST /listings/:id/conversations` (6.39) cũng là tin không hiện công khai vì bất kỳ lý do nào; ở năm API đánh giá phòng (6.41) là tin không hiện công khai (kể cả `DELETE` của chính người viết); ở `POST /listings/:id/reports` (6.44) là tin không hiện công khai vì bất kỳ lý do nào | Hiện "tin không còn", quay về danh sách |
| `LISTING_STATE_INVALID` | 409 | Chuyển trạng thái tin không hợp lệ (ẩn tin không đang hiện, hiện tin đã hiện, ẩn tin đang bị admin ẩn); ở API kiểm duyệt của admin (6.29) là ẩn tin đã bị admin ẩn hoặc gỡ ẩn tin không bị admin ẩn | Tải lại tin (`GET /me/listings/:id`) rồi cập nhật nút |
| `LISTING_HIDDEN_BY_ADMIN` | 403 | Chủ trọ cố hiện lại tin đang bị admin ẩn | Hiện nhãn "bị quản trị viên ẩn" kèm `moderationReason`, ẩn nút "Hiện" |
| `LISTING_IMAGE_LIMIT` | 409 | Tải ảnh lên tin đã đủ 5 ảnh | Tắt nút tải khi `images` đã đủ 5 ảnh; báo "hãy xóa bớt một ảnh trước" |
| `LISTING_IMAGE_REQUIRED` | 409 | Xóa ảnh cuối cùng của tin (tin chỉ còn một ảnh; từ 2026-11-02, mục 6.28) | Ẩn hoặc tắt nút "Xóa" khi `images` chỉ còn 1 ảnh; nếu vẫn gặp thì hiện `message`: "hãy tải ảnh mới lên trước rồi mới xóa ảnh này" |
| `IMAGE_INVALID` | 400 | Ảnh không hợp lệ. **Đăng tin (6.18, từ 2026-11-02)**: thiếu ảnh (`errors` có một dòng `field: "images"`, `code: "imagesRequired"`), hoặc có tệp sai loại (không phải JPEG, PNG, WebP; kiểm bằng nội dung tệp, không theo đuôi tên: `code: "notImage"`) hay sai tên trường (phải đúng `images`: `code: "wrongField"`). `errors` liệt kê **mọi** ảnh sai, mỗi dòng `field: "images.N"` với N là thứ tự tệp trong form, **đếm từ 0**. Yêu cầu JSON (không có tệp) cũng nhận mã này. **Tải ảnh lẻ (6.28)**: thiếu tệp, sai tên trường (phải là `file`), gửi nhiều hơn một tệp hoặc sai loại (không có `errors`) | Hiện `message`; ở đăng tin dùng `errors[].field` (`images.N`) để đánh dấu đúng ảnh sai, nhắc chọn ảnh JPEG, PNG hoặc WebP |
| `MEMBERSHIP_REQUIRED` | 403 | Đăng tin hoặc hiện lại tin khi **kỳ dùng thử đã hết và không có gói đang chạy** (cả tài khoản admin, vì admin không có kỳ dùng thử). Chỉ hai API đăng và hiện tin trả mã này. Mua gói xong là hết mã này | Hiện `message` kèm nút "Mua gói" dẫn tới trang bảng giá (mục 7). Vẫn cho ẩn, sửa, xóa tin và quản lý nhà trọ |
| `LISTING_QUOTA_REACHED` | 403 | Đăng tin hoặc hiện lại tin khi **còn hạn mức (gói đang chạy hoặc kỳ dùng thử) nhưng số tin đang hiện đã bằng hoặc vượt hạn mức đó** | Hiện `message`, gợi ý "ẩn hoặc xóa bớt một tin" (hoặc mua gói lớn hơn). FE biết hạn mức trước qua `GET /me/membership` (6.25) |
| `PLAN_NOT_FOUND` | 404 | Admin sửa hoặc xóa gói không có, hoặc chủ trọ đặt đơn với gói không có | Hiện `message`, tải lại danh sách gói |
| `PLAN_NAME_TAKEN` | 409 | Admin tạo gói hoặc đổi tên gói trùng tên gói khác. `errors` có một dòng `field: "name"` | Báo lỗi ở ô tên |
| `PLAN_IN_USE` | 409 | Admin xóa gói đã có đơn đặt (đơn ở bất kỳ trạng thái nào) | Hiện `message`, gợi ý tắt gói thay vì xóa |
| `PLAN_INACTIVE` | 409 | Đặt đơn bằng gói đã ngừng bán, hoặc thanh toán đơn mà gói đã bị tắt sau khi đặt (đơn vẫn `pending`) | Cho chọn gói khác rồi tạo đơn mới |
| `ORDER_NOT_FOUND` | 404 | Đơn không có (xem, thanh toán, hủy) | Quay về lịch sử đơn |
| `ORDER_STATE_INVALID` | 409 | Thanh toán đơn đã hủy, hoặc hủy đơn đã trả | Tải lại đơn rồi cập nhật nút |
| `LANDLORD_NOT_FOUND` | 404 | Mở hồ sơ công khai (6.31), danh sách tin của chủ trọ (6.36), theo dõi hoặc bỏ theo dõi (6.32), mọi API đánh giá dưới `/landlords/:id` (6.40) một id không phải chủ trọ đang hoạt động: không có, là tài khoản người tìm trọ hoặc admin, chủ trọ đang bị khóa hoặc đã xóa | Hiện "không tìm thấy chủ trọ", quay về trang trước. Chủ trọ được mở khóa thì hồ sơ trở lại |
| `CANNOT_FOLLOW_SELF` | 409 | Theo dõi chính tài khoản của mình (6.32; chỉ gặp khi tài khoản có quyền `follow:create`, ví dụ người tìm trọ gõ id của mình hoặc chủ trọ được admin cấp quyền) | Hiện `message`. Ẩn nút theo dõi trên hồ sơ của chính mình |
| `CONVERSATION_NOT_FOUND` | 404 | Chat (6.39): không có cuộc trò chuyện với id này, **hoặc người gọi không phải một trong hai bên của nó** (hai trường hợp không phân biệt được, kể cả với người khác đang có cuộc trò chuyện riêng) | Hiện "không tìm thấy cuộc trò chuyện", quay về hộp thư |
| `CANNOT_CHAT_WITH_SELF` | 409 | Mở cuộc trò chuyện với tin của chính mình (6.39; chỉ gặp khi admin đã cấp `conversation:create` cho chủ trọ) | Ẩn nút nhắn trên tin của chính mình |
| `CHAT_PEER_UNAVAILABLE` | 409 | Gửi tin cho người bên kia đang bị khóa hoặc đã xóa (6.39). Không ghi gì; đọc lịch sử vẫn được. Mở khóa thì gửi lại được | Vô hiệu ô nhập và hiện `message` ("Người kia hiện không nhận được tin nhắn."), vẫn cho đọc |
| `REVIEW_NOT_FOUND` | 404 | Đánh giá (6.40): sửa hoặc xóa khi người gọi chưa có đánh giá về chủ trọ đó; hoặc admin ẩn, gỡ ẩn một id không có (kể cả khi người viết vừa xóa nó) | Hiện "không tìm thấy đánh giá", tải lại trạng thái bằng `GET /landlords/:id/review` |
| `REVIEW_NOT_ELIGIBLE` | 403 | Viết đánh giá khi chủ trọ chưa trả lời người gọi trong chat: chưa nhắn, hoặc nhắn rồi mà chưa được trả lời, hoặc chỉ nhắn với chủ trọ khác (6.40) | Hiện `message` ("Bạn chỉ đánh giá được chủ trọ đã trả lời tin nhắn của bạn.") và mời nhắn tin trước. Ẩn nút viết khi `canReview` là `false` |
| `REVIEW_ALREADY_EXISTS` | 409 | Viết đánh giá khi đã có đánh giá về chủ trọ này, kể cả đang bị ẩn (6.40) | Chuyển sang sửa đánh giá hiện có (`PATCH`) |
| `CANNOT_REVIEW_SELF` | 409 | Đánh giá chính tài khoản của mình (6.40; chỉ gặp khi admin cấp `review:create` cho chủ trọ), hoặc chủ trọ của tin đánh giá phòng của mình (6.41) | Ẩn nút viết đánh giá trên hồ sơ của chính mình |
| `REVIEW_HIDDEN` | 409 | Sửa đánh giá đang bị admin ẩn (6.40): chỉ xóa được | Hiện nhãn "bị quản trị viên ẩn" kèm `hiddenReason`, ẩn nút sửa, giữ nút xóa |
| `REVIEW_STATE_INVALID` | 409 | Admin ẩn đánh giá đã ẩn, hoặc gỡ ẩn đánh giá đang hiện (6.40) | Tải lại dòng rồi cập nhật nút |
| `LISTING_REVIEW_NOT_FOUND` | 404 | Đánh giá phòng (6.41): sửa hoặc xóa khi người gọi chưa có đánh giá về tin đó | Hiện "không tìm thấy đánh giá", tải lại trạng thái bằng `GET /listings/:id/review` |
| `LISTING_REVIEW_NOT_ELIGIBLE` | 403 | Viết đánh giá phòng khi chủ trọ chưa trả lời người gọi về CHÍNH tin này: chưa nhắn về tin này, hoặc nhắn rồi mà chưa được trả lời, hoặc chỉ nhắn về tin khác (kể cả tin khác của cùng chủ trọ) (6.41) | Hiện `message` và mời nhắn tin về tin này trước. Ẩn nút viết khi `canReview` là `false` |
| `LISTING_REVIEW_ALREADY_EXISTS` | 409 | Viết đánh giá phòng khi đã có đánh giá về tin này, kể cả đang bị ẩn (6.41) | Chuyển sang sửa đánh giá hiện có (`PATCH`) |
| `LISTING_REVIEW_HIDDEN` | 409 | Sửa đánh giá phòng đang bị admin ẩn (6.41): chỉ xóa được | Hiện nhãn "bị quản trị viên ẩn" kèm `hiddenReason`, ẩn nút sửa, giữ nút xóa |
| `LISTING_REVIEW_STATE_INVALID` | 409 | Admin ẩn đánh giá phòng đã ẩn, hoặc gỡ ẩn đánh giá phòng đang hiện (6.41; API của admin) | Tải lại dòng rồi cập nhật nút |
| `LISTING_REPORT_NOT_FOUND` | 404 | Báo cáo tin (6.44): admin mở hoặc đóng một báo cáo có id không có (cả `GET /moderation/listing-reports/:id`, `resolve` và `dismiss`) | Hiện "không tìm thấy báo cáo", tải lại danh sách |
| `LISTING_REPORT_ALREADY_OPEN` | 409 | Báo cáo tin (6.44): người gọi đã có một báo cáo còn `open` cho tin này. Đóng rồi thì báo lại được | Đổi nút thành "đã báo cáo, đang chờ xử lý". Không cần tải lại gì |
| `LISTING_REPORT_STATE_INVALID` | 409 | Báo cáo tin (6.44): admin đóng một báo cáo đã được đóng (resolve hay dismiss rồi), kể cả khi hai admin đóng cùng lúc | Tải lại dòng rồi cập nhật nút |
| `CANNOT_REPORT_OWN_LISTING` | 409 | Báo cáo tin (6.44): chủ trọ báo cáo tin của chính mình | Ẩn nút "Báo cáo tin" ở tin của chính mình |
| `NOTIFICATION_NOT_FOUND` | 404 | Thông báo (6.46): đánh dấu đã đọc một id không có, **hoặc là id của thông báo người khác** (hai trường hợp cùng 404, không lộ sự tồn tại) | Bỏ dòng đó khỏi danh sách và tải lại |
| `NOTIFICATION_TYPE_NOT_APPLICABLE` | 400 | Thông báo (6.46): `PATCH /me/notification-preferences` gửi một `type` hợp lệ nhưng không áp dụng cho loại tài khoản của người gọi (chủ trọ gửi `order_paid`, admin gửi `new_follower`). Không phần tử nào đổi | Chỉ dựng công tắc cho các `type` mà `GET /me/notification-preferences` trả về |
| `CANNOT_LOCK_SELF` | 409 | Admin tự khóa chính mình | Hiện `message` |
| `ACCOUNT_ALREADY_LOCKED` | 409 | Khóa tài khoản đang bị khóa | Làm mới trạng thái trên giao diện |
| `ACCOUNT_NOT_LOCKED` | 409 | Mở khóa tài khoản không bị khóa | Làm mới trạng thái trên giao diện |
| `DB_UNAVAILABLE` | 503 | Một thao tác **ghi** bị tranh chấp với thao tác khác ở database và vẫn thất bại sau 3 lần backend tự thử lại (mất vài trăm mili giây). Hiếm; gặp khi nhiều yêu cầu ghi dồn vào cùng một dữ liệu | Hiện `message`, cho người dùng bấm lại. Thao tác chưa được lưu |
| `INTERNAL_ERROR` | 500 | Lỗi hệ thống | Hiện `message`, gửi `requestId` cho backend |
| `HTTP_ERROR` | khác | Lỗi HTTP khác chưa có mã riêng | Hiện `message` |
| `RATE_LIMITED` | 429 | Gọi một API có giới hạn (đăng nhập, mật khẩu, các API ghi dữ liệu, vài API đọc công khai) quá nhiều lần trong thời gian ngắn. Kèm header `Retry-After` (số giây phải đợi). `message` là câu cố định "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.", **không có số giây** | Hiện `message`, chặn nút gửi đến hết thời gian, **không** tự thử lại. Đọc `Retry-After` được hay không phụ thuộc origin: xem phần "Lỗi 429" ngay dưới |

### Lỗi 429 `RATE_LIMITED`: gọi quá nhanh

Chỉ **sáu API đăng nhập và mật khẩu, các API ghi nhà trọ, tin, tải ảnh, đơn, theo dõi chủ trọ, lưu tin, sửa hồ sơ, hai API ghi của chat, ba API ghi đánh giá, một API gửi báo cáo tin, sáu API thông báo (ba đọc, ba ghi), và mười một API đọc (hai của tin, một của bảng giá, hai của hồ sơ chủ trọ gồm hồ sơ và danh sách tin, một của tin đã lưu, ba của chat, hai của đánh giá)** có giới hạn (các API đọc khác thì chưa). Body lỗi cùng dạng như mọi lỗi khác (có `requestId`), kèm header **`Retry-After`**: số giây còn phải đợi (số nguyên, ít nhất 1). Mỗi API đếm riêng, nên bị chặn đăng nhập không làm hỏng việc đọc `GET /auth/me` hay đăng xuất.

| API | Giới hạn theo IP | Giới hạn theo email (hoặc người dùng) | Bị chặn trong |
|---|---|---|---|
| `POST /auth/register` | 10 lần mỗi giờ | không | 1 giờ |
| `POST /auth/login` | 30 lần mỗi 15 phút | 10 lần mỗi 15 phút (theo email trong body) | 15 phút |
| `POST /auth/refresh` | 60 lần mỗi phút | không | 1 phút |
| `POST /auth/forgot-password` | 10 lần mỗi giờ | 3 lần mỗi giờ (theo email trong body) | 1 giờ |
| `POST /auth/reset-password` | 20 lần mỗi giờ | không | 1 giờ |
| `POST /auth/change-password` | không | 10 lần mỗi 15 phút (theo người dùng đang đăng nhập) | 15 phút |
| `POST /properties`, `PATCH /properties/:id`, `DELETE /properties/:id` | không | 30 lần mỗi giờ **cho mỗi API** (ba API đếm riêng, theo người dùng đang đăng nhập) | 1 giờ |
| `POST /properties/:propertyId/listings`, `PATCH /listings/:id`, `DELETE /listings/:id`, `POST /listings/:id/hide`, `POST /listings/:id/show` | không | 60 lần mỗi giờ **cho mỗi API** (năm API đếm riêng, theo người dùng đang đăng nhập) | 1 giờ |
| `POST /listings/:id/images` | không | 60 lần mỗi giờ (theo người dùng đang đăng nhập; chỉ API tải lên. Xóa ảnh và xem ảnh `/media` không bị giới hạn) | 1 giờ |
| `POST /orders`, `POST /orders/:id/pay`, `POST /orders/:id/cancel` | không | 30 lần mỗi giờ **cho mỗi API** (ba API đếm riêng, theo người dùng đang đăng nhập) | 1 giờ |
| `POST /landlords/:id/follow`, `DELETE /landlords/:id/follow` | không | 60 lần mỗi giờ **cho mỗi API** (hai API đếm riêng, theo người dùng đang đăng nhập) | 1 giờ |
| `POST /listings/:id/favorite`, `DELETE /listings/:id/favorite` | không | 120 lần mỗi giờ **cho mỗi API** (hai API đếm riêng, theo người dùng đang đăng nhập) | 1 giờ |
| `PATCH /me/profile` | không | 30 lần mỗi giờ (theo người dùng đang đăng nhập). `GET /me/profile` không bị giới hạn | 1 giờ |
| `POST /listings/:id/conversations` (mở cuộc trò chuyện) | không | 20 lần mỗi giờ (theo người dùng đang đăng nhập) | 1 giờ |
| `POST /conversations/:id/messages` (gửi tin) | không | 30 lần mỗi phút (theo người dùng đang đăng nhập) | 1 phút |
| `GET /me/conversations`, `GET /conversations/:id`, `GET /conversations/:id/messages`, `GET /me/conversations/unread-count`, `POST /conversations/:id/read` | không | 120 lần mỗi phút **cho mỗi API** (năm API đếm riêng, theo người dùng đang đăng nhập) | 1 phút |
| `POST /landlords/:id/review`, `PATCH /landlords/:id/review`, `DELETE /landlords/:id/review` (viết, sửa, xóa đánh giá) | không | 20 lần mỗi giờ **cho mỗi API** (ba API đếm riêng, theo người dùng đang đăng nhập) | 1 giờ |
| `POST /listings/:id/reports` (báo cáo tin) | không | 10 lần mỗi giờ (theo người dùng đang đăng nhập). **Mọi lần gọi đều tính**, kể cả lần bị 400 hay 409; lần thứ 11 trong giờ là 429 | 1 giờ |
| `GET /listings` (công khai) | 300 lần mỗi phút | không | 1 phút |
| `GET /plans` (công khai) | 300 lần mỗi phút | không | 1 phút |
| `GET /landlords/:id` (công khai, hồ sơ chủ trọ) | 300 lần mỗi phút | không | 1 phút |
| `GET /landlords/:id/listings` (công khai, tin đang hiện của chủ trọ) | 300 lần mỗi phút (bộ đếm riêng của API này, không chung với hồ sơ) | không | 1 phút |
| `GET /landlords/:id/reviews` (công khai, danh sách đánh giá) và `GET /landlords/:id/review` (đánh giá của tôi, cần đăng nhập) | 300 lần mỗi phút **cho mỗi API** (hai API đếm riêng, theo IP) | không | 1 phút |
| `GET /me/favorites` (tin đã lưu, cần đăng nhập) | 300 lần mỗi phút | không | 1 phút |
| `GET /me/reports` (báo cáo của tôi, cần đăng nhập) | 300 lần mỗi phút (API này đếm riêng) | không | 1 phút |
| `GET /me/notifications`, `GET /me/notifications/unread-count`, `GET /me/notification-preferences` (đọc thông báo) | không | 120 lần mỗi phút **cho mỗi API** (ba API đếm riêng, theo người dùng đang đăng nhập). Hỏi số chưa đọc mỗi 30 giây chỉ tốn 2 lần mỗi phút | 1 phút |
| `PATCH /me/notifications/:id/read`, `POST /me/notifications/read-all`, `PATCH /me/notification-preferences` (ghi thông báo) | không | 60 lần mỗi phút **cho mỗi API** (ba API đếm riêng, theo người dùng đang đăng nhập) | 1 phút |
| `GET /listings/:slugCode` (công khai) | 300 lần mỗi phút | 60 lần mỗi phút, **chỉ khi request có access token hợp lệ** (khách không bị bộ đếm này, chỉ chịu giới hạn theo IP) | 1 phút |

API của admin (kiểm duyệt tin, đánh giá và báo cáo tin, danh mục phường và tiện ích, tham số hệ thống, quản lý gói, quyền và khóa tài khoản) **không có giới hạn tần suất thêm**.

Cách đếm: vượt số lần trong cột thì **lần vượt đó bị từ chối và bị chặn đúng khoảng thời gian ở cột "Bị chặn trong"** kể từ lần vượt; `Retry-After` cho biết còn bao lâu. Email được so không phân biệt hoa thường và bỏ khoảng trắng đầu cuối (`An@Example.com` và ` an@example.com ` là một). Gửi email sai dạng hoặc không có email thì tính vào bộ đếm email theo IP, nên không né được giới hạn bằng cách bỏ trống.

FE nên:
- **Đọc `Retry-After` nếu đọc được**, hiện "Thử lại sau N giây" (đổi sang phút nếu lớn) và khóa nút gửi đến hết thời gian.
- **Cẩn thận: trình duyệt thường không cho JS đọc `Retry-After`.** Backend hiện chưa khai báo `Access-Control-Expose-Headers`, nên khi FE khác origin với API (ví dụ FE `:5173`, API `:3000`) thì `response.headers.get('Retry-After')` là `null` dù header có thật (xem Network trong DevTools sẽ thấy). Khi đó FE dùng **cột "Bị chặn trong" của bảng trên** làm thời gian khóa nút (ví dụ đăng nhập sai quá số lần thì khóa 15 phút) và hiện `message` của lỗi. FE chạy cùng origin với API (proxy `/api` của Next.js, mục 4.1) thì đọc được bình thường. Cách sửa gọn ở backend là khai báo `exposedHeaders: ['Retry-After', 'X-Request-Id']` trong cấu hình CORS; tới lúc đó mục này sẽ được cập nhật.
- **Không tự động thử lại** khi gặp 429: thử lại chỉ kéo dài thời gian bị chặn.
- Với `refresh`: gọi khi gặp 401 `TOKEN_EXPIRED`, **hoặc** chủ động ngay trước khi gọi một trong sáu API đọc đăng nhập tùy chọn mà token sắp hết hạn (mục 2 và 4.1, vì các API đó không bao giờ trả 401). Nếu nhiều request cùng cần token mới thì gom về **một** lần refresh rồi thử lại tất cả. Đừng refresh theo bộ đếm giờ cố định hay mỗi lần chuyển trang. Giới hạn là 60 lần mỗi phút theo IP, nhiều người dùng chung một IP (ký túc xá) cộng dồn vào đó.
- Bộ đếm nằm **trong bộ nhớ** của backend: khởi động lại backend là về 0. Khi thử tay mà bị chặn, nhờ restart backend thay vì đợi.
- Khi chạy thử trên máy cá nhân (không qua proxy), mọi client cùng một IP nên giới hạn theo IP dùng chung cho cả máy.

---

## 4. Đăng nhập, token và phiên

Có hai loại chìa khóa:

| | Access token | Refresh token |
|---|---|---|
| Dùng để | Gọi mọi API cần đăng nhập | Lấy access token mới |
| Sống | 15 phút (`expiresIn` = 900 giây) | 30 ngày kể từ lúc đăng nhập |
| FE giữ ở đâu | **Trong bộ nhớ** (biến JS, state). Đừng lưu `localStorage` | Không đụng tới. Nằm trong cookie `rt` loại `HttpOnly`, JavaScript không đọc được |
| Gửi bằng | Header `Authorization: Bearer ...` | Trình duyệt tự gửi cookie khi gọi `/auth/refresh` và `/auth/logout` |

Cookie `rt`: `HttpOnly`, `SameSite=Strict`, `Path=/api/v1/auth` (chỉ gửi cho các API dưới `/api/v1/auth`), sống 30 ngày. Cookie được **xoay vòng**: mỗi lần refresh, backend cấp cookie mới và cookie cũ chết.

Các con số ở bảng trên là **mặc định**; backend đổi được bằng biến môi trường (`ACCESS_TTL_SECONDS` từ 60 đến 3600, `REFRESH_TTL_DAYS` từ 1 đến 90, `REFRESH_GRACE_SECONDS` từ 0 đến 60, `MAX_SESSIONS_PER_USER` từ 1 đến 50, `REFRESH_COOKIE_NAME`). **FE đọc `expiresIn` trong phản hồi để biết token sống bao lâu, đừng cứng 900.** Cookie có thêm `Secure` khi backend chạy với `COOKIE_SECURE=true` (bắt buộc khi chạy HTTPS thật; trình duyệt không lưu cookie `Secure` qua HTTP).

**`SameSite=Strict` đòi FE và API cùng một "site".** Trình duyệt chỉ gửi cookie `rt` khi trang đang mở cùng site với API (cùng domain đăng ký, ví dụ `app.example.com` gọi `api.example.com`; `localhost` khác cổng cũng là cùng site). FE ở một domain còn API ở domain khác hẳn (ví dụ FE `*.vercel.app`, API `*.railway.app`) thì cookie không đi kèm và người dùng mất phiên mỗi lần tải lại trang. Khi triển khai, cho FE và API chung domain gốc, hoặc đặt API sau cùng origin với FE (mục 4.1).

### FE làm gì

1. **Sau đăng ký hoặc đăng nhập**: lưu `accessToken` vào bộ nhớ, rồi gọi `GET /auth/me` để biết người dùng là ai, loại tài khoản gì và có quyền gì. Đừng tự giải mã JWT.
2. **Khi tải lại trang** (bộ nhớ mất token): gọi `POST /auth/refresh` ngay lúc khởi động app. Thành công thì có access token mới (rồi gọi `/auth/me`); lỗi 401 thì coi như chưa đăng nhập.
3. **Khi một request trả 401 `TOKEN_EXPIRED`**: gọi `POST /auth/refresh` **đúng một lần**, lấy `accessToken` mới rồi gửi lại request vừa lỗi. Nếu refresh cũng lỗi (`SESSION_REVOKED`, `SESSION_EXPIRED`, `REFRESH_TOKEN_MISSING`) thì xóa trạng thái đăng nhập và chuyển trang đăng nhập. **Ngoại lệ:** sáu API đọc đăng nhập tùy chọn (mục 2) không bao giờ trả 401, token hết hạn chỉ làm chúng trả bản khách; với chúng, FE phải refresh **trước khi gọi** nếu token sắp hết hạn (lưu `expiresAt = thời điểm nhận + expiresIn`, refresh khi còn dưới khoảng 30 giây). Chi tiết ở mục 4.1.
4. **Nhiều request cùng hết hạn một lúc**: chỉ phát **một** lời gọi refresh, các request còn lại đợi kết quả đó. (Hai tab cùng refresh trong vòng 10 giây vẫn an toàn nhờ khoảng ân hạn, nhưng dùng lại cookie cũ sau 10 giây sẽ bị coi là bị đánh cắp và **hủy cả phiên**.)
5. **Đăng xuất**: gọi `POST /auth/logout`, xóa token trong bộ nhớ.

```
đăng nhập ──> lưu accessToken (bộ nhớ) ──> GET /auth/me
   │
gọi API ──401 TOKEN_EXPIRED──> POST /auth/refresh ──200──> thử lại request
                                    │
                                    └─401──> về trang đăng nhập
```

Mỗi tài khoản giữ tối đa 10 phiên (10 thiết bị). Đăng nhập thêm thì phiên cũ nhất bị hủy và thiết bị đó nhận `SESSION_REVOKED` ở lần refresh tới.

**Những chuyện cần nhớ về vòng đời phiên** (đã đối chiếu code):
- Access token là JWT không trạng thái: backend **không** tra database mỗi request (trừ các route "đọc lại admin", cột "Đọc lại DB" ở Phụ lục A). Nên sau khi đăng xuất, bị khóa hay bị thu hồi phiên, access token còn hạn vẫn dùng được cho các API thường tối đa `expiresIn` giây; phiên chỉ thật sự mất ở lần refresh kế tiếp (`SESSION_REVOKED` hoặc `ACCOUNT_LOCKED`). Đăng xuất ở tab này thì tab kia mất phiên ở lần refresh sau, không ngay lập tức.
- Refresh trả `ACCOUNT_LOCKED` (và hủy mọi phiên của tài khoản) khi tài khoản bị khóa; trả `SESSION_REVOKED` khi tài khoản đã bị xóa. Quyền trong token mới luôn đọc lại từ database.
- Trong khoảng ân hạn (mặc định 10 giây) sau một lần xoay, gọi refresh bằng cookie cũ vẫn nhận access token mới nhưng **không** nhận cookie mới (cookie đã được lần gọi đầu đổi rồi). Ngoài khoảng ân hạn, dùng lại cookie cũ bị coi là bị đánh cắp và hủy cả phiên (`SESSION_REVOKED`).
- Đổi mật khẩu hủy mọi phiên **khác**, giữ phiên đang dùng; đặt lại mật khẩu, khóa tài khoản và `revoke-sessions` hủy **tất cả**.

### 4.1 Dùng với Next.js (SSR, SEO) khi access token chỉ nằm trong bộ nhớ

**Vấn đề.** Trang công khai (danh sách tin, chi tiết tin, hồ sơ chủ trọ) cần server render đầy đủ để công cụ tìm kiếm đọc được. Nhưng số điện thoại chủ trọ, nút tim và nút theo dõi phụ thuộc người đang xem, mà access token chỉ nằm trong bộ nhớ trình duyệt (không `localStorage`, không cookie đọc được bằng JS). Backend đã được thiết kế để hai yêu cầu này không mâu thuẫn. Đây là **hướng dẫn cách dùng**, không phải điều backend ép buộc.

**Backend bảo đảm gì (đã đối chiếu code):**
- Sáu route đọc đăng nhập tùy chọn (mục 2) gọi **không có** `Authorization` thì luôn trả đúng bản dành cho khách: `phone`, `isFavorite`, `isFollowing`, `isMine` là `null`, vẫn 200. Bản này **giống nhau cho mọi khách**, nên server FE render và cache được.
- Số điện thoại **không nằm trong bản dành cho khách**, nên không lọt vào HTML, không vào bộ nhớ đệm, không vào kết quả công cụ tìm kiếm.
- Cookie `rt` là `HttpOnly`, `SameSite=Strict`, `Path=/api/v1/auth` và do API đặt, nên **server FE không bao giờ nhận được nó**. Server FE vì thế không thể và không cần biết ai đang xem. Đừng cố chuyển cookie này sang server FE.

**Mô hình hai lớp (khuyến nghị):**

| Lớp | Chạy ở đâu | Làm gì |
|---|---|---|
| 1. Bản khách | Server FE (SSR hoặc ISR) | Gọi API **không gắn `Authorization`**. Render đủ nội dung cho SEO: tiêu đề, giá, địa chỉ, ảnh, metadata, dữ liệu có cấu trúc. Chỗ số điện thoại là nút giữ chỗ ("Hiện số điện thoại"), tim và nút theo dõi là khung chờ |
| 2. Phần theo người xem | Trình duyệt, sau khi trang mở | Lấy access token (bước 2 dưới đây). Có phiên thì gọi lại **cùng API đó kèm `Bearer`** rồi đè các trường theo người xem lên bản khách: `landlord.phone` và `isFavorite` ở chi tiết; `isFavorite` theo `id` tin ở danh sách và danh sách tin của chủ trọ; `isFollowing` ở hồ sơ chủ trọ |

**Các bước và lưu ý:**

1. **Server FE không gắn token và đặt thời gian cache tường minh.** Backend trả `Cache-Control: private, no-store` cho sáu route này, đúng với người dùng thật. Cache dữ liệu của Next.js thì điều khiển bằng tùy chọn của `fetch` (`next.revalidate`), nên hãy đặt rõ (ví dụ 60 giây) cho bản khách; kiểm lại cách hoạt động theo phiên bản Next đang dùng. **Tuyệt đối không** gắn token của một người dùng vào request server có cache dùng chung: số điện thoại sẽ nằm trong HTML của người khác.
2. **Khôi phục phiên khi trang mở.** Một `AuthProvider` ở client gọi `POST /auth/refresh` một lần (`credentials: 'include'`). 200: giữ `accessToken` trong biến module và ghi `expiresAt = Date.now() + expiresIn * 1000`, rồi gọi `GET /auth/me`. 401 (`REFRESH_TOKEN_MISSING`, `SESSION_REVOKED`, `SESSION_EXPIRED`): trạng thái `guest`, **không hiện lỗi**. Trạng thái đăng nhập có **ba** giá trị: `loading`, `guest`, `user`. Ở `loading`, nút số điện thoại, tim và theo dõi hiện khung chờ, để nút "Đăng nhập" không nhấp nháy với người đã có phiên. **Ở trình duyệt, đừng gọi các API đọc đăng nhập tùy chọn khi còn `loading`**: gọi sớm nhận bản khách (`isMine`, `isFavorite`, `isFollowing` đều `null`), và nếu bản đó được cache thì nó ở lại sau khi phiên khôi phục xong. Đưa **id người dùng (khách thì `guest`) vào khóa cache hay khóa truy vấn** của các lượt gọi này, để đăng nhập, đăng xuất hay đổi tài khoản tự gọi lại.
3. **Gộp mọi lần refresh thành một Promise dùng chung.** React StrictMode ở môi trường dev chạy effect hai lần, và nhiều component có thể cùng cần token. Backend chịu được hai lần gọi trùng trong khoảng ân hạn (mục 4) nhưng đừng dựa vào đó.
4. **Refresh chủ động cho sáu API đọc tùy chọn.** Hàm "lấy token" của FE nên làm: nếu `expiresAt - bây giờ` còn dưới khoảng 30 giây thì refresh trước rồi mới gọi. Lý do: token hết hạn thì sáu API này **không báo 401** mà lặng lẽ trả bản khách (`phone: null`), nên cơ chế "gặp 401 thì refresh" không bao giờ chạy và người đã đăng nhập thấy mất số điện thoại. Với các API cần đăng nhập (lưu tin, theo dõi, quản lý...) vẫn dùng cơ chế 401 `TOKEN_EXPIRED` ở mục "FE làm gì".
5. **Đừng gọi refresh vô ích cho khách.** Mỗi lượt khách mở trang mà gọi `POST /auth/refresh` đều nhận 401 và **tính vào giới hạn 60 lần mỗi phút theo IP** (mục 3). Nhiều khách chung một IP (ký túc xá, quán cà phê) dễ chạm giới hạn. Khuyến nghị: khi đăng nhập thành công, FE đặt một cookie gợi ý trên domain của FE (ví dụ `has_session=1`, không `HttpOnly`, không chứa bí mật, sống tối đa 30 ngày) và chỉ gọi refresh khi cookie này còn; xóa nó khi đăng xuất hoặc khi refresh trả 401. Cookie này chỉ là gợi ý, không phải bằng chứng đăng nhập.
6. **IP mà backend thấy khi server FE gọi API.** Server FE gọi API thì backend thấy IP của server FE, không phải IP người xem. Hai hệ quả: (a) giới hạn `GET /listings` và `GET /listings/:slugCode` (300 lần mỗi phút theo IP, mục 3) tính chung cho mọi trang do server render, nên dùng ISR hoặc `revalidate` để mỗi trang chỉ gọi API khoảng một lần mỗi chu kỳ thay vì mỗi lượt xem; (b) lượt xem (`viewCount`, 6.20) tính một lần mỗi người xem mỗi 30 phút theo IP hoặc tài khoản, nên các lần gọi từ server FE gần như không làm số tăng, còn lượt xem thật chỉ tăng khi **trình duyệt** gọi chi tiết (lớp 2, nơi backend thấy tài khoản hoặc IP thật). Với khách, lớp 2 chỉ chạy nếu FE chủ động gọi lại; nếu bỏ qua thì lượt xem của khách bị đếm thiếu. FE tự quyết: gọi lại cho cả khách để đếm đúng nhưng tốn thêm một lần gọi mỗi lượt xem, hoặc chấp nhận đếm thiếu ở bản demo.
7. **Triển khai.** Xem đoạn `SameSite=Strict` ở đầu mục 4: FE và API chung domain gốc là cách gọn nhất (không đổi code). Cách thứ hai là cho trình duyệt gọi API qua cùng origin với FE (proxy `/api` bằng cấu hình rewrite của Next.js): khi đó không cần CORS, đọc được `Retry-After` và `X-Request-Id` (mục 2), cookie là cookie của chính origin FE; đổi lại backend phải được cấu hình chuyển tiếp IP người dùng (`X-Forwarded-For` kèm `TRUST_PROXY_HOPS` cho khớp), nếu không mọi người dùng bị tính chung một IP. Dù cách nào, origin của FE phải nằm trong `ALLOWED_ORIGINS` của backend (nếu không `refresh` và `logout` trả 403 `ORIGIN_NOT_ALLOWED`), và backend chạy HTTPS thật phải đặt `COOKIE_SECURE=true`.

**Kiểm thử trước khi coi phần đăng nhập là xong:**
- Xem mã nguồn trang (`view-source`) của chi tiết tin: **không** có số điện thoại.
- Đăng nhập, tải lại cứng trang chi tiết: số điện thoại và tim hiện lại mà không phải đăng nhập lại.
- Để token hết hạn rồi mở chi tiết (chạy backend dev với `ACCESS_TTL_SECONDS=60` cho nhanh): vẫn thấy số điện thoại.
- Mở hai tab cùng lúc, cùng tải lại: không bị văng phiên.
- Đăng xuất ở tab này: tab kia mất phiên ở lần refresh kế tiếp (token còn hạn vẫn dùng được đến lúc hết hạn).
- Trên domain thật: cookie `rt` đi kèm khi gọi `/auth/refresh` giữa hai subdomain.

---

## 5. Loại tài khoản và quyền

### Cách quyền hoạt động

Quyền có dạng `module:hành_động`, ví dụ `favorite:create`. FE **không tự suy ra quyền từ loại tài khoản**: luôn lấy từ `permissions` của `GET /auth/me` rồi kiểm bằng `permissions.includes('favorite:create')`. `permissions` ở `/auth/me` đã mở rộng thành từng hành động (không gộp `module:manage`).

Admin có tất cả quyền. Quyền của `landlord` và `tenant` nằm trong cơ sở dữ liệu và **admin chỉnh được** (mục 6.13 và 6.14), nên danh sách bên dưới chỉ là **mặc định** lúc đầu.

| Loại | Quyền mặc định |
|---|---|
| `tenant` (17 quyền) | `profile:read`, `profile:update`, `favorite:read`, `favorite:create`, `favorite:delete`, `follow:create`, `follow:delete`, `conversation:read`, `conversation:create`, `conversation:update`, `message:create`, `review:read`, `review:create`, `review:update`, `review:delete`, `report:create`, `report:read` |
| `landlord` (22 quyền) | `profile:read`, `profile:update`, `property:read`, `property:create`, `property:update`, `property:delete`, `listing:read`, `listing:create`, `listing:update`, `listing:delete`, `order:create`, `order:read`, `order:cancel`, `subscription:read`, `conversation:read`, `conversation:update`, `message:create`, `statistic:read`, `report:create`, `report:read`, `notification:read`, `notification:update` |
| `admin` | Tất cả |

Quyền admin chỉnh được **chỉ gồm hành động lẻ** của các module không dành riêng cho admin. Các hành động trong cột "Chỉ admin" bên dưới và mọi khóa `module:manage` không thể cấp cho landlord hay tenant.

### Ai làm được gì (tóm tắt theo loại tài khoản)

Bảng này gom **quyền mặc định** với **luật cố định trong code** để FE biết nên dựng màn hình nào cho ai. Quyền mặc định của `landlord` và `tenant` admin chỉnh được (bảng ở trên); luật cố định (chủ sở hữu, "admin không mua gói, không theo dõi, không lưu tin") thì không chỉnh được. Ô ghi "403" là mã `PERMISSION_DENIED` trừ khi ghi khác.

| Việc | Khách (chưa đăng nhập) | Người tìm trọ (`tenant`) | Chủ trọ (`landlord`) | Admin |
|---|---|---|---|---|
| Xem danh sách tin, chi tiết tin, ảnh, hồ sơ chủ trọ, tin và đánh giá của họ, bảng giá, phường, tiện ích | Có. `landlord.phone`, `isFavorite`, `isFollowing` là `null` | Có, thấy số điện thoại; `isFavorite`, `isFollowing` theo dữ liệu thật | Có, thấy số điện thoại; `isFavorite` và `isFollowing` là `false` | Như chủ trọ |
| Đăng ký | Có (chọn `landlord` hoặc `tenant`) | Không áp dụng | Không áp dụng | Không đăng ký được, chỉ tạo bằng lệnh seed |
| Hồ sơ cá nhân (`/me/profile`) | Không (401) | Có. Xóa được số điện thoại | Có. **Không** xóa được số điện thoại | Có |
| Lưu tin, bỏ lưu, danh sách tin đã lưu | Không (401) | Có | Mặc định 403 (admin cấp quyền `favorite:*` thì được) | **Luôn 403**, kể cả có quyền |
| Theo dõi, bỏ theo dõi chủ trọ | Không (401) | Có (không theo dõi chính mình: 409 `CANNOT_FOLLOW_SELF`) | Mặc định 403 (admin cấp quyền `follow:*` thì được) | **Luôn 403**, kể cả có quyền |
| Chat (mục 6.39): mở cuộc trò chuyện từ một tin, gửi tin, đọc tin, hộp thư, đếm và đánh dấu chưa đọc | Không (401) | Có: mở cuộc trò chuyện, nhắn, đọc, đánh dấu đã đọc | Trả lời, đọc và đánh dấu đã đọc cuộc trò chuyện của mình. **Mở** cuộc trò chuyện: mặc định 403 (admin cấp `conversation:create` thì được, nhưng với tin của chính mình là 409 `CANNOT_CHAT_WITH_SELF`) | **Luôn 403**, kể cả có quyền |
| Đánh giá chủ trọ (mục 6.40): viết, sửa, xóa, xem đánh giá của mình | Không (401). Khách **đọc** được danh sách đánh giá | Có, **sau khi chủ trọ đã trả lời trong chat**; mỗi chủ trọ một đánh giá | Mặc định 403 (admin cấp `review:*` thì được, nhưng không tự đánh giá mình: 409 `CANNOT_REVIEW_SELF`) | **Luôn 403**, kể cả có quyền |
| Đánh giá phòng (mục 6.41): viết, sửa, xóa, xem đánh giá của mình về một tin | Không (401). Khách **đọc** được danh sách đánh giá của tin | Có, **sau khi chủ trọ đã trả lời về chính tin đó trong chat**; mỗi tin một đánh giá | Mặc định 403 (admin cấp `review:*` thì được, nhưng không tự đánh giá phòng của mình: 409 `CANNOT_REVIEW_SELF`) | **Luôn 403**, kể cả có quyền |
| Báo cáo tin (mục 6.44): gửi báo cáo một tin đang hiện công khai; xem lại báo cáo của mình (`GET /me/reports`) | Không (401) | Có (một báo cáo `open` mỗi tin; 10 lần mỗi giờ; chỉ thấy báo cáo của chính mình) | Có, **trừ tin của chính mình** (409 `CANNOT_REPORT_OWN_LISTING`); cũng chỉ thấy báo cáo do chính mình gửi | **Luôn 403**, kể cả có quyền (admin ẩn tin thẳng được, đọc bằng `/moderation/listing-reports`) |
| Báo cáo tin: xem danh sách, mở chi tiết, đóng báo cáo (`/moderation/listing-reports`) | Không (401) | 403 | 403 (chủ trọ không có API nào thấy báo cáo về tin của mình) | Có (`report:moderate`, chỉ admin giữ) |
| Thông báo trong app (mục 6.46): danh sách, số chưa đọc, đánh dấu đã đọc, công tắc từng loại | Không (401) | **403** `PERMISSION_DENIED` ở cả sáu API: người tìm trọ chưa có thông báo nào. Admin cấp `notification:*` cho `tenant` thì gọi được nhưng chỉ thấy danh sách rỗng và công tắc rỗng | Có, thông báo của **chính mình** (bốn loại) | Có, thông báo của **chính mình** (hai loại). Không có API nào đọc thông báo của người khác, kể cả admin |
| Nhà trọ (`/properties`) | Không (401) | Mặc định 403 | Có, **chỉ nhà trọ của mình** | Có quyền nhưng cũng chỉ nhà trọ của chính mình (thực tế không dùng) |
| Tin của mình: đăng, sửa, ẩn, hiện, xóa, tải ảnh, `/me/listings` | Không (401) | Mặc định 403 | Có, **chỉ tin của mình**. Đăng và hiện lại còn phải trong hạn mức (`MEMBERSHIP_REQUIRED`, `LISTING_QUOTA_REACHED`) | Đăng tin: 403 `MEMBERSHIP_REQUIRED` (không có kỳ dùng thử). Sửa, xóa tin người khác: 403 `NOT_RESOURCE_OWNER` |
| Kỳ dùng thử và hạn mức (`GET /me/membership`) | Không (401) | 403 | Có | Gọi được nhưng luôn `state = expired`, `listingLimit = 0` |
| Đơn mua gói (tạo, thanh toán, hủy, lịch sử) | Không (401) | 403 | Có, **chỉ đơn của mình** | Tạo đơn: 403. Xem, thanh toán, hủy đơn người khác: 403 `NOT_RESOURCE_OWNER`. `GET /orders` luôn rỗng. Xem đơn mọi chủ trọ ở `GET /orders/all` |
| Ẩn, gỡ ẩn tin và đánh giá của người khác, danh sách kiểm duyệt | Không | 403 | 403 | Có |
| Quyền mới `report:*`: token cấp trước ngày triển khai báo cáo tin (2026-11-30) | Không áp dụng | Chưa có khóa `report:*` đến lần refresh kế tiếp: `POST /listings/:id/reports` nhận 403 | Như người tìm trọ | Token admin cũ nhận 403 ở bốn API `/moderation/listing-reports` đến lần refresh kế tiếp |
| Khóa, mở khóa, thu hồi phiên, danh sách người dùng | Không | 403 | 403 | Có |
| Quản lý gói, tham số hệ thống, phường và tiện ích, quyền loại tài khoản, đơn mọi chủ trọ, doanh thu | Không | 403 | 403 | Có (một số API đọc lại tài khoản admin từ database mỗi lần gọi, Phụ lục A) |

Sáu luật cố định đáng nhớ:
- **Chủ sở hữu áp cho mọi loại tài khoản, kể cả admin.** Dữ liệu của người khác (nhà trọ, tin, đơn) luôn là 403 `NOT_RESOURCE_OWNER`. Admin tác động lên dữ liệu người khác chỉ qua quyền riêng: ẩn tin, khóa tài khoản.
- **Chỉ tài khoản `landlord` tạo được đơn mua gói.** Admin không mua gói.
- **Admin không lưu tin và không theo dõi chủ trọ**, dù `permissions` của admin liệt kê đủ `favorite:*` và `follow:*` (admin có mọi quyền trong danh mục). FE ẩn nút theo loại tài khoản **và** theo `permissions`.
- **Admin không dùng chat**: cả bảy API chat (6.39) trả 403 `PERMISSION_DENIED` cho admin dù `permissions` có `conversation:*` và `message:create`. Chỉ hai bên của một cuộc trò chuyện đọc được nó; người ngoài nhận 404.
- **Admin không viết, sửa, xóa hay xem đánh giá "của tôi"**: bốn API `/landlords/:id/review` (6.40) trả 403 `PERMISSION_DENIED` cho admin dù `permissions` có `review:*`. Admin chỉ đọc danh sách công khai và ẩn, gỡ ẩn bằng `review:moderate`.
- **Đánh giá phòng dùng chung bốn khóa `review:*` với đánh giá chủ trọ** (6.41): ai được viết đánh giá chủ trọ thì cũng được viết đánh giá phòng về mặt quyền; điều kiện chat khác nhau (chính tin này, hay bất kỳ tin nào của chủ trọ). Admin cũng bị 403 ở bốn API `/listings/:id/review`.
- **Admin không báo cáo tin**: `POST /listings/:id/reports` và `GET /me/reports` (6.44) trả 403 `PERMISSION_DENIED` cho admin dù `permissions` có `report:create` và `report:read`. Admin chỉ đọc và đóng báo cáo bằng bốn API `/moderation/listing-reports` (`report:moderate`, chỉ admin giữ). Chủ trọ của tin không có API nào để thấy báo cáo hay số báo cáo về tin của mình.
- **Thông báo là của riêng từng người** (6.46): cả sáu API chỉ đọc và đổi thông báo của người trong token, kể cả admin. Admin **không** bị chặn như ở chat hay đánh giá: admin có thông báo của riêng mình (hai loại). Người tìm trọ nhận 403 ở cả sáu API. Token cấp trước 2026-12-01 chưa có khóa `notification:*`, nên chủ trọ và admin cần refresh (hoặc đăng nhập lại) mới dùng được.

### Danh mục quyền hiện có

`GET /permissions` trả đúng danh mục này (dùng để vẽ màn hình chọn quyền). "Chủ sở hữu" là module mà quyền `read`, `update`, `delete` chỉ áp cho dữ liệu của chính người gọi. "Đã có API" là module đã có API thật ở backend.

| Module | Hành động | Chủ sở hữu | Chỉ admin | Đã có API |
|---|---|---|---|---|
| `profile` | read, update | có | | có (mục 6.35) |
| `user` | read, lock, revoke | | tất cả | `read` (mục 6.34), `lock`, `revoke` |
| `account_type` | read, update | | tất cả | có |
| `catalog` | read, create, update, delete | | tất cả | có: đọc công khai (mục 6.15, 6.16), ghi (mục 6.30) |
| `setting` | read, update | | tất cả | có (mục 6.24) |
| `property` | read, create, update, delete | có | | có (mục 6.17) |
| `listing` | read, create, update, delete, moderate | có | `moderate` | `read`, `create`, `update`, `delete` (mục 6.18 đến 6.23); `moderate` (mục 6.29) |
| `favorite` | read, create, delete | có | | có (mục 6.33) |
| `follow` | create, delete | có | | có (mục 6.32): `create` cho `POST`, `delete` cho `DELETE`. Admin giữ cả hai nhưng vẫn bị 403 |
| `plan` | read, create, update, delete | | tất cả | có (mục 6.26) |
| `order` | create, read, cancel, report | có | `report` | `create`, `read`, `cancel` (mục 6.27); `report` (mục 6.37, 6.38, 6.45, 6.47 và 6.48) |
| `subscription` | read | có | | có (mục 6.25, `GET /me/membership`) |
| `conversation` | read, create, update | có | | cả ba có API (mục 6.39): `read` cho các API đọc và đếm chưa đọc, `create` cho mở cuộc trò chuyện, `update` cho đánh dấu đã đọc. Admin giữ cả ba nhưng vẫn bị 403 |
| `message` | create | có | | có (mục 6.39). Admin giữ nhưng vẫn bị 403 |
| `review` | read, create, update, delete, moderate | có | `moderate` | có (mục 6.40): `read`, `create`, `update`, `delete` cho bốn API của người viết, `moderate` cho ba API kiểm duyệt. Admin giữ cả năm nhưng bốn API của người viết vẫn 403. Bốn khóa của người viết cũng canh bốn API đánh giá phòng (6.41), và `moderate` cũng canh ba API kiểm duyệt đánh giá phòng (`/moderation/listing-reviews`, 6.41) |
| `statistic` | read, report | có | `report` | có: `read` cho `GET /me/statistics` (mục 6.42; admin giữ nhưng vẫn bị 403 vì Service chỉ cho tài khoản `landlord`), `report` cho `GET /statistics/overview` (mục 6.43, chỉ admin). Từ 2026-11-18 token chủ trọ mới mang `statistic:read`, không còn gộp thành `statistic:manage`; token cũ vẫn mang `statistic:manage` và vẫn xem được màn hình của chủ trọ |
| `report` | read, create, moderate | có | `moderate` | có (mục 6.44): `create` cho `POST /listings/:id/reports`; `read` cho `GET /me/reports`; `moderate` cho bốn API `/moderation/listing-reports`. Mặc định `tenant` và `landlord` giữ `create` và `read`, không giữ `moderate`; cấp `moderate` hay `manage` cho loại khác admin là 400 `PERMISSION_ADMIN_ONLY`. Admin giữ cả ba nhưng `POST` và `GET /me/reports` của người báo vẫn 403 |
| `notification` | read, update | có | | có (mục 6.46): `read` cho ba API `GET`, `update` cho ba API ghi (đánh dấu đã đọc, đọc hết, đổi công tắc). Không có hành động chỉ admin. Mặc định chỉ `landlord` giữ cả hai; `tenant` không giữ; admin giữ qua `manage` trong code và chỉ thấy thông báo của chính mình |

Danh mục chỉ có **18 module** của bản MVP (thêm `conversation` và `message` ngày 2026-11-05, `review` ngày 2026-11-07, `statistic` ngày 2026-11-16, `report` ngày 2026-11-30: module `report` từng bị gỡ ngày 2026-10-12 cùng báo cáo tin xấu, nay quay lại cùng tính năng báo cáo tin ở mục 6.44; `notification` ngày 2026-12-01 cùng thông báo trong app ở mục 6.46). Các module `contact`, `verification`, `boost`, `product`, `inspection`, `ad`, `expense`, `finance`, `dashboard`, `stats` và hai hành động `order:refund`, `order:gift` đã bị gỡ (xem nhật ký 2026-10-12). Khóa của chúng không còn hợp lệ: gửi lên `PATCH /account-types/:key` sẽ nhận 400 `PERMISSION_UNKNOWN`.

### Quyền đổi thì FE thấy khi nào

Access token mang sẵn một bản sao quyền lúc cấp. Khi admin đổi quyền của một loại, tài khoản thuộc loại đó nhận quyền mới ở **lần refresh kế tiếp** (tối đa 15 phút), còn `GET /auth/me` luôn trả quyền mới ngay. Muốn thấy quyền mới sớm, FE gọi `/auth/me`.

---

## 6. Chi tiết từng API

Ký hiệu cột **Cần**: "công khai" = không cần đăng nhập; "đăng nhập" = cần access token; "quyền X" = cần access token và quyền X.

### 6.0 Kiểm tra máy chủ

| | |
|---|---|
| `GET /` | Công khai. Trả chữ thuần `Hello World!` (không phải JSON). Dùng để biết API đang chạy |
| `GET /health` | Công khai. `200` với `{ "status": "ok" }` khi API chạy và database trả lời; `503` với body lỗi chuẩn (`code` = `DB_UNAVAILABLE`) khi database không trả lời trong 3 giây. Dành cho Docker `HEALTHCHECK` và dịch vụ giám sát, **FE không cần gọi**. Giới hạn tần suất theo IP như các API đọc công khai (300 lần mỗi phút) |

### 6.1 Đăng ký

`POST /auth/register` · công khai

| Trường | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `email` | chuỗi | có | Email hợp lệ, tối đa 254 ký tự. Được cắt khoảng trắng và đổi chữ thường |
| `password` | chuỗi | có | 8 đến 128 ký tự. Khoảng trắng đầu cuối được giữ nguyên |
| `name` | chuỗi | không | Tối đa 100 ký tự |
| `accountType` | chuỗi | có | Đúng `landlord` hoặc `tenant`. Không có giá trị mặc định. `admin` bị từ chối |
| `phone` | chuỗi | `landlord`: có. `tenant`: không | Xem luật số điện thoại bên dưới |

**Luật số điện thoại.** Backend chuẩn hóa trước khi kiểm: bỏ dấu cách, dấu chấm, dấu gạch; đầu số `+84` hoặc `84` đổi thành `0`. Kết quả phải là số di động Việt Nam đúng dạng `0` + (`3`, `5`, `7`, `8` hoặc `9`) + 8 chữ số. Ví dụ `+84 912.345.678` lưu thành `0912345678`. Tenant không bắt buộc số, nhưng nếu gửi thì cũng bị kiểm định dạng như trên. Chỉ kiểm định dạng và trùng, **không có SMS hay mã xác thực**. Người đăng bài đổi được số sau đó ở `PATCH /me/profile` (mục 6.35) với đúng luật này.

Thứ tự kiểm trùng: email trước, số điện thoại sau.

**Kỳ dùng thử.** Chủ trọ đăng ký xong có ngay một **kỳ dùng thử** tính từ đúng lúc đăng ký (mặc định **30 ngày**, admin đổi được `trial_days` ở 6.24; `0` nghĩa là hết dùng thử ngay, dùng để dựng cảnh "hết quyền" khi demo). Trong kỳ, chủ trọ được hiện tối đa `trial_listing_limit` tin (mặc định 2). Hạn dùng thử **không nằm trong phản hồi này** (`user` vẫn đúng 6 trường); xem ở `GET /me/membership` (6.25). Người tìm trọ không có kỳ dùng thử. Đăng ký trùng số điện thoại bị 409 và **không** tạo thêm kỳ dùng thử (mỗi số điện thoại một lần dùng thử).

**201 Created**: đặt cookie `rt`, trả

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 900,
  "user": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9e",
    "email": "an@example.com",
    "name": "Nguyễn Văn An",
    "accountType": "landlord",
    "phone": "0912345678",
    "status": "active"
  }
}
```

**Lỗi**: 400 `VALIDATION_FAILED` · 409 `EMAIL_TAKEN` · 409 `PHONE_TAKEN` (số đã thuộc một người đăng bài khác, kể cả tài khoản đã xóa) · 429 `RATE_LIMITED` (quá 10 lần mỗi giờ theo IP).

### 6.2 Đăng nhập

`POST /auth/login` · công khai

| Trường | Kiểu | Bắt buộc |
|---|---|---|
| `email` | chuỗi | có |
| `password` | chuỗi | có |

**200 OK**: đặt cookie `rt`, trả `{ "accessToken": "...", "expiresIn": 900 }`. Không trả thông tin người dùng: gọi `GET /auth/me` sau đó.

**Lỗi**: 401 `INVALID_CREDENTIALS` (sai email và sai mật khẩu cho cùng một câu trả lời) · 403 `ACCOUNT_LOCKED` (chỉ lộ khi mật khẩu đúng) · 400 `VALIDATION_FAILED` · 429 `RATE_LIMITED` (quá 10 lần mỗi 15 phút cho một email, hoặc quá 30 lần mỗi 15 phút theo IP; **mỗi lần đăng nhập sai cũng được đếm**).

### 6.3 Làm mới access token

`POST /auth/refresh` · công khai, dùng cookie `rt` (không có body)

**200 OK**: `{ "accessToken": "...", "expiresIn": 900 }` và (thường) cookie `rt` mới. Quyền trong token mới đã được đọc lại từ cơ sở dữ liệu.

**Lỗi**: 401 `REFRESH_TOKEN_MISSING` (không có cookie `rt`: chưa đăng nhập, đã đăng xuất, hoặc trình duyệt không gửi cookie vì `SameSite`, `credentials` hay origin sai) · 401 `SESSION_REVOKED` (cookie không khớp phiên nào, phiên đã bị hủy, tài khoản đã bị xóa, hoặc dùng lại cookie cũ ngoài khoảng ân hạn) · 401 `SESSION_EXPIRED` (quá 30 ngày kể từ lúc đăng nhập; **hạn này cố định, không tự gia hạn khi refresh**) · 403 `ACCOUNT_LOCKED` (khi bị khóa, mọi phiên của tài khoản bị hủy) · 403 `ORIGIN_NOT_ALLOWED` · 429 `RATE_LIMITED` (quá 60 lần mỗi phút theo IP).

Trình duyệt tự gửi header `Origin`; backend từ chối nếu origin của FE không nằm trong danh sách cho phép.

### 6.4 Đăng xuất

`POST /auth/logout` · công khai, dùng cookie `rt` (không có body)

**204 No Content**, xóa cookie. Luôn thành công, kể cả khi thiếu cookie. Lỗi duy nhất: 403 `ORIGIN_NOT_ALLOWED`.

### 6.5 Đăng xuất mọi thiết bị

`POST /auth/logout-all` · đăng nhập

**204 No Content**, hủy mọi phiên của người dùng (mọi thiết bị) và xóa cookie.

### 6.6 Tôi là ai

`GET /auth/me` · đăng nhập

**200 OK**

```json
{
  "user": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9e",
    "email": "an@example.com",
    "name": "Nguyễn Văn An",
    "accountType": "tenant",
    "phone": null,
    "status": "active"
  },
  "permissions": ["profile:read", "profile:update", "favorite:read", "favorite:create"]
}
```

Đọc thẳng từ cơ sở dữ liệu mỗi lần gọi nên luôn mới nhất. **Lỗi**: 401 `TOKEN_*` · 403 `ACCOUNT_LOCKED` (tài khoản bị khóa) · 401 `TOKEN_INVALID` (tài khoản đã bị xóa).

Tên và số điện thoại sửa ở `PATCH /me/profile` (mục 6.35). Sửa xong, dùng thẳng phản hồi của `PATCH` hoặc gọi lại API này; access token không mang tên hay số nên **không cần đăng nhập lại hay refresh**.

### 6.7 Quên mật khẩu

`POST /auth/forgot-password` · công khai

| Trường | Kiểu | Bắt buộc |
|---|---|---|
| `email` | chuỗi | có |

**202 Accepted**, **luôn cùng một nội dung** dù email có tài khoản hay không (để không ai dò được email nào đã đăng ký):

```json
{ "message": "Nếu email này có tài khoản, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư." }
```

FE hiển thị câu này và **không** nói "email không tồn tại" hay "đã gửi" chắc chắn. Nếu email có tài khoản, người dùng nhận một email tiếng Việt chứa liên kết:

```
<địa chỉ FE>/reset-password?token=<token>
```

Về liên kết: dùng **một lần**; hết hạn sau **30 phút**; mỗi lần bấm "quên mật khẩu" lại thì liên kết cũ chết, **chỉ liên kết mới nhất** dùng được. Tài khoản bị khóa vẫn nhận email (đặt lại mật khẩu không mở khóa được tài khoản); tài khoản đã xóa thì không.

Email được gửi ở nền, nên response trả về ngay và không báo lỗi nếu gửi thất bại. **Lỗi**: 400 `VALIDATION_FAILED` (email sai dạng) · 429 `RATE_LIMITED` (quá 3 lần mỗi giờ cho một email, hoặc quá 10 lần mỗi giờ theo IP). Khi gặp 429, **vẫn không** nói email có tồn tại hay không; chỉ báo "bạn thao tác quá nhanh, thử lại sau N giây".

### 6.8 Đặt lại mật khẩu

`POST /auth/reset-password` · công khai

| Trường | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `token` | chuỗi | có | Giá trị của tham số `token` trong liên kết email |
| `newPassword` | chuỗi | có | 8 đến 128 ký tự |

**204 No Content.** Mật khẩu mới có hiệu lực ngay và **mọi phiên đăng nhập của tài khoản bị hủy** (mọi thiết bị). FE chuyển người dùng về trang đăng nhập; không có phiên nào để giữ.

**Lỗi**: 400 `RESET_TOKEN_INVALID` (liên kết sai, hết hạn, đã dùng, hoặc đã có liên kết mới hơn) · 400 `VALIDATION_FAILED`. Khi gặp `VALIDATION_FAILED` (ví dụ mật khẩu quá ngắn) liên kết **chưa bị dùng**, người dùng nhập lại được. Thêm: 429 `RATE_LIMITED` (quá 20 lần mỗi giờ theo IP).

### 6.9 Đổi mật khẩu

`POST /auth/change-password` · đăng nhập

| Trường | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `currentPassword` | chuỗi | có | Mật khẩu đang dùng |
| `newPassword` | chuỗi | có | 8 đến 128 ký tự. Được phép trùng mật khẩu cũ |

**204 No Content.** Các phiên **khác** (thiết bị khác) bị hủy; phiên đang dùng **giữ nguyên**: access token và cookie hiện tại dùng tiếp bình thường, người dùng không bị đá ra.

**Lỗi**: 400 `CURRENT_PASSWORD_WRONG` · 400 `VALIDATION_FAILED` · 401 `TOKEN_*` · 403 `ACCOUNT_LOCKED` · 429 `RATE_LIMITED` (quá 10 lần mỗi 15 phút cho một người dùng, **kể cả các lần gõ sai mật khẩu hiện tại**; chặn người đánh cắp token dò mật khẩu).

### 6.10 Khóa tài khoản (admin)

`POST /users/:id/lock` · quyền `user:lock`

Body: `{ "reason": "Vi phạm quy định đăng tin" }`. `reason` bắt buộc, tối đa 500 ký tự.

**200 OK**: trả `user` ở dạng `{ id, email, name, accountType, phone, status }` với `status: "locked"`. Người bị khóa mất mọi phiên ngay; đăng nhập đúng mật khẩu thì nhận 403 `ACCOUNT_LOCKED`. Ai đã khóa, khi nào, vì sao được ghi lại.

**Lỗi**: 400 `INVALID_ID` · 400 `VALIDATION_FAILED` · 404 `USER_NOT_FOUND` · 409 `ACCOUNT_ALREADY_LOCKED` · 409 `CANNOT_LOCK_SELF` · 403 `PERMISSION_DENIED`.

### 6.11 Mở khóa tài khoản (admin)

`POST /users/:id/unlock` · quyền `user:lock`

Body: `{ "reason": "Đã xác minh lại" }` (bắt buộc). **200 OK**: trả `user` với `status: "active"`. Người dùng phải đăng nhập lại (phiên cũ không được khôi phục).

**Lỗi**: 400 `INVALID_ID` · 400 `VALIDATION_FAILED` · 404 `USER_NOT_FOUND` · 409 `ACCOUNT_NOT_LOCKED` · 403 `PERMISSION_DENIED`.

### 6.12 Thu hồi mọi phiên của một người (admin)

`POST /users/:id/revoke-sessions` · quyền `user:revoke`

Không có body. **204 No Content.** Buộc người đó đăng nhập lại, không đổi trạng thái tài khoản.

**Lỗi**: 400 `INVALID_ID` · 404 `USER_NOT_FOUND` · 403 `PERMISSION_DENIED`.

### 6.13 Danh mục quyền (admin)

`GET /permissions` · quyền `account_type:read`

**200 OK**: mảng, mỗi phần tử một module:

```json
[
  { "module": "profile", "actions": ["read", "update"], "ownerScoped": true, "adminActions": [] },
  { "module": "listing", "actions": ["read", "create", "update", "delete", "moderate"], "ownerScoped": true, "adminActions": ["moderate"] }
]
```

Quyền của một hành động có khóa `module:action`. Hành động nằm trong `adminActions` không cấp được cho landlord hay tenant.

### 6.14 Loại tài khoản và quyền của từng loại (admin)

`GET /account-types` · quyền `account_type:read`

**200 OK**: mảng ba phần tử, quyền đã mở rộng thành từng hành động:

```json
[
  { "key": "admin", "name": "Quản trị viên", "description": "...", "permissions": ["profile:read", "..."] },
  { "key": "landlord", "name": "Người đăng bài", "description": "...", "permissions": ["profile:read", "..."] },
  { "key": "tenant", "name": "Người tìm trọ", "description": "...", "permissions": ["profile:read", "..."] }
]
```

`PATCH /account-types/:key` · quyền `account_type:update`. `:key` là `landlord` hoặc `tenant`.

Body: `{ "permissions": ["profile:read", "profile:update", "favorite:read"] }`

Danh sách này **thay toàn bộ** quyền của loại (không phải thêm hoặc bớt từng cái), nên FE gửi lại danh sách đầy đủ sau khi người dùng chỉnh. Khóa trùng được bỏ trùng. Chỉ gửi **hành động lẻ** (không gửi `module:manage`).

**200 OK**: trả loại tài khoản sau khi đổi, cùng dạng phần tử của `GET /account-types`. Lệnh này luôn kiểm lại cơ sở dữ liệu, không tin quyền trong token.

**Lỗi**: 400 `PERMISSION_UNKNOWN` (khóa không có trong danh mục) · 400 `PERMISSION_ADMIN_ONLY` (quyền chỉ admin hoặc khóa `*:manage`) · 409 `SYSTEM_TYPE_PROTECTED` (`:key` là `admin`) · 404 `ACCOUNT_TYPE_NOT_FOUND` · 403 `PERMISSION_DENIED` · 403 `ACCOUNT_LOCKED`. Với hai lỗi 400 đầu, `errors` có một dòng `field: "permissions"` nêu các khóa gây lỗi.

### 6.15 Danh sách phường, xã, đặc khu

`GET /wards` · công khai (không cần đăng nhập)

**Địa chỉ ở Việt Nam từ 01/07/2025 chỉ còn hai cấp** (sau sáp nhập): tỉnh hoặc thành phố, rồi phường, xã hoặc đặc khu. **Không còn cấp quận, huyện**, nên FE **đừng làm ô chọn quận huyện**. Một địa chỉ nhà trọ gồm: số nhà và tên đường (người dùng gõ), phường hoặc xã (chọn từ danh sách này) và tỉnh hoặc thành phố (đi kèm phường). Gợi ý hiển thị: `{số nhà và đường}, {name}, {provinceName}`, ví dụ `12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh`.

**200 OK**: mảng, xếp theo `name` theo thứ tự chữ cái tiếng Việt:

```json
[
  {
    "code": "26732", "name": "Đặc khu Côn Đảo", "provinceCode": "79", "provinceName": "Thành phố Hồ Chí Minh",
    "bounds": { "minLatitude": 8.57705, "maxLatitude": 8.77875, "minLongitude": 106.0881, "maxLongitude": 106.74358 }
  },
  {
    "code": "26743", "name": "Phường Bến Thành", "provinceCode": "79", "provinceName": "Thành phố Hồ Chí Minh",
    "bounds": { "minLatitude": 10.76341, "maxLatitude": 10.77959, "minLongitude": 106.68449, "maxLongitude": 106.70266 }
  },
  { "code": "99001", "name": "Phường Admin Mới Thêm", "provinceCode": "79", "provinceName": "Thành phố Hồ Chí Minh", "bounds": null }
]
```

Cần nhớ:
- **`bounds` (từ 2026-11-05)** là hộp bao **thô** của phường theo độ: `{ minLatitude, maxLatitude, minLongitude, maxLongitude }`, hoặc `null` khi phường chưa có hộp (phường do admin thêm qua API thì luôn `null`). Key `bounds` luôn có mặt. FE dùng để **zoom bản đồ về phường** và **giới hạn chỗ ghim tọa độ nhà trọ**. Hộp chưa cộng lề: backend nhận điểm trong hộp này và còn nới thêm khoảng 500 m mỗi phía (0.0045 độ), nên điểm ghim trong `bounds` thì luôn được nhận (mục 6.17). Phường `bounds: null` thì không giới hạn chỗ ghim ngoài khu vực thành phố. Chỉ migration và seed ghi hộp, admin không sửa được (mục 6.30).
- `bounds` chỉ có ở **danh mục phường** (`GET /wards`, `POST /wards`, `PATCH /wards/:code`). Phường lồng trong nhà trọ (`ward`) và trong tin (`ward`) giữ nguyên hình dạng cũ, không có `bounds`.
- `name` là **tên đầy đủ kèm loại đơn vị** (`Phường ...`, `Xã ...`, `Đặc khu ...`), hiển thị thẳng được, không cần tự ghép "Phường" vào trước.
- `code` là mã 5 chữ số theo danh mục hành chính mới. **Dùng `code` để lưu và so sánh**, đừng so chuỗi `name` (cách đặt dấu thanh theo nguồn, ví dụ `Hoà`, người dùng có thể gõ `Hòa`; tìm kiếm tin sẽ bỏ dấu nên không bị ảnh hưởng).
- Bản demo có **168 đơn vị của Thành phố Hồ Chí Minh** (113 phường, 54 xã, 1 đặc khu), kể cả các phường thuộc Bình Dương và Bà Rịa Vũng Tàu cũ vì hai tỉnh đó đã sáp nhập vào thành phố. Mỗi phần tử có sẵn `provinceCode` và `provinceName` nên thêm tỉnh khác sau này không đổi API.
- Danh sách ít thay đổi (chỉ admin sửa được, mục 6.30): FE có thể lưu tạm trong phiên làm việc.

### 6.16 Danh sách tiện ích

`GET /amenities` · công khai

**200 OK**: mảng `{ "key": "wifi", "name": "Wifi" }`, 13 tiện ích mẫu (wifi, máy lạnh, máy nước nóng, phòng vệ sinh riêng, bếp, gác lửng, máy giặt, chỗ để xe, thang máy, camera an ninh, giờ giấc tự do, có nội thất, ban công), xếp theo tên. `key` ổn định, dùng để gửi lên khi tạo hoặc sửa nhà trọ (`amenityKeys`, mục 6.17). Admin thêm, đổi tên và xóa tiện ích ở mục 6.30.

### 6.17 Nhà trọ của chủ trọ

Nhà trọ là nơi giữ **địa chỉ, phí và tiện ích**; về sau mỗi tin phòng thuộc về một nhà trọ. Chủ trọ tạo nhà trọ một lần rồi đăng nhiều tin vào đó (mục 6.18). Mọi API dưới đây cần đăng nhập, **chỉ làm việc trên nhà trọ của chính người gọi**: dữ liệu của chủ trọ khác bị 403 `NOT_RESOURCE_OWNER`. Người tìm trọ (`tenant`) không có quyền `property:*` nên mọi API này trả 403 `PERMISSION_DENIED`. Admin cũng chỉ thao tác được trên nhà trọ của chính mình.

**Hình dạng một nhà trọ** (kết quả của tạo, xem chi tiết và sửa; mỗi dòng của danh sách có thêm `listingCount`):

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9e",
  "name": "Nhà trọ Hoa Hồng",
  "addressText": "12 Lê Lợi",
  "fullAddress": "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh",
  "ward": { "code": "26743", "name": "Phường Bến Thành", "provinceCode": "79", "provinceName": "Thành phố Hồ Chí Minh" },
  "latitude": 10.7721,
  "longitude": 106.6983,
  "fees": [
    { "kind": "electricity", "price": 3500, "unit": "per_kwh", "note": null },
    { "kind": "water", "price": 20000, "unit": "per_m3", "note": "Tính theo đồng hồ" }
  ],
  "amenities": [
    { "key": "balcony", "name": "Ban công" },
    { "key": "loft", "name": "Gác lửng" },
    { "key": "wifi", "name": "Wifi" }
  ],
  "createdAt": "2026-10-16T03:40:12.345Z",
  "updatedAt": "2026-10-16T03:40:12.345Z"
}
```

Cần nhớ:
- **`fullAddress` do backend ghép sẵn**: `addressText`, tên phường hoặc xã, tên tỉnh hoặc thành phố, nối bằng dấu phẩy, không có quận huyện. **FE hiển thị thẳng, đừng tự ghép.** Backend ghép lúc đọc nên admin đổi tên phường là mọi địa chỉ đổi theo.
- **`addressText` chỉ là số nhà và tên đường** ("12 Lê Lợi"). Đừng cho người dùng gõ phường, xã, tỉnh vào đây: phường lấy từ ô chọn (`GET /wards`, gửi `wardCode`), tỉnh đi theo phường.
- `fees` luôn xếp theo thứ tự cố định `electricity, water, internet, parking, service, other` (chỉ có những khoản đã khai). `amenities` xếp theo tên tiếng Việt. `note` của phí là `null` khi không có, không bao giờ chuỗi rỗng.
- `latitude` và `longitude` là `null` khi chưa có tọa độ. Nhà trọ cũ có thể còn giữ tọa độ nằm ngoài khu vực thành phố hoặc lệch xa phường đã ghi (lưu từ trước 2026-11-05): backend trả đúng như đã lưu, không sửa, và chỉ kiểm lại khi chủ trọ gửi tọa độ mới hoặc đổi phường.
- Không có `landlordId` trong kết quả: chủ nhà trọ là người đang đăng nhập.

**Các khoản phí** (`fees`): tối đa **một khoản cho mỗi loại** trong 6 loại, nên tối đa 6 khoản.

| Trường | Kiểu | Luật |
|---|---|---|
| `kind` | chuỗi | `electricity` (điện), `water` (nước), `internet`, `parking` (giữ xe), `service` (dịch vụ), `other` (khác) |
| `price` | số nguyên | Đồng Việt Nam, từ 0 đến 100.000.000. `0` nghĩa là miễn phí |
| `unit` | chuỗi | `per_kwh` (mỗi kWh), `per_m3` (mỗi m³), `per_month` (mỗi tháng), `per_person_month` (mỗi người mỗi tháng), `per_vehicle_month` (mỗi xe mỗi tháng). Backend không ràng buộc cặp `kind` với `unit` |
| `note` | chuỗi | Không bắt buộc, tối đa 100 ký tự. Rỗng hoặc chỉ khoảng trắng được lưu là `null` |

#### Tạo nhà trọ

`POST /properties` · quyền `property:create`

| Trường | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `name` | chuỗi | có | 2 đến 100 ký tự (đã cắt khoảng trắng đầu cuối) |
| `addressText` | chuỗi | có | 5 đến 200 ký tự, chỉ số nhà và tên đường |
| `wardCode` | chuỗi | có | Đúng 5 chữ số, phải có trong `GET /wards` |
| `latitude`, `longitude` | số | không | **Gửi cùng nhau hoặc không gửi.** Vĩ độ từ -90 đến 90, kinh độ từ -180 đến 180, **và cặp điểm phải nằm trong khu vực Thành phố Hồ Chí Minh, gần phường đã chọn** (xem "Tọa độ" ngay dưới bảng). Gửi `null` cả hai cũng được (coi như không có) |
| `fees` | mảng | không | Tối đa 6 khoản, mỗi loại một khoản (xem bảng trên) |
| `amenityKeys` | mảng chuỗi | không | Tối đa 30 khóa, không trùng, mỗi khóa phải có trong `GET /amenities` |

**Tọa độ (từ 2026-11-05)**: backend chỉ **kiểm lại** điểm mà FE gửi lên, **không tự tìm tọa độ từ địa chỉ** và không gọi dịch vụ bản đồ nào. Việc đổi địa chỉ thành điểm trên bản đồ (và cho chủ trọ kéo ghim) là của FE, bằng dịch vụ bản đồ của FE. Điểm gửi lên phải nằm trong **một trong hai khung** (đúng biên tính là trong):

| Khung | Vĩ độ | Kinh độ |
|---|---|---|
| Đất liền (gồm khu Bình Dương và Bà Rịa Vũng Tàu cũ) | 10.2 đến 11.7 | 106.2 đến 107.7 |
| Côn Đảo | 8.4 đến 8.9 | 105.9 đến 106.9 |

Khung rộng hơn thành phố khoảng 11 km mỗi phía, chỉ để chặn điểm sai rõ ràng (Hà Nội, nước ngoài, giữa biển). Ngoài cả hai khung thì **400 `COORDINATE_OUT_OF_AREA`**, `errors` có hai dòng (`field` là `latitude` và `longitude`, cùng `code`); FE đánh dấu cả hai ô và hiện `message`. Lỗi thì không có gì được lưu.

**Điểm còn phải gần phường đã chọn (từ 2026-11-05, lớp thứ hai)**: ngoài hai khung, điểm phải nằm trong **hộp của phường đã chọn (`wardCode`) nới thêm 0.0045 độ mỗi phía, khoảng 500 m**, ở cả vĩ độ lẫn kinh độ (đúng biên tính là trong). Hộp thô của từng phường là `bounds` trong `GET /wards` (mục 6.15), nên **ghim trong `bounds` thì luôn được nhận**. Điểm trong khung thành phố nhưng ngoài hộp đã nới thì **400 `COORDINATE_FAR_FROM_WARD`**, `errors` có hai dòng (`latitude` và `longitude`, cùng `code`), câu lỗi nêu tên phường, ví dụ "Vĩ độ cách xa Phường Bến Thành. Hãy ghim lại trong hoặc sát ranh giới phường này."; lỗi thì không có gì được lưu. Lưu ý:
- Đây là hộp chữ nhật bao quanh phường, **không phải đường ranh chính xác**: góc hộp không thuộc phường vẫn được nhận, và phường nhỏ (khoảng 0.9 km × 1.9 km) thì lề 500 m là đáng kể. Mục tiêu là "gần đúng phường", không phải "trong ranh giới".
- Phường **chưa có hộp** (`bounds: null`, ví dụ phường admin vừa thêm) thì bỏ lớp này, chỉ còn hai khung thành phố.
- Không gửi tọa độ, hoặc gửi `null` cả hai thì không kiểm gì, ở phường nào cũng được.

**201 Created**: nhà trọ vừa tạo (hình dạng ở trên). Không gửi `landlordId` hay trường nào ngoài bảng (bị 400).

**Lỗi**: 400 `VALIDATION_FAILED` (gồm hai khoản phí cùng loại, quá 6 khoản, chỉ một tọa độ, tọa độ ngoài miền ±90 và ±180, tiện ích trùng) · 400 `WARD_UNKNOWN` · 400 `AMENITY_UNKNOWN` · 400 `COORDINATE_OUT_OF_AREA` · 400 `COORDINATE_FAR_FROM_WARD` (hai mã tọa độ đứng sau hai mã danh mục: gửi cùng lúc phường lạ và tọa độ sai thì nhận `WARD_UNKNOWN`; điểm ngoài khung thành phố nhận `COORDINATE_OUT_OF_AREA`, không phải `COORDINATE_FAR_FROM_WARD`) · 403 `PERMISSION_DENIED` · 429 `RATE_LIMITED` (quá 30 lần ghi mỗi giờ). Lỗi thì **không có gì được lưu** (nhà trọ, phí và tiện ích được lưu cùng lúc hoặc không gì cả).

#### Danh sách nhà trọ của tôi

`GET /properties?page=1&pageSize=20` · quyền `property:read`

**200 OK**: `{ "items": [...], "total": 3, "page": 1, "pageSize": 20 }` (quy ước phân trang ở mục 2). Chỉ nhà trọ chưa xóa của người gọi, **mới tạo xếp trước**. Mỗi phần tử có hình dạng như trên cộng `"listingCount": 0`: số tin chưa xóa của nhà trọ đó (mọi trạng thái, kể cả tin đang ẩn; tin đã xóa không tính).

**Lỗi**: 400 `VALIDATION_FAILED` (`page` hoặc `pageSize` sai) · 403 `PERMISSION_DENIED`.

#### Chi tiết nhà trọ

`GET /properties/:id` · quyền `property:read`

**200 OK**: nhà trọ (hình dạng ở trên).

**Lỗi**: 400 `INVALID_ID` · 404 `PROPERTY_NOT_FOUND` (không có hoặc đã xóa mềm) · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED`.

#### Sửa nhà trọ

`PATCH /properties/:id` · quyền `property:update`

Body có các trường như lúc tạo, **mọi trường đều tùy chọn**, và không trường nào nhận `null` (trừ cặp tọa độ). Cách hoạt động:
- Trường không gửi thì **giữ nguyên**. Gửi `{}` cũng được (không đổi gì, chỉ cập nhật `updatedAt`).
- `fees` và `amenityKeys` nếu gửi thì **thay cả danh sách** bằng danh sách mới, nên FE gửi lại danh sách đầy đủ sau khi người dùng chỉnh; mảng rỗng `[]` là xóa hết.
- **Xóa tọa độ** bằng `"latitude": null, "longitude": null` (cả hai). Đặt tọa độ mới thì gửi cả hai số. Gửi chỉ một trong hai, hoặc một số một `null`, là 400.
- **Tọa độ mới phải nằm trong hai khung thành phố và gần phường** (bảng và luật ở phần Tạo nhà trọ), nếu không là 400 `COORDINATE_OUT_OF_AREA` hoặc `COORDINATE_FAR_FROM_WARD` và nhà trọ không đổi gì. Cặp số được kiểm với **phường hiệu lực**: `wardCode` trong body nếu có, nếu không thì phường đang lưu của nhà trọ. Gửi `null` cả hai thì luôn xóa được tọa độ, kể cả nhà trọ cũ đang giữ tọa độ ngoài vùng. **Không gửi tọa độ và không đổi phường thì không kiểm gì**: nhà trọ cũ có tọa độ lệch vẫn sửa được tên, địa chỉ, phí, tiện ích (gửi đúng phường đang lưu cũng không tính là đổi phường).
- **Đổi phường (`wardCode` khác phường đang lưu) mà không gửi tọa độ** thì tọa độ **đang lưu** của nhà trọ (nếu có) được kiểm với phường mới bằng cả hai lớp. Nếu trượt thì 400 `COORDINATE_OUT_OF_AREA` hoặc `COORDINATE_FAR_FROM_WARD`, `errors` vẫn là `latitude` và `longitude`, và câu lỗi nói rõ đây là **tọa độ đang lưu** và bảo gửi tọa độ mới (hoặc `latitude` và `longitude` đều `null`) cùng phường mới. Nên khi chủ trọ đổi ô chọn phường, FE gửi kèm tọa độ mới ghim trong `bounds` của phường mới (hoặc `null` nếu không giữ tọa độ). Nhà trọ chưa có tọa độ thì đổi phường bình thường.
- Hai PATCH đồng thời lên cùng một nhà trọ được xếp lần lượt (backend khóa dòng nhà trọ), nên tọa độ lưu xong luôn hợp phường lưu xong.
- Đổi `name`, `addressText` hay `wardCode` sẽ làm mới khóa tìm kiếm của các tin của nhà trọ (ô tìm kiếm ở `GET /listings` tìm thấy tên và địa chỉ mới ngay).

**200 OK**: nhà trọ sau khi sửa.

**Lỗi**: 400 `VALIDATION_FAILED` · 400 `WARD_UNKNOWN` · 400 `AMENITY_UNKNOWN` · 400 `COORDINATE_OUT_OF_AREA` · 400 `COORDINATE_FAR_FROM_WARD` · 400 `INVALID_ID` · 404 `PROPERTY_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED` · 429 `RATE_LIMITED`. Lỗi thì không có gì bị đổi. Thứ tự kiểm: 401, 403 `PERMISSION_DENIED`, 429, 400 `VALIDATION_FAILED` (hoặc `INVALID_ID`), 404, 403 `NOT_RESOURCE_OWNER`, 400 `WARD_UNKNOWN`, 400 `AMENITY_UNKNOWN`, 400 `COORDINATE_OUT_OF_AREA`, 400 `COORDINATE_FAR_FROM_WARD`.

#### Xóa nhà trọ

`DELETE /properties/:id` · quyền `property:delete`

**204 No Content**. Đây là **xóa mềm**: nhà trọ biến khỏi mọi API (xem, sửa, danh sách đều 404 hoặc không thấy). **Chỉ xóa được khi nhà trọ không còn tin chưa xóa**; còn tin thì 409 `PROPERTY_HAS_LISTINGS`, FE nên báo "hãy xóa các tin của nhà trọ này trước".

**Lỗi**: 409 `PROPERTY_HAS_LISTINGS` · 404 `PROPERTY_NOT_FOUND` (kể cả xóa lần hai) · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED` · 400 `INVALID_ID` · 429 `RATE_LIMITED`.

### 6.18 Đăng tin

`POST /properties/:propertyId/listings` · quyền `listing:create`

Chủ trọ đăng một tin phòng vào **nhà trọ của chính mình** (`:propertyId`, xem 6.17). **Tin hiện ngay khi đăng**: không có bản nháp, không có bước duyệt.

> **ĐỔI KHÁC VỚI TRƯỚC (2026-11-02).** API này giờ **chỉ nhận `multipart/form-data`**: các trường chữ của tin cộng **từ 1 đến 5 ảnh** ở trường `images` (lặp lại), tất cả trong **một lần gọi**. Tin, các dòng ảnh và các tệp ảnh được lưu cùng lúc hoặc không gì cả: một ảnh sai thì không có tin nào được tạo. **Đường JSON cũ đã bỏ**: gửi JSON nhận 400 `IMAGE_INVALID` (thiếu ảnh). FE, script và bộ Postman gọi bằng JSON phải đổi sang `FormData`. Tin cũ đăng trước đó (có thể chưa có ảnh) giữ nguyên.

| Trường | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `title` | chuỗi | có | 5 đến 120 ký tự (đã cắt khoảng trắng đầu cuối) |
| `description` | chuỗi | có | 10 đến 5000 ký tự. Văn bản thuần, FE tự thoát khi hiển thị |
| `price` | số nguyên | có | Giá thuê mỗi tháng, đồng, từ 100.000 đến 100.000.000 |
| `areaM2` | số | có | Diện tích, từ 1 đến 1000, **tối đa một chữ số thập phân** (`22.5` được, `22.55` bị 400) |
| `deposit` | số nguyên | không | Tiền cọc, đồng, từ 0 đến 1.000.000.000. Không có thì **bỏ hẳn trường khỏi form** (chuỗi rỗng là 400) |
| `availableFrom` | chuỗi | không | Ngày vào ở, đúng dạng `YYYY-MM-DD` và là ngày có thật (`2026-02-30` bị 400). Ngày đã qua vẫn được. Không có thì **bỏ hẳn trường khỏi form** (chuỗi rỗng là 400) |
| `images` | tệp ảnh, **lặp lại** | có | Từ **1 đến 5** tệp, tên trường đúng là `images` (`images[]`, `image`, `file` đều là sai tên). JPEG, PNG hoặc WebP, nhận ra bằng **nội dung tệp** (đuôi tên và `Content-Type` do trình duyệt gửi không được tin). Mỗi ảnh tối đa `MAX_UPLOAD_BYTES` byte (mặc định 5 MiB). **Ảnh đầu tiên là ảnh bìa**; `position` 0, 1, 2… theo đúng thứ tự `append` |

Không gửi `status`, `code`, `propertyId`, `viewCount` (bị 400 vì trường lạ): trạng thái luôn là `visible`, mã ngắn do backend sinh, nhà trọ lấy từ đường dẫn.

**Cách gửi trường trong form.** Mọi trường chữ đến backend dưới dạng chuỗi, nên số được đọc từ chuỗi: chỉ **chuỗi số thập phân thường** (chữ số, có thể một dấu chấm) được nhận. `1e5`, `0x10`, chuỗi có khoảng trắng và chuỗi rỗng là 400 `VALIDATION_FAILED` (chuỗi rỗng không bao giờ thành 0). `100000.0`, `0100000` và `20.50` được nhận vì giá trị sau khi đổi vẫn hợp lệ. Trường lạ, hoặc một trường gửi hai lần, cũng là 400. `title` và `description` vẫn được cắt khoảng trắng hai đầu.

```js
const form = new FormData();
form.append('title', title);
form.append('description', description);
form.append('price', String(price));
form.append('areaM2', String(areaM2));
if (deposit !== null) form.append('deposit', String(deposit)); // để trống thì đừng append
if (availableFrom) form.append('availableFrom', availableFrom); // "YYYY-MM-DD"
for (const file of files) form.append('images', file); // ảnh đầu là ảnh bìa, tối đa 5
const res = await fetch(`${API}/properties/${propertyId}/listings`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${accessToken}` }, // KHÔNG tự đặt Content-Type
  body: form,
});
```

**201 Created**: **Tin của chủ trọ**, hình dạng dùng chung cho mọi API ghi tin và cho `GET /me/listings/:id`:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9f",
  "code": "k7m2xq9p",
  "slug": "phong-dep-co-gac-gan-cho-ben-thanh",
  "title": "Phòng đẹp có gác gần chợ Bến Thành",
  "description": "Phòng sạch sẽ thoáng mát, có gác lửng, giờ giấc tự do.",
  "price": 3500000,
  "areaM2": 22.5,
  "deposit": 3500000,
  "availableFrom": "2026-11-01",
  "coverImageUrl": "/api/v1/media/public/3f1c2a9e-7b4d-4e0a-9c15-8d6e2b7a1f40.png",
  "images": [
    { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d04", "position": 0, "url": "/api/v1/media/public/3f1c2a9e-7b4d-4e0a-9c15-8d6e2b7a1f40.png" }
  ],
  "ward": { "code": "26743", "name": "Phường Bến Thành" },
  "addressText": "12 Lê Lợi",
  "fullAddress": "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh",
  "property": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9e",
    "name": "Nhà trọ Hoa Hồng",
    "addressText": "12 Lê Lợi",
    "fullAddress": "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh",
    "ward": { "code": "26743", "name": "Phường Bến Thành", "provinceCode": "79", "provinceName": "Thành phố Hồ Chí Minh" },
    "latitude": 10.7721,
    "longitude": 106.6983,
    "fees": [ { "kind": "electricity", "price": 3500, "unit": "per_kwh", "note": null } ],
    "amenities": [ { "key": "loft", "name": "Gác lửng" }, { "key": "wifi", "name": "Wifi" } ]
  },
  "viewCount": 0,
  "status": "visible",
  "moderationReason": null,
  "isPublic": true,
  "createdAt": "2026-10-16T04:20:11.000Z"
}
```

Cần nhớ:
- `code` là mã ngắn 8 ký tự (chữ thường và số, bỏ các chữ dễ nhầm). **Đường dẫn công khai của tin là `<slug>-<code>`** (ví dụ `phong-dep-co-gac-gan-cho-ben-thanh-k7m2xq9p`). Chỉ phần `code` ở cuối được dùng để tra, nên đổi tiêu đề (slug đổi) thì link cũ vẫn mở được.
- `status` là một trong `visible` (đang hiện), `hidden_by_owner` (chủ trọ tự ẩn), `hidden_by_admin` (admin ẩn). `moderationReason` có giá trị khi `status` là `hidden_by_admin` (lý do admin ghi), ngược lại `null`.
- **`isPublic`** (từ 2026-10-19) cho biết tin có đang hiện với khách hay không: `true` khi `status` là `visible` **và** tin nằm trong hạn mức hiện hành của chủ trọ (nằm trong N tin `visible` đăng sớm nhất, N là hạn mức, xem 6.19 và 6.25). Tin `visible` mà `isPublic` là `false` là tin đang bị ẩn bớt khỏi công khai vì vượt hạn mức, hoặc vì hết dùng thử mà không có gói đang chạy: nó vẫn `visible` và vẫn tính vào số tin đang hiện. Tin `hidden_by_owner` và `hidden_by_admin` luôn có `isPublic` `false`. Trường này có ở **mọi** phản hồi tin của chủ trọ (`POST` đăng, `PATCH`, `hide`, `show`, `GET /me/listings` và `GET /me/listings/:id`) và **không có** ở API công khai.
- **Tin vừa đăng luôn có từ 1 đến 5 ảnh** (từ 2026-11-02): `images[]` theo `position` 0, 1, 2… đúng thứ tự tệp trong form, `coverImageUrl` là `url` của ảnh đầu. Tin cũ đăng trước đó có thể chưa có ảnh (`coverImageUrl` là `null`, `images` là `[]`); thêm ảnh cho tin đã đăng bằng `POST /listings/:id/images` (6.28). `url` là đường dẫn tương đối `/api/v1/media/public/<uuid>.<đuôi>`, FE tự nối với địa chỉ API.
- `deposit` và `availableFrom` là `null` khi không có. `availableFrom` luôn là chuỗi `YYYY-MM-DD`.
- `fullAddress` do backend ghép sẵn (xem 6.17), FE hiển thị thẳng.
- **Hạn mức tin (từ 2026-10-19).** Đăng tin là thêm một tin đang hiện, nên chủ trọ phải còn hạn mức (có gói đang chạy hoặc còn trong kỳ dùng thử) và còn chỗ. Hạn mức là số tin của **gói đang chạy** nếu có (thay hạn mức dùng thử, kể cả khi nhỏ hơn), không thì `trial_listing_limit` khi còn dùng thử. Chỉ tin `visible` chưa xóa mới tính vào số tin đang hiện. Có hạn mức mà số tin đang hiện đã **bằng hoặc vượt** nó thì 403 `LISTING_QUOTA_REACHED`; hết dùng thử và không có gói đang chạy thì 403 `MEMBERSHIP_REQUIRED` (mua gói xong hết mã này). Ẩn hoặc xóa một tin trả lại một chỗ, đăng thêm được ngay. Hai yêu cầu đăng cùng lúc khi chỉ còn một chỗ thì đúng một yêu cầu thành công.
- **Thứ tự báo lỗi**: 401, 403 `PERMISSION_DENIED`, 429 `RATE_LIMITED` (ba lỗi này đến **trước khi backend đọc ảnh**) → 413 `PAYLOAD_TOO_LARGE` hoặc 400 `BAD_REQUEST` (một ảnh quá dung lượng, hơn 5 tệp, form hỏng) → 400 `INVALID_ID` → 400 `VALIDATION_FAILED` (trường chữ, số) → 400 `IMAGE_INVALID` (hình dạng ảnh, chưa chạm database) → 404 `PROPERTY_NOT_FOUND` → 403 `NOT_RESOURCE_OWNER` → 403 `MEMBERSHIP_REQUIRED` → 403 `LISTING_QUOTA_REACHED`. Nghĩa là ảnh sai được báo trước cả lỗi nhà trọ của người khác, và hai lỗi hạn mức vẫn đến sau lỗi nhà trọ. **Lỗi ở bất kỳ bước nào thì không có tin, dòng ảnh hay tệp ảnh nào được lưu.**
- **Một ảnh sai thì cả bài chưa được đăng**: dùng `errors[].field` (`images.N`, N đếm từ 0 theo thứ tự `append`) để đánh dấu đúng ảnh sai trên giao diện, người dùng sửa rồi gửi lại **cả form** (gồm các ảnh).
- **Không có khóa chống trùng**: bấm đúp nút Đăng có thể tạo hai tin. FE khóa nút trong lúc gửi, như mọi thao tác tạo mới. Hiếm: nếu backend lỗi lúc đọc lại tin sau khi đã lưu thì FE nhận 500 dù tin đã có; vào `GET /me/listings` kiểm tra trước khi gửi lại.

**Lỗi**: 400 `VALIDATION_FAILED` · 400 `IMAGE_INVALID` (thiếu ảnh, sai loại, sai tên trường; `errors[].field` là `images` hoặc `images.N`) · 400 `BAD_REQUEST` (hơn 5 tệp, hoặc form hỏng) · 413 `PAYLOAD_TOO_LARGE` (một ảnh quá `MAX_UPLOAD_BYTES`) · 404 `PROPERTY_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` (nhà trọ của người khác) · 403 `MEMBERSHIP_REQUIRED` (hết dùng thử, không có gói) · 403 `LISTING_QUOTA_REACHED` (đủ hạn mức) · 403 `PERMISSION_DENIED` · 400 `INVALID_ID` · 429 `RATE_LIMITED` (quá 60 lần mỗi giờ). Lỗi thì không có tin nào được tạo và không tệp ảnh nào được giữ lại.

### 6.19 Danh sách tin công khai

`GET /listings` · công khai, **đọc đăng nhập tùy chọn**

Danh sách cho trang tìm trọ. **Gửi kèm `Authorization: Bearer <accessToken>` nếu người dùng đã đăng nhập** để mỗi tin có cờ `isFavorite` (đã lưu hay chưa). Khách, token sai hoặc token hết hạn vẫn nhận 200 và `isFavorite` là `null`, **không bao giờ 401**. Phản hồi có `Cache-Control: private, no-store` (nội dung đổi theo người xem), đừng cho proxy hay CDN cache danh sách này.

 **Chỉ tin đang hiện công khai**: tin `visible`, chưa xóa, thuộc nhà trọ chưa xóa của chủ trọ đang hoạt động, và tin nằm trong hạn mức của chủ trọ (khung dưới; chủ trọ không có gói và hết dùng thử thì hạn mức là 0). Tin bị ẩn, bị xóa, chủ trọ bị khóa, hết dùng thử mà không có gói, hoặc gói đã hết hạn biến khỏi danh sách **ngay**, không có độ trễ và không cần việc nền.

> **Luật hiển thị theo hạng (từ 2026-10-19).** Mỗi chủ trọ chỉ có tối đa N tin hiện công khai, N là hạn mức hiện hành của họ: số tin của **gói đang chạy** nếu có (thay hạn mức dùng thử, kể cả khi nhỏ hơn), không thì `trial_listing_limit` khi còn dùng thử (mặc định 2, mục 6.24), không thì 0. Các tin `visible` của họ xếp theo ngày đăng (`createdAt` cũ trước, ngang nhau thì theo `id`), chỉ N tin đầu còn hiện. Khi admin hạ hạn mức xuống dưới số tin đang hiện, các tin đăng sau cùng biến khỏi danh sách và khỏi chi tiết (404), nhưng **`status` của chúng vẫn là `visible`** và chủ trọ vẫn thấy chúng ở `/me/listings`. Chủ trọ ẩn hoặc xóa một tin thì tin đăng sớm nhất kế tiếp trong số bị ẩn bớt hiện lại. Hết kỳ dùng thử mà chưa có gói thì hạn mức là 0: mọi tin của chủ trọ đó biến khỏi công khai từ đúng thời điểm hết kỳ. Gói hết hạn cũng vậy (so chặt: đúng lúc `endsAt` là hết); gói hết mà dùng thử còn thì quay về hạn mức dùng thử. Admin nâng hạn mức hoặc chủ trọ mua gói thì tin hiện lại ngay. `total` và các trang đã tính theo luật này, FE không cần lọc thêm.

| Query | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `q` | chuỗi | không lọc | Từ khóa **không phân biệt dấu và chữ hoa thường** (`tan dinh` tìm ra "Tân Định"). Tìm trong tiêu đề, tên nhà trọ, địa chỉ (số nhà, đường) và tên phường (không tìm trong tên tỉnh hay thành phố). Tối đa 6 từ (từ thừa bị bỏ), mỗi từ tối đa 50 ký tự (dài hơn bị cắt), các từ nối bằng AND. **Mỗi từ khớp một phần (chuỗi con), không cần khớp nguyên từ**: `an` khớp cả "Tân", "Bình An" và "Phan"; vì đã bỏ dấu nên `ben` khớp cả "Bến" và "Bên". Gõ từ dài từ 3 ký tự trở lên cho kết quả gọn. `%`, `_`, `\` chỉ khớp đúng ký tự đó. `q` rỗng thì không lọc. Tối đa 500 ký tự |
| `wardCode` | chuỗi | không lọc | Mã 5 chữ số của phường hoặc xã (`GET /wards`). Mã đúng dạng nhưng không có trong danh mục trả danh sách rỗng (không phải lỗi); sai dạng là 400 |
| `minPrice`, `maxPrice` | số nguyên | không lọc | Từ 0 đến 100.000.000, so với giá thuê. `minPrice` lớn hơn `maxPrice` là 400 |
| `sort` | chuỗi | `newest` | `newest` (mới đăng trước), `price_asc` (giá tăng dần), `price_desc` (giá giảm dần). Cùng giá thì xếp ổn định, tin đăng sau trước với `price_desc` |
| `page`, `pageSize` | số nguyên | 1 và 20 | Quy ước phân trang ở mục 2 (`pageSize` tối đa 50) |

**200 OK**: `{ "items": [...], "total": 41, "page": 1, "pageSize": 20 }`. Mỗi phần tử là **tin tóm tắt**:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9f",
  "code": "k7m2xq9p",
  "slug": "phong-dep-co-gac-gan-cho-ben-thanh",
  "title": "Phòng đẹp có gác gần chợ Bến Thành",
  "price": 3500000,
  "areaM2": 22.5,
  "deposit": 3500000,
  "availableFrom": "2026-11-01",
  "coverImageUrl": null,
  "ward": { "code": "26743", "name": "Phường Bến Thành" },
  "addressText": "12 Lê Lợi",
  "fullAddress": "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh",
  "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Anh Nam" },
  "createdAt": "2026-10-16T04:20:11.000Z",
  "isFavorite": false
}
```

Cần nhớ:
- **`isFavorite`** (mới, 2026-10-21): `null` với khách, token sai hoặc token hết hạn; `true` hoặc `false` với người đã đăng nhập, theo dòng lưu của chính họ (mục 6.33). Chủ trọ và admin đã đăng nhập luôn nhận `false`, không phải `null`. Cờ được đọc bằng một truy vấn cho cả trang, nên tô tim được ngay không cần gọi thêm. Danh sách tin của chủ trọ (6.21) và danh sách kiểm duyệt của admin (6.29) **không có** trường này.
- **Danh sách không bao giờ có số điện thoại** (dù có đăng nhập). Số chỉ có ở trang chi tiết (6.20).
- `landlord.name` là `null` khi chủ trọ chưa đặt tên.
- Link sang trang chi tiết: `/<slug>-<code>` (hoặc chỉ `<code>`).
- Giới hạn 300 lần mỗi phút theo IP (mục 3).

**Lỗi**: 400 `VALIDATION_FAILED` (query sai, `minPrice` lớn hơn `maxPrice`, `pageSize` quá 50...) · 429 `RATE_LIMITED`.

### 6.20 Chi tiết tin công khai

`GET /listings/:slugCode` · công khai, **đọc đăng nhập tùy chọn**

`:slugCode` là `slug-mã` hoặc chỉ `mã`. **Chỉ phần mã (8 ký tự sau dấu `-` cuối cùng) được dùng để tra**: slug sai hoặc cũ vẫn mở được, và phản hồi trả `slug` đúng để FE thay địa chỉ trên thanh địa chỉ. Không lấy được mã hợp lệ cũng là 404 (không phải 400). Mã do backend sinh gồm chữ thường (bỏ `i`, `l`, `o`) và số từ 2 đến 9; địa chỉ có chữ hoa trong phần mã (`K7M2XQ9P`) không khớp và nhận 404, nên FE dùng nguyên chuỗi `slug` và `code` backend trả, đừng đổi hoa thường.

**Gửi kèm `Authorization: Bearer <accessToken>` nếu người dùng đã đăng nhập.** Có token hợp lệ thì thấy số điện thoại của chủ trọ; khách, token sai hoặc token hết hạn thì `landlord.phone` là `null` và **vẫn 200, không bao giờ 401**. Vì vậy FE nên làm mới token hết hạn trước khi mở trang chi tiết nếu muốn hiện số. Phản hồi có `Cache-Control: private, no-store` (nội dung đổi theo người xem), đừng cho proxy hay CDN cache.

**200 OK**: tin tóm tắt (6.19, nhưng `landlord` đổi thành `{ id, name, phone }`) cộng:
- `description`: mô tả đầy đủ.
- `viewCount`: số lượt xem (đã gồm lượt vừa tính nếu có).
- `images`: `[ { "id", "position", "url" } ]` theo `position` tăng dần (ảnh bìa là `position` nhỏ nhất). Tin cũ đăng trước 2026-11-02 có thể chưa có ảnh thì là `[]` (thêm ảnh ở 6.28); tin đăng từ 2026-11-02 luôn có ít nhất một ảnh.
- `property`: `{ id, name, addressText, fullAddress, ward { code, name, provinceCode, provinceName }, latitude, longitude, fees[], amenities[] }` (như 6.17: `fees` theo thứ tự cố định, `amenities` theo tên tiếng Việt).
- `isFavorite`: `null` với khách, token sai hoặc token hết hạn; `true` hoặc `false` với người đã đăng nhập (chủ trọ và admin nhận `false`). Cùng luật với danh sách (6.19), đọc bằng một truy vấn theo khóa chính. Chi tiết tin trong `/me/listings/:id` (6.21) **không có** trường này.
- `reviewCount`: số đánh giá phòng đang hiện của **tin này** (số nguyên từ 0), từ 2026-11-09. Cùng giá trị cho khách và người đăng nhập. Đúng bằng `total` của `GET /listings/:id/reviews` (6.41).
- `ratingAverage`: số sao trung bình của phòng, làm tròn một chữ số thập phân (nửa lên); `null` khi `reviewCount` là 0 (đừng hiện 0 sao). Đây là điểm của **phòng**, khác `reviewCount` và `ratingAverage` của chủ trọ ở hồ sơ (6.31). Bốn danh sách thẻ tin và `/me/listings/:id` **không có** hai trường này.
- `id` của chi tiết là UUID dùng ở đường dẫn của các API đánh giá phòng (`/listings/:id/review`, `/listings/:id/reviews`); đường dẫn đó **không** nhận `slug-mã`.

**Cách tính lượt xem**: mỗi người xem được cộng **một lượt cho mỗi tin trong 30 phút**. Người xem là tài khoản nếu có token hợp lệ, không thì là địa chỉ IP. **Chủ tin mở không được tính.** Tải lại trong 30 phút không làm số tăng. Tin không hiển thị công khai (404) thì không được cộng. Nhiều người dùng chung một IP (ký túc xá, quán cà phê) mà không đăng nhập thì tính chung một lượt mỗi 30 phút.

**Lỗi**: 404 `LISTING_NOT_FOUND` (mã lạ; tin bị ẩn, bị xóa, chủ trọ hết dùng thử và hết gói, tin bị ẩn bớt vì vượt hạn mức, hết hiển thị vì bất kỳ lý do nào, **kể cả với chính chủ** ở route công khai này) · 429 `RATE_LIMITED` (quá 300 lần mỗi phút theo IP, hoặc quá 60 lần mỗi phút nếu đã đăng nhập).

### 6.21 Tin của tôi

`GET /me/listings` · quyền `listing:read`

Mọi tin chưa xóa của chính người gọi, **ở mọi trạng thái kể cả tin đang ẩn**, mới đăng xếp trước. Query: `status` (tùy chọn: `visible`, `hidden_by_owner` hoặc `hidden_by_admin`; giá trị khác là 400), `page`, `pageSize`.

**200 OK**: `{ "items": [...], "total", "page", "pageSize" }`. Mỗi phần tử là tin tóm tắt (6.19) **không có `landlord`**, cộng `status`, `moderationReason`, `viewCount` và `isPublic` (6.18). Đây là danh sách cho trang quản lý tin: dùng `status` để hiện nhãn và nút "Ẩn" hoặc "Hiện", dùng `isPublic` để hiện nhãn "Đang hiện với khách" hoặc "Đang bị ẩn bớt vì vượt hạn mức" cho tin `visible`.

`GET /me/listings/:id` · quyền `listing:read`

**200 OK**: **Tin của chủ trọ** (hình dạng ở 6.18), có đủ mô tả, ảnh, nhà trọ, `status`, `moderationReason` và `isPublic`. Dùng để mở biểu mẫu sửa.

**Lỗi**: 400 `VALIDATION_FAILED` (`status` lạ) · 400 `INVALID_ID` · 404 `LISTING_NOT_FOUND` (không có hoặc đã xóa) · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED`.

### 6.22 Sửa và xóa tin

`PATCH /listings/:id` · quyền `listing:update`

Body có các trường `title`, `description`, `price`, `areaM2`, `deposit`, `availableFrom` với **luật như lúc đăng** (6.18); **mọi trường đều tùy chọn**, trường không gửi thì giữ nguyên, gửi `{}` cũng được. `title`, `description`, `price`, `areaM2` không nhận `null`; `deposit` và `availableFrom` nhận `null` để xóa giá trị. **Không đổi được nhà trọ, trạng thái hay mã** (gửi `propertyId`, `status`, `code` là 400). Sửa được ở **mọi trạng thái**, kể cả tin đang bị admin ẩn. Đổi `title` làm đổi `slug` (link cũ vẫn mở được) và làm mới khóa tìm kiếm.

**200 OK**: Tin của chủ trọ sau khi sửa.

**Lỗi**: 400 `VALIDATION_FAILED` · 400 `INVALID_ID` · 404 `LISTING_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED` · 429 `RATE_LIMITED` (quá 60 lần mỗi giờ). Lỗi thì không có gì bị đổi.

`DELETE /listings/:id` · quyền `listing:delete`

**204 No Content**. **Xóa mềm** ở mọi trạng thái: tin biến khỏi mọi API (công khai, `/me/listings`), và không còn tính vào `listingCount` của nhà trọ nên sau khi xóa hết tin thì xóa được nhà trọ (6.17).

**Lỗi**: 404 `LISTING_NOT_FOUND` (kể cả xóa lần hai) · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED` · 400 `INVALID_ID` · 429 `RATE_LIMITED`.

### 6.23 Ẩn và hiện tin

`POST /listings/:id/hide` · quyền `listing:update` (không có body)
`POST /listings/:id/show` · quyền `listing:update` (không có body)

Chủ trọ tự ẩn tin (ví dụ khi hết phòng) và hiện lại khi còn phòng. Mỗi lần chuyển là **một thao tác nguyên tử** có kiểm trạng thái nguồn:

| Trạng thái hiện tại | `hide` | `show` |
|---|---|---|
| `visible` | thành `hidden_by_owner` | 409 `LISTING_STATE_INVALID` |
| `hidden_by_owner` | 409 `LISTING_STATE_INVALID` | thành `visible` |
| `hidden_by_admin` | 409 `LISTING_STATE_INVALID` | **403 `LISTING_HIDDEN_BY_ADMIN`** |

**200 OK**: Tin của chủ trọ sau khi chuyển (đọc `status` và `isPublic` để cập nhật giao diện; sau `hide`, `isPublic` luôn là `false`).

Cần nhớ:
- Tin `hidden_by_admin` **chủ trọ không tự hiện lại được**: FE hiện nhãn "Bị quản trị viên ẩn", hiển thị `moderationReason` (lý do admin ghi) và ẩn nút "Hiện", thay bằng hướng dẫn liên hệ admin (hệ thống chưa có kháng nghị). Chủ trọ vẫn **sửa được** tin để khắc phục. Khi admin gỡ ẩn, tin về `hidden_by_owner` và chủ trọ hiện lại được. Phía admin ẩn và gỡ ẩn ở mục 6.29.
- Admin ẩn đúng lúc chủ trọ bấm hiện thì **admin luôn thắng**: chủ trọ nhận 403 `LISTING_HIDDEN_BY_ADMIN` và trạng thái cuối là `hidden_by_admin`. FE gặp 409 hoặc 403 ở hai API này thì tải lại tin (`GET /me/listings/:id`) để lấy trạng thái thật.
- Tin `hidden_by_owner` và `hidden_by_admin` biến khỏi danh sách và chi tiết công khai.
- **`hide` không bao giờ bị hạn mức chặn** (kể cả khi hết dùng thử và hết gói). **`show` thì có**: hiện lại là thêm một tin đang hiện nên đi qua cùng cửa hạn mức với đăng tin (6.18). Thứ tự báo lỗi của `show`: 404 `LISTING_NOT_FOUND` hoặc 403 `NOT_RESOURCE_OWNER`, rồi `LISTING_HIDDEN_BY_ADMIN` hoặc 409 `LISTING_STATE_INVALID` (theo bảng trên), rồi 403 `MEMBERSHIP_REQUIRED` (hết dùng thử, không có gói), rồi 403 `LISTING_QUOTA_REACHED` (đủ hạn mức của gói hoặc của kỳ dùng thử). Bị chặn thì tin giữ nguyên `hidden_by_owner`.

**Lỗi**: 409 `LISTING_STATE_INVALID` · 403 `LISTING_HIDDEN_BY_ADMIN` (chỉ `show`) · 403 `MEMBERSHIP_REQUIRED` (chỉ `show`) · 403 `LISTING_QUOTA_REACHED` (chỉ `show`) · 404 `LISTING_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` · 403 `PERMISSION_DENIED` · 400 `INVALID_ID` · 429 `RATE_LIMITED`.

### 6.24 Tham số hệ thống (admin)

Hai tham số nghiệp vụ của kỳ dùng thử miễn phí, admin chỉnh được mà không cần sửa code. Chỉ admin giữ quyền `setting:read` và `setting:update`.

| Khóa (`key`) | Mặc định | Khoảng | Ý nghĩa |
|---|---|---|---|
| `trial_days` | 30 | 0 đến 365 | Số ngày dùng thử của chủ trọ đăng ký **sau** khi đổi. `0` nghĩa là hết dùng thử ngay lúc đăng ký (cách dựng cảnh "hết quyền" khi demo) |
| `trial_listing_limit` | 2 | 0 đến 100 | Số tin đang hiện tối đa trong kỳ dùng thử, áp ngay cho mọi chủ trọ còn trong kỳ |

> **Đã áp vào hành vi (từ 2026-10-19).** `trial_days` quyết định hạn dùng thử của chủ trọ đăng ký sau đó (6.1); `trial_listing_limit` quyết định số tin đang hiện tối đa của chủ trọ còn trong kỳ, kiểm lúc đăng và hiện lại tin (6.18, 6.23). Tin vượt hạn mức bị ẩn bớt khỏi kết quả công khai theo thứ tự đăng (6.19), có hiệu lực ngay khi đổi `trial_listing_limit`. Chủ trọ xem kết quả ở `GET /me/membership` (6.25) và ở cờ `isPublic` của từng tin (6.18). Chủ trọ đang có gói đang chạy dùng hạn mức của gói nên `trial_listing_limit` không ảnh hưởng họ cho đến khi gói hết.

`GET /settings` · quyền `setting:read`

**200 OK**: mảng **đúng hai phần tử** theo thứ tự `trial_days`, `trial_listing_limit` (danh mục cố định, không phân trang):

```json
[
  { "key": "trial_days", "value": 30, "min": 0, "max": 365, "updatedAt": "2026-10-16T03:00:00.000Z", "updatedBy": null },
  { "key": "trial_listing_limit", "value": 2, "min": 0, "max": 100, "updatedAt": "2026-10-16T03:00:00.000Z", "updatedBy": null }
]
```

`PATCH /settings/:key` · quyền `setting:update`. `:key` là `trial_days` hoặc `trial_listing_limit`.

Body: `{ "value": 14 }`. `value` là **số nguyên** (không gửi chuỗi như `"14"` hay số thập phân).

**200 OK**: một phần tử cùng dạng với `GET /settings`, có `updatedAt` là lúc vừa đổi và `updatedBy` là id admin vừa đổi. Lệnh này luôn đọc lại quyền từ cơ sở dữ liệu, nên admin vừa bị khóa bị từ chối ngay dù token còn hạn.

Cần nhớ:
- Dùng `min` và `max` trong chính phản hồi để giới hạn ô nhập, không cứng số trong FE.
- `updatedAt` và `updatedBy` là `null` khi tham số chưa từng được sửa (giá trị lấy từ seed hoặc mặc định). `updatedBy` cũng `null` nếu admin sửa lần cuối đã bị xóa khỏi hệ thống.
- Hệ thống tự dùng giá trị mặc định (30 và 2) nếu dòng tham số bị thiếu hoặc hỏng, nên `GET /settings` không bao giờ 500 vì lý do này.
- Đổi `trial_days` **không** đổi hạn dùng thử của người đã đăng ký; đổi `trial_listing_limit` có hiệu lực ngay cho mọi chủ trọ còn trong kỳ ở lần đăng hoặc hiện lại tin kế tiếp. Hạ hạn mức xuống thấp hơn số tin đang hiện **không đổi `status` của tin nào**, nhưng các tin đăng sau cùng biến khỏi kết quả công khai ngay (6.19) và `isPublic` của chúng thành `false`; đồng thời nó chặn đăng và hiện thêm cho đến khi số tin đang hiện xuống dưới hạn mức mới.

**Lỗi**: 400 `VALIDATION_FAILED` (không phải số nguyên, thiếu `value`, hoặc ngoài khoảng của khóa; `errors` có một dòng `field: "value"`) · 404 `NOT_FOUND` (khóa không có) · 403 `PERMISSION_DENIED` (chủ trọ, người tìm trọ) · 403 `ACCOUNT_LOCKED` · 401 `TOKEN_MISSING`.

### 6.25 Kỳ dùng thử và hạn mức của tôi

`GET /me/membership` · quyền `subscription:read` (chủ trọ có sẵn quyền này, người tìm trọ không có)

Cho chủ trọ biết gói đang chạy (nếu có), kỳ dùng thử còn bao lâu, được hiện bao nhiêu tin, đang hiện bao nhiêu, và có tin nào đang bị ẩn bớt khỏi công khai. Không có tham số: luôn trả số liệu của chính người gọi.

**200 OK**:

```json
{
  "state": "trial",
  "trialEndsAt": "2026-11-18T03:00:00.000Z",
  "trialDaysLeft": 30,
  "subscription": null,
  "listingLimit": 2,
  "visibleCount": 1,
  "remaining": 1,
  "overLimitCount": 0
}
```

Khi chủ trọ đang có gói (`state` là `plan`):

```json
{
  "state": "plan",
  "trialEndsAt": "2026-10-18T03:00:00.000Z",
  "trialDaysLeft": 0,
  "subscription": {
    "orderCode": "k7m2xq9p",
    "planName": "Nâng cao",
    "startsAt": "2026-10-19T03:00:00.000Z",
    "endsAt": "2026-11-18T03:00:00.000Z",
    "daysLeft": 30,
    "paidUntil": "2026-12-18T03:00:00.000Z"
  },
  "listingLimit": 15,
  "visibleCount": 4,
  "remaining": 11,
  "overLimitCount": 0
}
```

| Trường | Ý nghĩa |
|---|---|
| `state` | `plan` (có gói đang chạy), `trial` (không có gói, còn trong kỳ dùng thử) hoặc `expired` (không có gói, hết dùng thử). Có gói đang chạy thì luôn là `plan`, dù dùng thử còn hay hết |
| `trialEndsAt` | Hạn dùng thử, chuỗi ISO 8601 giờ UTC. `null` với tài khoản không có kỳ dùng thử (admin) |
| `trialDaysLeft` | Số ngày dùng thử còn lại, **làm tròn lên** (còn 1 giờ vẫn là 1). `0` khi đã hết. `null` khi `trialEndsAt` là `null`. **Chỉ phụ thuộc `trialEndsAt`, không phụ thuộc `state`**: đang có gói mà dùng thử còn thì vẫn có số ngày |
| `subscription` | Gói đang chạy, hoặc `null` khi không có (xem bảng dưới) |
| `listingLimit` | Số tin `visible` được hiện cùng lúc. Bằng số tin của gói khi `plan`, bằng `trial_listing_limit` khi `trial`, bằng `0` khi `expired` |
| `visibleCount` | Số tin `visible` chưa xóa của chủ trọ, **kể cả tin đang bị ẩn bớt khỏi công khai vì vượt hạn mức** (đúng số mà cửa hạn mức của 6.18 và 6.23 đếm) |
| `remaining` | `listingLimit` trừ `visibleCount`, không âm. Số tin còn đăng hoặc hiện thêm được |
| `overLimitCount` | `visibleCount` trừ `listingLimit`, không âm. Số tin đang bị ẩn bớt khỏi công khai (admin hạ hạn mức; hết dùng thử thì bằng cả `visibleCount`) |

Các trường của `subscription` (chỉ có khi `state` là `plan`):

| Trường | Ý nghĩa |
|---|---|
| `orderCode` | Mã đơn đã mua kỳ đang chạy (cùng `code` ở 6.27) |
| `planName` | Tên gói đã chốt trên đơn |
| `startsAt`, `endsAt` | Hai đầu của kỳ đang chạy, ISO 8601 UTC. Đúng lúc `endsAt` là hết |
| `daysLeft` | Số ngày còn lại của kỳ đang chạy, **làm tròn lên** |
| `paidUntil` | `endsAt` lớn nhất trong mọi kỳ của chủ trọ: **đã trả đến ngày nào**, kể cả các kỳ nối tiếp chưa tới. Bằng `endsAt` khi chưa mua thêm |

Cần nhớ:
- Số liệu tính lúc gọi, không lưu. Sau mỗi lần đăng, ẩn, hiện hoặc xóa tin, hoặc khi admin đổi tham số, FE gọi lại để cập nhật.
- `state` là `expired`: đăng và hiện tin bị 403 `MEMBERSHIP_REQUIRED` và mọi tin của chủ trọ đã biến khỏi công khai. FE hiện lời mời mua gói dẫn tới trang bảng giá (mục 7).
- `overLimitCount` lớn hơn 0 khi còn kỳ dùng thử: FE báo "N tin của bạn đang bị ẩn khỏi khách, hãy ẩn hoặc xóa bớt, hoặc mua gói", và chỉ ra tin nào bằng cờ `isPublic` ở `GET /me/listings` (6.21).
- `remaining` bằng 0 nghĩa là nút "Đăng tin" và "Hiện" sẽ bị 403 `LISTING_QUOTA_REACHED` hoặc `MEMBERSHIP_REQUIRED`. FE có thể tắt sẵn nút kèm lời giải thích, nhưng vẫn phải xử lý hai lỗi này vì số liệu có thể đã đổi.
- `state` là `plan`: hạn mức, `remaining`, `overLimitCount` và `isPublic` đều theo số tin của gói, **thay** hạn mức dùng thử (gói 1 tin trong lúc dùng thử 2 tin thì hạn mức là 1). Gói hết hạn mà dùng thử còn thì `state` về `trial` và `subscription` về `null`. Mua gói **không đổi** `trialEndsAt`.
- Mua thêm khi đang có gói thì kỳ mới nối vào cuối: `endsAt` vẫn là của kỳ đang chạy, chỉ `paidUntil` dời ra. Muốn hiện "gói đến hết ngày ..." thì dùng `paidUntil`.
- Sau khi thanh toán thử xong (6.27), FE gọi lại API này để thấy `state = plan`.
- Admin gọi được (admin có quyền này) nhưng luôn nhận `state` là `expired`, `subscription`, `trialEndsAt` và `trialDaysLeft` là `null`, `listingLimit` là 0: admin không có kỳ dùng thử và không mua được gói.
- Không có giới hạn tần suất riêng cho API này, nhưng đừng gọi lặp mỗi giây.

**Lỗi**: 403 `PERMISSION_DENIED` (người tìm trọ) · 401 `TOKEN_MISSING` (chưa đăng nhập) · 403 `ACCOUNT_LOCKED`.

### 6.26 Bảng giá gói và quản lý gói (admin)

Gói là thứ chủ trọ sẽ mua để có hạn mức tin cao hơn kỳ dùng thử. Bảng giá là công khai; chỉ admin tạo, sửa, tắt, xóa gói (quyền `plan:read`, `plan:create`, `plan:update`, `plan:delete`).

> **Gói đã đổi hạn mức tin (từ 2026-10-19).** Mua gói ở mục 6.27; gói đang chạy thay hạn mức dùng thử (6.25) và tin của chủ trọ hiện lại ngay khi mua xong.

`GET /plans` · **công khai**, không cần đăng nhập

Query: `page`, `pageSize` (mục 2). **200 OK**:

```json
{
  "items": [
    { "id": "01a152f1-93f8-7a52-81cf-e8a1248f09bf", "name": "Cơ bản", "price": 99000, "maxListings": 5, "durationDays": 30 },
    { "id": "01a152f1-93fb-7587-bfe8-eca047ac7e0e", "name": "Nâng cao", "price": 199000, "maxListings": 15, "durationDays": 30 }
  ],
  "total": 3,
  "page": 1,
  "pageSize": 20
}
```

| Trường | Ý nghĩa |
|---|---|
| `id` | Id gói (UUID) |
| `name` | Tên gói, 2 đến 60 ký tự, duy nhất |
| `price` | Giá một kỳ, số nguyên **đồng** (`99000` là 99.000 đ). FE tự định dạng |
| `maxListings` | Số tin được hiện cùng lúc khi gói đang chạy |
| `durationDays` | Số ngày một kỳ (mặc định 30) |

Cần nhớ:
- Chỉ có gói **đang bán**; gói admin đã tắt không hiện. Xếp **giá tăng dần, rồi theo tên**, nên có thể vẽ thẳng từ trái sang phải.
- Không có `isActive` hay mốc thời gian ở API công khai (admin mới thấy).
- Sau `npm run seed` có ba gói mẫu: **Cơ bản** 5 tin 99.000 đ, **Nâng cao** 15 tin 199.000 đ, **Chuyên nghiệp** 50 tin 399.000 đ, mỗi gói 30 ngày. Admin sửa được, nên đừng cứng tên hay giá trong FE.
- Giới hạn 300 lần mỗi phút theo IP (429 `RATE_LIMITED`).

`GET /plans/all` · quyền `plan:read` (chỉ admin)

Query `page`, `pageSize`. Mọi gói **kể cả đã tắt**, cùng thứ tự với bảng giá. Mỗi gói có 8 trường: năm trường của bảng giá cộng `isActive` (boolean), `createdAt`, `updatedAt` (ISO 8601).

`POST /plans` · quyền `plan:create` · `PATCH /plans/:id` · quyền `plan:update` · `DELETE /plans/:id` · quyền `plan:delete`

Ba lệnh ghi này **luôn đọc lại quyền từ cơ sở dữ liệu**, nên admin vừa bị khóa bị từ chối ngay dù token còn hạn (403 `ACCOUNT_LOCKED`).

| Trường (body) | Kiểu | Bắt buộc khi tạo | Luật |
|---|---|---|---|
| `name` | chuỗi | có | 2 đến 60 ký tự sau khi cắt khoảng trắng đầu cuối. Không trùng tên gói khác |
| `price` | số nguyên | có | 0 đến 100.000.000 (đồng). `0` là gói miễn phí |
| `maxListings` | số nguyên | có | 1 đến 1000 |
| `durationDays` | số nguyên | không | 1 đến 365, mặc định 30 |
| `isActive` | boolean | không | Mặc định `true`. `false` là ngừng bán |

- `POST` trả **201** gói ở dạng 8 trường. `PATCH` nhận một hay nhiều trường ở trên, trường nào không gửi thì giữ nguyên (không nhận `null`; thân rỗng là không đổi gì), trả **200** gói sau khi sửa với `updatedAt` mới. `DELETE` trả **204** không thân.
- **Tắt gói** (`PATCH` với `{ "isActive": false }`) là cách ngừng bán: gói biến khỏi bảng giá nhưng vẫn ở `GET /plans/all`. Nên ưu tiên tắt hơn xóa.
- **Xóa** chỉ được khi chưa có đơn nào đặt gói đó (đơn đã hủy cũng tính), ngược lại 409 `PLAN_IN_USE`: FE gợi ý "tắt gói thay vì xóa".
- Sửa giá, số tin hay số ngày chỉ ảnh hưởng đơn tạo **sau đó**; đơn đã tạo giữ nguyên giá, số tin và số ngày của lúc đặt.
- Trường lạ (ví dụ `id`) bị từ chối 400 `VALIDATION_FAILED`.

**Lỗi**: 400 `VALIDATION_FAILED` (giá trị ngoài khoảng, sai kiểu, trường lạ; `errors[].field` chỉ đúng trường) · 400 `INVALID_ID` · 404 `PLAN_NOT_FOUND` (sửa, xóa) · 409 `PLAN_NAME_TAKEN` (tạo, sửa) · 409 `PLAN_IN_USE` (xóa) · 403 `PERMISSION_DENIED` (chủ trọ, người tìm trọ gọi API admin) · 403 `ACCOUNT_LOCKED` (ba lệnh ghi) · 401 `TOKEN_MISSING` · 429 `RATE_LIMITED` (chỉ `GET /plans`).

### 6.27 Đơn mua gói và thanh toán thử

Chủ trọ chọn một gói ở bảng giá (6.26), tạo đơn, rồi bấm thanh toán thử: đơn thành `paid` và có một **kỳ gói**. **Không có tiền thật và không có cổng thanh toán nào**; "đã trả" chỉ nghĩa là chủ trọ tự bấm xác nhận. Mọi API dưới đây cần đăng nhập và **chỉ làm việc trên đơn của chính người gọi**.

> **Gói đã đổi hạn mức tin (từ 2026-10-19).** Thanh toán xong, kỳ gói thay hạn mức dùng thử: `GET /me/membership` có `state = plan` và `subscription` (6.25), chủ trọ hết dùng thử đăng được ngay (hết 403 `MEMBERSHIP_REQUIRED`) và tin của họ hiện lại trong `GET /listings` ngay, không cần chờ gì.

**Ai gọi được.** Chỉ tài khoản **chủ trọ** (`landlord`) tạo được đơn. Người tìm trọ không có quyền đơn nên mọi API đơn trả 403 `PERMISSION_DENIED`. Admin tạo đơn cũng bị 403 `PERMISSION_DENIED` (admin không mua gói); admin xem, thanh toán hay hủy đơn của người khác bị 403 `NOT_RESOURCE_OWNER`, và `GET /orders` của admin luôn rỗng. **Admin muốn xem đơn của mọi chủ trọ thì dùng `GET /orders/all` (mục 6.37).** Chưa đăng nhập là 401.

**Hình dạng một đơn** (dùng chung cho cả năm API):

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01",
  "code": "k7m2xq9p",
  "planId": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02",
  "planName": "Nâng cao",
  "price": 199000,
  "maxListings": 15,
  "durationDays": 30,
  "status": "paid",
  "paidAt": "2026-10-19T03:00:00.000Z",
  "cancelledAt": null,
  "startsAt": "2026-10-19T03:00:00.000Z",
  "endsAt": "2026-11-18T03:00:00.000Z",
  "createdAt": "2026-10-19T02:59:30.000Z"
}
```

| Trường | Ý nghĩa |
|---|---|
| `code` | Mã ngắn 8 ký tự (chữ thường và số) để chủ trọ đối chiếu, duy nhất |
| `planId` | Gói đã chọn |
| `planName`, `price`, `maxListings`, `durationDays` | **Bản chốt của gói tại lúc tạo đơn.** Admin sửa giá, số tin hay số ngày của gói sau đó **không đổi** đơn này. Hiển thị các trường này, đừng tra lại gói |
| `status` | `pending` (chờ thanh toán), `paid` (đã trả), `cancelled` (đã hủy). `paid` và `cancelled` là trạng thái cuối |
| `paidAt` | Lúc bấm thanh toán; `null` khi chưa trả |
| `cancelledAt` | Lúc hủy; `null` khi chưa hủy |
| `startsAt`, `endsAt` | Kỳ gói của đơn `paid` (ISO 8601, UTC); `null` với đơn `pending` và `cancelled` |
| `createdAt` | Lúc tạo đơn |

Không có `userId` trong kết quả: đơn luôn là của người đang đăng nhập.

`POST /orders` · quyền `order:create` và phải là tài khoản chủ trọ

| Trường (body) | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `planId` | chuỗi UUID | có | Id gói lấy từ `GET /plans`. **Chỉ gửi mỗi `planId`**: giá, số tin và số ngày do backend lấy từ gói, trường lạ (ví dụ `price`) bị 400 |

**201 Created**: đơn `pending` (hình dạng ở trên, `paidAt`, `cancelledAt`, `startsAt`, `endsAt` đều `null`). Mỗi chủ trọ chỉ có **tối đa một đơn chờ**: nếu đang có một đơn `pending`, nó tự thành `cancelled` ngay trong lần tạo này. **Lỗi**: 400 `VALIDATION_FAILED` · 403 `PERMISSION_DENIED` · 404 `PLAN_NOT_FOUND` · 409 `PLAN_INACTIVE` (đơn chờ cũ **không** bị hủy khi tạo thất bại) · 401 · 429 `RATE_LIMITED`.

`GET /orders` · quyền `order:read`

Query: `page`, `pageSize` (mục 2) và `status` tùy chọn (`pending`, `paid` hoặc `cancelled`; giá trị khác là 400 `VALIDATION_FAILED`). **200 OK**: `{ items, total, page, pageSize }` gồm đơn của **chính người gọi**, **mới nhất trước**. Đây là lịch sử đơn.

`GET /orders/:id` · quyền `order:read`

**200 OK**: một đơn. **Lỗi**: 400 `INVALID_ID` · 404 `ORDER_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` (đơn của người khác, kể cả admin).

`POST /orders/:id/pay` · quyền `order:create` · không có body

Thanh toán thử. **200 OK**: đơn `paid` kèm `startsAt` và `endsAt`. Đơn thành `paid` và kỳ gói được tạo **cùng một lúc hoặc không gì cả**.
- **Kỳ nối tiếp.** `startsAt` là thời điểm lớn hơn giữa lúc bấm thanh toán và `endsAt` lớn nhất của các kỳ trước của chủ trọ. Chưa có gói (hoặc gói cũ đã hết) thì kỳ bắt đầu ngay; đang có gói thì kỳ mới **nối vào cuối** kỳ đang chạy (kể cả khi mua gói khác), không chồng, không hở. `endsAt` là `startsAt` cộng đúng `durationDays` ngày (đã chốt trên đơn), chính xác đến mili giây.
- **Bấm hai lần an toàn.** Thanh toán một đơn đã `paid` trả 200 với đúng kết quả lần trước và **không tạo kỳ mới**; bấm đồng thời nhiều lần cũng chỉ tạo một kỳ. FE vẫn nên khóa nút khi đang gửi.
- **Lỗi** (theo thứ tự kiểm): 400 `INVALID_ID` · 404 `ORDER_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` · 409 `ORDER_STATE_INVALID` (đơn đã `cancelled`) · 409 `PLAN_INACTIVE` (gói đã bị tắt sau khi đặt; đơn vẫn `pending`, cho chủ trọ hủy rồi chọn gói khác) · 403 `PERMISSION_DENIED` · 401 · 429.

`POST /orders/:id/cancel` · quyền `order:cancel` · không có body

Hủy đơn chưa trả. **200 OK**: đơn `cancelled` có `cancelledAt`. Hủy lại đơn đã `cancelled` vẫn 200 với đúng kết quả cũ. Đơn `paid` **không hủy được**: 409 `ORDER_STATE_INVALID` (hoàn tiền chưa có trong bản này). Hủy đơn không đổi hạn mức tin. **Lỗi**: 400 `INVALID_ID` · 404 `ORDER_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` · 409 `ORDER_STATE_INVALID` · 403 `PERMISSION_DENIED` · 401 · 429.

Cần nhớ:
- **Đơn chờ không tự hết hạn.** Một đơn `pending` bỏ dở nằm đó cho đến khi chủ trọ hủy hoặc tạo đơn mới. Vào lại trang mua gói thì nên gọi `GET /orders?status=pending` và hỏi "tiếp tục thanh toán" hoặc "hủy".
- **Chưa có API riêng cho kỳ gói.** Gói đang chạy và đã trả đến ngày nào xem ở `subscription` của `GET /me/membership` (6.25: `endsAt` của kỳ đang chạy, `paidUntil` của kỳ cuối cùng); lịch sử từng kỳ đọc ở `startsAt`, `endsAt` của các đơn `paid`.
- **Nâng gói phải chờ.** Mọi đơn đã trả đều nối vào cuối kỳ cuối cùng, kể cả khi là gói khác. Chủ trọ đang có gói 5 tin mua gói 15 tin thì hạn mức 15 chỉ có hiệu lực từ lúc kỳ 5 tin hết; không có đổi gói ngay, không cắt gói cũ, không hoàn tiền. FE nên nói rõ điều này ở bước xác nhận đơn khi `subscription` khác `null`.
- `paid` **không chứng minh đã thu tiền** (đây là thanh toán thử). Đừng hiển thị như biên lai thật.
- Ba lệnh ghi (`POST /orders`, `/pay`, `/cancel`) giới hạn 30 lần mỗi giờ cho mỗi API theo người dùng (429 `RATE_LIMITED`, mục 3).
- **Thanh toán thành công báo cho admin** (từ 2026-12-01, mục 6.46): đơn vừa thành `paid` thì mọi admin chưa bị xóa tài khoản (kể cả admin đang bị khóa) nhận một thông báo `order_paid`, ghi **trong cùng giao dịch** với đơn và kỳ gói. Chỉ lần thanh toán thật sự đổi đơn sang `paid` mới sinh thông báo: bấm lần hai, bấm đồng thời, hủy đơn và mọi lỗi (`ORDER_STATE_INVALID`, `PLAN_INACTIVE`, 403, 404) đều không sinh. Phản hồi của `POST /orders/:id/pay` **không đổi** một trường nào. Nếu việc ghi thông báo lỗi thì đơn cũng không thành `paid` và API trả lỗi.

### 6.28 Ảnh của tin

Chủ trọ tải ảnh lên từng tin, **tối đa 5 ảnh mỗi tin**. Từ 2026-11-02 ảnh đầu tiên gửi **cùng lúc đăng tin** (6.18); API này dùng để **thêm ảnh sau** cho tin đã đăng, kể cả tin cũ chưa có ảnh. Ảnh có `position` nhỏ nhất là **ảnh bìa** (`coverImageUrl` ở danh sách). Ảnh được phục vụ công khai ở một đường dẫn riêng. Ảnh không được nén hay đổi kích thước (mục 9).

`POST /listings/:id/images` · quyền `listing:update` (chỉ chủ tin) · gửi **`multipart/form-data`**

| Phần của form | Kiểu | Bắt buộc | Luật |
|---|---|---|---|
| `file` | tệp ảnh | có | Đúng **một** tệp, tên trường đúng là `file`. JPEG, PNG hoặc WebP, nhận ra bằng **nội dung tệp** (đuôi tên và `Content-Type` do trình duyệt gửi không được tin). Tối đa `MAX_UPLOAD_BYTES` byte mỗi ảnh (mặc định 5 MiB) |

```js
const form = new FormData();
form.append('file', fileInput.files[0]);
const res = await fetch(`${API}/listings/${listingId}/images`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${accessToken}` }, // KHÔNG tự đặt Content-Type: trình duyệt tự thêm boundary
  body: form,
});
```

**201 Created**:

```json
{ "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d04", "position": 0, "url": "/api/v1/media/public/3f1c2a9e-7b4d-4e0a-9c15-8d6e2b7a1f40.png" }
```

`position` là vị trí trống nhỏ nhất từ 0 đến 4 (xóa một ảnh rồi tải ảnh mới thì ảnh mới lấp đúng chỗ trống). `url` là đường dẫn tương đối: FE nối với địa chỉ API rồi gán thẳng vào `<img src>`.

**Thứ tự báo lỗi**: 413 `PAYLOAD_TOO_LARGE` (ảnh quá dung lượng) trước, rồi 404 `LISTING_NOT_FOUND` hoặc 403 `NOT_RESOURCE_OWNER`, rồi 400 `IMAGE_INVALID`, rồi 409 `LISTING_IMAGE_LIMIT` (đã đủ 5 ảnh). Ngoài ra: 400 `INVALID_ID` · 403 `PERMISSION_DENIED` (người tìm trọ) · 401 · 429 `RATE_LIMITED` (60 lần mỗi giờ).

`DELETE /listings/:id/images/:imageId` · quyền `listing:update` (chỉ chủ tin)

**204 No Content**, không có thân. Ảnh nhỏ nhất còn lại trở thành ảnh bìa. **Không xóa được ảnh cuối cùng của tin (từ 2026-11-02)**: tin chỉ còn một ảnh thì nhận **409 `LISTING_IMAGE_REQUIRED`**, dòng ảnh và tệp còn nguyên. Muốn thay ảnh duy nhất: tải ảnh mới lên trước (`POST /listings/:id/images`), rồi mới xóa ảnh cũ. **Lỗi**, theo thứ tự kiểm: 404 `LISTING_NOT_FOUND` · 403 `NOT_RESOURCE_OWNER` · 404 `NOT_FOUND` (ảnh không có, đã xóa hoặc không thuộc tin này) · 409 `LISTING_IMAGE_REQUIRED` (đây là ảnh cuối) · 400 `INVALID_ID` · 403 `PERMISSION_DENIED` · 401.

`GET /api/v1/media/public/<uuid>.<đuôi>` · công khai, **không cần token**

Đây là `url` trong phản hồi, dùng thẳng cho thẻ `<img>`. Trả tệp ảnh với `Content-Type` đúng loại (`image/jpeg`, `image/png`, `image/webp`), `Cache-Control: public, max-age=86400` và `X-Content-Type-Options: nosniff`. **Chỉ phục vụ ảnh của tin đang hiện công khai** (đúng điều kiện ở 6.19): tin bị ẩn, bị xóa, chủ trọ bị khóa, hết dùng thử và hết gói, hoặc tin bị ẩn bớt vì vượt hạn mức thì ảnh trả **404 `NOT_FOUND`**. Lỗi 404 không bị cache.

Cần nhớ:
- Tải ảnh được vào tin ở **mọi trạng thái**, kể cả tin đang ẩn và tin bị admin ẩn, và **không bị cửa hạn mức chặn** (như sửa tin), kể cả khi hết dùng thử.
- Hai lần tải đồng thời khi tin chỉ còn một chỗ thì đúng một lần thành công, lần kia nhận 409 `LISTING_IMAGE_LIMIT`.
- Gửi từ 2 đến 5 tệp trong một yêu cầu là 400 `IMAGE_INVALID`; gửi **hơn 5 tệp** bị chặn sớm hơn với 400 `BAD_REQUEST` chung; form hỏng (thân bị cắt, thiếu ranh giới) cũng là 400 `BAD_REQUEST`. FE chỉ cần gửi từng ảnh một (muốn gửi nhiều ảnh trong một lần thì dùng đăng tin, 6.18).
- Không có API đổi thứ tự ảnh: muốn đổi ảnh bìa thì xóa ảnh bìa (ảnh kế tiếp thành bìa) hoặc tải ảnh mới lên rồi xóa ảnh cũ. Vì tin không bao giờ xuống 0 ảnh qua API, **không xóa ảnh trước khi tải ảnh thay thế** nếu tin chỉ có một ảnh.
- Hai lần xóa đồng thời hai ảnh của tin có đúng 2 ảnh thì đúng một lần 204, lần kia 409 `LISTING_IMAGE_REQUIRED`. Hai lần xóa cùng một ảnh thì một lần 204, lần kia 404 `NOT_FOUND`.
- **Tin cũ chưa có ảnh nào** (đăng trước 2026-11-02, như một tin của `bao.pham` trong dữ liệu demo) không bị đụng: vẫn tải ảnh lên được, và chưa có ảnh thì cũng chẳng có gì để xóa (xóa một `imageId` bất kỳ là 404 `NOT_FOUND`). Tin cũ **chỉ còn một ảnh** thì cũng không xóa được ảnh đó xuống 0.
- Ảnh của tin bị ẩn nằm trong bộ nhớ đệm trình duyệt tối đa một ngày. Chủ trọ **không xem được ảnh của tin đang ẩn của chính mình** qua đường này (thẻ `<img>` không gửi token); hiện lại tin là thấy.
- Xóa mềm tin giữ nguyên ảnh (ổ đĩa chỉ tăng). Ảnh được kiểm bằng nội dung tệp, tên tệp do backend đặt, không thể đi ra ngoài thư mục lưu ảnh.

### 6.29 Kiểm duyệt tin (admin)

Admin tìm tin của mọi chủ trọ, ẩn tin vi phạm kèm lý do và gỡ ẩn khi chủ trọ đã sửa. Cả ba API cần quyền `listing:moderate` (chỉ admin giữ). Chủ trọ và người tìm trọ gọi bị 403 `PERMISSION_DENIED`; không có token thì 401 `TOKEN_MISSING`. Không có bước duyệt trước khi tin hiện: admin chỉ xử lý sau khi tin đã đăng.

`GET /moderation/listings` · quyền `listing:moderate`

Danh sách tin để kiểm duyệt: **mọi trạng thái, kể cả tin đang ẩn và tin của chủ trọ đã hết dùng thử**, chỉ bỏ tin đã xóa mềm, mới đăng xếp trước. Đây là danh sách riêng của admin, **không** theo luật hiển thị công khai ở 6.19.

| Query | Kiểu | Luật |
|---|---|---|
| `status` | chuỗi, tùy chọn | `visible`, `hidden_by_owner` hoặc `hidden_by_admin`. Giá trị khác là 400 `VALIDATION_FAILED` |
| `landlordId` | UUID, tùy chọn | Chỉ tin của chủ trọ này. Không phải UUID là 400 `VALIDATION_FAILED` |
| `q` | chuỗi, tùy chọn | Từ khóa giống 6.19: không dấu, không phân biệt hoa thường, mỗi từ phải khớp (tối đa 6 từ). Tìm trong tiêu đề, tên nhà trọ, địa chỉ và tên phường. Ký tự `%`, `_` và `\` chỉ khớp chính nó |
| `page`, `pageSize` | số | Như mọi danh sách: `page` từ 1, `pageSize` từ 1 đến 50 (mặc định 20) |

**200 OK**: `{ "items": [...], "total", "page", "pageSize" }`. Mỗi phần tử là một **Mục kiểm duyệt**:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03",
  "code": "k7m2xq9p",
  "slug": "phong-dep-co-gac-gan-cho-ben-thanh",
  "title": "Phòng đẹp có gác gần chợ Bến Thành",
  "price": 3500000,
  "areaM2": 22.5,
  "deposit": 3500000,
  "availableFrom": "2026-11-01",
  "coverImageUrl": null,
  "ward": { "code": "26743", "name": "Phường Bến Thành" },
  "addressText": "12 Lê Lợi",
  "fullAddress": "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh",
  "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Anh Nam" },
  "createdAt": "2026-10-20T03:00:00.000Z",
  "status": "hidden_by_admin",
  "moderationReason": "Ảnh không đúng thực tế",
  "viewCount": 12
}
```

Đó là tin tóm tắt (6.19) có `landlord` nhưng **không có số điện thoại**, cộng ba trường: `status`; `moderationReason` (lý do ẩn gần nhất, chỉ có giá trị khi `status` là `hidden_by_admin`, ngược lại `null`); `viewCount`. **Không có `isPublic`** (cờ đó dành cho chủ trọ, 6.18).

`POST /moderation/listings/:id/hide` · quyền `listing:moderate` · cần đăng nhập còn mới
`POST /moderation/listings/:id/unhide` · quyền `listing:moderate` · cần đăng nhập còn mới

Body: `{ "reason": "..." }`. `reason` bắt buộc, **1 đến 500 ký tự sau khi cắt khoảng trắng đầu cuối**: thiếu, rỗng, toàn khoảng trắng hay dài hơn là 400 `VALIDATION_FAILED` (`errors[].field` là `reason`). Không nhận trường nào khác.

| Trạng thái hiện tại | `hide` | `unhide` |
|---|---|---|
| `visible` | thành `hidden_by_admin` | 409 `LISTING_STATE_INVALID` |
| `hidden_by_owner` | thành `hidden_by_admin` | 409 `LISTING_STATE_INVALID` |
| `hidden_by_admin` | 409 `LISTING_STATE_INVALID` | thành `hidden_by_owner` |

**200 OK**: Mục kiểm duyệt sau khi chuyển.

**Lỗi**: 400 `VALIDATION_FAILED` · 400 `INVALID_ID` · 404 `LISTING_NOT_FOUND` (tin không có hoặc đã xóa mềm) · 409 `LISTING_STATE_INVALID` · 403 `PERMISSION_DENIED` · 403 `ACCOUNT_LOCKED` · 401.

Cần nhớ:
- "Cần đăng nhập còn mới" nghĩa là backend đọc lại tài khoản admin từ cơ sở dữ liệu cho hai API ghi này (như khóa tài khoản ở 6.10): admin vừa bị khóa hay vừa mất quyền bị từ chối ngay, không đợi access token hết hạn. `GET /moderation/listings` thì theo quyền trong token như các API đọc khác.
- Mỗi lần ẩn hoặc gỡ ẩn ghi **một dòng lịch sử kiểm duyệt** (người làm, tin, hành động, lý do) trong cùng giao dịch với việc đổi trạng thái. Chưa có API đọc lịch sử này (mục 9).
- `unhide` đưa tin về `hidden_by_owner`, **không** về `visible`: chủ trọ tự bấm "Hiện" lại, và lúc đó tin đi qua cửa hạn mức như mọi lần hiện tin (6.23). Sau `unhide` chủ trọ chỉ thấy nhãn "Bị quản trị viên ẩn" biến mất.
- Lệnh ẩn nhận cả hai trạng thái nguồn. Admin ẩn đúng lúc chủ trọ bấm ẩn hoặc hiện thì **admin luôn thắng** (6.23). Hai admin ẩn cùng một tin cùng lúc thì một người nhận 200, người kia nhận 409 `LISTING_STATE_INVALID` và chỉ có đúng một dòng lịch sử.
- Tin bị ẩn biến khỏi danh sách, chi tiết và ảnh công khai ngay (6.19, 6.20, 6.28). Chủ trọ thấy `status` là `hidden_by_admin` kèm `moderationReason` ở 6.21 và vẫn sửa được tin.
- Admin **không sửa hay xóa tin của người khác** (kiểm chủ sở hữu, 403 `NOT_RESOURCE_OWNER`): admin chỉ ẩn và gỡ ẩn.
- **Ẩn tin báo cho chủ trọ** (từ 2026-12-01, mục 6.46): mỗi lần `hide` đổi đúng một dòng thì chủ trọ của tin nhận một thông báo `listing_hidden` kèm tiêu đề tin và **lý do admin nhập**, ghi trong cùng giao dịch với việc ẩn và dòng lịch sử. Ẩn lần nữa sau khi gỡ ẩn là thông báo mới. **Gỡ ẩn không sinh thông báo.** `hide` bị từ chối (404, 409) không sinh. Chủ trọ đã bị xóa tài khoản không có thông báo; chủ trọ đang bị khóa vẫn có (mở khóa xem lại). Phản hồi của `hide` và `unhide` **không đổi** một trường nào. Admin ẩn tin còn khóa dòng chủ trọ trước khi đổi tin, nên hiếm khi có thể phải chờ ngắn nếu chủ trọ đang đăng hay hiện tin đúng lúc đó.

### 6.30 Quản lý phường, xã, đặc khu và tiện ích (admin)

Danh sách đọc công khai ở 6.15 và 6.16. Phần ghi (thêm, đổi tên, xóa) chỉ admin giữ quyền `catalog:create`, `catalog:update`, `catalog:delete`. Chủ trọ và người tìm trọ gọi bị 403 `PERMISSION_DENIED`; không có token thì 401 `TOKEN_MISSING`. Hai danh sách ngắn, dùng cho ô chọn, nên **không phân trang**.

| API | Quyền | Body | Kết quả |
|---|---|---|---|
| `POST /wards` | `catalog:create` | `code`, `name`, `provinceCode`, `provinceName` (không nhận hộp) | 201, một phường kèm `bounds: null` |
| `PATCH /wards/:code` | `catalog:update` | `name?`, `provinceName?` | 200, phường sau khi sửa, `bounds` giữ nguyên |
| `DELETE /wards/:code` | `catalog:delete` | không | 204 |
| `POST /amenities` | `catalog:create` | `key`, `name` | 201, một tiện ích |
| `PATCH /amenities/:key` | `catalog:update` | `name` | 200, tiện ích sau khi sửa |
| `DELETE /amenities/:key` | `catalog:delete` | không | 204 |

Phản hồi là đúng hình dạng của 6.15 (`code`, `name`, `provinceCode`, `provinceName`, `bounds`) và 6.16 (`key`, `name`). Phường admin vừa tạo có `bounds: null`; API không nhận hộp, và `PATCH` giữ nguyên `bounds` của phường (hộp là dữ kiện danh mục, chỉ migration và seed ghi).

Luật dữ liệu:
- **Phường**: `code` đúng 5 chữ số; `provinceCode` đúng 2 chữ số; `name` và `provinceName` từ 2 đến 100 ký tự sau khi cắt khoảng trắng. `name` là tên đầy đủ kèm loại đơn vị ("Phường Bến Thành"). **Không có trường quận huyện**: trường lạ bị 400. `code` và `provinceCode` là khóa của dòng, **không đổi được** (gửi chúng ở `PATCH` là 400). `PATCH` với thân rỗng trả 200 và không đổi gì.
- **Tiện ích**: `key` gồm chữ thường, số, gạch dưới, bắt đầu bằng chữ, dài 2 đến 30 ký tự; `name` từ 2 đến 50 ký tự. `PATCH` bắt buộc có `name`; khóa không đổi được.

**Lỗi**: 400 `VALIDATION_FAILED` · 409 `CATALOG_CODE_TAKEN` (tạo trùng mã phường hoặc khóa tiện ích, kể cả mã do seed tạo) · 409 `CATALOG_IN_USE` (xóa mục còn nhà trọ đang dùng, **kể cả nhà trọ đã xóa mềm**) · 404 `NOT_FOUND` (phường hoặc tiện ích không có, kể cả mã hay khóa rác) · 403 `PERMISSION_DENIED` · 401.

Cần nhớ:
- **Đổi tên phường làm mới tìm kiếm**: trong cùng giao dịch với việc đổi tên, backend dựng lại từ khóa tìm kiếm của mọi tin chưa xóa thuộc phường đó. Ngay sau `PATCH`, tìm theo tên mới ra tin (6.19) và tìm theo tên cũ không còn ra nữa. `fullAddress` ghép lúc đọc nên cũng đổi ngay ở nhà trọ, tin công khai và tin của chủ trọ. Chỉ đổi `provinceName` thì từ khóa không đổi.
- Xóa bị chặn khi còn nhà trọ dùng, nên gặp 409 `CATALOG_IN_USE` thì báo "mục này đang được nhà trọ sử dụng nên chưa thể xóa". Nhà trọ đã xóa mềm vẫn giữ tham chiếu, nên một phường hay tiện ích từng được dùng thì không bao giờ xóa được.
- Danh sách công khai (6.15, 6.16) thấy thay đổi ngay. FE đang lưu tạm danh sách trong phiên thì nên tải lại sau khi admin sửa.
- `npm run seed` chỉ thêm dòng còn thiếu, nên phường hoặc tiện ích mẫu mà admin đã xóa sẽ quay lại ở lần chạy seed sau; tên admin đã sửa thì seed không ghi đè. Ngoại lệ có chủ đích: hộp (`bounds`) của phường đã có mà còn rỗng thì seed điền (hộp đã có giá trị thì không bao giờ ghi đè); phường admin thêm giữ `bounds: null`.

### 6.31 Hồ sơ công khai của chủ trọ

`GET /landlords/:id` · công khai, **đọc đăng nhập tùy chọn**

`:id` là id của chủ trọ, lấy từ `landlord.id` trong danh sách và chi tiết tin công khai (6.19, 6.20). Khách xem được. **Gửi kèm `Authorization: Bearer <accessToken>` nếu người dùng đã đăng nhập**, để biết họ đã theo dõi chủ trọ này chưa. Khách, token sai hoặc token hết hạn vẫn nhận 200 và `isFollowing` là `null`, **không bao giờ 401**. Phản hồi có `Cache-Control: private, no-store` (nội dung đổi theo người xem), đừng cho proxy hay CDN cache.

**200 OK**: đúng **chín trường** (hai trường `reviewCount` và `ratingAverage` thêm ngày 2026-11-07, mục 6.40).

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01",
  "name": "Anh Nam",
  "joinedAt": "2026-10-05T03:00:00.000Z",
  "followerCount": 12,
  "totalViewCount": 1840,
  "publicListingCount": 2,
  "reviewCount": 12,
  "ratingAverage": 4.3,
  "isFollowing": false
}
```

| Trường | Ý nghĩa |
|---|---|
| `id` | Id của chủ trọ |
| `name` | Tên hiển thị. `null` khi chủ trọ chưa đặt tên (FE hiện "Chủ trọ") |
| `joinedAt` | Lúc chủ trọ đăng ký (ISO 8601, UTC) |
| `followerCount` | Số người đang theo dõi, mỗi người tính một lần. Chỉ tính tài khoản đang hoạt động: người theo dõi bị khóa hoặc bị xóa thì số giảm ngay, được mở khóa thì số trở lại |
| `totalViewCount` | Tổng lượt xem của mọi tin của chủ trọ, **kể cả tin đang ẩn và tin đã xóa**. Số này không giảm khi chủ trọ ẩn hay xóa tin, khi hết dùng thử hay hết gói |
| `publicListingCount` | Số tin của chủ trọ đang hiện công khai ngay lúc đọc, luôn bằng số tin của chủ trọ đó mà `GET /listings` trả (cộng mọi trang). Chủ trọ hết dùng thử và hết gói thì là `0` nhưng hồ sơ vẫn xem được |
| `reviewCount` | Số đánh giá đang hiện của người viết đang hoạt động (số nguyên từ 0). Luôn bằng `total` của `GET /landlords/:id/reviews` (6.40). Đánh giá bị admin ẩn, hay của người viết bị khóa hoặc đã xóa, không tính; được mở khóa thì trở lại |
| `ratingAverage` | Số sao trung bình của đúng các đánh giá đó, **làm tròn một chữ số thập phân** (4,35 làm tròn thành 4,4); `null` khi `reviewCount` là 0 (chưa có đánh giá, đừng hiện 0 sao). FE tự định dạng một chữ số thập phân vì JSON không phân biệt `4` và `4.0`. Hiện kèm `reviewCount`: một đánh giá duy nhất làm điểm trung bình thành chính nó |
| `isFollowing` | `null` với khách; `true` hoặc `false` với người đã đăng nhập (chủ trọ xem hồ sơ của chính mình thì là `false`) |

Hồ sơ **không có** email, số điện thoại hay danh sách người theo dõi, và không ai biết ai đang theo dõi chủ trọ. Mở hồ sơ không cộng lượt xem nào.

**Lỗi**: 404 `LANDLORD_NOT_FOUND` (id không phải chủ trọ đang hoạt động: không có, là tài khoản người tìm trọ hoặc admin, chủ trọ đang bị khóa hoặc đã xóa mềm; chủ trọ được mở khóa thì hồ sơ trở lại với số cũ) · 400 `INVALID_ID` (id không phải UUID) · 429 `RATE_LIMITED` (quá 300 lần mỗi phút theo IP).

Cần nhớ:
- **Các số tính lúc mở hồ sơ**, không lưu sẵn, nên đổi ngay khi có người theo dõi bị khóa, tin bị ẩn hay xóa, chủ trọ hết gói. Các số được đọc không cùng một thời điểm chính xác, nên có thể lệch nhau vài mili giây.
- **`totalViewCount` khác tổng `viewCount` trong `GET /me/listings`**, vì tổng này gồm cả tin đã ẩn và đã xóa. FE đừng tự cộng để đối chiếu.
- **Nút theo dõi** gọi `POST` hoặc `DELETE /landlords/:id/follow` (mục 6.32); hai API đó trả luôn hồ sơ mới.
- **Danh sách tin đang hiện của chủ trọ** là API riêng, `GET /landlords/:id/listings` (mục 6.36). Hồ sơ vẫn đúng chín trường, không nhúng danh sách; `publicListingCount` luôn bằng `total` của API kia.
- **Danh sách đánh giá** là API riêng, `GET /landlords/:id/reviews` (mục 6.40); `reviewCount` luôn bằng `total` của API đó. Hồ sơ chỉ có hai con số, không nhúng danh sách đánh giá.

### 6.32 Theo dõi và bỏ theo dõi chủ trọ

`POST /landlords/:id/follow` · cần quyền `follow:create`
`DELETE /landlords/:id/follow` · cần quyền `follow:delete`

Mặc định chỉ tài khoản **`tenant`** (người tìm trọ) giữ hai quyền này. `:id` là id của chủ trọ (cùng id với 6.31). **Không có body** (nếu gửi kèm thì bị bỏ qua): người theo dõi luôn là người trong access token.

**200 OK** (cả hai API, kể cả khi gọi lại): hồ sơ mới của chủ trọ, cùng đúng chín trường như 6.31, được đọc lại **sau khi ghi** với người gọi là người xem. Sau `POST` thì `isFollowing` là `true`, sau `DELETE` thì là `false`, và `followerCount` đã cập nhật. FE gán thẳng kết quả vào trang hồ sơ, **không cần gọi lại `GET`**. Phản hồi có `Cache-Control: private, no-store`. Lưu ý là 200, không phải 201, vì gọi lại không tạo thêm gì.

| Lỗi | Khi nào |
|---|---|
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập hoặc token hết hạn (khác với 6.31, hai API này **bắt buộc** đăng nhập) |
| 403 `PERMISSION_DENIED` | Không có quyền: chủ trọ và admin theo mặc định. **Admin giữ mọi quyền nhưng vẫn bị 403**: admin không theo dõi ai |
| 400 `INVALID_ID` | `:id` không phải UUID |
| 409 `CANNOT_FOLLOW_SELF` | Chỉ `POST`: `:id` là chính người gọi |
| 404 `LANDLORD_NOT_FOUND` | `:id` không phải chủ trọ đang hoạt động (không có, là người tìm trọ hoặc admin, chủ trọ bị khóa hoặc đã xóa mềm) |
| 429 `RATE_LIMITED` | Quá 60 lần mỗi giờ cho mỗi API theo người dùng (mục 3) |

Cần nhớ:
- **Gọi lại luôn an toàn.** `POST` khi đã theo dõi vẫn 200 và số không đổi; `DELETE` khi chưa theo dõi vẫn 200. Bấm đúp hay thử lại khi mạng chậm không làm sai số, kể cả khi nhiều lần gọi chạy cùng lúc. Mỗi người chỉ được tính một lần cho mỗi chủ trọ.
- **Ẩn nút theo dõi** khi `permissions` trong `GET /auth/me` không có `follow:create` (chủ trọ, admin) và trên hồ sơ của chính mình. Khách thì giữ nút nhưng dẫn tới đăng nhập. Backend vẫn là nơi kiểm cuối: gặp 403 thì báo không đủ quyền.
- **Chủ trọ bị khóa** thì cả hồ sơ, theo dõi và bỏ theo dõi đều 404 `LANDLORD_NOT_FOUND`. Người đã theo dõi không mất dòng theo dõi: chủ trọ được mở khóa thì họ vẫn đang theo dõi và số trở lại như cũ. Gặp 404 khi bấm nút thì báo "chủ trọ không còn" và cập nhật lại trang.
- **Số người theo dõi chỉ tính tài khoản đang hoạt động**, nên một người theo dõi bị khóa làm số giảm dù họ không bấm bỏ theo dõi.
- Thứ tự kiểm lỗi: đăng nhập và quyền (401, 403), rồi `INVALID_ID` (400), rồi tự theo dõi (409), rồi chủ trọ (404). Riêng admin: id sai định dạng nhận 400 chứ không phải 403.
- **Theo dõi báo chủ trọ** (từ 2026-12-01, mục 6.46): `POST` chèn một dòng theo dõi **mới** thì chủ trọ nhận một thông báo `new_follower` ẩn danh (không tên, không id người theo dõi), ghi trong cùng giao dịch với dòng theo dõi. `POST` lặp, và bỏ theo dõi rồi theo dõi lại, không sinh thêm: mỗi người theo dõi tối đa một thông báo cho mỗi chủ trọ, mãi mãi; `DELETE` không xóa thông báo nào. Chủ trọ đã tắt loại này thì không có thông báo nhưng theo dõi vẫn 200. Phản hồi, mã trạng thái và lỗi của hai API không đổi.
- **Chưa có** danh sách "đang theo dõi" của người tìm trọ, danh sách người theo dõi cho chủ trọ, hay thông báo khi chủ trọ đăng tin mới (đã hoãn).

### 6.33 Lưu tin yêu thích

`POST /listings/:id/favorite` · cần quyền `favorite:create`
`DELETE /listings/:id/favorite` · cần quyền `favorite:delete`
`GET /me/favorites` · cần quyền `favorite:read`

Mặc định chỉ tài khoản **`tenant`** (người tìm trọ) giữ ba quyền này. `:id` là **`id`** của tin (không phải `slug-mã`), lấy từ danh sách và chi tiết tin công khai (6.19, 6.20). `POST` và `DELETE` **không có body** (nếu gửi kèm thì bị bỏ qua): người lưu luôn là người trong access token. Cả ba phản hồi có `Cache-Control: private, no-store`.

#### Lưu và bỏ lưu

**200 OK** (kể cả khi gọi lại): `{ "listingId": "<id ở đường dẫn>", "isFavorite": true }` sau `POST`, và `isFavorite: false` sau `DELETE`. Lưu ý là 200, không phải 201, vì gọi lại không tạo thêm gì. `isFavorite` trong kết quả là hằng theo hành động: FE gán thẳng vào nút tim, **không cần gọi lại `GET`**.

| Lỗi | Khi nào |
|---|---|
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập hoặc token hết hạn (cả ba API **bắt buộc** đăng nhập, khác với 6.19 và 6.20) |
| 403 `PERMISSION_DENIED` | Không có quyền: chủ trọ theo mặc định. **Admin giữ mọi quyền nhưng vẫn bị 403**: admin không lưu tin |
| 400 `INVALID_ID` | `:id` không phải UUID |
| 404 `LISTING_NOT_FOUND` | Chỉ `POST`: tin không hiện công khai (không có, đã xóa, bị chủ trọ hoặc admin ẩn, chủ trọ bị khóa, chủ trọ hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức). Cùng mã với chi tiết tin, để không ai dò được tin đang ẩn |
| 429 `RATE_LIMITED` | Quá 120 lần mỗi giờ cho mỗi API theo người dùng (mục 3) |

#### Danh sách tin đã lưu

`GET /me/favorites?page=1&pageSize=20`

**200 OK**: `{ "items": [...], "total": 2, "page": 1, "pageSize": 20 }`, quy ước phân trang ở mục 2. Tin **mới lưu nằm trên**. Không có bộ lọc hay `sort`; gửi tham số lạ là 400. Mỗi phần tử là đúng **tin tóm tắt của 6.19** (cùng các trường, `fullAddress`, `coverImageUrl`, `slug` giống hệt), cộng hai trường:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d9f",
  "code": "k7m2xq9p",
  "slug": "phong-dep-co-gac-gan-cho-ben-thanh",
  "title": "Phòng đẹp có gác gần chợ Bến Thành",
  "price": 3500000,
  "areaM2": 22.5,
  "deposit": 3500000,
  "availableFrom": "2026-11-01",
  "coverImageUrl": null,
  "ward": { "code": "26743", "name": "Phường Bến Thành" },
  "addressText": "12 Lê Lợi",
  "fullAddress": "12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh",
  "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Anh Nam" },
  "createdAt": "2026-10-16T04:20:11.000Z",
  "favoritedAt": "2026-10-21T03:00:00.000Z",
  "isFavorite": true
}
```

| Trường | Ý nghĩa |
|---|---|
| `favoritedAt` | Lúc người dùng lưu tin (ISO 8601, UTC). Danh sách xếp theo trường này, mới nhất trước |
| `isFavorite` | Luôn `true` |

**Lỗi**: 400 `VALIDATION_FAILED` (`page`, `pageSize` sai hoặc có tham số lạ) · 401 · 403 `PERMISSION_DENIED` (chủ trọ, admin) · 429 `RATE_LIMITED` (quá 300 lần mỗi phút theo IP).

Cần nhớ:
- **Gọi lại luôn an toàn.** `POST` khi đã lưu vẫn 200 và không thêm dòng; `DELETE` khi chưa lưu vẫn 200. Bấm đúp hay thử lại khi mạng chậm không làm sai, kể cả khi nhiều lần gọi chạy cùng lúc. Mỗi tin chỉ được lưu một lần cho mỗi người. **Không giới hạn số tin được lưu.**
- **Bỏ lưu không kiểm tin.** `DELETE` trả 200 cả với tin đã bị ẩn hay đã xóa và cả với id không có, nên FE bỏ lưu được một tin đã biến mất nếu còn giữ id của nó.
- **Tin biến khỏi danh sách đã lưu một cách lặng lẽ khi không còn hiện công khai**: bị ẩn, đã xóa, chủ trọ bị khóa, hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức (luật ở 6.19). `total` cũng chỉ đếm tin đang hiện. **Dòng lưu vẫn còn**, nên tin hiện lại thì quay về đúng chỗ theo lúc lưu. Một tin nằm trong danh sách đã lưu khi và chỉ khi khách mở được nó ở chi tiết công khai. Backend không báo tin nào biến hay vì sao, và không có số tin đang bị ẩn.
- **Ẩn nút tim** khi `permissions` trong `GET /auth/me` không có `favorite:create` (chủ trọ, admin) và với khách (dẫn tới đăng nhập). Backend vẫn là nơi kiểm cuối: gặp 403 thì báo không đủ quyền.
- **Cờ `isFavorite`** ở danh sách và chi tiết tin công khai (6.19, 6.20) cho FE tô tim ngay, không cần gọi `GET /me/favorites` để biết từng tin. Sau `POST` hay `DELETE` thì cập nhật cờ bằng chính kết quả trả về.
- Thứ tự kiểm lỗi của `POST`: đăng nhập và quyền (401, 403), rồi `INVALID_ID` (400), rồi admin (403), rồi tin có hiện công khai không (404), rồi ghi. Riêng admin: id sai định dạng nhận 400 chứ không phải 403. `DELETE` giống vậy nhưng bỏ bước kiểm tin.
- Chủ trọ được admin cấp quyền `favorite:*` thì lưu được, kể cả tin của chính mình; không có luật riêng.
- **Chưa có** số lượt lưu cho chủ trọ, ghi chú riêng, thông báo khi tin đã lưu đổi giá hay biến mất, bộ lọc hoặc kiểu sắp xếp cho danh sách đã lưu (đã hoãn).

### 6.34 Danh sách người dùng (admin)

`GET /users` · quyền `user:read`

Chỉ **admin** giữ `user:read`, và quyền này không cấp được cho `landlord` hay `tenant` (cấp thử thì 400 `PERMISSION_ADMIN_ONLY`). Admin dùng danh sách này để tìm đúng người cần khóa hay mở khóa mà không phải biết sẵn id. API chỉ đọc. Phản hồi có `Cache-Control: private, no-store` vì có email và số điện thoại của người khác.

Query, mọi tham số đều tùy chọn:

| Tham số | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `page`, `pageSize` | số nguyên | 1 và 20 | Quy ước phân trang ở mục 2 (`pageSize` tối đa 50) |
| `accountType` | chuỗi | không lọc | `admin`, `landlord` hoặc `tenant`. Mỗi lần một giá trị |
| `status` | chuỗi | không lọc | `active` hoặc `locked`. Mỗi lần một giá trị |
| `q` | chuỗi | không lọc | Tối đa 254 ký tự sau khi cắt khoảng trắng hai đầu (đủ dán một email). Rỗng sau khi cắt thì không lọc chữ. Một dòng khớp khi **email, tên hoặc số điện thoại chứa nguyên chuỗi** ở bất kỳ vị trí nào |

Dùng cả hai bộ lọc và `q` thì dòng phải thỏa tất cả. Giá trị ngoài danh sách, `q` quá dài hay tham số lạ (như `sort`) là 400 `VALIDATION_FAILED` kèm tên trường sai.

**200 OK**: `{ "items": [...], "total": 37, "page": 1, "pageSize": 20 }`. Người **mới đăng ký nằm trên** (cố định, không có `sort`). Mỗi phần tử có đúng tám trường:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01",
  "email": "nam@example.com",
  "name": "Nguyễn Văn Nam",
  "phone": "0901234567",
  "accountType": "landlord",
  "status": "locked",
  "lockedReason": "Đăng tin giả mạo",
  "createdAt": "2026-10-05T03:00:00.000Z"
}
```

| Trường | Ý nghĩa |
|---|---|
| `id` | Chính là `:id` của `POST /users/:id/lock` và `POST /users/:id/unlock` (6.10, 6.11) |
| `name`, `phone` | Có thể `null` (người tìm trọ không bắt buộc hai trường này). Số điện thoại lưu dạng `0xxxxxxxxx` |
| `accountType` | `admin`, `landlord` hoặc `tenant` |
| `status` | `active` hoặc `locked` |
| `lockedReason` | Lý do lúc khóa; `null` khi tài khoản đang `active` (mở khóa xóa lý do) |
| `createdAt` | Lúc đăng ký (ISO 8601, UTC) |

Không bao giờ có mật khẩu, mã băm, hạn dùng thử hay thông tin phiên. Danh sách gồm **mọi loại tài khoản, kể cả admin và tài khoản đang bị khóa**; tài khoản đã xóa mềm không hiện.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | `page`, `pageSize`, `accountType`, `status` hay `q` sai, hoặc có tham số lạ; `errors[].field` nêu trường sai |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Admin đã bị xóa nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Không phải admin. Quyền được kiểm **trước** tham số: người tìm trọ hay chủ trọ gửi bộ lọc sai vẫn nhận 403, không phải 400 |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa. API này **đọc lại admin trong database mỗi lần gọi**, không tin token, nên mất đường đọc ngay dù token còn hạn |

Cần nhớ:
- **Tìm số điện thoại không bị khoảng trắng, dấu chấm hay dấu gạch làm hỏng**: `0901 234 567` tìm ra số lưu là `0901234567`. `q` dạng quốc tế đầy đủ (`+84901234567` hoặc `84901234567`, tức `84` cộng 9 chữ số) được đổi về `0901234567` trước khi so. Dạng khác giữ nguyên chữ số đã gõ, nên `q=84` vẫn tìm chuỗi `84`; `q` có chữ cái thì chỉ so với email và tên. **Dấu `+` trên URL phải mã hóa thành `%2B`** (`URLSearchParams` hay tham số `params` của axios tự lo); không mã hóa thì máy chủ đọc nó là khoảng trắng và vẫn ra đúng kết quả nhờ cắt khoảng trắng đầu.
- **Không phân biệt hoa thường, kể cả chữ Việt có dấu** (`NGUYỄN` và `nguyễn` ra cùng một người). **Dấu phải khớp**: `nguyen` không tìm ra `Nguyễn`. Tìm bằng email hoặc số điện thoại không bị ảnh hưởng.
- **`%`, `_` và `\` trong `q` là chính chúng**, không phải ký tự đại diện: `q=%` chỉ ra tài khoản có dấu `%` thật trong email hay tên.
- **Phản hồi của `lock` và `unlock` (6.10, 6.11) vẫn chỉ có sáu trường**, không có `lockedReason` và `createdAt`. Sau khi khóa hay mở khóa, FE hoặc tải lại danh sách (luôn là trạng thái trong database lúc gọi), hoặc tự ghép trường `status` mới và lý do vừa nhập vào dòng đang hiện.
- Có `total` đúng ở mọi trang; trang quá cuối trả 200 với `items: []`.
- Không có giới hạn tần suất riêng cho API này (chỉ admin gọi được).
- **Chưa có** chi tiết một tài khoản (`GET /users/:id`), tham số `sort`, thời điểm đăng nhập gần nhất, người khóa và lúc khóa, thông tin chủ trọ trên mỗi dòng (hạn dùng thử, số tin, gói), tìm tên không phân biệt dấu, đếm theo loại và trạng thái, xuất danh sách (đã hoãn).

### 6.35 Hồ sơ cá nhân

`GET /me/profile` · quyền `profile:read`

`PATCH /me/profile` · quyền `profile:update`

Người đã đăng nhập xem và sửa hồ sơ của **chính mình**. Cả ba loại tài khoản dùng được: người tìm trọ và chủ trọ giữ hai quyền này theo mặc định, admin giữ qua `profile:manage`. **Không có tham số id**: hồ sơ luôn là của người trong token, nên không có cách nào xem hay sửa hồ sơ người khác (gửi `id` trong body cũng bị 400). Cả hai phản hồi có `Cache-Control: private, no-store` vì có email và số điện thoại.

**GET 200 OK** và phản hồi của `PATCH` có cùng đúng bảy trường:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01",
  "email": "nam@example.com",
  "name": "Nguyễn Văn Nam",
  "phone": "0901234567",
  "accountType": "landlord",
  "status": "active",
  "createdAt": "2026-10-05T03:00:00.000Z"
}
```

| Trường | Ý nghĩa |
|---|---|
| `email`, `accountType`, `status`, `id` | Chỉ đọc, không sửa được ở đây |
| `name`, `phone` | Có thể `null`. Số điện thoại lưu dạng `0xxxxxxxxx` |
| `createdAt` | Ngày tham gia (ISO 8601, UTC) |

Không bao giờ có mật khẩu, mã băm, hạn dùng thử hay lý do khóa. Khác `user` của `GET /auth/me` (sáu trường) ở chỗ có thêm `createdAt`.

**PATCH**: body JSON, mọi trường tùy chọn:

| Trường | Kiểu | Luật |
|---|---|---|
| `name` | chuỗi hoặc `null` | Cắt khoảng trắng hai đầu, tối đa 100 ký tự. `null`, chuỗi rỗng hoặc chỉ khoảng trắng thì **xóa tên** (lưu `null`) |
| `phone` | chuỗi hoặc `null` | Chuẩn hóa như lúc đăng ký (bỏ dấu cách, chấm, gạch; đầu `+84` hoặc `84` đổi thành `0`), rồi phải là số di động Việt Nam (xem 6.1). `null` xóa số, **nhưng chỉ người tìm trọ và admin**. Chuỗi rỗng là 400, không phải cách xóa số |

Trường vắng mặt thì giữ nguyên. Body `{}` trả 200 hồ sơ hiện tại và không ghi gì. **Trường nào khác `name` và `phone`** (`email`, `accountType`, `status`, `id`, `password`...) bị 400 `VALIDATION_FAILED` kèm tên trường, không bị lờ đi. `name` và `phone` đổi cùng nhau hoặc không đổi gì: số bị từ chối thì tên gửi kèm cũng không được lưu.

**Luật số điện thoại của người đăng bài** (giống lúc đăng ký): luôn phải có số, đúng định dạng, và không trùng số của người đăng bài khác (tính cả tài khoản đã xóa). Gửi lại đúng số hiện tại của chính mình, viết khác đi cũng được (`+84 912 345 678` cho số `0912345678`), là hợp lệ. Người tìm trọ và admin có thể trùng số hoặc không có số.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | `name` dài quá 100 ký tự; `phone` sai định dạng hoặc là chuỗi rỗng; có trường không được sửa hay trường lạ; người đăng bài gửi `phone: null` (`errors[0].field` là `phone`, câu "Người đăng bài phải có số điện thoại.") |
| 409 `PHONE_TAKEN` | Người đăng bài đặt số đang thuộc một người đăng bài khác. Không ghi gì, kể cả `name` gửi kèm. Báo ở ô số điện thoại |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Tài khoản đã bị xóa nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Loại tài khoản không còn quyền `profile:read` hoặc `profile:update` (admin gỡ; có hiệu lực ở lần refresh kế tiếp) |
| 403 `ACCOUNT_LOCKED` | Tài khoản vừa bị khóa. Hai API này **đọc lại tài khoản trong database mỗi lần gọi**, nên bị chặn ngay dù token còn hạn, và `PATCH` không ghi gì |
| 429 `RATE_LIMITED` | `PATCH` quá 30 lần trong một giờ (theo người dùng). `GET` không bị giới hạn. Đọc `Retry-After` |

Cần nhớ:
- **Sửa xong không cần đăng nhập lại.** Access token không mang tên hay số. Dùng phản hồi của `PATCH` để cập nhật giao diện.
- **Tên và số mới hiện ngay ở nơi khác** vì chúng đọc từ bảng người dùng lúc gọi: `GET /auth/me` (6.6), hồ sơ công khai của chủ trọ (tên, 6.31) và chi tiết tin cho người đã đăng nhập (tên và số của chủ trọ, 6.20). Chủ trọ đổi số là đổi **số liên hệ ở mọi tin của họ cùng lúc**, kể cả tin cũ và tin đang ẩn; kỳ dùng thử, tin đăng và gói không đổi.
- Thứ tự kiểm lỗi của `PATCH`: đăng nhập và quyền (401, 403 `PERMISSION_DENIED`), rồi kiểm body (400), rồi trạng thái tài khoản (403 `ACCOUNT_LOCKED`, 401), rồi luật số điện thoại (400, 409). Nên tài khoản bị khóa gửi body sai nhận 400, không phải 403.
- **Số điện thoại không được xác thực bằng mã**: backend chỉ chặn trùng và kiểm định dạng, không chứng minh số là của người đó. Hai người đăng bài đặt cùng một số cùng lúc: chỉ một người được lưu, người kia thường nhận 409 `PHONE_TAKEN` và hiếm khi nhận 500 `INTERNAL_ERROR` (database chặn bản trùng, backend chưa dịch lỗi này). FE xử lý 500 như lỗi chung và cho thử lại.
- Người tìm trọ muốn xóa số thì gửi `"phone": null`. Đừng gửi chuỗi rỗng.
- **Chưa có** đổi email, ảnh đại diện, xóa tài khoản, giới hạn tần suất đổi số, lịch sử số cũ (đã hoãn).

### 6.36 Tin đang hiện của chủ trọ

`GET /landlords/:id/listings` · công khai, **đọc đăng nhập tùy chọn**

Danh sách các tin đang hiện công khai của một chủ trọ, để đặt dưới hồ sơ chủ trọ (6.31). `:id` là id của chủ trọ, lấy từ `landlord.id`. **Gửi kèm `Authorization: Bearer <accessToken>` nếu người dùng đã đăng nhập** để mỗi tin có cờ `isFavorite`. Khách, token sai hoặc token hết hạn vẫn nhận 200 và `isFavorite` là `null`, **không bao giờ 401**. Phản hồi có `Cache-Control: private, no-store` (cờ `isFavorite` đổi theo người xem).

| Query | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `page`, `pageSize` | số nguyên | 1 và 20 | Quy ước phân trang ở mục 2 (`page` từ 1, `pageSize` từ 1 đến 50) |

**Chỉ có hai tham số này.** Danh sách luôn xếp **mới đăng trước**; không có `sort`, `q`, `wardCode`, `minPrice`, `maxPrice`. Gửi tham số nào khác là 400 `VALIDATION_FAILED`.

**200 OK**: `{ "items": [...], "total": 2, "page": 1, "pageSize": 20 }`. Mỗi phần tử **giống hệt phần tử của `GET /listings`** (6.19), cùng 15 trường, kể cả `landlord` và `isFavorite`, nên FE dùng lại đúng một thẻ tin cho cả hai danh sách:

```json
{
  "items": [
    {
      "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d11",
      "code": "k3m9x2ab",
      "slug": "phong-tro-gan-dai-hoc",
      "title": "Phòng trọ gần đại học",
      "price": 3000000,
      "areaM2": 20,
      "deposit": null,
      "availableFrom": null,
      "coverImageUrl": "/api/v1/media/public/0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d21.jpg",
      "ward": { "code": "26734", "name": "Phường Bến Thành" },
      "addressText": "5 Đường Thử",
      "fullAddress": "5 Đường Thử, Phường Bến Thành, Thành phố Hồ Chí Minh",
      "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Anh Nam" },
      "createdAt": "2026-10-05T03:00:00.000Z",
      "isFavorite": false
    }
  ],
  "total": 2,
  "page": 1,
  "pageSize": 20
}
```

**Lỗi**:

| Mã | Khi nào |
|---|---|
| 400 `INVALID_ID` | `:id` không phải UUID |
| 400 `VALIDATION_FAILED` | `page` hay `pageSize` ngoài biên hoặc không phải số nguyên; có tham số lạ (ví dụ `sort`, `q`). Kiểm trước khi tra chủ trọ, nên id đúng dạng nhưng không phải chủ trọ kèm query sai vẫn nhận 400 |
| 404 `LANDLORD_NOT_FOUND` | `:id` không phải chủ trọ đang hoạt động (không có, là người tìm trọ hoặc admin, chủ trọ bị khóa hoặc đã xóa mềm). Cùng định nghĩa và cùng mã lỗi với hồ sơ (6.31); chủ trọ được mở khóa thì danh sách trở lại như cũ |
| 429 `RATE_LIMITED` | Quá 300 lần mỗi phút theo IP cho API này. Bộ đếm riêng, không chung với hồ sơ hay `GET /listings`. Đọc `Retry-After` |

Cần nhớ:
- **Cùng luật hiển thị với `GET /listings`** (mục 6.19 và 8): tin bị chủ trọ hay admin ẩn, đã xóa, nhà trọ đã xóa, chủ trọ hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức đều không có trong danh sách. Một tin nằm trong danh sách khi và chỉ khi khách mở được nó ở chi tiết (6.20). Chủ trọ đổi hạn mức hay mua gói thì danh sách đổi ngay.
- **`total` luôn bằng `publicListingCount`** của hồ sơ cùng chủ trọ (6.31) tại cùng một thời điểm. Hai API đọc ở hai lúc nên có thể lệch vài mili giây nếu dữ liệu vừa đổi.
- **Chủ trọ hết dùng thử và chưa có gói**: vẫn 200, `items` rỗng, `total` 0 (hồ sơ vẫn xem được). FE hiện "Chủ trọ chưa có tin nào đang hiện". Trang vượt cuối cũng 200 với `items` rỗng và `total` đúng.
- **Không có số điện thoại, email, `viewCount` hay trạng thái** trong phần tử. Mở danh sách **không cộng lượt xem** cho tin nào; lượt xem chỉ tính khi mở chi tiết tin.
- **Chủ trọ và admin đã đăng nhập** xem được danh sách này như mọi người; `isFavorite` của họ luôn là `false`, không phải `null`. Chủ trọ xem danh sách của chính mình cũng chỉ thấy các tin đang hiện công khai (tin đang ẩn xem ở `GET /me/listings`, 6.21).
- Hồ sơ vẫn đúng chín trường (6.31). Để dựng trang hồ sơ, FE gọi ba API: hồ sơ, danh sách tin (6.36) và danh sách đánh giá (6.40), có thể gọi song song.

### 6.37 Đơn của mọi chủ trọ (admin)

`GET /orders/all` · quyền `order:report`

Chỉ **admin** giữ `order:report`, và quyền này không cấp được cho `landlord` hay `tenant` (cấp thử thì 400 `PERMISSION_ADMIN_ONLY`). Admin dùng API này để biết ai đã mua gói nào, đơn nào còn chờ hay đã hủy, và cộng tiền các đơn đã trả để đối chiếu. API chỉ đọc. Phản hồi có `Cache-Control: private, no-store` vì có tên, email chủ trọ và số tiền họ trả.

> **Tiền ở đây là tiền của thanh toán thử** (6.27): `paid` chỉ nghĩa là chủ trọ tự bấm xác nhận, không có tiền thật đi qua. Đừng đặt nhãn "doanh thu thật" lên các con số này.

Query, mọi tham số đều tùy chọn:

| Tham số | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `page`, `pageSize` | số nguyên | 1 và 20 | Quy ước phân trang ở mục 2 (`pageSize` tối đa 50) |
| `status` | chuỗi | không lọc | `pending`, `paid` hoặc `cancelled`. Mỗi lần một giá trị |
| `landlordId` | UUID | không lọc | Chỉ đơn của chủ trọ này (lấy từ `landlord.id` của một dòng, hoặc `id` ở `GET /users`) |
| `planId` | UUID | không lọc | Chỉ đơn của gói này (id ở `GET /plans/all`) |
| `from`, `to` | `YYYY-MM-DD` | không lọc | Khoảng ngày **tạo đơn** (`createdAt`), tính theo **giờ Việt Nam**. Xem ngay bên dưới |

Dùng nhiều bộ lọc cùng lúc thì dòng phải thỏa tất cả. Giá trị ngoài danh sách, id không phải UUID, ngày sai hay tham số lạ (như `sort`, `q`) là 400 `VALIDATION_FAILED` kèm tên trường sai. UUID đúng dạng nhưng không có thật (kể cả `landlordId` của một tài khoản không phải chủ trọ) **không phải lỗi**: 200 với danh sách rỗng.

**Ngày `from` và `to`**: mỗi ngày là một ngày theo giờ Việt Nam (`Asia/Ho_Chi_Minh`, UTC+7). `from` tính từ 00:00:00.000 của ngày đó, `to` tính hết ngày đó: đơn tạo lúc 23:59:59.999 của ngày `to` vẫn vào, đơn tạo lúc 00:00:00.000 của ngày kế thì không. Vì tính theo giờ Việt Nam, đơn tạo lúc 17:30 UTC ngày 31/10 (tức 00:30 ngày 01/11) thuộc ngày 01/11. Chỉ gửi một trong hai cũng được. Ngày phải có thật trên lịch (30 tháng 2 bị từ chối) và năm từ 2000 đến 2100. `from` lớn hơn `to` bị từ chối và **lỗi báo ở trường `to`**.

**200 OK**: `{ "items": [...], "total": 31, "page": 1, "pageSize": 20, "summary": { "paidCount": 30, "paidAmount": 5970000 } }`. Đơn **mới nhất nằm trên** (cố định, không có `sort`). Mỗi phần tử là **một đơn đúng như ở 6.27, thêm `landlord`**:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01",
  "code": "k7m2xq9p",
  "planId": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02",
  "planName": "Nâng cao",
  "price": 199000,
  "maxListings": 15,
  "durationDays": 30,
  "status": "paid",
  "paidAt": "2026-10-19T03:00:00.000Z",
  "cancelledAt": null,
  "startsAt": "2026-10-19T03:00:00.000Z",
  "endsAt": "2026-11-18T03:00:00.000Z",
  "createdAt": "2026-10-19T02:59:30.000Z",
  "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03", "name": "Nguyễn Văn Nam", "email": "nam@example.com" }
}
```

| Trường | Ý nghĩa |
|---|---|
| mười ba trường của đơn | Đúng nghĩa như 6.27. `planName`, `price`, `maxListings`, `durationDays` là **bản chốt lúc tạo đơn**: admin sửa gói về sau không đổi dòng nào. `startsAt`, `endsAt` là kỳ gói của đơn `paid`, `null` khi đơn chờ hay đã hủy |
| `landlord.id`, `landlord.email` | Chủ trọ của đơn. Vẫn hiện khi chủ trọ đã bị khóa hay xóa mềm |
| `landlord.name` | Có thể `null` |
| `summary.paidCount` | Số đơn `paid` trong **đúng tập đang lọc** |
| `summary.paidAmount` | Tổng `price` (đồng, số nguyên) của các đơn `paid` đó |

`summary` tính trên mọi dòng khớp bộ lọc (cả `status`, `landlordId`, `planId`, `from`, `to`), **không phụ thuộc trang đang xem**: cộng tay `price` của các dòng `paid` qua mọi trang ra đúng `paidAmount`. Lọc `status=pending` hoặc `cancelled` thì cả hai bằng 0; không có dòng nào thì cũng bằng 0. Tổng lớn hơn 2,1 tỷ đồng vẫn đúng. Phản hồi không bao giờ có số điện thoại, mật khẩu, hạn dùng thử hay `userId`: từ tài khoản chủ trọ chỉ có `id`, `name`, `email`.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | Tham số sai hoặc có tham số lạ; `errors[].field` nêu trường sai (`from` lớn hơn `to` báo ở `to`) |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Admin đã bị xóa mềm nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Không phải admin. Quyền được kiểm **trước** tham số: người tìm trọ hay chủ trọ gửi tham số sai vẫn nhận 403, không phải 400. Chủ trọ mang token cấp trước 2026-10-21 (có `order:manage`) cũng bị 403 |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa. API này **đọc lại admin trong database mỗi lần gọi**, không tin token, nên mất đường đọc ngay dù token còn hạn |

Cần nhớ:
- **Ngày lọc là ngày tạo đơn, không phải ngày trả.** Đơn tạo cuối tháng nhưng trả đầu tháng sau nằm ở tháng trước khi lọc ở đây. Số theo **ngày trả** (thống kê doanh thu) ở một API riêng, `GET /orders/revenue` (mục 6.38), và có thể khác `summary` cho cùng khoảng ngày.
- `items`, `total` và `summary` là ba lần đọc riêng, nên khi có người vừa bấm thanh toán đúng lúc thì chúng có thể lệch nhau một đơn trong khoảnh khắc đó; tải lại là khớp.
- Đơn chờ không tự hết hạn (6.27), nên đơn `pending` cũ vẫn nằm trong danh sách cho đến khi chủ trọ hủy hoặc tạo đơn mới.
- Không có giới hạn tần suất riêng và chưa có nhật ký ghi ai đã xem danh sách.
- Đo ở khoảng 50 nghìn đơn giả lập: mở trang đầu khoảng 30 mili giây, trang sâu (trang 1000, 50 dòng) khoảng 56 mili giây, có lọc dưới 20 mili giây (trung vị, đo bằng đồng hồ phía gọi). Không có chỉ mục riêng cho ngày tạo đơn; chấp nhận ở bản demo.
- **Chưa có** tìm đơn theo mã hay email chủ trọ, tham số `sort`, xuất CSV (đã hoãn).

### 6.38 Doanh thu (admin)

`GET /orders/revenue` · quyền `order:report`

Thống kê tiền của các đơn **đã trả** theo **ngày trả**, để admin biết gói nào bán tốt và doanh thu đi lên hay đi xuống. Cùng quyền, cùng cách đọc lại admin mỗi lần gọi và cùng các lỗi xác thực với danh sách đơn (6.37). API chỉ đọc. Phản hồi có `Cache-Control: private, no-store`.

> **Tiền ở đây là tiền của thanh toán thử** (6.27): `paid` chỉ nghĩa là chủ trọ tự bấm xác nhận. Màn hình đừng gọi các con số này là "doanh thu thật".

Query, mọi tham số đều tùy chọn:

| Tham số | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `from`, `to` | `YYYY-MM-DD` | không chặn | Khoảng ngày **trả** (`paidAt`) theo **giờ Việt Nam**, luật y hệt mục 6.37: `from` tính từ 00:00:00.000 của ngày đó, `to` tính hết ngày đó, ngày phải có thật và năm từ 2000 đến 2100, `from` lớn hơn `to` báo lỗi ở trường `to`. Không gửi một đầu là không chặn phía đó |
| `groupBy` | chuỗi | `month` | `day` hoặc `month`. Giá trị khác là 400 |

**Không có** `page`, `pageSize` hay `status`: gửi các tham số đó (hoặc tham số lạ nào khác) là 400 `VALIDATION_FAILED` kèm tên trường sai.

**200 OK**:

```json
{
  "from": "2026-10-01",
  "to": "2026-10-31",
  "groupBy": "day",
  "timeZone": "Asia/Ho_Chi_Minh",
  "paidCount": 30,
  "paidAmount": 5970000,
  "byPlan": [
    { "planId": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "planName": "Nâng cao", "paidCount": 20, "paidAmount": 3980000 }
  ],
  "series": [
    { "period": "2026-10-03", "paidCount": 2, "paidAmount": 398000 }
  ]
}
```

| Trường | Ý nghĩa |
|---|---|
| `from`, `to` | Trả lại đúng chuỗi đã gửi, hoặc `null` khi không gửi |
| `groupBy` | `day` hoặc `month` (mặc định `month`) |
| `timeZone` | Luôn `Asia/Ho_Chi_Minh`: ngày và tháng ở đây là ngày và tháng theo giờ Việt Nam |
| `paidCount`, `paidAmount` | Số đơn `paid` và tổng giá đã chốt (đồng) của các đơn có `paidAt` trong khoảng |
| `byPlan[]` | Mỗi gói có ít nhất một đơn `paid` trong khoảng là một phần tử `{ planId, planName, paidCount, paidAmount }`. `planName` là tên **hiện tại** của gói; `paidAmount` cộng **giá đã chốt trên từng đơn**. Xếp `paidAmount` giảm dần, rồi `planName` tăng dần, rồi `planId` |
| `series[]` | Mỗi ngày (`YYYY-MM-DD`) hoặc tháng (`YYYY-MM`) theo giờ Việt Nam có ít nhất một đơn `paid` là một phần tử `{ period, paidCount, paidAmount }`. Xếp `period` tăng dần |

**Ba tổng luôn bằng nhau**: `paidAmount` ngoài cùng, tổng `paidAmount` của `byPlan` và tổng của `series` (tổng `paidCount` cũng vậy), kể cả khi có người bấm thanh toán đúng lúc gọi, vì ba số đến từ một câu truy vấn. Chỉ đơn `paid` có `paidAt` trong khoảng được tính; đơn chờ và đơn hủy không bao giờ tính. Không có đơn nào trong khoảng thì `paidCount: 0`, `paidAmount: 0`, `byPlan: []`, `series: []`. Tổng vượt 2,1 tỷ đồng vẫn đúng. Phản hồi không có thông tin của chủ trọ.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | `groupBy`, `from` hay `to` sai, hoặc có tham số lạ (kể cả `status`, `page`, `pageSize`); `errors[].field` nêu trường sai (`from` lớn hơn `to` báo ở `to`) |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Admin đã bị xóa mềm nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Không phải admin. Quyền được kiểm **trước** tham số. Chủ trọ mang token cấp trước 2026-10-21 (có `order:manage`) cũng bị 403 |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa (đọc lại admin trong database mỗi lần gọi) |

Cần nhớ:
- **Ngày trả khác ngày tạo.** Danh sách đơn (6.37) lọc theo ngày **tạo**, thống kê này lọc theo ngày **trả**. Cùng một khoảng ngày có thể cho `summary.paidAmount` của 6.37 khác `paidAmount` ở đây, nhất là đơn tạo cuối tháng rồi trả đầu tháng sau (đơn chờ không tự hết hạn nên khoảng cách có thể dài). Khi **không** lọc ngày, hai con số bằng nhau vì cùng là mọi đơn đã trả. Nên ghi chú ngay trên màn hình.
- **Chuỗi `series` thưa.** Ngày hay tháng không có đơn thì không có phần tử. Muốn vẽ biểu đồ liền, FE tự điền ô trống bằng 0 từ `from` đến `to` (không gửi `from` hay `to` thì lấy `period` đầu và cuối của chính `series`).
- **Ranh giới giờ Việt Nam.** Đơn trả lúc 17:30 UTC ngày 31/10 (00:30 ngày 01/11 giờ Việt Nam) thuộc `period` `2026-11-01` khi gom theo ngày và `2026-11` khi gom theo tháng, có mặt khi `from=2026-11-01` và vắng khi `to=2026-10-31`. Kết quả chỉ phụ thuộc giờ Việt Nam, không phụ thuộc múi giờ của máy hay của trình duyệt.
- **`byPlan` dùng tên hiện tại của gói.** Gói đổi tên thì mọi đơn cũ của nó hiện dưới tên mới, trong khi từng dòng đơn ở 6.37 giữ tên lúc bán. Khi hai gói cùng số tiền, tên được so theo thứ tự ký tự (không theo bảng chữ cái tiếng Việt).
- Không có giới hạn tần suất riêng và chưa có nhật ký ghi ai đã xem.
- Đo ở khoảng 50 nghìn đơn giả lập: toàn bộ thời gian gom theo tháng khoảng 47 mili giây, gom theo ngày khoảng 53 mili giây, một khoảng ngày khoảng 31 mili giây (trung vị, đo bằng đồng hồ phía gọi). Không có chỉ mục riêng cho ngày trả; chấp nhận ở bản demo.
- **Chưa có** xuất CSV, múi giờ chọn được (đã hoãn). Đếm đơn chờ và đơn hủy cùng so sánh với kỳ trước đã có ở một API riêng, `GET /orders/statistics` (mục 6.47), và doanh thu theo từng chủ trọ đã có ở `GET /orders/revenue/landlords` (mục 6.48); API này không đổi một trường nào.
- **Muốn mang số này ra một file Excel** thì dùng `GET /orders/revenue/export` (mục 6.45): file doanh thu theo gói của một kỳ chọn bằng khoảng ngày, một tháng, một quý, khoảng tháng, một năm hoặc khoảng năm, số liệu lấy từ đúng câu truy vấn của API này.

### 6.39 Chat giữa người tìm trọ và chủ trọ

`POST /listings/:id/conversations` · cần quyền `conversation:create`
`POST /conversations/:id/messages` · cần quyền `message:create`
`GET /conversations/:id/messages` · cần quyền `conversation:read`
`GET /conversations/:id` · cần quyền `conversation:read`
`GET /me/conversations` · cần quyền `conversation:read`
`GET /me/conversations/unread-count` · cần quyền `conversation:read`
`POST /conversations/:id/read` · cần quyền `conversation:update`

Người tìm trọ nhắn thẳng cho chủ trọ từ một tin đang hiện công khai, chủ trọ thấy hộp thư và trả lời. **Mỗi cặp (tin, người nhắn) là một cuộc trò chuyện**: cùng một người hỏi hai tin của một chủ trọ thì có hai cuộc trò chuyện riêng, và hỏi lại cùng một tin thì nhắn tiếp vào cuộc trò chuyện cũ. Tin nhắn lưu trong database. **Chưa có kênh đẩy thời gian thực**: FE hỏi lại vài giây một lần bằng các API đọc ở dưới (mục "Hỏi lại"). Cả bảy API **bắt buộc đăng nhập**, và mọi phản hồi thành công, cùng các lỗi 400, 404, 409 do chính route trả, có `Cache-Control: private, no-store` (đừng cho proxy hay CDN cache).

Mặc định `tenant` giữ cả bốn quyền chat; `landlord` giữ `conversation:read`, `conversation:update`, `message:create` và **không** giữ `conversation:create`, nên chủ trọ **trả lời** được nhưng không tự mở được cuộc trò chuyện. **Admin giữ mọi quyền nhưng cả bảy API đều trả 403 `PERMISSION_DENIED`** (chat không có góc nhìn kiểm duyệt; muốn dừng người lạm dụng thì khóa tài khoản). Tin nhắn chỉ có chữ, 1 đến 1000 ký tự, **không sửa, không xóa**.

#### Mở cuộc trò chuyện (hoặc nhắn tiếp từ một tin)

`POST /listings/:id/conversations` · body `{ "body": "Phòng còn trống không ạ?" }`

`:id` là **`id`** của tin (không phải `slug-mã`). Người nhắn luôn là người trong access token, chủ trọ luôn lấy từ tin; không nhận `tenantId` hay `landlordId` từ body (gửi trường lạ là 400). Route này đọc lại tài khoản từ database mỗi lần gọi, nên tài khoản vừa bị khóa dừng nhắn ngay (403 `ACCOUNT_LOCKED`).

**201 Created**: `{ "conversation": <phần tử cuộc trò chuyện>, "message": <tin vừa gửi> }`. Lần đầu là cuộc trò chuyện mới kèm tin số 1; gọi lại với cùng tin thì `conversation.id` giữ nguyên và `message.seq` tăng (kể cả khi bấm đúp hoặc hai tab gửi cùng lúc: luôn đúng một cuộc trò chuyện, `seq` liên tiếp, không trùng, không hở).

```json
{
  "conversation": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d51",
    "myRole": "tenant",
    "listing": {
      "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d11",
      "code": "k3m9x2ab",
      "slug": "phong-tro-gan-dai-hoc",
      "title": "Phòng trọ gần đại học",
      "price": 3000000,
      "coverImageUrl": "/api/v1/media/public/0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d21.jpg",
      "isPublic": true
    },
    "otherUser": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Anh Nam" },
    "lastMessage": {
      "seq": 1, "senderId": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "isMine": true,
      "body": "Phòng còn trống không ạ?", "createdAt": "2026-11-05T03:10:00.000Z"
    },
    "lastMessageAt": "2026-11-05T03:10:00.000Z",
    "createdAt": "2026-11-05T03:10:00.000Z",
    "unreadCount": 0
  },
  "message": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d61",
    "seq": 1,
    "senderId": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02",
    "isMine": true,
    "body": "Phòng còn trống không ạ?",
    "createdAt": "2026-11-05T03:10:00.000Z"
  }
}
```

| Lỗi | Khi nào |
|---|---|
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập hoặc token hết hạn |
| 403 `PERMISSION_DENIED` | Không có `conversation:create` (chủ trọ mặc định), hoặc là admin |
| 403 `ACCOUNT_LOCKED` | Tài khoản của chính người gọi vừa bị khóa |
| 429 `RATE_LIMITED` | Quá 20 lần mỗi giờ theo người dùng (mục 3) |
| 400 `INVALID_ID` | `:id` không phải UUID |
| 400 `VALIDATION_FAILED` | `body` sai luật (bảng ở mục "Nội dung tin nhắn"), `errors[].field` là `body`; hoặc có trường lạ |
| 404 `LISTING_NOT_FOUND` | Tin không hiện công khai vì bất kỳ lý do nào (không có, đã xóa, bị chủ trọ hay admin ẩn, chủ trọ bị khóa, hết dùng thử và hết gói, bị ẩn bớt vì vượt hạn mức): giống hệt chi tiết tin, để không ai dò được tin đang ẩn. **Chỉ việc mở cuộc trò chuyện mới cần tin đang hiện** |
| 409 `CANNOT_CHAT_WITH_SELF` | Chủ trọ của tin chính là người gọi (chỉ gặp khi admin đã cấp `conversation:create` cho chủ trọ) |

Không trường hợp lỗi nào ghi dòng. Thứ tự kiểm lỗi: đăng nhập, quyền, đọc lại tài khoản, giới hạn tần suất, rồi `INVALID_ID` và `VALIDATION_FAILED`, rồi (admin: 403), tin có hiện không (404), tự nhắn cho mình (409).

#### Gửi tin vào cuộc trò chuyện

`POST /conversations/:id/messages` · body `{ "body": "Còn phòng nhé bạn" }`

`:id` là `conversation.id`. **Cả hai bên** dùng được (người nhắn và chủ trọ), miễn là người gọi có `message:create` (mặc định cả `tenant` và `landlord`). Chủ trọ trả lời được cuộc trò chuyện do người tìm trọ mở. Cũng đọc lại tài khoản từ database mỗi lần gọi.

**201 Created**: tin vừa gửi (`{ id, seq, senderId, isMine, body, createdAt }`). `seq` bằng số tin trước đó cộng một, đúng thứ tự dù nhiều người gửi cùng lúc. FE nối thẳng tin này vào cuối danh sách, không cần chờ lần hỏi lại kế tiếp.

| Lỗi | Khi nào |
|---|---|
| 401, 403 `PERMISSION_DENIED`, 403 `ACCOUNT_LOCKED` | Như trên. Admin luôn 403 |
| 429 `RATE_LIMITED` | Quá 30 lần mỗi phút theo người dùng |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID; `body` sai luật |
| 404 `CONVERSATION_NOT_FOUND` | Không có cuộc trò chuyện, **hoặc người gọi không phải một trong hai bên**: hai trường hợp không phân biệt được |
| 409 `CHAT_PEER_UNAVAILABLE` | Tài khoản bên kia đang bị khóa hoặc đã xóa. Không ghi gì; mở khóa thì gửi lại được |

#### Đọc tin nhắn

`GET /conversations/:id/messages?limit=30&afterSeq=…&beforeSeq=…`

| Query | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `limit` | số nguyên | 30 | Từ 1 đến 100 |
| `afterSeq` | số nguyên | không có | Từ 0 |
| `beforeSeq` | số nguyên | không có | Từ 1 |

Gửi cả `afterSeq` lẫn `beforeSeq` là 400 `VALIDATION_FAILED`. **200 OK**: `{ "items": [...], "hasMore": true, "lastSeq": 12 }`. `items` **luôn xếp `seq` tăng dần** (cũ ở trên, mới ở dưới), mỗi phần tử có cùng sáu trường như tin vừa gửi. Ba cách đọc:

| Cách gọi | Trả về | `hasMore` cho biết |
|---|---|---|
| Không có `afterSeq`, `beforeSeq` | `limit` tin **mới nhất** | Còn tin **cũ hơn** không |
| `afterSeq=N` | Các tin có `seq` lớn hơn N, tối đa `limit` tin đầu tiên | Còn tin **mới hơn** không |
| `beforeSeq=N` | `limit` tin ngay trước `seq` N | Còn tin **cũ hơn** không |

`lastSeq` là số tin hiện có của cuộc trò chuyện (không bao giờ nhỏ hơn `seq` của một phần tử trong `items`). **Đọc không đổi gì ở phía server**; các `GET` chat không đánh dấu đã đọc. Muốn tắt chấm "chưa đọc" thì gọi `POST /conversations/:id/read` (bên dưới).

Lỗi: 401, 403 `PERMISSION_DENIED` (admin luôn), 429 (quá 120 lần mỗi phút cho API này), 400 `INVALID_ID`, 400 `VALIDATION_FAILED` (tham số ngoài biên hoặc không phải số nguyên, hoặc cả hai con trỏ), 404 `CONVERSATION_NOT_FOUND`. Người bị khóa vẫn đọc được lịch sử (đọc theo token).

#### Chi tiết một cuộc trò chuyện và hộp thư

`GET /conversations/:id` trả đúng một **phần tử cuộc trò chuyện** (như `conversation` ở ví dụ trên). Người ngoài và id không có cùng nhận 404 `CONVERSATION_NOT_FOUND`.

`GET /me/conversations?page=1&pageSize=20&listingId=…` trả `{ "items": [...], "total": 7, "page": 1, "pageSize": 20 }`: các cuộc trò chuyện mà người gọi là người nhắn **hoặc** là chủ trọ, **cái có tin mới nhất nằm trên**. `page`, `pageSize` theo quy ước phân trang ở mục 2; `listingId` (UUID, tùy chọn) lọc theo một tin, dùng để biết người đó đã có cuộc trò chuyện với tin này chưa. `listingId` sai dạng hoặc tham số lạ là 400 `VALIDATION_FAILED`.

Ý nghĩa các trường của phần tử:

| Trường | Ý nghĩa |
|---|---|
| `myRole` | `tenant` nếu người gọi là **người mở** cuộc trò chuyện, ngược lại `landlord` |
| `listing` | `id`, `code`, `slug`, `title`, `price` của tin. Tin đã bị xóa mềm vẫn hiện đủ các trường này |
| `listing.isPublic` | `true` khi **khách mở được tin ở `GET /listings/:slugCode` ngay lúc đọc**. `false` khi tin đang ẩn, đã xóa, chủ trọ bị khóa, hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức |
| `listing.coverImageUrl` | Ảnh bìa, hoặc `null`. **Luôn `null` khi `isPublic` là `false`** vì `/media/public` chỉ phát ảnh của tin đang hiện |
| `otherUser` | `{ id, name }` của người bên kia. `name` có thể `null`. **Không có số điện thoại hay email** |
| `lastMessage` | Tin cuối: `{ seq, senderId, isMine, body, createdAt }` (không có `id`) |
| `lastMessageAt`, `createdAt` | Giờ của tin cuối và giờ mở cuộc trò chuyện (ISO UTC) |
| `unreadCount` | Số tin **của bên kia** mà người gọi chưa đọc (số nguyên từ 0). Gửi tin dời mốc đã đọc của chính người gửi, nên tin của mình không bao giờ tính. Ở `conversation` của route mở luôn là `0`. Chỉ là con số: **không có** mốc đã đọc của ai trong phản hồi |

#### Đếm tin chưa đọc (cái chuông)

`GET /me/conversations/unread-count` · không tham số

**200 OK**: `{ "unreadConversations": 2, "unreadMessages": 5 }`. Số cuộc trò chuyện còn tin chưa đọc và tổng số tin chưa đọc, cộng cả hai vai của người gọi (người mở và chủ trọ), mỗi cuộc trò chuyện đúng một lần. Người chưa có cuộc trò chuyện nào nhận `{ "unreadConversations": 0, "unreadMessages": 0 }`. Dùng cho cái chuông ở đầu trang; hiện số cuộc hay số tin là tùy giao diện.

Lỗi: 401, 403 `PERMISSION_DENIED` (admin luôn), 429 (quá 120 lần mỗi phút cho API này). Người bị khóa vẫn gọi được (đọc theo token).

#### Đánh dấu đã đọc

`POST /conversations/:id/read` · body `{ "upToSeq": 12 }`

`:id` là `conversation.id`. `upToSeq` là số nguyên từ 0 đến 2147483647, thường là `seq` lớn nhất mà màn hình đang hiện. Backend đặt mốc đã đọc của người gọi thành **lớn hơn trong hai số: mốc cũ, và `upToSeq` đã bị kẹp xuống số tin hiện có**. Nên mốc **không bao giờ lùi** và **không bao giờ vượt tin cuối**: gửi số nhỏ hơn mốc cũ, hay lớn hơn số tin, đều là 200, không phải lỗi. Gọi lặp an toàn.

**Tin đến sau lúc FE nhìn vẫn còn chưa đọc.** FE đã thấy tới `seq` 12, bên kia vừa gửi `seq` 13; gọi với `upToSeq: 12` thì còn đúng 1 tin chưa đọc. Chỉ route này và việc gửi tin làm đổi mốc đã đọc; mọi `GET` thì không.

**200 OK** (không phải 201, vì không tạo gì): một phần tử cuộc trò chuyện như `GET /conversations/:id`, với `unreadCount` mới. FE cập nhật dòng hộp thư từ phản hồi này, không cần gọi lại. Nên gọi sau khi vẽ xong tin của bên kia ở màn hình cuộc trò chuyện, với `upToSeq` bằng `seq` lớn nhất đang hiện, và chỉ khi tab đang hiện (`document.hidden` là `false`), vì tab ẩn nghĩa là người dùng chưa thấy tin.

| Lỗi | Khi nào |
|---|---|
| 401 | Chưa đăng nhập hoặc token hết hạn |
| 403 `PERMISSION_DENIED` | Không có `conversation:update`, hoặc là admin |
| 429 `RATE_LIMITED` | Quá 120 lần mỗi phút cho API này |
| 400 `INVALID_ID` | `:id` không phải UUID |
| 400 `VALIDATION_FAILED` | `upToSeq` thiếu, âm, không phải số nguyên, là chuỗi (`"3"` cũng sai), hoặc lớn hơn 2147483647; hoặc có trường lạ. `errors[].field` là `upToSeq` (hoặc tên trường lạ) |
| 404 `CONVERSATION_NOT_FOUND` | Không có cuộc trò chuyện, **hoặc người gọi không phải một trong hai bên**: hai trường hợp không phân biệt được |

API này **không đọc lại tài khoản từ database** và **không kiểm người kia**: đánh dấu đã đọc luôn được, kể cả khi mình hay bên kia đang bị khóa.

#### Nội dung tin nhắn (`body`)

- Là chuỗi. Backend **bỏ khoảng trắng hai đầu**, rồi kiểm: không rỗng, **tối đa 1000 ký tự** (một emoji là một ký tự), không chứa ký tự NUL (`\u0000`). Xuống dòng ở giữa được giữ nguyên.
- Sai (thiếu, rỗng, toàn khoảng trắng, quá dài, không phải chuỗi, có NUL) là 400 `VALIDATION_FAILED` với `errors[].field` là `body`, ở cả hai API gửi.
- Nội dung là **chữ thô, lưu nguyên**: backend không lọc HTML hay liên kết. **FE phải escape khi hiển thị** (React/Next.js tự escape nếu dùng `{body}`; đừng dùng `dangerouslySetInnerHTML`). Giữ xuống dòng bằng `white-space: pre-wrap`.

#### Hỏi lại (polling)

Chưa có kênh đẩy, nên FE tự hỏi lại khi màn hình đang mở:
- **Trong một cuộc trò chuyện đang mở**: mỗi 3 đến 5 giây gọi `GET /conversations/:id/messages?afterSeq=<seq lớn nhất đang có>`. Có phần tử thì nối vào cuối; `hasMore` là `true` thì gọi tiếp ngay. Khi vừa mở màn hình thì gọi không tham số lấy `limit` tin mới nhất. Kéo lên để xem cũ hơn thì gọi `beforeSeq=<seq nhỏ nhất đang có>`.
- **Khử trùng theo `seq`**: tin mình vừa gửi (kết quả của `POST`) có thể lại xuất hiện ở lần hỏi lại kế tiếp; chỉ nhận tin có `seq` chưa có.
- **Hộp thư**: gọi `GET /me/conversations` mỗi vài giây khi đang ở trang hộp thư. Chấm "chưa đọc" của từng dòng lấy từ `unreadCount`.
- **Cái chuông**: gọi `GET /me/conversations/unread-count` mỗi 15 đến 30 giây trên mọi trang khi đã đăng nhập (đây là API nhẹ nhất, chỉ hai con số). Sau khi gọi `POST /conversations/:id/read`, cập nhật chuông ngay thay vì chờ lần hỏi lại kế tiếp.
- Mỗi API đọc giới hạn 120 lần mỗi phút (đếm riêng từng API), tức tối đa 2 lần mỗi giây: hỏi mỗi 3 đến 5 giây là dư. Gặp 429 thì giãn khoảng hỏi ra, **đừng** thử lại ngay (mục 3).
- Tắt việc hỏi lại khi tab ẩn (`document.hidden`) để tiết kiệm request.

Cần nhớ:
- **Cuộc trò chuyện sống tiếp khi tin đổi.** Sau khi tin bị ẩn, xóa, hoặc chủ trọ hết dùng thử và hết gói, hai bên **vẫn đọc và gửi được** (miễn tài khoản hai bên còn hoạt động); chỉ `listing.isPublic` thành `false`. FE hiện nhãn "tin không còn hiển thị", ẩn đường dẫn sang tin, nhưng vẫn cho nhắn.
- **Người kia bị khóa hoặc đã xóa**: gửi nhận 409 `CHAT_PEER_UNAVAILABLE`; vẫn đọc được lịch sử, hộp thư. FE vô hiệu ô nhập khi gặp mã này và hiện `message`. Mở khóa xong thì gửi lại được. **Chính mình bị khóa** thì hai API gửi nhận 403 `ACCOUNT_LOCKED` ngay (đọc lại database); các API đọc vẫn theo token như thường.
- **Chủ trọ không có nút "Nhắn cho chủ trọ"** (không có `conversation:create`). Ẩn nút theo `permissions` của `GET /auth/me`; khách thì giữ nút nhưng dẫn tới đăng nhập. Chủ trọ **trả lời** từ hộp thư. Một chủ trọ được admin cấp `conversation:create` thì mở được cuộc trò chuyện với tin của chủ trọ khác, nhưng nhắn cho tin của chính mình là 409 `CANNOT_CHAT_WITH_SELF`.
- **Chưa có "đã xem" cho bên kia**: chat không cho người gửi biết bên kia đã đọc chưa (không có mốc đã đọc của ai trong phản hồi). `unreadCount` chỉ là số tin của bên kia mà **mình** chưa đọc. Gửi tin dời mốc đã đọc của chính người gửi tới tin cuối, nên nếu mình gửi tin từ một tab khác thì tin của bên kia chưa kịp xem cũng được tính là đã đọc.
- **Không** có thông báo email hay đẩy: chủ trọ chỉ thấy tin khi mở trang. **Không** có sửa, xóa, báo cáo, chặn người, ảnh hay tệp trong tin nhắn.
- Không có số điện thoại, email hay mốc đã đọc của ai trong bất kỳ phản hồi chat nào.
- Không dòng nhật ký hay thông báo lỗi nào chứa nội dung tin nhắn.
- Thứ tự `seq` là thứ tự đúng của cuộc trò chuyện; `createdAt` chỉ để hiển thị giờ.

### 6.40 Đánh giá chủ trọ

`GET /landlords/:id/reviews` · công khai, **đọc đăng nhập tùy chọn**
`GET /landlords/:id/review` · cần quyền `review:read`
`POST /landlords/:id/review` · cần quyền `review:create`
`PATCH /landlords/:id/review` · cần quyền `review:update`
`DELETE /landlords/:id/review` · cần quyền `review:delete`
`GET /moderation/reviews` · cần quyền `review:moderate` (chỉ admin)
`POST /moderation/reviews/:id/hide` · cần quyền `review:moderate`
`POST /moderation/reviews/:id/unhide` · cần quyền `review:moderate`

Người tìm trọ đã nhắn với một chủ trọ **và được họ trả lời** (chat, mục 6.39) thì đánh giá được chủ trọ đó: **số sao từ 1 đến 5** và **nhận xét tùy chọn** (1 đến 1000 ký tự). Đánh giá gắn với **chủ trọ**, không gắn với một tin hay một nhà trọ, và **mỗi người chỉ có một đánh giá cho mỗi chủ trọ** (sửa hoặc xóa rồi viết lại thì được). Hồ sơ công khai (6.31) có hai con số mới, `reviewCount` và `ratingAverage`; danh sách đánh giá là API riêng, có phân trang.

Mặc định chỉ `tenant` giữ bốn quyền `review:read`, `review:create`, `review:update`, `review:delete`; **chủ trọ không giữ khóa `review:*` nào**, nên chủ trọ không đánh giá mình hay ai khác. `review:moderate` chỉ admin giữ. **Admin giữ mọi quyền nhưng bốn API của người viết (`GET`, `POST`, `PATCH`, `DELETE /landlords/:id/review`) đều trả 403 `PERMISSION_DENIED`**: admin chỉ đọc danh sách công khai và dùng ba API kiểm duyệt. Không API nào nhận id của một đánh giá ở phía người viết (người viết luôn là người trong token, chủ trọ luôn là `:id` trên đường dẫn), nên không ai đọc hay đổi được đánh giá của người khác.

Cache: cả năm API `/landlords/:id/review` và `/landlords/:id/reviews` trả `Cache-Control: private, no-store` (nội dung đổi theo người xem), đừng cho proxy hay CDN cache.

#### Ai được viết: điều kiện "chủ trọ đã trả lời"

Chỉ kiểm **lúc viết**: người gọi có ít nhất một cuộc trò chuyện với chủ trọ đó (về **bất kỳ** tin nào, tin đó đang ẩn hay đã xóa cũng được) trong đó **chủ trọ đã gửi ít nhất một tin**. Chưa nhắn, hoặc nhắn rồi mà chủ trọ chưa trả lời, hoặc chỉ nhắn với chủ trọ khác: 403 `REVIEW_NOT_ELIGIBLE`. Sửa và xóa **không** kiểm lại điều kiện này. FE không phải đoán: `canReview` của `GET /landlords/:id/review` cho biết trước (bên dưới), và `POST` vẫn là nơi quyết định cuối.

Điều kiện này chỉ là bằng chứng đã liên hệ, không phải đã ở trọ. Một chủ trọ có thể tự lập tài khoản người tìm trọ, nhắn cho chính mình rồi chấm 5 sao; chưa có biện pháp chống (mục 9).

#### Danh sách công khai

`GET /landlords/:id/reviews?page=1&pageSize=20` · công khai

`:id` là id chủ trọ (cùng id với 6.31). Khách xem được. **Gửi kèm `Authorization: Bearer <accessToken>` nếu đã đăng nhập** để có `isMine`; khách, token sai hay hết hạn vẫn nhận 200 với `isMine: null`, **không bao giờ 401** (làm mới token trước khi gọi, mục 2 và 4.1). Chỉ nhận `page` (từ 1) và `pageSize` (từ 1 đến 50, mặc định 20); tham số khác là 400 `VALIDATION_FAILED`.

**200 OK**: `{ "items": [...], "total": 12, "page": 1, "pageSize": 20 }`, **mới viết trước** (cùng lúc thì theo `id` giảm dần). Mỗi phần tử đúng bảy trường:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e11",
  "stars": 4,
  "comment": "Chủ trọ trả lời nhanh, phòng đúng như ảnh.",
  "author": { "name": "Bạn Lan" },
  "isMine": false,
  "createdAt": "2026-11-07T03:10:00.000Z",
  "updatedAt": "2026-11-07T03:10:00.000Z"
}
```

| Trường | Ý nghĩa |
|---|---|
| `id` | Id của đánh giá (chỉ để làm khóa danh sách của FE; không có API nào nhận id này ở phía người viết) |
| `stars` | Số nguyên từ 1 đến 5 |
| `comment` | Nhận xét, `null` nếu người viết không viết. **Chữ thô**: FE phải escape khi hiện (không dùng `innerHTML`), giữ xuống dòng |
| `author.name` | Tên người viết, **hiện công khai** cạnh nhận xét. `null` khi người viết chưa đặt tên (FE hiện "Người dùng"). Không có email, số điện thoại hay id người viết |
| `isMine` | `null` với khách; `true` ở đánh giá của chính người xem (hiện nút sửa, xóa), `false` ở các đánh giá khác |
| `createdAt`, `updatedAt` | ISO 8601 UTC. `updatedAt` chỉ đổi khi chính người viết sửa nội dung; admin ẩn hay gỡ ẩn không đổi nó |

Danh sách **chỉ có đánh giá đang hiện của người viết đang hoạt động**: đánh giá bị admin ẩn, hay của người viết đang bị khóa hoặc đã xóa, **không có** ở đây và không tính vào hai con số của hồ sơ (người viết được mở khóa thì đánh giá trở lại). `total` luôn bằng `reviewCount` của hồ sơ.

**Lỗi**: 404 `LANDLORD_NOT_FOUND` (id không phải chủ trọ đang hoạt động, giống 6.31; chủ trọ bị khóa thì cả danh sách lẫn mọi API đánh giá đều 404, đánh giá còn nguyên và hiện lại khi mở khóa) · 400 `INVALID_ID` · 400 `VALIDATION_FAILED` (tham số lạ, `page` hay `pageSize` ngoài biên) · 429 `RATE_LIMITED` (quá 300 lần mỗi phút theo IP, bộ đếm riêng của API này).

#### Đánh giá của tôi và `canReview`

`GET /landlords/:id/review` · cần quyền `review:read`

**200 OK**: `{ "review": <đánh giá của tôi hoặc null>, "canReview": true }`. Khi chưa viết: `{ "review": null, "canReview": true }`. Đánh giá của tôi có đúng bảy trường (hình dạng này cũng là kết quả của `POST` và `PATCH`):

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e11",
  "stars": 4,
  "comment": null,
  "status": "hidden_by_admin",
  "hiddenReason": "Nội dung xúc phạm cá nhân.",
  "createdAt": "2026-11-07T03:10:00.000Z",
  "updatedAt": "2026-11-07T03:10:00.000Z"
}
```

| Trường | Ý nghĩa |
|---|---|
| `status` | `visible` (đang hiện công khai) hoặc `hidden_by_admin` (admin đã ẩn) |
| `hiddenReason` | Lý do admin ẩn **gần nhất** khi đang `hidden_by_admin`; còn lại `null`. Hiện cho người viết biết vì sao |
| `canReview` | `true` đúng khi **chưa có đánh giá**, người gọi giữ `review:create` trong token, không phải chính chủ trọ đó và **đã đủ điều kiện** (chủ trọ đã trả lời). `false` khi đã có đánh giá (kể cả đang bị ẩn) |

FE dùng `canReview` để quyết định hiện nút "Viết đánh giá" trên hồ sơ chủ trọ: `review` khác `null` thì hiện đánh giá của mình kèm nút sửa, xóa; `canReview` là `true` thì hiện biểu mẫu; cả hai không thì ẩn hoặc ghi "Nhắn tin với chủ trọ và đợi họ trả lời để đánh giá". Quyền lấy từ token nên `canReview` có thể trễ một lần refresh sau khi admin đổi quyền.

**Lỗi**: 401 · 403 `PERMISSION_DENIED` (chủ trọ mặc định, hoặc admin) · 404 `LANDLORD_NOT_FOUND` · 400 `INVALID_ID` · 429.

#### Viết đánh giá

`POST /landlords/:id/review` · body `{ "stars": 5, "comment": "Chủ trọ rất tốt" }`

`stars` bắt buộc, **số nguyên** từ 1 đến 5 (chuỗi `"5"` và `4.5` bị từ chối). `comment` tùy chọn: bỏ trống hoặc `null` là không có nhận xét; đã là chuỗi thì bỏ khoảng trắng hai đầu, dài 1 đến 1000 ký tự sau khi bỏ (đếm ký tự Unicode, một emoji là một ký tự), không chứa ký tự NUL, nên **chuỗi rỗng hay toàn khoảng trắng bị từ chối** (muốn không có nhận xét thì đừng gửi trường này hoặc gửi `null`). Xuống dòng ở giữa được giữ nguyên. Không gửi `authorId`, `landlordId`, `status` hay trường lạ nào: bị 400. Route này đọc lại tài khoản từ database mỗi lần gọi, nên tài khoản vừa bị khóa dừng ngay (403 `ACCOUNT_LOCKED`).

**201 Created**: đánh giá của tôi (bảy trường ở trên, `status` là `visible`, `hiddenReason` là `null`). FE gán thẳng vào trang, không cần gọi lại; hai con số của hồ sơ đã đổi (gọi lại `GET /landlords/:id` nếu cần số mới).

| Lỗi | Khi nào |
|---|---|
| 401, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không có `review:create` (chủ trọ mặc định); là admin |
| 403 `ACCOUNT_LOCKED` | Tài khoản của chính người gọi vừa bị khóa |
| 429 `RATE_LIMITED` | Quá 20 lần mỗi giờ theo người dùng (ba API ghi đếm riêng) |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID; `stars` hay `comment` sai luật (`errors[].field` là `stars` hoặc `comment`); trường lạ |
| 409 `CANNOT_REVIEW_SELF` | `:id` là chính người gọi (chỉ gặp khi admin cấp `review:create` cho chủ trọ). Kiểm trước khi tra chủ trọ |
| 404 `LANDLORD_NOT_FOUND` | `:id` không phải chủ trọ đang hoạt động |
| 403 `REVIEW_NOT_ELIGIBLE` | Chủ trọ chưa trả lời người gọi trong chat (điều kiện ở trên) |
| 409 `REVIEW_ALREADY_EXISTS` | Người gọi đã có đánh giá về chủ trọ này (kể cả đang bị ẩn). Muốn đổi thì `PATCH`, hoặc `DELETE` rồi viết lại. Bấm đúp hay hai tab cùng lúc: đúng một lần thành công, các lần còn lại 409 |

Không trường hợp lỗi nào ghi dòng. Thứ tự kiểm lỗi: đăng nhập, quyền, đọc lại tài khoản, giới hạn tần suất, rồi `INVALID_ID` và `VALIDATION_FAILED`, rồi (admin: 403), tự đánh giá (409), chủ trọ (404), đủ điều kiện (403), trùng (409).

**Báo chủ trọ** (từ 2026-12-01, mục 6.46): đánh giá mới ghi thành công thì chủ trọ nhận một thông báo `new_review` (tên người viết, số sao, không nhận xét, không id người viết), ghi trong cùng giao dịch với đánh giá. Chỉ lần `POST` thật sự ghi dòng mới sinh thông báo: 409, 403, 400, 404 không sinh; **sửa đánh giá không sinh; xóa rồi viết lại không sinh thêm** (mỗi người viết tối đa một thông báo cho mỗi chủ trọ, mãi mãi). Người viết chưa có tên thì thông báo ghi "Một người tìm trọ". Chủ trọ đã tắt loại này thì không có thông báo nhưng đánh giá vẫn 201. Phản hồi, mã trạng thái và lỗi không đổi.

#### Sửa đánh giá

`PATCH /landlords/:id/review` · body `{ "stars": 3 }` hoặc `{ "comment": "Đã sửa" }` hoặc cả hai

Phải có **ít nhất một** trong hai trường (body rỗng là 400). Trường vắng thì giữ nguyên; **`comment: null` xóa nhận xét** (khác với vắng mặt); `stars: null` không hợp lệ. Cùng luật giá trị như `POST`. **200 OK**: đánh giá mới (bảy trường): `updatedAt` đổi, `createdAt` không đổi; gửi lại đúng giá trị cũ vẫn đổi `updatedAt`. Không kiểm lại điều kiện chat.

| Lỗi | Khi nào |
|---|---|
| 401, 403, 429, 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | Như `POST` (body rỗng cũng là 400) |
| 404 `LANDLORD_NOT_FOUND` | `:id` không phải chủ trọ đang hoạt động |
| 404 `REVIEW_NOT_FOUND` | Người gọi chưa có đánh giá về chủ trọ này |
| 409 `REVIEW_HIDDEN` | Đánh giá đang bị admin ẩn: **chỉ xóa được, không sửa được**. Muốn sửa lỗi thì xóa rồi viết lại (vẫn được vì điều kiện chat không mất) |

Không trường hợp lỗi nào đổi dòng.

#### Xóa đánh giá

`DELETE /landlords/:id/review` · không body

**204 No Content**, không body. Xóa **hẳn** đánh giá của chính người gọi, **kể cả đang bị ẩn** (admin mất luôn nội dung, chỉ còn lý do trong nhật ký). Hai con số của hồ sơ đổi ngay; người viết viết lại được nếu còn đủ điều kiện. Lỗi: 404 `REVIEW_NOT_FOUND` (chưa có đánh giá), 404 `LANDLORD_NOT_FOUND`, 400 `INVALID_ID`, 401, 403 (kể cả `ACCOUNT_LOCKED`), 429. **Chủ trọ bị khóa thì người viết cũng chưa xóa được** (mọi API dưới `/landlords/:id` cần chủ trọ hợp lệ) cho tới khi mở khóa.

#### Hai con số trên hồ sơ chủ trọ

`GET /landlords/:id` (6.31) và kết quả `POST`, `DELETE /landlords/:id/follow` (6.32) có thêm hai trường, hồ sơ thành **chín trường**: `reviewCount` (số nguyên từ 0) và `ratingAverage` (số sao trung bình **làm tròn một chữ số thập phân**, `null` khi `reviewCount` là 0; FE tự định dạng một chữ số thập phân, vì JSON không phân biệt `4` và `4.0`). Cả hai chỉ tính đánh giá đang hiện của người viết đang hoạt động, đúng tập mà danh sách công khai trả, nên `reviewCount` luôn bằng `total` của `GET /landlords/:id/reviews`. Tính lúc đọc, không lưu sẵn: ẩn, xóa hay khóa người viết đổi số ngay.

Một đánh giá duy nhất làm điểm trung bình thành chính nó, nên **luôn hiện kèm `reviewCount`** ("4,3 (12 đánh giá)"). Chủ trọ chưa có đánh giá thì ghi "Chưa có đánh giá", đừng hiện 0 sao.

#### Kiểm duyệt của admin

`GET /moderation/reviews?page=&pageSize=&status=&landlordId=&authorId=` · cần quyền `review:moderate`

**200 OK**: `{ items, total, page, pageSize }` gồm **mọi** đánh giá, mọi trạng thái, của mọi người viết (kể cả người đang bị khóa), mới viết trước. Lọc tùy chọn: `status` (`visible` hoặc `hidden_by_admin`), `landlordId`, `authorId` (UUID). Giá trị sai hoặc tham số lạ là 400 `VALIDATION_FAILED`. Mỗi phần tử đúng chín trường, có id và tên cả hai bên, **không có email hay số điện thoại**:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e11",
  "status": "hidden_by_admin",
  "stars": 1,
  "comment": "…",
  "hiddenReason": "Nội dung xúc phạm cá nhân.",
  "author": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "name": "Bạn Lan" },
  "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Anh Minh" },
  "createdAt": "2026-11-07T03:10:00.000Z",
  "updatedAt": "2026-11-07T03:10:00.000Z"
}
```

`POST /moderation/reviews/:id/hide` và `POST /moderation/reviews/:id/unhide` · body `{ "reason": "Nội dung xúc phạm cá nhân." }`

`:id` là id của đánh giá (lấy từ danh sách admin). `reason` **bắt buộc**, 1 đến 500 ký tự sau khi bỏ khoảng trắng hai đầu (cùng luật lý do với kiểm duyệt tin). `hide` chuyển `visible` thành `hidden_by_admin`, `unhide` chuyển ngược lại **thẳng về `visible`** (khác tin đăng: người viết không có bước tự hiện lại). **200 OK**: phần tử admin ở trên với trạng thái mới. Mỗi lệnh ghi đúng một dòng nhật ký kiểm duyệt kèm lý do trong cùng giao dịch. Đánh giá bị ẩn rời danh sách công khai và hai con số **ngay**; gỡ ẩn thì trở lại. Hai API ghi đọc lại tài khoản admin từ database mỗi lần gọi (403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập).

| Lỗi | Khi nào |
|---|---|
| 401, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không phải admin |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID; thiếu hoặc sai `reason`; trường lạ |
| 404 `REVIEW_NOT_FOUND` | Không có đánh giá (kể cả người viết vừa xóa nó) |
| 409 `REVIEW_STATE_INVALID` | Ẩn đánh giá đã ẩn, hoặc gỡ ẩn đánh giá đang hiện |

Ba API kiểm duyệt **không có giới hạn tần suất thêm**. Admin ẩn đua với người viết: nếu người viết sửa đúng lúc, sửa bị chặn khi đánh giá đã ẩn (409 `REVIEW_HIDDEN`) và không mất cập nhật nào; nếu người viết xóa đúng lúc thì xóa thắng và lệnh ẩn nhận 404.

#### Dựng khối đánh giá trên hồ sơ chủ trọ: năm điều dễ sai

1. **Điều kiện hiện khối viết, sửa, xóa là `accountType === 'tenant'`, không chỉ có `review:read` trong `permissions`.** Admin giữ mọi quyền nên `permissions` của admin có `review:*`, nhưng bốn API `/landlords/:id/review` trả 403 `PERMISSION_DENIED` cho admin. Chủ trọ mặc định không có khóa `review:*`; kể cả khi admin cấp, chủ trọ không đánh giá chính mình (`canReview` là `false`, `POST` là 409 `CANNOT_REVIEW_SELF`). Vậy: chỉ khi `GET /auth/me` cho `user.accountType` là `tenant` **và** `permissions` có `review:read` thì mới gọi `GET /landlords/:id/review`; trong khối đó nút viết cần `review:create`, nút sửa cần `review:update`, nút xóa cần `review:delete`. Admin, chủ trọ (kể cả đang xem hồ sơ của chính mình) và khách thì **không gọi** API này và chỉ thấy danh sách công khai (khách thêm lời mời đăng nhập).
2. **Danh sách đánh giá chờ phiên khôi phục xong, và id người dùng nằm trong khóa truy vấn.** `GET /landlords/:id/reviews` đọc đăng nhập tùy chọn: gọi lúc phiên còn đang tải thì nhận `isMine: null` ở mọi dòng, nên không ghim và không nhận ra được đánh giá của mình, và nếu cache dưới khóa của khách thì bản đó ở lại. Chỉ gọi khi trạng thái phiên đã là `guest` hoặc `user` (không gọi ở `loading`), gửi `Bearer` nếu là `user` (làm mới token trước nếu sắp hết hạn, mục 4.1), và để id người dùng (khách thì `guest`) trong khóa truy vấn. Đổi tài khoản hay đăng xuất thì danh sách tự gọi lại.
3. **Đánh giá của mình có hai nguồn: ghim nó ở một nơi duy nhất.** Đánh giá `visible` của người viết xuất hiện ở danh sách công khai (`isMine: true`) **và** ở `GET /landlords/:id/review`. Cách gọn: thẻ ghim (từ `GET /review`) là nơi **duy nhất** có nút sửa và xóa, còn danh sách bỏ các phần tử `isMine === true` ở mọi trang. Lưu ý số đếm: `total` và `reviewCount` vẫn **tính cả** đánh giá của mình (khi nó đang hiện), nên đừng tính lại số trang từ độ dài mảng đã lọc (một trang có thể ít hơn `pageSize` một dòng) và đừng trừ một ở tiêu đề "N đánh giá". Sau `POST`, `PATCH`, `DELETE` thì gán kết quả vào thẻ ghim (`DELETE` thì xóa thẻ), rồi tải lại danh sách và hồ sơ (`reviewCount`, `ratingAverage` đã đổi).
4. **Hai bộ phân trang trên một trang dùng hai tham số URL khác nhau.** Trang hồ sơ có cả tin (6.36) và đánh giá (6.40), mỗi bên một trang. Hai API của backend luôn nhận đúng `page` và `pageSize` (không đổi tên được, tham số lạ là 400), nên FE đặt tham số trên thanh địa chỉ khác nhau, ví dụ `page` cho tin và `reviewPage` cho đánh giá, rồi ánh xạ về `page` khi gọi từng API. Đổi trang bên này không làm đổi trang bên kia.
5. **Đánh giá bị admin ẩn không có trong danh sách công khai, nên chỉ `GET /landlords/:id/review` cho người viết biết.** Dòng bị ẩn không xuất hiện ở danh sách và không tính vào `reviewCount`; người viết chỉ thấy nó ở thẻ ghim với `status` `hidden_by_admin` kèm `hiddenReason` (chỉ còn nút xóa, sửa là 409 `REVIEW_HIDDEN`). Vì danh sách không có dòng nào của mình trong trường hợp này, đừng suy "mình chưa đánh giá" từ việc không thấy `isMine: true`: luôn dựa vào `review` và `canReview` của `GET /review`.

Cần nhớ:
- **Hiện tên người viết cạnh nhận xét** là công khai (không có lựa chọn ẩn danh). FE hiện `author.name`, `null` thì ghi "Người dùng".
- **Escape `comment`**: là chữ người dùng gõ, lưu thô, backend không lọc HTML hay liên kết.
- **SEO**: có thể dựng JSON-LD `aggregateRating` cho trang hồ sơ chủ trọ từ `ratingAverage` và `reviewCount` (chỉ khi `reviewCount` lớn hơn 0). Danh sách đánh giá là API đọc đăng nhập tùy chọn: làm mới token trước khi gọi nếu muốn có `isMine`.
- **Không có** báo cáo đánh giá, chủ trọ trả lời đánh giá, phân bố số sao, lọc hay sắp theo sao, ảnh trong đánh giá, bình chọn "hữu ích" (đã hoãn, mục 9). Người dùng muốn báo đánh giá xấu thì liên hệ admin ngoài hệ thống.

---

### 6.41 Đánh giá từng phòng

`GET /listings/:id/reviews` · công khai, **đọc đăng nhập tùy chọn**
`GET /listings/:id/review` · cần quyền `review:read`
`POST /listings/:id/review` · cần quyền `review:create`
`PATCH /listings/:id/review` · cần quyền `review:update`
`DELETE /listings/:id/review` · cần quyền `review:delete`
`GET /moderation/listing-reviews` · cần quyền `review:moderate` (chỉ admin)
`POST /moderation/listing-reviews/:id/hide` · cần quyền `review:moderate`
`POST /moderation/listing-reviews/:id/unhide` · cần quyền `review:moderate`

Người tìm trọ đã nhắn về **một tin cụ thể và được chủ trọ trả lời về chính tin đó** (chat, mục 6.39) thì đánh giá được phòng trong tin ấy: **số sao từ 1 đến 5** và **nhận xét tùy chọn** (1 đến 1000 ký tự). Cách làm giống đánh giá chủ trọ (6.40), nhưng đánh giá này **gắn với tin đăng** và nằm ở một bảng riêng, nên điểm của phòng và điểm của chủ trọ không bao giờ lẫn nhau. **Mỗi người chỉ có một đánh giá cho mỗi tin** (sửa hoặc xóa rồi viết lại thì được). Chi tiết công khai của tin (6.20) có hai trường mới, `reviewCount` và `ratingAverage`; danh sách đánh giá là API riêng, có phân trang.

**`:id` là UUID của tin**, lấy từ trường `id` của `GET /listings/:slugCode` (6.20). Không phải `slug-mã` và không phải `code`: gửi `slug-mã` hay `code` vào đường dẫn nhận 400 `INVALID_ID`. Ngược lại, chi tiết công khai vẫn mở bằng `slug-mã` như cũ; FE giữ cả hai giá trị.

Quyền dùng chung bốn khóa của đánh giá chủ trọ: mặc định chỉ `tenant` giữ `review:read`, `review:create`, `review:update`, `review:delete`; **chủ trọ không giữ khóa `review:*` nào**. Vì dùng chung khóa nên admin không bật tắt riêng đánh giá phòng được. **Admin giữ mọi quyền nhưng bốn API của người viết (`GET`, `POST`, `PATCH`, `DELETE /listings/:id/review`) đều trả 403 `PERMISSION_DENIED`**: admin chỉ đọc danh sách công khai và dùng ba API kiểm duyệt (bên dưới). Không API nào nhận id của một đánh giá ở phía người viết (người viết luôn là người trong token, tin luôn là `:id`), nên không ai đọc hay đổi được đánh giá của người khác.

Cache: năm API đầu (bốn API của người viết và danh sách công khai) trả `Cache-Control: private, no-store` (nội dung đổi theo người xem), đừng cho proxy hay CDN cache.

Admin ẩn và gỡ ẩn đánh giá phòng bằng ba API kiểm duyệt ở mục "Kiểm duyệt của admin" bên dưới. Đánh giá bị ẩn rời danh sách công khai và hai con số **ngay**; người viết thấy `status: "hidden_by_admin"` kèm `hiddenReason` ở `GET /listings/:id/review`, nên FE xử lý trạng thái đó ở thẻ ghim của người viết.

#### Tin phải đang hiện công khai

Cả năm API chỉ chạy khi tin **đang hiện công khai**, đúng điều kiện của `GET /listings/:slugCode`. Tin không hiện (chủ trọ ẩn, admin ẩn, tin hay nhà trọ bị xóa, chủ trọ bị khóa hay xóa, hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức): **cả năm API trả 404 `LISTING_NOT_FOUND`, kể cả `DELETE` của chính người viết**, và không ai dò được tin đang ẩn. Các dòng đánh giá còn nguyên và hiện lại đúng lúc tin hiện lại. Quy tắc gọn cho FE: một tin mở được ở chi tiết công khai khi và chỉ khi năm API này không trả 404.

Người viết bị khóa hoặc xóa: đánh giá của họ rời danh sách và hai con số ngay (dòng không bị xóa), mở khóa thì trở lại. Người viết bị khóa mà token còn hạn gọi `POST`, `PATCH`, `DELETE` nhận 403 `ACCOUNT_LOCKED` ngay.

#### Ai được viết: điều kiện "chủ trọ đã trả lời về chính tin này"

Chỉ kiểm **lúc viết**: người gọi có một cuộc trò chuyện **về chính tin này** (mục 6.39, cuộc trò chuyện mở từ tin đó) trong đó **chủ trọ đã gửi ít nhất một tin**. Khác với đánh giá chủ trọ (tính mọi tin của chủ trọ), ở đây các trường hợp sau đều bị 403 `LISTING_REVIEW_NOT_ELIGIBLE`: chưa nhắn về tin này; nhắn rồi mà chủ trọ chưa trả lời; chỉ nhắn về một tin khác, **kể cả tin khác của cùng chủ trọ** (chủ trọ trả lời ở tin B không mở quyền đánh giá tin A); tin nhắn do chính người viết gửi không tính là chủ trọ đã trả lời. Sửa và xóa **không** kiểm lại điều kiện. FE không phải đoán: `canReview` của `GET /listings/:id/review` cho biết trước, và `POST` vẫn là nơi quyết định cuối.

Điều kiện này chỉ là bằng chứng đã liên hệ, không phải đã ở trọ (mục 9).

#### Danh sách công khai

`GET /listings/:id/reviews?page=1&pageSize=20` · công khai

Khách xem được. **Gửi kèm `Authorization: Bearer <accessToken>` nếu đã đăng nhập** để có `isMine`; khách, token sai hay hết hạn vẫn nhận 200 với `isMine: null`, **không bao giờ 401** (làm mới token trước khi gọi, mục 2 và 4.1). Chỉ nhận `page` (từ 1) và `pageSize` (từ 1 đến 50, mặc định 20); tham số khác là 400 `VALIDATION_FAILED`.

**200 OK**: `{ "items": [...], "total": 12, "page": 1, "pageSize": 20 }`, **mới viết trước** (cùng lúc thì theo `id` giảm dần). Mỗi phần tử có đúng **bảy trường, cùng hình dạng với danh sách đánh giá chủ trọ** (6.40): `id`, `stars`, `comment` (`null` nếu không viết; **chữ thô, FE phải escape**, giữ xuống dòng), `author { name }` (`name` có thể `null`: hiện "Người dùng"; không email, số điện thoại hay id người viết), `isMine` (`null` với khách; `true` ở đánh giá của chính người xem), `createdAt`, `updatedAt` (chỉ đổi khi chính người viết sửa nội dung).

Danh sách **chỉ có đánh giá đang hiện của người viết đang hoạt động**: đánh giá bị admin ẩn, hay của người viết đang bị khóa hoặc đã xóa, **không có** ở đây và không tính vào hai con số của chi tiết tin. `total` luôn bằng `reviewCount` của chi tiết tin.

**Lỗi**: 404 `LISTING_NOT_FOUND` (tin không hiện công khai, mục trên) · 400 `INVALID_ID` (`:id` không phải UUID, ví dụ `slug-mã`) · 400 `VALIDATION_FAILED` (tham số lạ, `page` hay `pageSize` ngoài biên) · 429 `RATE_LIMITED` (quá 300 lần mỗi phút theo IP, bộ đếm riêng của API này).

#### Đánh giá của tôi và `canReview`

`GET /listings/:id/review` · cần quyền `review:read`

**200 OK**: `{ "review": <đánh giá của tôi hoặc null>, "canReview": true }`. Khi chưa viết: `{ "review": null, "canReview": true }`. Đánh giá của tôi có đúng bảy trường **giống 6.40** (`id`, `stars`, `comment`, `status`, `hiddenReason`, `createdAt`, `updatedAt`); hình dạng này cũng là kết quả của `POST` và `PATCH`. `status` là `visible` hoặc `hidden_by_admin`; `hiddenReason` là lý do admin ẩn gần nhất khi đang bị ẩn, còn lại `null`.

`canReview` là `true` đúng khi **chưa có đánh giá**, người gọi giữ `review:create` trong token, **không phải chủ trọ của tin** và **đã đủ điều kiện** (chủ trọ đã trả lời về chính tin này). `false` khi đã có đánh giá (kể cả đang bị ẩn). Quyền lấy từ token nên `canReview` có thể trễ một lần refresh sau khi admin đổi quyền.

**Lỗi**: 401 · 403 `PERMISSION_DENIED` (chủ trọ mặc định, hoặc admin) · 404 `LISTING_NOT_FOUND` · 400 `INVALID_ID` · 429 (quá 300 lần mỗi phút theo IP, bộ đếm riêng).

#### Viết đánh giá

`POST /listings/:id/review` · body `{ "stars": 5, "comment": "Phòng đúng như ảnh" }`

Luật giá trị **giống hệt 6.40**: `stars` bắt buộc, số nguyên từ 1 đến 5 (chuỗi `"5"` và `4.5` bị từ chối); `comment` tùy chọn, vắng hoặc `null` là không có nhận xét, đã là chuỗi thì bỏ khoảng trắng hai đầu, dài 1 đến 1000 ký tự Unicode sau khi bỏ, không chứa ký tự NUL (chuỗi rỗng hay toàn khoảng trắng bị từ chối). Không gửi `authorId`, `listingId`, `status` hay trường lạ nào: bị 400. Route này đọc lại tài khoản từ database mỗi lần gọi.

**201 Created**: đánh giá của tôi (bảy trường, `status` là `visible`, `hiddenReason` là `null`). FE gán thẳng vào trang; hai con số của chi tiết tin đã đổi (gọi lại `GET /listings/:slugCode` nếu cần số mới).

| Lỗi | Khi nào |
|---|---|
| 401, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không có `review:create` (chủ trọ mặc định); là admin |
| 403 `ACCOUNT_LOCKED` | Tài khoản của chính người gọi vừa bị khóa |
| 429 `RATE_LIMITED` | Quá 20 lần mỗi giờ theo người dùng (ba API ghi đếm riêng) |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID; `stars` hay `comment` sai luật (`errors[].field` là `stars` hoặc `comment`); trường lạ |
| 404 `LISTING_NOT_FOUND` | Tin không hiện công khai |
| 409 `CANNOT_REVIEW_SELF` | Người gọi là **chủ trọ của tin** (chỉ gặp khi admin cấp `review:create` cho chủ trọ). Kiểm sau khi tin hợp lệ, trước điều kiện chat |
| 403 `LISTING_REVIEW_NOT_ELIGIBLE` | Chủ trọ chưa trả lời người gọi về chính tin này (điều kiện ở trên) |
| 409 `LISTING_REVIEW_ALREADY_EXISTS` | Người gọi đã có đánh giá về tin này (kể cả đang bị ẩn). Muốn đổi thì `PATCH`, hoặc `DELETE` rồi viết lại. Bấm đúp hay hai tab cùng lúc: đúng một lần thành công, các lần còn lại 409 |

Không trường hợp lỗi nào ghi dòng. Thứ tự kiểm lỗi: đăng nhập, quyền, đọc lại tài khoản, giới hạn tần suất, rồi `INVALID_ID` và `VALIDATION_FAILED`, rồi (admin: 403), tin hiện công khai (404), tự đánh giá (409), đủ điều kiện (403), trùng (409).

**Báo chủ trọ của tin** (từ 2026-12-01, mục 6.46): đánh giá phòng mới ghi thành công thì chủ trọ của tin nhận một thông báo `new_listing_review` (id và tiêu đề tin chụp lúc này, tên người viết, số sao, không nhận xét, không id người viết), ghi trong cùng giao dịch với đánh giá. Quy tắc không thừa tính theo cặp (người viết, tin): sửa hay xóa rồi viết lại cùng phòng không sinh thêm, còn **cùng một người đánh giá hai phòng** của một chủ trọ ra **hai** thông báo. Đánh giá phòng không sinh `new_review` (hai loại tách bạch). Lỗi không sinh thông báo. Chủ trọ đã tắt loại này thì không có thông báo nhưng đánh giá vẫn 201. Phản hồi, mã trạng thái và lỗi không đổi.

#### Sửa đánh giá

`PATCH /listings/:id/review` · body `{ "stars": 3 }` hoặc `{ "comment": "Đã sửa" }` hoặc cả hai

Cùng luật như 6.40: phải có **ít nhất một** trong hai trường (body rỗng là 400); trường vắng thì giữ nguyên; **`comment: null` xóa nhận xét**; `stars: null` không hợp lệ. **200 OK**: đánh giá mới (bảy trường), `updatedAt` đổi, `createdAt` không đổi; gửi lại đúng giá trị cũ vẫn đổi `updatedAt`. Không kiểm lại điều kiện chat.

| Lỗi | Khi nào |
|---|---|
| 401, 403, 429, 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | Như `POST` (body rỗng cũng là 400) |
| 404 `LISTING_NOT_FOUND` | Tin không hiện công khai |
| 404 `LISTING_REVIEW_NOT_FOUND` | Người gọi chưa có đánh giá về tin này |
| 409 `LISTING_REVIEW_HIDDEN` | Đánh giá đang bị admin ẩn: **chỉ xóa được, không sửa được**. Muốn sửa lỗi thì xóa rồi viết lại |

Không trường hợp lỗi nào đổi dòng.

#### Xóa đánh giá

`DELETE /listings/:id/review` · không body

**204 No Content**, không body. Xóa **hẳn** đánh giá của chính người gọi, **kể cả đang bị ẩn**. Hai con số của chi tiết tin đổi ngay; người viết viết lại được nếu còn đủ điều kiện (chat không mất đi). Lỗi: 404 `LISTING_REVIEW_NOT_FOUND` (chưa có đánh giá), 404 `LISTING_NOT_FOUND` (tin không hiện công khai: **người viết cũng chưa xóa được** cho tới khi tin hiện lại), 400 `INVALID_ID`, 401, 403 (kể cả `ACCOUNT_LOCKED`), 429.

#### Hai con số trên chi tiết tin

`GET /listings/:slugCode` (6.20) có thêm hai trường: `reviewCount` (số nguyên từ 0) và `ratingAverage` (số sao trung bình **làm tròn một chữ số thập phân**, làm tròn nửa lên, `null` khi `reviewCount` là 0; FE tự định dạng một chữ số thập phân vì JSON không phân biệt `4` và `4.0`). Cả hai chỉ tính đánh giá đang hiện của người viết đang hoạt động, đúng tập mà danh sách công khai trả, nên `reviewCount` luôn bằng `total` của `GET /listings/:id/reviews`. Khách và người đăng nhập nhận cùng giá trị. Tính lúc đọc, không lưu sẵn: ẩn, xóa hay khóa người viết đổi số ngay.

**Chỉ chi tiết công khai có hai trường này.** Bốn danh sách thẻ tin (`GET /listings`, `GET /me/favorites`, `GET /landlords/:id/listings`, `GET /me/listings`) và chi tiết riêng của chủ trọ (`GET /me/listings/:id`) **không có**: FE chưa hiện được sao trên thẻ tin. Hồ sơ chủ trọ (6.31) vẫn có `reviewCount` và `ratingAverage` của **chủ trọ**, tính chỉ từ đánh giá chủ trọ (6.40); điểm phòng không bao giờ cộng vào đó.

Một đánh giá duy nhất làm điểm trung bình thành chính nó, nên **luôn hiện kèm `reviewCount`** ("4,3 (12 đánh giá)"). `reviewCount` là 0 thì ghi "Chưa có đánh giá", đừng hiện 0 sao. Muốn SEO có sao: dựng JSON-LD `aggregateRating` từ `ratingAverage` và `reviewCount` (chỉ khi `reviewCount` lớn hơn 0).

#### Kiểm duyệt của admin

`GET /moderation/listing-reviews?page=&pageSize=&status=&listingId=&authorId=` · cần quyền `review:moderate`

**200 OK**: `{ items, total, page, pageSize }` gồm **mọi** đánh giá phòng, mọi trạng thái, của mọi người viết (kể cả người đang bị khóa), **kể cả của tin đang ẩn hay đã xóa** (admin không bị luật "tin phải hiện công khai"), mới viết trước. Lọc tùy chọn: `status` (`visible` hoặc `hidden_by_admin`), `listingId`, `authorId` (UUID). Giá trị sai hoặc tham số lạ là 400 `VALIDATION_FAILED`; riêng `landlordId` là bộ lọc của đánh giá chủ trọ (6.40) nên ở đây cũng là tham số lạ. Mỗi phần tử đúng chín trường, có id và tên người viết cùng `{ id, code, title }` của tin, **không có email hay số điện thoại**:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e11",
  "status": "hidden_by_admin",
  "stars": 1,
  "comment": "…",
  "hiddenReason": "Nội dung xúc phạm cá nhân.",
  "author": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "name": "Bạn Lan" },
  "listing": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09", "code": "k7m2xq9a", "title": "Phòng 20m² gần ĐH Bách Khoa" },
  "createdAt": "2026-11-09T03:10:00.000Z",
  "updatedAt": "2026-11-09T03:10:00.000Z"
}
```

`POST /moderation/listing-reviews/:id/hide` và `POST /moderation/listing-reviews/:id/unhide` · body `{ "reason": "Nội dung xúc phạm cá nhân." }`

**`:id` ở đây là id của ĐÁNH GIÁ** (trường `id` của danh sách admin), khác `:id` là UUID của **tin** ở bốn API của người viết. `reason` **bắt buộc**, 1 đến 500 ký tự sau khi bỏ khoảng trắng hai đầu (cùng luật lý do với kiểm duyệt tin và đánh giá chủ trọ). `hide` chuyển `visible` thành `hidden_by_admin`, `unhide` chuyển ngược lại **thẳng về `visible`** (người viết không có bước tự hiện lại). **200 OK**: phần tử admin ở trên với trạng thái mới; `updatedAt` không đổi (đó là lần cuối người viết sửa nội dung). Mỗi lệnh ghi đúng một dòng nhật ký kiểm duyệt (loại đích `listing_review`) kèm lý do trong cùng giao dịch. Đánh giá bị ẩn rời danh sách công khai và hai con số của chi tiết tin **ngay**; gỡ ẩn thì trở lại. Hai API ghi đọc lại tài khoản admin từ database mỗi lần gọi (403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập). Ẩn và gỡ ẩn không kiểm tin có đang hiện công khai hay không, nên admin gỡ ẩn được cả khi tin đang ẩn.

| Lỗi | Khi nào |
|---|---|
| 401, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không phải admin |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID; thiếu hoặc sai `reason`; trường lạ |
| 404 `LISTING_REVIEW_NOT_FOUND` | Không có đánh giá (kể cả người viết vừa xóa nó, hoặc `:id` là id của một đánh giá chủ trọ) |
| 409 `LISTING_REVIEW_STATE_INVALID` | Ẩn đánh giá đã ẩn, hoặc gỡ ẩn đánh giá đang hiện |

Ba API kiểm duyệt **không có giới hạn tần suất thêm**. Admin ẩn đua với người viết: nếu người viết sửa đúng lúc, sửa bị chặn khi đánh giá đã ẩn (409 `LISTING_REVIEW_HIDDEN`) và không mất cập nhật nào; nếu người viết xóa đúng lúc thì xóa thắng và lệnh ẩn nhận 404. Đánh giá phòng và đánh giá chủ trọ có **hai danh sách kiểm duyệt riêng** (`/moderation/listing-reviews` và `/moderation/reviews`), id của loại này không dùng được ở route của loại kia (404).

#### Dựng khối đánh giá phòng: các điều dễ sai

1. **`:id` là `id` của chi tiết, không phải `slug` hay `code`.** Giữ `id` từ lần gọi `GET /listings/:slugCode` để gọi các API đánh giá. Gọi bằng `slug-mã` là 400 `INVALID_ID`.
2. **Chỉ hiện khối viết, sửa, xóa khi `user.accountType === 'tenant'` và `permissions` có `review:read`**, giống 6.40: admin giữ mọi quyền nhưng bốn API của người viết trả 403; chủ trọ (kể cả chủ của tin) không giữ khóa. Admin, chủ trọ và khách chỉ thấy danh sách công khai.
3. **Danh sách chờ phiên khôi phục xong, và khóa truy vấn gồm cả id người dùng lẫn id tin.** `GET /listings/:id/reviews` đọc đăng nhập tùy chọn: gọi lúc phiên còn `loading` thì nhận `isMine: null` ở mọi dòng, và nếu bản đó được cache thì ở lại. Gọi khi trạng thái là `guest` hoặc `user`, gửi `Bearer` nếu là `user` (làm mới token trước nếu sắp hết hạn, mục 4.1), để id người dùng (khách thì `guest`) trong khóa truy vấn.
4. **Tin 404 thì cả khối đánh giá biến mất.** Nếu chi tiết tin trả 404 thì năm API đánh giá cũng 404; đừng hiện lỗi riêng cho khối đánh giá. Gặp 404 `LISTING_NOT_FOUND` ở một API đánh giá khi chi tiết vừa mở được nghĩa là tin vừa bị ẩn: tải lại chi tiết.
5. **Đánh giá của mình có hai nguồn: ghim ở một nơi duy nhất**, như 6.40: thẻ ghim (từ `GET /listings/:id/review`) có nút sửa và xóa, danh sách bỏ các phần tử `isMine === true`; `total` và `reviewCount` vẫn tính cả đánh giá của mình. Đánh giá bị admin ẩn không có trong danh sách, chỉ người viết thấy nó ở thẻ ghim (`status` `hidden_by_admin` kèm `hiddenReason`, chỉ còn nút xóa); đừng suy "mình chưa đánh giá" từ việc không thấy `isMine: true`, luôn dựa vào `review` và `canReview`.
6. **Trang tin và trang hồ sơ chủ trọ có hai khối đánh giá khác nhau.** Khối trên chi tiết tin là điểm của **phòng** (6.41); khối trên hồ sơ chủ trọ là điểm của **chủ trọ** (6.40). Hai điểm có thể khác nhau, hai danh sách khác nhau, hai điều kiện viết khác nhau (cùng tin hay bất kỳ tin nào của chủ trọ). Đừng dùng chung khóa truy vấn.

### 6.42 Thống kê cho chủ trọ

`GET /me/statistics` · quyền `statistic:read` (chủ trọ có sẵn quyền này, người tìm trọ không có) và phải là tài khoản `landlord`

Một lần gọi cho cả màn hình thống kê của chủ trọ: tin của mình đang ở trạng thái nào, được xem bao nhiêu, tin nào xem nhiều nhất, được lưu và theo dõi bao nhiêu, điểm đánh giá, chat ra sao, đã chi bao nhiêu, và chuỗi theo ngày để vẽ biểu đồ. **BE tính sẵn mọi con số, mọi phần trăm đổi và chuỗi đã điền đủ ngày; FE chỉ hiển thị, không tự tính.** Luôn trả số liệu của chính người gọi (lấy theo access token), không có tham số nào mang id chủ trọ. API chỉ đọc. Phản hồi có `Cache-Control: private, no-store`.

> **Phản hồi có đúng chín khối** (đủ từ mốc 2, 2026-11-18): `period`, `listings`, `membership`, `views`, `interest`, `ratings`, `chat`, `spending`, `series`. Ở mốc 1 (2026-11-16) mới có năm khối đầu và `series` chỉ có cột `views`; nay bốn khối còn lại và ba cột `newFavorites`, `newFollowers`, `newConversations` đã có.

| Query | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `from` | `YYYY-MM-DD` | `to` lùi 29 ngày | Ngày đầu của khoảng, là ngày có thật trên lịch, năm từ 2000 đến 2100 |
| `to` | `YYYY-MM-DD` | hôm nay giờ Việt Nam | Ngày cuối của khoảng, cùng luật với `from` |

**Chỉ có hai tham số này.** Không gửi gì là 30 ngày kết thúc hôm nay. Khoảng tính cả hai đầu và dài từ 1 đến 366 ngày. Mỗi "ngày" là ngày lịch **giờ Việt Nam** (UTC+7). Ngày hôm nay được tính cả ngày dù mới qua một phần. Gửi tham số khác (ví dụ `groupBy`, `sort`, `landlordId`) là 400 `VALIDATION_FAILED`.

**200 OK** (ví dụ khoảng mặc định, `series` rút gọn còn hai phần tử):

```json
{
  "period": {
    "from": "2026-10-18", "to": "2026-11-16", "days": 30,
    "previousFrom": "2026-09-18", "previousTo": "2026-10-17",
    "timeZone": "Asia/Ho_Chi_Minh"
  },
  "listings": { "total": 5, "public": 2, "hiddenByQuota": 1, "hiddenByOwner": 1, "hiddenByAdmin": 1 },
  "membership": {
    "state": "trial", "trialEndsAt": "2026-12-01T03:00:00.000Z", "trialDaysLeft": 15,
    "subscription": null, "listingLimit": 2, "visibleCount": 3, "remaining": 0, "overLimitCount": 1
  },
  "views": {
    "inRange": { "value": 128, "previous": 96, "changePercent": 33.3 },
    "allTime": 1450,
    "top": [
      {
        "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d11", "code": "k7m2xq9p",
        "title": "Phòng trọ gần ĐH Bách Khoa", "status": "visible", "isPublic": true,
        "viewsInRange": 70, "viewsAllTime": 640
      }
    ]
  },
  "interest": {
    "newFavorites": { "value": 9, "previous": 6, "changePercent": 50 },
    "newFollowers": { "value": 4, "previous": 4, "changePercent": 0 },
    "totalFavorites": 31,
    "totalFollowers": 17
  },
  "ratings": {
    "landlord": { "average": 4.6, "count": 12, "newInRange": { "value": 3, "previous": 0, "changePercent": null } },
    "rooms": { "average": 4.2, "count": 20, "newInRange": { "value": 5, "previous": 4, "changePercent": 25 } }
  },
  "chat": {
    "conversationsOpened": { "value": 8, "previous": 5, "changePercent": 60 },
    "repliedConversations": { "value": 6, "previous": 4, "changePercent": 50 },
    "replyRate": { "value": 75, "previous": 80, "changePoints": -5 },
    "totalConversations": 41,
    "unreadConversations": 2,
    "unreadMessages": 5
  },
  "spending": {
    "spent": { "value": 199000, "previous": 0, "changePercent": null },
    "paidOrders": { "value": 1, "previous": 0, "changePercent": null },
    "spentAllTime": 398000
  },
  "series": [
    { "date": "2026-10-18", "views": 3, "newFavorites": 0, "newFollowers": 1, "newConversations": 0 },
    { "date": "2026-10-19", "views": 0, "newFavorites": 0, "newFollowers": 0, "newConversations": 0 }
  ]
}
```

| Trường | Ý nghĩa |
|---|---|
| `period` | Khoảng đã chốt, **không bao giờ `null`** (kể cả khi lấy mặc định). `days` là số ngày kể cả hai đầu. Kỳ trước là `days` ngày liền sát trước `from`: cùng độ dài, không chồng, không hở. `timeZone` luôn là `Asia/Ho_Chi_Minh` |
| `listings` | Tin **chưa xóa mềm** của mọi nhà trọ của chủ trọ, chia thành bốn phần cộng lại bằng `total`: `public` (đang hiện công khai), `hiddenByQuota` (đang `visible` nhưng bị ẩn bớt vì vượt hạn mức hoặc hết dùng thử và hết gói), `hiddenByOwner` (chủ trọ tự ẩn), `hiddenByAdmin` (admin ẩn). Tin đã xóa mềm không tính vào đâu |
| `membership` | Đúng hình dạng và nghĩa của thân `GET /me/membership` (6.25) tại cùng thời điểm. `visibleCount` bằng `listings.public + listings.hiddenByQuota`, `overLimitCount` bằng `listings.hiddenByQuota` |
| `views.inRange` | Một **Metric** (xem dưới): tổng lượt xem của **mọi** tin của chủ trọ (kể cả tin đang ẩn và đã xóa mềm) trong khoảng, kèm số của kỳ trước |
| `views.allTime` | Tổng lượt xem từ trước đến nay của mọi tin, kể cả ẩn và xóa mềm. Bằng `totalViewCount` của hồ sơ chủ trọ (6.31). **Số này không có kỳ trước** |
| `views.top` | Tối đa 5 tin **chưa xóa mềm** có lượt xem trong khoảng lớn hơn 0, xếp lượt giảm dần (bằng nhau thì tin đăng muộn hơn trước). Không có tin nào có lượt thì là `[]`. `viewsInRange` là lượt trong khoảng, `viewsAllTime` là lượt từ trước đến nay. `status` là `visible`, `hidden_by_owner` hoặc `hidden_by_admin`. `isPublic` cùng nghĩa với `isPublic` của `GET /me/listings` (6.21) |
| `interest.newFavorites` | Một **Metric**: số lượt lưu mới trên **mọi** tin của chủ trọ (kể cả tin đang ẩn và đã xóa mềm) có thời điểm lưu trong khoảng, kèm kỳ trước |
| `interest.newFollowers` | Một **Metric**: số người theo dõi mới trong khoảng, kèm kỳ trước. Chỉ người theo dõi là tài khoản đang hoạt động (không bị khóa hay xóa), cùng luật với `followerCount` của hồ sơ |
| `interest.totalFavorites`, `interest.totalFollowers` | Số hiện tại, đếm cùng điều kiện nhưng không có khoảng ngày. `totalFollowers` bằng `followerCount` của hồ sơ chủ trọ (6.31). **Không có kỳ trước** |
| `ratings.landlord` | Điểm của **chính chủ trọ** (đánh giá ở hồ sơ, 6.40): `count` và `average` tính trên các đánh giá đang hiện của người viết còn hoạt động, bằng `reviewCount` và `ratingAverage` của hồ sơ. `average` là số sao trung bình **một chữ số thập phân**, `null` khi chưa có đánh giá nào. `newInRange` là một **Metric** các đánh giá mới trong khoảng |
| `ratings.rooms` | Điểm của **các phòng** (đánh giá ở chi tiết tin, 6.41), cùng ba trường. Gộp mọi đánh giá của mọi tin chưa xóa mềm của chủ trọ (kể cả tin đang ẩn), **mỗi đánh giá một phiếu** (không phải trung bình các trung bình của từng tin). **Không bao giờ cộng vào `ratings.landlord`**: hai điểm có thể khác nhau, đừng gộp |
| `chat.conversationsOpened` | Một **Metric**: số cuộc trò chuyện **mới mở** trong khoảng (theo ngày mở cuộc), tính các cuộc mà mình là chủ trọ của tin |
| `chat.repliedConversations` | Một **Metric**: trong các cuộc mở trong khoảng, số cuộc mà **chủ trọ đã gửi ít nhất một tin** (vào bất kỳ lúc nào cho đến lúc gọi) |
| `chat.replyRate` | Tỉ lệ trả lời `repliedConversations ÷ conversationsOpened × 100`, **một chữ số thập phân**, của từng kỳ. Dạng `{ value, previous, changePoints }`. Kỳ không mở cuộc nào thì tỉ lệ của kỳ đó là **`null`** (không phải 0%). `changePoints` là hiệu `value − previous` **tính theo điểm phần trăm** (75 so với 80 là `-5`), `null` khi một trong hai là `null` |
| `chat.totalConversations` | Số hiện tại: mọi cuộc trò chuyện mà mình là chủ trọ của tin. Không có kỳ trước |
| `chat.unreadConversations`, `chat.unreadMessages` | Số cuộc còn tin chưa đọc và tổng số tin chưa đọc (số hiện tại). Bằng hai số của `GET /me/conversations/unread-count` (6.39) khi chủ trọ không đóng vai người nhắn ở cuộc nào |
| `spending.spent` | Một **Metric**: tổng tiền (đồng, số nguyên) của các đơn **đã trả** có ngày trả trong khoảng, theo **giá đã chốt trên đơn**. Đơn chờ và đơn hủy không bao giờ tính; gói đã hết hạn vẫn tính phần tiền đã chi. **Là tiền của thanh toán thử** |
| `spending.paidOrders` | Một **Metric**: số đơn đã trả có ngày trả trong khoảng |
| `spending.spentAllTime` | Tổng tiền của mọi đơn đã trả từ trước đến nay. Không có kỳ trước. Có thể vượt 2,1 tỷ đồng, vẫn đúng |
| `series` | Đúng `days` phần tử, mỗi ngày từ `from` đến `to` một phần tử, **ngày tăng dần**, mỗi phần tử có bốn cột `views`, `newFavorites`, `newFollowers`, `newConversations`; ngày không có gì thì mọi số bằng 0. FE **không phải điền ô trống**. Tổng từng cột luôn bằng `value` của Metric tương ứng: `views` với `views.inRange`, `newFavorites` với `interest.newFavorites`, `newFollowers` với `interest.newFollowers`, `newConversations` với `chat.conversationsOpened` |

**Metric** là `{ "value": số kỳ này, "previous": số kỳ liền trước, "changePercent": số hoặc null }`. `changePercent` là `(value − previous) ÷ previous × 100`, làm tròn **một chữ số thập phân** (nửa làm tròn ra xa số 0): 5 so với 3 ra `66.7`, 3 so với 5 ra `-40`, hai số bằng nhau ra `0`. **`previous` bằng 0 thì `changePercent` là `null`** (dù `value` bằng 0 hay lớn hơn 0), không bao giờ `Infinity` hay `NaN`; FE hiện "mới" hoặc dấu gạch, đừng tự chia. Chỉ số **theo kỳ** mới có `previous`; số của trạng thái hiện tại (`listings`, `membership`, `views.allTime`, `interest.total*`, `ratings.*.count` và `average`, `chat.total*` và `unread*`, `spending.spentAllTime`) là số thường vì lịch sử trạng thái không được lưu.

**`chat.replyRate` không phải Metric**: nó là một tỉ lệ, nên đổi giữa hai kỳ được tính **theo điểm phần trăm** (`changePoints`, 75 so với 80 là `-5`), không phải phần trăm đổi. Hiện nó là "75% (giảm 5 điểm)", đừng hiện "giảm 6,3%". Kỳ không mở cuộc nào có `value` hoặc `previous` là `null`: hiện dấu gạch, không hiện 0%.

**Lỗi**:

| Mã | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | `from` hoặc `to` sai dạng, ngày không có thật (ví dụ `2026-02-30`) hoặc năm ngoài 2000 đến 2100 (lỗi ở đúng trường đó); `from` sau `to`, hoặc khoảng dài quá 366 ngày (lỗi ở trường `to`); có tham số lạ |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn |
| 403 `PERMISSION_DENIED` | Không có quyền `statistic:read` (người tìm trọ), hoặc **không phải tài khoản `landlord`** (xem bên dưới) |
| 429 `RATE_LIMITED` | Quá 300 lần mỗi phút theo IP cho API này (bộ đếm riêng). Đọc `Retry-After` |

Thứ tự kiểm lỗi: 401, rồi 403 theo quyền, rồi 400 theo tham số, rồi 403 theo loại tài khoản. Nên người tìm trọ gửi tham số sai vẫn nhận 403, còn admin gửi tham số sai nhận 400.

Cần nhớ:
- **Chỉ chủ trọ xem được.** Admin giữ mọi quyền nên qua được lớp quyền, nhưng API trả 403 `PERMISSION_DENIED` cho admin; người tìm trọ được admin cấp `statistic:read` cũng vẫn 403. FE chỉ hiện màn hình này khi `user.accountType === 'landlord'` và `permissions` có `statistic:read` hoặc `statistic:manage` (token chủ trọ cấp từ 2026-11-18 mang `statistic:read`; token cũ hơn mang `statistic:manage` vì lúc đó module chỉ có một hành động; cả hai đều xem được).
- **Chủ trọ đang đăng nhập từ trước khi có API này** có token chưa mang quyền mới nên nhận 403 cho đến lần refresh kế tiếp (token sống ngắn). Gặp 403 ở API này mà người dùng là chủ trọ thì refresh token rồi gọi lại một lần, đừng báo lỗi ngay.
- **Không đọc lại quyền từ cơ sở dữ liệu**: chủ trọ vừa bị khóa mà token còn hạn vẫn xem được số của chính mình đến khi token hết hạn, giống `GET /me/membership`.
- **Lượt xem theo ngày chỉ có từ 2026-11-16** (lúc backend bắt đầu ghi theo ngày). Với chủ trọ có tin từ trước, `views.inRange` nhỏ hơn nhiều so với `views.allTime` và các khoảng trước ngày đó cho 0 lượt; đó không phải lỗi. Nên ghi chú trên màn hình ("lượt xem theo ngày tính từ 16/11/2026").
- **Lượt của tin ẩn và tin đã xóa vẫn nằm trong `views.inRange` và `series`**, nhưng tin đã xóa không bao giờ có trong `top`. Nên tổng của `top` có thể nhỏ hơn `inRange.value`.
- **`hiddenByQuota` dùng chung cho hai nguyên nhân**: tin vượt hạn mức và chủ trọ hết dùng thử, hết gói (hạn mức 0, mọi tin `visible` thành `hiddenByQuota`). Đọc `membership.state` (`plan`, `trial`, `expired`) để nói đúng lý do.
- **Ngày hôm nay được tính khi mới qua một phần**, nên kỳ này nhìn có vẻ thấp hơn kỳ trước đã đủ ngày. Đó là bình thường vào giữa ngày.
- **Số công khai khớp số công khai** (đối chiếu được): `listings.public` bằng `publicListingCount` của hồ sơ (6.31) và bằng `total` của `GET /landlords/:id/listings` (6.36); `views.allTime` bằng `totalViewCount`; `interest.totalFollowers` bằng `followerCount`; `ratings.landlord.count` và `average` bằng `reviewCount` và `ratingAverage`; `chat.unreadConversations` và `unreadMessages` bằng hai số của `GET /me/conversations/unread-count` (khi không đóng vai người nhắn); `membership` giống `GET /me/membership`. Các route đó giữ nguyên hành vi.
- **Không có tên, email hay số điện thoại của bất kỳ người dùng nào** trong phản hồi (không có tên người lưu, người theo dõi, người đánh giá hay người nhắn); chỉ có số đếm và thông tin tin của chính chủ trọ (`id`, `code`, `title`, `status`).
- **Chủ trọ mới chưa có gì** nhận 200 với mọi số bằng 0, `changePercent` là `null`, `average` và `replyRate` là `null`, `top` là `[]`, `series` đủ ngày toàn 0.
- **Số "mới trong kỳ" của lưu và theo dõi có thể giảm về sau.** Hệ thống chỉ đếm các dòng đang tồn tại: người dùng bỏ lưu hay bỏ theo dõi thì dòng bị xóa, nên số lưu mới của một kỳ cũ gọi lại hôm sau có thể nhỏ hơn. Đánh giá bị admin ẩn cũng biến khỏi các kỳ cũ. Không phải lỗi.
- **Hai điểm đánh giá là hai thứ khác nhau.** `ratings.landlord` là điểm của chủ trọ (hồ sơ), `ratings.rooms` là điểm gộp của các phòng (tin). Hai khối có thể khác nhau; hiện tách bạch, đừng cộng hay lấy trung bình hai điểm.
- **Mọi con số chat chỉ tính vai chủ trọ.** Cuộc mà chính chủ trọ mở với tư cách người nhắn (nếu admin có cấp quyền mở chat cho chủ trọ) không có ở đây, nên `unreadConversations` ở đây có thể nhỏ hơn số của `GET /me/conversations/unread-count`, vốn tính cả hai vai.
- **`repliedConversations` tính theo ngày mở cuộc, không theo ngày trả lời.** Cuộc mở ở kỳ trước rồi hôm nay mới được trả lời vẫn nằm trong `previous`; gọi lại sau có thể thấy số trả lời của một kỳ cũ tăng lên. Do đó `replyRate` của kỳ gần nhất thường thấp hơn rồi tăng dần.
- **Tin ẩn và tin đã xóa vẫn được tính, trừ một chỗ**: lượt lưu và cuộc trò chuyện của mọi tin (kể cả đang ẩn và đã xóa mềm) đều tính; đánh giá phòng của tin **đang ẩn** vẫn tính, còn đánh giá phòng của tin **đã xóa mềm** thì không (giống danh sách đánh giá công khai).
- **Tiền ở `spending` là thanh toán thử**, chỉ gồm đơn đã trả, theo ngày trả. Hãy ghi rõ trên màn hình.
- **Chuỗi dài tới 366 phần tử** nếu hỏi khoảng dài nhất; biểu đồ nên tự gom nếu cần.
- Các nhóm số được tính từ khoảng mười truy vấn riêng, không trong một giao dịch: khi đang có ghi, hai nhóm có thể lệch nhau một dòng trong khoảnh khắc đó; trong một nhóm thì luôn khớp (số theo ngày và số tổng của một nguồn đến từ cùng một câu truy vấn).

### 6.43 Thống kê tổng quan cho admin

`GET /statistics/overview` · quyền `statistic:report` (**chỉ admin giữ**) và API đọc lại admin trong cơ sở dữ liệu mỗi lần gọi

Một lần gọi cho màn hình tổng quan của admin: nền tảng có bao nhiêu tài khoản, chủ trọ nào đang có gói hay đang dùng thử, tin đang ở trạng thái nào và đang hiện cho khách bao nhiêu, đăng ký mới và tin mới, mọi người dùng nền tảng nhiều hay ít (lượt xem, chat, đánh giá, theo dõi, lưu), những gì đang bị admin ẩn cần quay lại xử lý, và chuỗi theo ngày để vẽ biểu đồ. **BE tính sẵn mọi con số, mọi phần trăm đổi và chuỗi đã điền đủ ngày; FE chỉ hiển thị, không tự tính.** Đây là số của **cả nền tảng**, không có tham số nào lọc theo người. API chỉ đọc. Phản hồi có `Cache-Control: private, no-store`. Không giới hạn tần suất (như `GET /users`).

> **Từ mốc 2 (2026-11-18) phản hồi có đủ bảy khối**: `period`, `accounts`, `landlords`, `listings`, `engagement` (bảy Metric), `toHandle` và `series` (mười cột). Mốc 1 chưa có `toHandle`, sáu Metric tương tác sau `views` và sáu cột sau `views` của `series`; mốc 2 chỉ **thêm khóa**, không đổi khóa nào đang có, nên FE đọc theo tên khóa không vỡ.

| Query | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `from` | `YYYY-MM-DD` | `to` lùi 29 ngày | Ngày đầu của khoảng, là ngày có thật trên lịch, năm từ 2000 đến 2100 |
| `to` | `YYYY-MM-DD` | hôm nay giờ Việt Nam | Ngày cuối của khoảng, cùng luật với `from` |

**Chỉ có hai tham số này**, cùng luật với 6.42: không gửi gì là 30 ngày kết thúc hôm nay; khoảng tính cả hai đầu, dài từ 1 đến 366 ngày; mỗi "ngày" là ngày lịch **giờ Việt Nam** (UTC+7); ngày hôm nay được tính cả ngày dù mới qua một phần. Tham số lạ (ví dụ `groupBy`, `sort`) là 400 `VALIDATION_FAILED`.

**200 OK** (ví dụ khoảng mặc định; `createdByWard` và `series` rút gọn còn hai phần tử nên tổng ở hai chỗ này chưa khớp với số ngoài cùng):

```json
{
  "period": {
    "from": "2026-10-20", "to": "2026-11-18", "days": 30,
    "previousFrom": "2026-09-20", "previousTo": "2026-10-19",
    "timeZone": "Asia/Ho_Chi_Minh"
  },
  "accounts": {
    "total": 1213, "active": 1200, "locked": 13,
    "byType": {
      "admin": { "total": 2, "active": 2, "locked": 0 },
      "landlord": { "total": 210, "active": 205, "locked": 5 },
      "tenant": { "total": 1001, "active": 993, "locked": 8 }
    },
    "registered": {
      "total": { "value": 45, "previous": 38, "changePercent": 18.4 },
      "landlords": { "value": 7, "previous": 5, "changePercent": 40 },
      "tenants": { "value": 38, "previous": 33, "changePercent": 15.2 }
    }
  },
  "landlords": { "total": 210, "onPlan": 40, "onTrial": 120, "trialExpired": 50 },
  "listings": {
    "total": 800, "visible": 600, "hiddenByOwner": 150, "hiddenByAdmin": 50,
    "public": 520, "visibleButNotPublic": 80,
    "created": { "value": 21, "previous": 15, "changePercent": 40 },
    "createdByWard": [
      { "wardCode": "26734", "wardName": "Phường Bến Thành", "count": 12 },
      { "wardCode": "26737", "wardName": "Phường Võ Thị Sáu", "count": 9 }
    ]
  },
  "engagement": {
    "views": { "value": 1280, "previous": 1024, "changePercent": 25 },
    "conversations": { "value": 64, "previous": 80, "changePercent": -20 },
    "messages": { "value": 512, "previous": 400, "changePercent": 28 },
    "landlordReviews": { "value": 9, "previous": 0, "changePercent": null },
    "roomReviews": { "value": 14, "previous": 11, "changePercent": 27.3 },
    "follows": { "value": 33, "previous": 33, "changePercent": 0 },
    "favorites": { "value": 120, "previous": 90, "changePercent": 33.3 }
  },
  "toHandle": { "hiddenListings": 50, "hiddenLandlordReviews": 3, "hiddenRoomReviews": 7 },
  "series": [
    {
      "date": "2026-10-20", "newLandlords": 0, "newTenants": 2, "newListings": 1, "views": 40,
      "newConversations": 3, "newMessages": 17, "newLandlordReviews": 0, "newRoomReviews": 1, "newFollows": 1, "newFavorites": 4
    },
    {
      "date": "2026-10-21", "newLandlords": 1, "newTenants": 0, "newListings": 0, "views": 0,
      "newConversations": 0, "newMessages": 0, "newLandlordReviews": 0, "newRoomReviews": 0, "newFollows": 0, "newFavorites": 0
    }
  ]
}
```

| Trường | Ý nghĩa |
|---|---|
| `period` | Giống 6.42: khoảng đã chốt, **không bao giờ `null`**, kỳ trước là `days` ngày liền sát trước `from`, `timeZone` luôn là `Asia/Ho_Chi_Minh` |
| `accounts` | Tài khoản **chưa xóa mềm** tại lúc đọc: `total`, `active`, `locked` và `byType.admin`, `byType.landlord`, `byType.tenant`, mỗi loại là `{ total, active, locked }`. Ở mọi cấp `total = active + locked`; ba số ngoài cùng là tổng của ba loại. Mỗi số bằng `total` của `GET /users` (6.34) khi lọc `accountType` và `status` tương ứng. **Là số của lúc đọc, không có kỳ trước** |
| `accounts.registered` | Đăng ký mới trong khoảng: ba **Metric** `total`, `landlords`, `tenants`. Chỉ tính `landlord` và `tenant` (admin do seed tạo, không tự đăng ký nên **không bao giờ** được đếm). Đếm **mọi** dòng tạo trong khoảng, kể cả tài khoản sau đó bị khóa hay xóa mềm. `total` luôn bằng `landlords + tenants`, `previous` cũng vậy |
| `landlords` | Chủ trọ chưa xóa mềm, **kể cả đang bị khóa**, chia ba nhóm cộng lại bằng `total` (bằng `accounts.byType.landlord.total`): `onPlan` (có kỳ gói chứa thời điểm gọi; kỳ gói tính `startsAt`, không tính `endsAt`), `onTrial` (không có gói và `trialEndsAt` lớn hơn thời điểm gọi, so chặt), `trialExpired` (còn lại). **Gói thắng dùng thử**: chủ trọ vừa có gói vừa còn dùng thử là `onPlan`. Nhóm của từng chủ trọ khớp `state` của `GET /me/membership` (6.25): `plan`, `trial`, `expired`. Số của lúc đọc, không có kỳ trước |
| `listings.total`, `visible`, `hiddenByOwner`, `hiddenByAdmin` | Tin **chưa xóa mềm** theo `status`; `total` là tổng ba số kia. Tin đã xóa mềm không tính vào đâu. Số của lúc đọc, không có kỳ trước |
| `listings.public` | Số tin đang **hiện công khai** (luật hiển thị công khai ở 6.19: chủ trọ đang hoạt động, còn dùng thử hay còn gói, trong hạn mức, nhà trọ chưa xóa), bằng `total` của `GET /listings` không lọc ở cùng thời điểm |
| `listings.visibleButNotPublic` | `visible − public`, không bao giờ âm: tin `visible` mà người tìm trọ **không thấy** vì chủ trọ bị khóa, hết dùng thử và hết gói, hoặc vượt hạn mức. **Ba lý do này không tách ra**; muốn biết lý do của từng tin thì dùng màn hình của chủ trọ. Luôn có `visible = public + visibleButNotPublic` |
| `listings.created` | Một **Metric**: tin đăng mới trong khoảng, **mọi trạng thái, kể cả tin sau đó bị xóa mềm** |
| `listings.createdByWard` | **Chỉ kỳ này, không có kỳ trước**: danh sách `{ wardCode, wardName, count }` của mọi phường có `count` lớn hơn 0, xếp `count` giảm dần rồi `wardCode` tăng dần, **không cắt top** (tối đa số phường có tin mới, khoảng 168 ở dữ liệu seed). Phường của một tin lấy qua nhà trọ của tin; `wardName` là tên **hiện tại** của phường. Tổng `count` bằng `listings.created.value`. Không có tin mới thì là `[]` |
| `engagement.views` | Một **Metric**: tổng lượt xem của **mọi** tin của nền tảng (kể cả tin đang ẩn và đã xóa mềm) trong khoảng, từ bảng lượt xem theo ngày |
| `engagement.conversations`, `messages`, `landlordReviews`, `roomReviews`, `follows`, `favorites` | Sáu **Metric**: cuộc trò chuyện mới, tin nhắn, đánh giá chủ trọ, đánh giá phòng, lượt theo dõi và lượt lưu tin **tạo trong khoảng** (theo ngày giờ Việt Nam). Mỗi số đếm **mọi dòng đang tồn tại, không áp luật công khai**: đánh giá bị admin ẩn, lượt theo dõi hay lượt lưu của tài khoản bị khóa, tin nhắn và lượt lưu của tin đã xóa mềm đều vẫn tính. `landlordReviews` và `roomReviews` là hai thứ khác nhau (đánh giá một chủ trọ và đánh giá một phòng), đừng cộng vào nhau |
| `toHandle` | **Việc cần xử lý**, ba số của lúc đọc, **không có kỳ trước, không phụ thuộc khoảng ngày**: `hiddenListings` (tin chưa xóa mềm đang bị admin ẩn, luôn bằng `listings.hiddenByAdmin`), `hiddenLandlordReviews` và `hiddenRoomReviews` (đánh giá đang bị admin ẩn, bằng `total` của `GET /moderation/reviews` và `GET /moderation/listing-reviews` khi lọc `status=hidden_by_admin`, mục 6.40 và 6.41). Tin bị **chủ trọ** ẩn không nằm ở đây. Dùng làm chỗ bấm vào danh sách kiểm duyệt tương ứng |
| `series` | Đúng `days` phần tử, mỗi ngày từ `from` đến `to` một phần tử, **ngày tăng dần**; ngày không có gì thì mọi số bằng 0 (FE **không phải điền ô trống**). Mỗi phần tử có mười cột. Tổng từng cột bằng `value` của Metric tương ứng: `newLandlords` với `accounts.registered.landlords`, `newTenants` với `accounts.registered.tenants`, `newListings` với `listings.created`, `views` với `engagement.views`, `newConversations` với `engagement.conversations`, `newMessages` với `engagement.messages`, `newLandlordReviews` với `engagement.landlordReviews`, `newRoomReviews` với `engagement.roomReviews`, `newFollows` với `engagement.follows`, `newFavorites` với `engagement.favorites` |

**Metric** giống 6.42: `{ value, previous, changePercent }`, `changePercent` làm tròn một chữ số thập phân và là **`null` khi `previous` bằng 0** (không bao giờ `Infinity` hay `NaN`; FE hiện "mới" hoặc dấu gạch, đừng tự chia). **Chỉ số theo kỳ mới có `previous`.** Mọi số của trạng thái hiện tại (`accounts` trừ `registered`, `landlords`, các số trạng thái và `public` của `listings`, `createdByWard`, cả khối `toHandle`) là **số thường, không có kỳ trước**, vì lịch sử trạng thái không được lưu. Đừng vẽ mũi tên tăng giảm cho các số này.

**Lỗi**:

| Mã | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | Giống 6.42: `from` hoặc `to` sai dạng, ngày không có thật hoặc ngoài năm 2000 đến 2100 (lỗi ở đúng trường đó); `from` sau `to` hoặc khoảng dài quá 366 ngày (lỗi ở trường `to`); có tham số lạ |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn |
| 403 `PERMISSION_DENIED` | Người gọi không phải admin: người tìm trọ, **chủ trọ** (kể cả chủ trọ mang token cấp trước 2026-11-18, xem bên dưới) |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa. API này **đọc lại admin trong database mỗi lần gọi**, nên mất đường đọc ngay dù token còn hạn (như `GET /users`) |

Thứ tự kiểm lỗi: 401, rồi 403 theo quyền trong token, rồi đọc lại admin bằng database, rồi 400 theo tham số. Nên người tìm trọ hay chủ trọ gửi tham số sai vẫn nhận 403, còn admin gửi tham số sai nhận 400. Người bị từ chối không làm backend đọc bất kỳ bảng dữ liệu nào.

Cần nhớ:
- **Chỉ admin xem được.** FE chỉ hiện màn hình này cho `user.accountType === 'admin'`. Token admin mang `statistic:manage` (đã gồm `statistic:report`) nên **không cần đăng nhập lại**. Chủ trọ luôn nhận 403, kể cả khi mang token cũ có `statistic:manage` (token chủ trọ cấp trước 2026-11-18): backend đọc lại quyền từ cơ sở dữ liệu nên không có đường nào để chủ trọ thấy số của cả nền tảng.
- **`statistic:report` chỉ admin giữ**: cấp cho `landlord` hay `tenant` qua `PATCH /account-types/:key` là 400 `PERMISSION_ADMIN_ONLY`, và `statistic:manage` cũng vậy vì `manage` bao gồm `report`. `GET /permissions` liệt kê `statistic` với `adminActions: ["report"]`. **Chủ trọ vẫn giữ `statistic:read` của màn hình thống kê của họ (6.42), và token chủ trọ mới cấp nay mang `statistic:read` thay vì `statistic:manage`**; FE kiểm một trong hai khóa như 6.42 đã nói.
- **Hai màn hình đếm theo hai quy tắc khác nhau cho cùng một chữ**: màn hình chủ trọ (6.42) chỉ đếm cái đang hiện công khai, màn hình admin này đếm **mọi dòng đang tồn tại** (đăng ký mới và tin mới đếm cả dòng sau đó bị khóa hay xóa mềm, lượt xem đếm cả tin ẩn và đã xóa; sáu số tương tác cũng vậy). Ví dụ: số **đánh giá** và **lượt theo dõi** ở đây gồm cả đánh giá đang bị admin ẩn và lượt theo dõi của tài khoản bị khóa, còn `ratings` và `interest` của chủ trọ (6.42) bỏ chúng đi. Cộng số của mọi chủ trọ sẽ không bằng số của admin; đừng đối chiếu chúng với nhau.
- **Số tương tác của kỳ cũ có thể giảm về sau**: bỏ lưu hay bỏ theo dõi xóa dòng, nên `engagement.favorites` và `engagement.follows` của một khoảng đã qua không đứng yên. Lượt xem chỉ có lịch sử từ lúc bảng lượt xem theo ngày có chỗ ghi (mục dưới).
- **"Đăng ký mới" và "tin mới" có thể không khớp với độ tăng của tổng**, vì chúng đếm cả dòng sau đó bị xóa mềm còn `accounts.total` và `listings.total` thì không.
- **Số công khai khớp số công khai** (đối chiếu được): `accounts` với `GET /users`, `listings.public` với `total` của `GET /listings`, `landlords` với `state` của `GET /me/membership` từng chủ trọ, `toHandle.hiddenLandlordReviews` và `hiddenRoomReviews` với `total` của hai danh sách kiểm duyệt khi lọc `status=hidden_by_admin`.
- **`toHandle` không có kỳ trước và không đổi theo khoảng ngày**: chọn khoảng nào cũng ra cùng ba số. Nên đặt nó thành một dải "cần xử lý" riêng, không đặt cạnh các thẻ có mũi tên tăng giảm.
- **Ngày hôm nay được tính khi mới qua một phần**, nên kỳ này nhìn có vẻ thấp hơn kỳ trước đã đủ ngày.
- **Lượt xem theo ngày chỉ có từ 2026-11-16** (lúc backend bắt đầu ghi theo ngày); các khoảng trước ngày đó cho 0 lượt, đó không phải lỗi.
- **Chuỗi dài tới 366 phần tử** nếu hỏi khoảng dài nhất; biểu đồ nên tự gom nếu cần.
- **Không có tên, email, số điện thoại, id hay nội dung** của bất kỳ người hay tin nào trong phản hồi: chỉ có số đếm, ngày, mã phường và tên phường.
- **Khoảng không có dữ liệu hoặc nền tảng còn trống** nhận 200 với mọi số của kỳ bằng 0, `changePercent` là `null`, `createdByWard` là `[]`, `series` đủ ngày toàn 0.
- Các nhóm số được tính từ khoảng mười sáu truy vấn riêng chạy song song, không trong một giao dịch: khi đang có ghi, hai nhóm có thể lệch nhau một dòng trong khoảnh khắc đó; trong một nhóm thì luôn khớp (tổng cột của `series` luôn bằng `value`, `toHandle.hiddenListings` luôn bằng `listings.hiddenByAdmin`).

### 6.44 Báo cáo tin có nội dung không phù hợp

`POST /listings/:id/reports` · cần quyền `report:create`
`GET /me/reports` · cần quyền `report:read`
`GET /moderation/listing-reports` · cần quyền `report:moderate` (chỉ admin)
`GET /moderation/listing-reports/:id` · cần quyền `report:moderate`
`POST /moderation/listing-reports/:id/resolve` · cần quyền `report:moderate`
`POST /moderation/listing-reports/:id/dismiss` · cần quyền `report:moderate`

Người đã đăng nhập (người tìm trọ hoặc chủ trọ) báo một **tin đang hiện công khai** bằng một lý do chọn sẵn và ghi chú tùy chọn. Admin xem danh sách báo cáo, mở từng báo cáo cùng tin bị báo, rồi ghi nhận kết quả là **đã xử lý** (`resolve`) hay **bác bỏ** (`dismiss`) kèm lý do. **Báo cáo chỉ để ghi nhận: nó không tự ẩn tin và cũng không tự đóng khi tin bị ẩn.** Admin ẩn tin bằng route có sẵn `POST /moderation/listings/:id/hide` (mục 6.29), rồi đóng báo cáo bằng một lần gọi khác. Mọi con số tính lúc đọc, không có việc chạy nền, **không có thông báo** cho ai (admin phải mở màn hình mới biết). Không có dữ liệu mẫu trong `seed:demo`: khi demo, FE tạo báo cáo bằng chính API này.

**`:id` của `POST /listings/:id/reports` là UUID của tin**, lấy từ trường `id` của `GET /listings/:slugCode` (mục 6.20). Không phải `slug-mã` và không phải `code`: gửi `slug-mã` hay `code` nhận 400 `INVALID_ID`. **`:id` ở ba API của admin là id của BÁO CÁO** (trường `id` của danh sách admin), không phải id tin.

Quyền: mặc định `tenant` và `landlord` cùng giữ `report:create` và `report:read`; `report:moderate` **chỉ admin giữ** (cấp cho loại khác, hay cấp `report:manage`, là 400 `PERMISSION_ADMIN_ONLY`). Admin chỉnh được hai khóa mặc định của hai loại. **Admin giữ mọi quyền nhưng `POST /listings/:id/reports` và `GET /me/reports` trả 403 `PERMISSION_DENIED` cho admin** (admin ẩn tin thẳng được, không cần báo; admin đọc bằng `GET /moderation/listing-reports`). Token cấp trước ngày triển khai chưa có khóa `report:*`: người dùng và admin cần **refresh** (hoặc đăng nhập lại) mới dùng được các API này, trước đó nhận 403.

Cache: `POST` và `GET /me/reports` trả `Cache-Control: private, no-store` (nội dung riêng của từng người).

#### Gửi báo cáo

`POST /listings/:id/reports` · body `{ "reason": "scam", "note": "Chủ trọ đòi chuyển cọc trước khi cho xem phòng." }`

`reason` bắt buộc, đúng một trong năm mã sau. Nhãn tiếng Việt do FE đặt:

| `reason` | Nghĩa |
|---|---|
| `false_info` | Thông tin hoặc ảnh sai sự thật |
| `scam` | Nghi lừa đảo |
| `unavailable` | Phòng đã cho thuê mà tin vẫn hiện |
| `inappropriate` | Nội dung không phù hợp |
| `other` | Khác: **bắt buộc có `note`** |

`note` tùy chọn (trừ khi `reason` là `other`): vắng hoặc `null` là không có ghi chú; đã là chuỗi thì bỏ khoảng trắng hai đầu, dài 1 đến 500 ký tự Unicode sau khi bỏ (một emoji là một ký tự), không chứa ký tự NUL, xuống dòng ở giữa được giữ. Chuỗi rỗng hay toàn khoảng trắng bị từ chối. **Ghi chú là chữ thô, FE phải escape khi hiển thị.** Không gửi `reporterId`, `listingId`, `status` hay trường lạ nào: bị 400. Người báo luôn là người trong token và tin luôn là `:id`.

**201 Created**: báo cáo của mình, đúng **bảy trường**, `status` là `open`. `listing.slug` tính lúc đọc từ tiêu đề (bỏ dấu, ký tự đặc biệt như `²` bị bỏ), nên dùng đúng giá trị trả về, đừng tự dựng:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21",
  "reason": "scam",
  "note": "Chủ trọ đòi chuyển cọc trước khi cho xem phòng.",
  "status": "open",
  "listing": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09",
    "code": "k7m2xq9a",
    "slug": "phong-20m-gan-dh-bach-khoa",
    "title": "Phòng 20m² gần ĐH Bách Khoa"
  },
  "createdAt": "2026-11-30T03:10:00.000Z",
  "updatedAt": "2026-11-30T03:10:00.000Z"
}
```

Phản hồi của người báo **không có email, số điện thoại, tên hay id của người báo hay của admin, không có `resolution` và không có ghi chú của admin**. Chủ trọ của tin **không có API nào** để thấy báo cáo hay số báo cáo về tin của mình: người báo vô danh với chủ trọ.

| Lỗi | Khi nào |
|---|---|
| 401 `TOKEN_MISSING`, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không có `report:create`; **là admin** |
| 403 `ACCOUNT_LOCKED` | Tài khoản của chính người gọi vừa bị khóa dù token còn hạn (route đọc lại tài khoản từ database mỗi lần gọi) |
| 429 `RATE_LIMITED` | Quá **10 lần mỗi giờ theo người dùng**, kèm `Retry-After`. **Mọi lần gọi đều tính**, kể cả lần bị 400 hay 409 |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID (ví dụ `slug-mã`); `reason` lạ hay thiếu (`errors[].field` là `reason`); `note` sai luật hay thiếu khi `reason` là `other` (`field` là `note`); trường lạ. `INVALID_ID` đến trước `VALIDATION_FAILED` khi cả hai cùng sai |
| 404 `LISTING_NOT_FOUND` | Tin không hiện công khai vì bất kỳ lý do nào: không có, đã xóa, chủ trọ hay admin đã ẩn, chủ trọ bị khóa, hết dùng thử và hết gói, hoặc bị ẩn bớt vì vượt hạn mức. Cùng điều kiện với chi tiết công khai: một tin mở được ở `GET /listings/:slugCode` khi và chỉ khi `POST` không trả 404 |
| 409 `CANNOT_REPORT_OWN_LISTING` | Người gọi là **chủ trọ của tin** |
| 409 `LISTING_REPORT_ALREADY_OPEN` | Người gọi đã có một báo cáo `open` cho tin này. Bấm đúp hay hai tab cùng lúc: đúng một lần thành công, các lần còn lại 409 |

Không trường hợp lỗi nào ghi dòng. Thứ tự kiểm lỗi: đăng nhập, quyền, đọc lại tài khoản, giới hạn tần suất, rồi `INVALID_ID` và `VALIDATION_FAILED`, rồi (admin: 403), tin hiện công khai (404), tự báo (409), trùng (409). Admin gửi `:id` hay body sai nhận 400 chứ không phải 403.

**Mỗi người chỉ có tối đa một báo cáo `open` cho mỗi tin.** Khi admin đã đóng báo cáo (`resolved` hay `dismissed`) thì người đó báo lại được chính tin đó và ra một báo cáo mới. Báo cáo của người khác về cùng tin không ảnh hưởng. Người báo không rút lại hay sửa được báo cáo `open`.

**Báo admin** (từ 2026-12-01, mục 6.46): báo cáo mới ghi thành công thì **mỗi** admin chưa bị xóa tài khoản (kể cả admin đang bị khóa) nhận một thông báo `listing_reported` (id báo cáo, id và tiêu đề tin, id và tên chủ trọ, mã lý do), ghi trong cùng giao dịch với báo cáo. **Không có người báo và không có ghi chú của người báo** trong thông báo. Lỗi (403, 404, 409, 400) không sinh thông báo, kể cả báo trùng. Báo lại sau khi admin đã đóng báo cáo cũ là báo cáo mới nên sinh thông báo mới. Admin nào đã tắt loại này thì không nhận, admin khác vẫn nhận; người báo vẫn 201. Phản hồi, mã trạng thái và lỗi không đổi.

#### Báo cáo của tôi

`GET /me/reports?page=&pageSize=&status=&listingId=` · cần quyền `report:read` (mặc định người tìm trọ và chủ trọ đều giữ)

Người báo xem lại **báo cáo do chính mình gửi** và biết nó còn chờ hay đã được xử lý. **200 OK**: `{ items, total, page, pageSize }`, **mới nhất trước** (`createdAt` giảm dần, rồi `id` giảm dần). Mỗi phần tử có **đúng hình dạng của kết quả `POST`** (bảy trường: `id`, `reason`, `note`, `status`, `listing { id, code, slug, title }`, `createdAt`, `updatedAt`). Lọc tùy chọn: `status` (`open`, `resolved` hoặc `dismissed`) và `listingId` (UUID của tin, chính là `id` ở chi tiết công khai). Giá trị lọc sai, và **mọi tham số khác** (kể cả `reporterId` hay `reason`), là 400 `VALIDATION_FAILED`: người báo không đổi được bằng query.

- **Chỉ báo cáo của chính người gọi.** Người báo này không đọc được báo cáo của người báo khác. **Chủ trọ cũng chỉ thấy báo cáo do chính họ gửi** (họ có thể báo tin của chủ trọ khác): không có API nào cho họ thấy báo cáo hay số báo cáo về tin của họ, kể cả khi họ gọi `?listingId=` với tin của mình (ra `total` 0).
- **Biết "mình đã báo tin này chưa"**: gọi `GET /me/reports?listingId=<id của tin>&status=open`; `total` lớn hơn 0 là đã báo và đang chờ xử lý. Mở trang chi tiết tin thì gọi một lần khi người xem đã đăng nhập (không phải admin, không phải chủ tin).
- **Trạng thái sau khi admin đóng.** `status` đổi sang `resolved` (đã xử lý) hay `dismissed` (bác bỏ) và `updatedAt` là lúc admin đóng. Người báo **không thấy** ghi chú của admin, tên hay id của admin, `resolution` hay người báo nào khác: phản hồi không có các trường đó. FE chỉ hiện nhãn trạng thái; nếu cần nói lý do thì viết chung ("quản trị viên đã xem xét"). Người báo có thể báo lại chính tin đó sau khi báo cáo cũ đã đóng, ra thêm một dòng mới: danh sách hiện cả hai.
- **Tin đã ẩn hay đã xóa vẫn hiện.** Danh sách là hồ sơ của chính người báo, không áp luật "tin phải hiện công khai": báo cáo của tin đã bị ẩn hay xóa mềm vẫn có đủ `listing.id`, `code`, `slug`, `title`. Đừng dựng liên kết tới chi tiết công khai mà không xử lý 404 (tin đó có thể không mở được nữa). `listing.slug` tính lúc đọc từ tiêu đề, dùng đúng giá trị trả về.
- **Admin gọi API này nhận 403 `PERMISSION_DENIED`** dù có quyền (admin đọc bằng `GET /moderation/listing-reports`); admin gửi query sai vẫn nhận 400 chứ không phải 403.
- Khách 401. Token cấp trước ngày triển khai chưa có khóa `report:read`: người dùng cần refresh token mới gọi được, trước đó 403. API này đọc quyền từ token (không đọc lại tài khoản từ database như `POST`).
- Giới hạn tần suất: nhóm đọc công khai, **300 lần mỗi phút theo IP**, quá thì 429 `RATE_LIMITED` kèm `Retry-After`. API này đếm riêng, không dính các API khác cùng nhóm.

```json
{
  "items": [
    {
      "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21",
      "reason": "scam",
      "note": "Chủ trọ đòi chuyển cọc trước khi cho xem phòng.",
      "status": "resolved",
      "listing": {
        "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09",
        "code": "k7m2xq9a",
        "slug": "phong-20m-gan-dh-bach-khoa",
        "title": "Phòng 20m² gần ĐH Bách Khoa"
      },
      "createdAt": "2026-11-30T03:10:00.000Z",
      "updatedAt": "2026-11-30T04:05:00.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "pageSize": 20
}
```

| Lỗi | Khi nào |
|---|---|
| 401 `TOKEN_MISSING`, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không có `report:read` trong token; **là admin** |
| 400 `VALIDATION_FAILED` | `status` lạ (kể cả viết hoa hay rỗng), `listingId` không phải UUID (ví dụ `slug-mã`), `page` hay `pageSize` ngoài biên, tham số lạ (`errors[].field` là tên tham số) |
| 429 `RATE_LIMITED` | Quá 300 lần mỗi phút theo IP, kèm `Retry-After` |

API này **không ghi gì** và không đổi dòng nào.

#### Danh sách báo cáo của admin

`GET /moderation/listing-reports?page=&pageSize=&status=&reason=&listingId=&reporterId=` · cần quyền `report:moderate`

**200 OK**: `{ items, total, page, pageSize }`, **mới nhất trước**, mọi trạng thái, mọi người báo (kể cả người báo đang bị khóa), **kể cả báo cáo của tin đã ẩn hay đã xóa mềm** (admin không bị luật "tin phải hiện công khai"). Lọc tùy chọn: `status` (`open`, `resolved` hoặc `dismissed`), `reason` (một trong năm mã), `listingId` và `reporterId` (UUID). Giá trị sai hay tham số lạ là 400 `VALIDATION_FAILED`. Mỗi phần tử:

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21",
  "reason": "scam",
  "note": "Chủ trọ đòi chuyển cọc trước khi cho xem phòng.",
  "status": "resolved",
  "reporter": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "name": "Bạn Lan", "email": "lan@example.com" },
  "listing": {
    "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09",
    "code": "k7m2xq9a",
    "slug": "phong-20m-gan-dh-bach-khoa",
    "title": "Phòng 20m² gần ĐH Bách Khoa",
    "status": "hidden_by_admin",
    "isDeleted": false,
    "moderationReason": "Nghi lừa đảo, đã xác minh với người báo.",
    "updatedAt": "2026-11-30T04:00:00.000Z",
    "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d77", "name": "Chú Ba" }
  },
  "openReportCount": 0,
  "resolution": {
    "reason": "Đã ẩn tin và nhắc chủ trọ.",
    "resolvedBy": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d01", "name": "Quản trị viên" },
    "resolvedAt": "2026-11-30T04:05:00.000Z"
  },
  "createdAt": "2026-11-30T03:10:00.000Z",
  "updatedAt": "2026-11-30T04:05:00.000Z"
}
```

- `name` của người báo, chủ trọ và admin có thể là `null` (chuỗi rỗng cũng thành `null`): hiện email hoặc "Người dùng". **`reporter.email` chỉ có ở phản hồi của admin.** Không có mật khẩu, mã băm hay số điện thoại.
- `listing.status` là `visible`, `hidden_by_owner` hoặc `hidden_by_admin`; `listing.isDeleted` là `true` khi tin đã xóa mềm (tin vẫn hiện ở đây). `listing.moderationReason` là **lý do admin ẩn gần nhất** khi `listing.status` là `hidden_by_admin`, còn lại `null`.
- `openReportCount` là **số báo cáo `open` của chính tin đó, của mọi người báo**, tính cả dòng này nếu nó còn `open`. Người báo bị khóa vẫn được đếm. Dùng để biết tin nào đang bị nhiều người báo.
- `resolution` là `null` khi báo cáo còn `open`; sau khi đóng là `{ reason, resolvedBy { id, name }, resolvedAt }`, và `updatedAt` của báo cáo là lúc admin đóng.
- `listing.slug` tính từ tiêu đề lúc đọc. `listing.updatedAt` sau `createdAt` của báo cáo chỉ là **tín hiệu thô**: nó cũng đổi khi tin bị ẩn hay gỡ ẩn, nên không có nghĩa chắc chắn là chủ trọ đã sửa tin. Hệ thống không lưu bản chụp nội dung tin lúc bị báo: admin chỉ thấy bản hiện tại.

#### Chi tiết một báo cáo

`GET /moderation/listing-reports/:id` · cần quyền `report:moderate`

**200 OK**: đúng phần tử ở trên, thêm `listing.description` (mô tả đầy đủ của tin). Lỗi: 400 `INVALID_ID`, 404 `LISTING_REPORT_NOT_FOUND`, 403 `PERMISSION_DENIED` (không phải admin), 401.

#### Đóng báo cáo (đã xử lý hoặc bác bỏ)

`POST /moderation/listing-reports/:id/resolve` và `POST /moderation/listing-reports/:id/dismiss` · body `{ "reason": "Đã ẩn tin và nhắc chủ trọ." }`

`reason` là ghi chú của admin, **bắt buộc**, 1 đến 500 ký tự sau khi bỏ khoảng trắng hai đầu (cùng luật lý do với kiểm duyệt tin và đánh giá). Báo cáo `open` chuyển sang `resolved` (`resolve`) hay `dismissed` (`dismiss`); hai trạng thái này là **cuối** (không mở lại, không sửa). **200 OK**: phần tử như chi tiết (có `listing.description`) với `status` và `resolution` mới. Mỗi lần đóng ghi đúng một dòng nhật ký kiểm duyệt (loại đích `listing_report`) kèm lý do, cùng giao dịch. **Đóng báo cáo không đổi tin:** tin hiện hay ẩn y như trước. Hai API ghi đọc lại tài khoản admin từ database mỗi lần gọi (403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập).

| Lỗi | Khi nào |
|---|---|
| 401, 403 `PERMISSION_DENIED` | Chưa đăng nhập; không phải admin |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa dù token còn hạn |
| 400 `INVALID_ID`, 400 `VALIDATION_FAILED` | `:id` không phải UUID; `reason` thiếu, rỗng, toàn khoảng trắng, quá 500 ký tự; trường lạ |
| 404 `LISTING_REPORT_NOT_FOUND` | Không có báo cáo |
| 409 `LISTING_REPORT_STATE_INVALID` | Báo cáo đã được đóng (resolve hay dismiss rồi) |

Hai admin đóng cùng một báo cáo cùng lúc (một `resolve`, một `dismiss`, hay cùng loại): **đúng một bên nhận 200, bên kia 409**, chỉ có một dòng nhật ký và `status` cuối khớp với lời gọi thắng. FE gặp 409 thì tải lại dòng. Không trường hợp lỗi nào đổi dòng hay ghi nhật ký. Bốn API của admin **không có giới hạn tần suất thêm**.

#### Dựng màn hình báo cáo: các điều dễ sai

1. **Hai loại `:id`.** `POST /listings/:id/reports` nhận **id của tin** (`id` của chi tiết công khai, giữ lại từ lần gọi `GET /listings/:slugCode`). Ba API của admin nhận **id của báo cáo**.
2. **Chỉ hiện nút "Báo cáo tin" khi** đã đăng nhập, `permissions` có `report:create`, `user.accountType` không phải `admin` và người xem không phải chủ của tin (`409 CANNOT_REPORT_OWN_LISTING`). Khách bấm thì dẫn tới đăng nhập.
3. **Biết "mình đã báo tin này chưa"**: gọi `GET /me/reports?listingId=...&status=open` khi mở trang chi tiết tin (người xem đã đăng nhập, không phải admin, không phải chủ tin). `total` lớn hơn 0 thì đổi nút thành "Đã báo cáo, đang chờ xử lý". `409 LISTING_REPORT_ALREADY_OPEN` ở `POST` vẫn là tín hiệu cùng nghĩa nếu người dùng bấm trước khi kịp tải.
4. **Bấm đúp**: khóa nút trong lúc gửi. Dù vậy, hệ thống bảo đảm đúng một báo cáo `open` cho mỗi cặp (người, tin).
5. **Escape `note` và ghi chú của admin**: đều là chữ thô, backend không lọc HTML hay liên kết.
6. **Màn hình admin đặt nút "Ẩn tin" cạnh nút "Đóng báo cáo"** nhưng là **hai lần gọi riêng**: `POST /moderation/listings/:id/hide` (mục 6.29, `:id` là `listing.id`) rồi `resolve`. Ẩn tin không tự đóng báo cáo, đóng báo cáo không tự ẩn tin: admin có thể quên một trong hai, nên hiển thị `listing.status` ngay trên dòng báo cáo. Một tin có N báo cáo thì đóng N lần: dùng `openReportCount` và bộ lọc `listingId` để đỡ.
7. **Tin đã ẩn không còn ảnh ở `/media/public`** (cùng luật hiển thị công khai), nên sau khi admin ẩn tin, màn hình báo cáo không xem lại được ảnh của tin đó; chỉ còn tiêu đề và mô tả.
8. **Token cũ**: sau khi triển khai, người dùng và admin phải refresh token mới có khóa `report:*`, trước đó nhận 403.

### 6.45 Xuất Excel doanh thu (admin)

`GET /orders/revenue/export?type=...` · quyền `order:report`

Tải về một file Excel (`.xlsx`) doanh thu theo gói của **một kỳ do bạn chọn**: một khoảng ngày, một tháng, một quý, một khoảng tháng, một năm hoặc một khoảng năm. Số trong file lấy từ **đúng câu truy vấn của màn hình doanh thu** (mục 6.38), nên khớp màn hình. Cùng quyền, cùng cách đọc lại admin mỗi lần gọi và cùng các lỗi xác thực với 6.37 và 6.38. API chỉ đọc.

> **Tiền trong file là tiền của thanh toán thử** (6.27). File tự ghi điều đó ở ô `A2` để file đi xa khỏi ứng dụng vẫn không bị hiểu nhầm. Khi có thanh toán thật, dòng đó sẽ bỏ.

> **ĐỔI KHÁC VỚI TRƯỚC (2026-12-01): `days` đã bỏ.** Trước đây gọi `?days=7|30|90|365` (mặc định 30). Nay **bắt buộc có `type`**: `days=30` là 400 ở trường `days`, và gọi không tham số nào là 400 ở trường `type` (không còn mặc định). FE đang gọi cách cũ sẽ lỗi cho tới khi cập nhật.

Query: `type` bắt buộc, kèm đúng các tham số của loại đó. Mọi tham số là **chuỗi** đúng mẫu từng ký tự, không ép sang số.

| `type` | Tham số bắt buộc | Mẫu | Kỳ của file |
|---|---|---|---|
| `dayRange` | `from`, `to` | `YYYY-MM-DD` | từ ngày `from` đến ngày `to` |
| `month` | `month` | `YYYY-MM` | cả tháng đó, ví dụ `2026-11` là 01/11 đến 30/11 |
| `quarter` | `year`, `quarter` | `YYYY`, `1` đến `4` | cả quý đó (quý dương lịch: quý 1 là tháng 1 đến 3), ví dụ `year=2026&quarter=4` là 01/10 đến 31/12 |
| `monthRange` | `fromMonth`, `toMonth` | `YYYY-MM` | từ ngày 1 của `fromMonth` đến ngày cuối của `toMonth` (cả tháng cuối) |
| `year` | `year` | `YYYY` | cả năm đó, 01/01 đến 31/12 |
| `yearRange` | `fromYear`, `toYear` | `YYYY` | từ 01/01 của `fromYear` đến 31/12 của `toYear` (cả năm cuối) |

Ví dụ: `GET /orders/revenue/export?type=quarter&year=2026&quarter=4`, `?type=monthRange&fromMonth=2026-10&toMonth=2027-02`, `?type=dayRange&from=2026-11-24&to=2026-11-30`.

Luật chung:
- **Mỗi loại chỉ nhận đúng tham số của nó.** Gửi tham số của loại khác (ví dụ `type=month&year=2026`) là 400 ở chính tham số đó, không bị bỏ qua. Tham số lạ (`groupBy`, `status`, `days`) cũng là 400.
- Năm từ 2000 đến 2100, tháng `01` đến `12`, ngày phải có thật trên lịch. `2026-1`, `026`, `Q4`, `04`, ` 2026` (có dấu cách), `1e3` và gửi một tham số hai lần đều là 400.
- **Hai đầu bằng nhau là hợp lệ** (một ngày, một tháng, một năm). Kỳ ngược (`from` sau `to`, `fromMonth` sau `toMonth`, `fromYear` sau `toYear`) là 400 ở trường kết thúc (`to`, `toMonth`, `toYear`).
- Thiếu hay sai `type` thì chỉ báo ở `type`.
- **Kỳ đang diễn ra và kỳ ở tương lai đều được phép** (không bị cắt ở hôm nay, không giới hạn độ dài ngoài khoảng năm 2000 đến 2100). Kỳ ở tương lai ra một file hợp lệ toàn `0`.

FE nên dùng các ô chọn (loại kỳ, rồi ô ngày, ô tháng hay ô năm tương ứng) thay vì cho gõ tự do.

**Kỳ của file.** Mỗi cách chọn chỉ là **cách viết hai ngày lịch giờ Việt Nam** tính cả hai đầu; server tự tính ngày đầu và ngày cuối (tháng 28, 29 khi năm nhuận, 30 hay 31 ngày; quý dương lịch), FE không phải tính. Kỳ **không phụ thuộc đồng hồ**: cùng lựa chọn luôn cùng kỳ. Đơn được tính khi là đơn `paid` có **ngày trả** (`paidAt`) trong kỳ, cùng luật ngày với mục 6.38: ngày đổi đúng lúc 00:00 giờ Việt Nam (17:00 UTC), và kết quả không phụ thuộc múi giờ của máy hay của trình duyệt. Ví dụ đơn trả lúc `2026-09-30T17:00:00.000Z` (00:00 ngày 01/10 giờ Việt Nam) thuộc quý 4 và không thuộc quý 3 của 2026.

**Mọi loại cho cùng số liệu như `dayRange` của hai ngày tương ứng.** `type=month&month=2026-11` ra đúng các số của `type=dayRange&from=2026-11-01&to=2026-11-30`; chỉ ô `A3` (nhãn kỳ) và tên file khác.

**200 OK**: thân là các byte của file, **không phải JSON**. Header:

| Header | Giá trị |
|---|---|
| `Content-Type` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="<tên>"` với `<tên>` theo loại kỳ (chỉ ký tự ASCII, bảng ngay dưới) |
| `Content-Length` | Đúng số byte của file |
| `Cache-Control` | `private, no-store` |

Tên file theo loại kỳ (chỉ ký tự ASCII):

| `type` | Tên file | Ví dụ |
|---|---|---|
| `dayRange` | `doanh-thu-<from>-den-<to>.xlsx` | `doanh-thu-2026-11-01-den-2026-11-30.xlsx` |
| `month` | `doanh-thu-thang-<YYYY-MM>.xlsx` | `doanh-thu-thang-2026-11.xlsx` |
| `quarter` | `doanh-thu-quy-<YYYY>-Q<q>.xlsx` | `doanh-thu-quy-2026-Q4.xlsx` |
| `monthRange` | `doanh-thu-thang-<fromMonth>-den-<toMonth>.xlsx` | `doanh-thu-thang-2026-10-den-2026-12.xlsx` |
| `year` | `doanh-thu-nam-<YYYY>.xlsx` | `doanh-thu-nam-2026.xlsx` |
| `yearRange` | `doanh-thu-nam-<fromYear>-den-<toYear>.xlsx` | `doanh-thu-nam-2024-den-2026.xlsx` |

**Cách tải ở FE.** Gọi bằng `fetch` kèm access token, **kiểm `response.ok` trước**, rồi đọc `blob`. Không mở thẳng đường dẫn bằng thẻ `<a href>` hay `window.open` vì trình duyệt không gắn được header `Authorization`.

```ts
// Một kỳ: đúng các tham số của loại đã chọn (xem bảng tham số ở trên).
type RevenueExportPeriod =
  | { type: 'dayRange'; from: string; to: string }
  | { type: 'month'; month: string }
  | { type: 'quarter'; year: string; quarter: '1' | '2' | '3' | '4' }
  | { type: 'monthRange'; fromMonth: string; toMonth: string }
  | { type: 'year'; year: string }
  | { type: 'yearRange'; fromYear: string; toYear: string };

async function downloadRevenueExcel(accessToken: string, period: RevenueExportPeriod, fileName: string) {
  const query = new URLSearchParams(period as Record<string, string>).toString();
  const res = await fetch(`${API_BASE}/orders/revenue/export?${query}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    // Lỗi luôn là JSON chuẩn của mục 3, không bao giờ là file.
    throw await res.json(); // { status, code, message, errors?, requestId }
  }
  const blob = await res.blob();
  // FE tự đặt tên file theo bảng tên file ở trên: Content-Disposition không đọc được qua CORS (xem "Cần nhớ").
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName; // ví dụ 'doanh-thu-quy-2026-Q4.xlsx'
  link.click();
  URL.revokeObjectURL(url);
}
```

**Nội dung file.** Một workbook, một sheet tên `Doanh thu`, nhãn tiếng Việt, các ô luôn ở đúng chỗ, không có ô gộp:

| Ô | Nội dung |
|---|---|
| `A1` | `Doanh thu theo gói` |
| `A2` | `Số liệu từ thanh toán thử, chưa phải tiền thật` |
| `A3` | Dòng kỳ theo loại, **luôn kết thúc bằng hai ngày thật của kỳ**: `dayRange` là `Kỳ: dd/MM/yyyy đến dd/MM/yyyy (N ngày, giờ Việt Nam)` (ví dụ `Kỳ: 24/11/2026 đến 30/11/2026 (7 ngày, giờ Việt Nam)`); các loại khác có nhãn rồi hai ngày: `Kỳ: tháng 11/2026 (01/11/2026 đến 30/11/2026, 30 ngày, giờ Việt Nam)`, `Kỳ: quý 4/2026 (...)`, `Kỳ: tháng 10/2026 đến tháng 12/2026 (...)`, `Kỳ: năm 2026 (...)`, `Kỳ: năm 2024 đến năm 2026 (...)` |
| `A4` | `Xuất lúc: dd/MM/yyyy HH:mm (giờ Việt Nam)` |
| `A5` và `C5` | `Số đơn đã thanh toán trong kỳ` và số đó |
| dòng 6 | Trống |
| dòng 7 | Tiêu đề cột `Gói`, `Trạng thái`, `Số lượt mua`, `Doanh thu (đồng)` ở các cột A đến D |
| từ dòng 8 | Mỗi gói một dòng |
| dòng ngay sau dòng gói cuối | `Tổng doanh thu` ở cột A, tổng lượt mua ở cột C, tổng doanh thu ở cột D |

Ví dụ với ba gói đang bán trong một kỳ `dayRange` 7 ngày (dòng tổng nằm ở dòng `8 + K`, `K` là số dòng gói):

| Gói | Trạng thái | Số lượt mua | Doanh thu (đồng) |
|---|---|---|---|
| Nâng cao | Đang bán | 20 | 3.980.000 |
| Cơ bản | Đang bán | 10 | 990.000 |
| Chuyên nghiệp | Đang bán | 0 | 0 |
| **Tổng doanh thu** | | **30** | **4.970.000** |

Các luật của dòng gói:
- **Mỗi gói đang bán có một dòng**, kể cả khi không bán được lượt nào (`0` và `0`). **Gói đã tắt chỉ có dòng khi** có ít nhất một đơn `paid` của nó trong kỳ; cột `Trạng thái` là `Đang bán` hoặc `Đã tắt`.
- Tên là **tên hiện tại** của gói. Số lượt mua đếm và doanh thu cộng **giá đã chốt trên từng đơn** (như `byPlan` ở 6.38), nên admin sửa giá hay tên gói về sau không làm số cũ đổi.
- Các dòng xếp doanh thu giảm dần, rồi tên tăng dần theo thứ tự ký tự (không theo bảng chữ cái tiếng Việt), nên gói không bán được nằm cuối.
- **Định dạng hiển thị** (từ 2026-11-30): mọi chữ trong file dùng font **Times New Roman cỡ 13** (tiêu đề `A1` cũng cỡ 13, chữ đậm). Bảng, từ dòng tiêu đề cột (dòng 7) đến dòng tổng, có **khung đen mảnh quanh từng ô**, đủ bốn cột kể cả ô `B` trống của dòng tổng. Khối đầu (dòng 1 đến 5) không có khung. Dòng tiêu đề cột đậm, nền xanh nhạt, hai cột số căn phải; dòng tổng đậm. Đây chỉ là kiểu hiển thị: không đổi ô nào, không đổi giá trị nào.
- `C5`, cột `Số lượt mua` và cột `Doanh thu (đồng)` là **ô số thật** (số nguyên, định dạng hiển thị `#,##0`), không phải chữ. Dấu ngăn nghìn hiện theo máy người mở file. File **không có công thức**: các tổng là số đã tính ở server. Tên gói bắt đầu bằng `=`, `+`, `-` hay `@` (ví dụ `=1+1`) vẫn hiện nguyên văn.
- Kỳ không có đơn nào vẫn là một file hợp lệ: `C5` bằng 0, mỗi gói đang bán một dòng `0` và `0`, dòng tổng bằng 0. Không có gói đang bán nào và không có đơn nào thì file chỉ có phần đầu, dòng tiêu đề và dòng tổng bằng 0.
- File **chỉ có số tổng hợp**: không có email, tên, số điện thoại hay id nào, không có mã đơn. Thuộc tính tài liệu (người tạo, người sửa) là chữ cố định `Rental Management Platform`, không phải danh tính của admin.

**Đối chiếu với màn hình.** Ô `A3` ghi hai ngày của kỳ. Gọi `GET /orders/revenue?from=<ngày đầu>&to=<ngày cuối>` (mục 6.38) với đúng hai ngày đó thì `paidCount` bằng ô `C5` và `paidAmount` bằng ô tổng doanh thu. Ba con số tổng của file (`C5`, tổng lượt mua ở dòng tổng, tổng các dòng gói) luôn bằng nhau, kể cả khi có người bấm thanh toán đúng lúc gọi. Tổng vượt 2,1 tỷ đồng vẫn đúng.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | Thiếu hay sai `type` (báo ở `type`; gọi không tham số nào cũng vậy), thiếu hay sai mẫu một tham số của loại, tham số của loại khác, kỳ ngược (báo ở `to`, `toMonth` hay `toYear`), `days` (không còn được nhận), hoặc có tham số lạ. Thân là **JSON** như mọi lỗi khác, `errors[].field` nêu trường sai, và **không mang** `Content-Type` hay `Content-Disposition` của file |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Admin đã bị xóa mềm nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Không phải admin. Quyền được kiểm **trước** tham số, nên người không phải admin gửi tham số sai vẫn nhận 403. Chủ trọ mang token cấp trước 2026-10-21 (có `order:manage`) cũng bị 403 |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa (đọc lại admin trong database mỗi lần gọi) |

Cần nhớ:
- **Đặt tên file ở FE.** `Content-Disposition` **không đọc được** khi FE gọi từ một nguồn khác với backend, vì cấu hình CORS chưa liệt kê nó trong `exposedHeaders`. Tên ở header chỉ là gợi ý cho công cụ khác như `curl`; trình duyệt thì FE tự đặt tên theo bảng tên file ở trên (ví dụ `doanh-thu-quy-2026-Q4.xlsx`).
- **Kỳ đang diễn ra cho số chưa đầy đủ**: tháng, quý hay năm hiện tại gồm cả hôm nay nhưng chưa hết, nên hai lần tải trong cùng một ngày có thể ra hai số khác nhau, và ô `A3` không ghi "chưa kết thúc". Ô `A4` ghi file được chụp lúc nào.
- **Lỗi là JSON, không phải file.** Luôn kiểm `response.ok` trước khi coi thân là file; nếu không, người dùng sẽ lưu một file `.xlsx` hỏng chứa chữ JSON.
- File nhỏ (vài kilobyte, mỗi gói một dòng) và được dựng hết trong bộ nhớ rồi mới gửi, nên không bao giờ nhận được nửa file.
- Đo ở khoảng 50 nghìn đơn giả lập (2026-12-01, cách chọn kỳ mới, câu truy vấn doanh thu không đổi): kỳ một năm (khoảng 46 nghìn đơn trong kỳ) mất khoảng 190 mili giây (trung vị, lần gọi đầu khoảng 130), kỳ khoảng năm 2000 đến 2100 (quét cả bảng, khoảng 50 nghìn đơn) khoảng 220, một quý khoảng 33, một tháng khoảng 25, một ngày khoảng 23 (đo bằng đồng hồ phía gọi). File với 14 dòng gói nặng khoảng 7,5 kilobyte, kỳ nào cũng gần như nhau vì mỗi gói chỉ một dòng. Bảng đơn chưa có chỉ mục riêng cho ngày trả; chấp nhận ở bản demo.
- Không có giới hạn tần suất riêng và chưa có nhật ký ghi ai đã tải.
- **Chưa có** xuất CSV, sheet doanh thu theo từng ngày hay từng tháng (kỳ dài như một năm vẫn chỉ một bảng theo gói), doanh thu theo từng chủ trọ hay so với kỳ trước trong file (số so với kỳ trước có ở màn hình, mục 6.47, và doanh thu theo từng chủ trọ có ở màn hình, mục 6.48), xuất danh sách đơn (đã hoãn).

### 6.46 Thông báo trong app (chủ trọ và admin)

`GET /me/notifications` · cần quyền `notification:read`
`GET /me/notifications/unread-count` · cần quyền `notification:read`
`PATCH /me/notifications/:id/read` · cần quyền `notification:update`
`POST /me/notifications/read-all` · cần quyền `notification:update`
`GET /me/notification-preferences` · cần quyền `notification:read`
`PATCH /me/notification-preferences` · cần quyền `notification:update`

Chủ trọ và admin có một danh sách thông báo riêng, kèm số chưa đọc để FE hỏi lại định kỳ (cái chuông). Mỗi người bật hay tắt được từng loại. **Mỗi thông báo được ghi trong cùng giao dịch với sự kiện gây ra nó**, nên không bao giờ mất (backend sập giữa chừng thì sự kiện cũng không lưu) và không bao giờ thừa (bấm lặp hay gửi đồng thời vẫn một thông báo). Thông báo là **bản chụp lúc xảy ra**: đổi tên, xóa tin hay đóng báo cáo sau đó không đổi hay xóa thông báo nào.

**Cả sáu loại đều sinh thông báo thật (từ 2026-12-01).** Mốc 1 nối `listing_hidden` và `order_paid`; mốc 2 nối bốn loại còn lại (`new_follower`, `new_review`, `new_listing_review`, `listing_reported`). Danh sách công tắc (`GET /me/notification-preferences`) trả đủ sáu từ mốc 1, nên FE dựng đủ sáu như cũ và không phải sửa gì khi mốc 2 bật.

| `type` | Ai nhận | Khi nào | `title` | `body` | `target` | Đã có |
|---|---|---|---|---|---|---|
| `listing_hidden` | Chủ trọ của tin | Admin ẩn tin (`POST /moderation/listings/:id/hide` đổi đúng một dòng). Gỡ ẩn không sinh | Tin của bạn đã bị ẩn | Tin "{tiêu đề tin}" đã bị admin ẩn. Lý do: {lý do admin nhập} | `{ kind: 'listing', id }` (tin của chính chủ trọ) | Có |
| `order_paid` | **Mỗi** admin | Một đơn thành `paid` ở `POST /orders/:id/pay` | Có chủ trọ vừa mua gói | {tên chủ trọ} đã thanh toán gói "{tên gói}" ({giá} đồng), đơn {mã đơn}. | `{ kind: 'order', id }` | Có |
| `new_follower` | Chủ trọ được theo dõi | `POST /landlords/:id/follow` chèn một dòng theo dõi mới. Theo dõi lặp không sinh; bỏ theo dõi rồi theo dõi lại cũng không sinh thêm (mỗi người theo dõi tối đa **một** thông báo cho mỗi chủ trọ, mãi mãi) | Có người theo dõi mới | Một người tìm trọ vừa bắt đầu theo dõi bạn. | `null` | Có (mốc 2) |
| `new_review` | Chủ trọ được đánh giá | `POST /landlords/:id/review` ghi đánh giá mới. Sửa đánh giá không sinh; xóa rồi viết lại không sinh thêm (tối đa một thông báo cho mỗi cặp người viết và chủ trọ) | Bạn có đánh giá mới | {tên người viết} đã đánh giá bạn {số sao} sao. | `{ kind: 'landlord', id }` (hồ sơ của chính chủ trọ) | Có (mốc 2) |
| `new_listing_review` | Chủ trọ của tin | `POST /listings/:id/review` ghi đánh giá phòng mới. Tối đa một thông báo cho mỗi cặp (người viết, tin): cùng một người đánh giá hai phòng của một chủ trọ ra **hai** thông báo | Phòng của bạn có đánh giá mới | {tên người viết} đã đánh giá phòng "{tiêu đề tin}" {số sao} sao. | `{ kind: 'listing', id }` | Có (mốc 2) |
| `listing_reported` | **Mỗi** admin | `POST /listings/:id/reports` ghi báo cáo mới. Báo trùng (409) không sinh; báo lại sau khi admin đã đóng báo cáo cũ là báo cáo mới nên **sinh thông báo mới** | Có tin bị báo cáo | Tin "{tiêu đề tin}" của {tên chủ trọ} bị báo cáo: {lý do}. | `{ kind: 'listing_report', id }` | Có (mốc 2) |

Người nhận luôn do backend chọn theo bảng này, **không bao giờ lấy từ body hay query**, và **không có loại thông báo nào gửi cho người tìm trọ**. Tài khoản đang bị khóa vẫn được ghi (mở khóa xem lại); tài khoản đã bị xóa thì không. Không có admin nào thì không ghi gì và việc chính (thanh toán, báo cáo tin) vẫn thành công. Tên rỗng thì câu chữ dùng "Một người tìm trọ" cho người viết và "Một chủ trọ" cho chủ trọ.

**Danh tính và nội dung không lộ qua thông báo.** `new_follower` không có tên hay id của người theo dõi (câu chữ luôn là "Một người tìm trọ vừa bắt đầu theo dõi bạn."). `listing_reported` không có người báo và không có ghi chú của người báo, chỉ có **mã lý do**; câu chữ dựng nhãn tiếng Việt từ mã: `false_info` là "thông tin hoặc ảnh sai sự thật", `scam` là "nghi lừa đảo", `unavailable` là "phòng đã cho thuê", `inappropriate` là "nội dung không phù hợp", `other` là "lý do khác". Hai loại đánh giá có tên người viết (vốn đã công khai ở danh sách đánh giá) và số sao, không có nhận xét và không có id người viết.

**Bốn API cũ có thêm hành vi, phản hồi KHÔNG đổi** (từ mốc 2): theo dõi (6.32), viết đánh giá chủ trọ (6.40), viết đánh giá phòng (6.41) và gửi báo cáo tin (6.44) nay ghi dòng gốc và thông báo trong **một giao dịch ngắn**. Từng trường và mã trạng thái của bốn phản hồi giữ nguyên. Hệ quả duy nhất cho FE: nếu việc ghi thông báo lỗi thì cả sự kiện cũng không lưu và request trả lỗi 500 (không còn trường hợp "đã theo dõi nhưng chuông không báo").

Quyền: mặc định chỉ `landlord` giữ `notification:read` và `notification:update`; `tenant` không giữ nên nhận 403 `PERMISSION_DENIED` ở cả sáu API; admin giữ qua `manage` trong code. Khách nhận 401. Ba API ghi cần đăng nhập còn mới (đọc lại tài khoản từ database): chủ trọ vừa bị khóa mà token còn hạn nhận 403 `ACCOUNT_LOCKED` ngay ở ba API ghi, còn ba API `GET` theo quyền trong token. Token cấp trước ngày triển khai chưa có khóa `notification:*`: chủ trọ và admin cần **refresh** (hoặc đăng nhập lại) mới dùng được, trước đó nhận 403. Admin chỉnh được hai khóa của `landlord` và `tenant` bằng API quyền có sẵn (6.14); người tìm trọ được cấp quyền gọi được nhưng chỉ thấy danh sách rỗng và công tắc rỗng.

Cache: cả sáu API trả `Cache-Control: private, no-store`.

#### Hình dạng một thông báo

Phần tử của danh sách và kết quả của `PATCH .../:id/read`. Chữ do **backend dựng sẵn**: FE chỉ hiện và dùng `target` để chuyển trang. **Không có trường `data` thô**, không có `recipientId`, và không có email, số điện thoại, tên hay id người theo dõi hay người báo cáo.

```json
{
  "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8e21",
  "type": "listing_hidden",
  "title": "Tin của bạn đã bị ẩn",
  "body": "Tin \"Phòng 20m² gần ĐH Bách Khoa\" đã bị admin ẩn. Lý do: Ảnh không đúng thực tế.",
  "target": { "kind": "listing", "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d09" },
  "isRead": false,
  "readAt": null,
  "createdAt": "2026-12-01T03:10:00.000Z"
}
```

`target.kind` là một trong `listing`, `landlord`, `listing_report`, `order`, hoặc `target` là `null` (`new_follower` không có đích). **FE tự chọn trang theo `kind`**; backend không biết đường dẫn của FE. `target.id` có thể trỏ tới thứ đã bị xóa mềm (tin, đơn): FE xử lý 404 khi mở.

#### Danh sách

`GET /me/notifications?page=&pageSize=&unread=true`

- `page` từ 1, `pageSize` từ 1 đến 50 (mặc định trang 1, 20 dòng), như mọi danh sách.
- `unread` **chỉ nhận đúng giá trị `true`** (lọc chưa đọc). `unread=false`, `unread=1` hay giá trị lạ là 400 `VALIDATION_FAILED`: muốn tất cả thì bỏ tham số.
- Tham số lạ là 400, kể cả `recipientId`: người nhận luôn là người trong token.
- **200 OK**: `{ items, total, page, pageSize }`, **mới nhất trước** (cùng thời điểm thì xếp theo `id` giảm dần). `total` đếm đúng tập đã lọc, nên với `unread=true` thì bằng `count` của `unread-count`.

#### Số chưa đọc (cái chuông)

`GET /me/notifications/unread-count` · không tham số · **200 OK**: `{ "count": 3 }`. Là số chính xác (không cắt trần) và luôn bằng `total` của `GET /me/notifications?unread=true`. Hỏi lại **mỗi 30 giây** chỉ tốn 2 lần mỗi phút trên giới hạn 120, còn dư cho nhiều tab (mục 3).

#### Đánh dấu đã đọc

`PATCH /me/notifications/:id/read` · không có body · **200 OK**: thông báo với `isRead: true` và `readAt` là giờ của request. Gọi lại thì 200 với `readAt` **không đổi**. Đã đọc là trạng thái cuối: không có cách đánh dấu lại thành chưa đọc.

Lỗi: 400 `INVALID_ID` (id không phải UUID) · 404 `NOTIFICATION_NOT_FOUND` (id không có, **hoặc là của người khác**: cùng một câu trả lời để không lộ sự tồn tại) · 403 `PERMISSION_DENIED` · 403 `ACCOUNT_LOCKED` · 401 · 429.

`POST /me/notifications/read-all` · không có body · **200 OK**: `{ "updated": 5 }` là số thông báo vừa đổi từ chưa đọc sang đã đọc. Gọi lại trả `{ "updated": 0 }`. Thông báo sinh ra sau đó vẫn chưa đọc; thông báo của người khác không bị đụng. **Lưu ý: mã trạng thái là 200** (không phải 201 như các `POST` tạo mới khác).

#### Công tắc từng loại

`GET /me/notification-preferences` · **200 OK**: `{ "items": [{ "type", "label", "enabled" }] }` gồm đủ các loại áp dụng cho loại tài khoản của người gọi, **theo thứ tự cố định**, mặc định `enabled: true`:
- Chủ trọ: `listing_hidden`, `new_follower`, `new_review`, `new_listing_review`.
- Admin: `listing_reported`, `order_paid`.
- Người tìm trọ được admin cấp quyền: `items: []`.

`label` là nhãn tiếng Việt dựng sẵn để hiện thẳng ở màn hình công tắc ("Tin của tôi bị admin ẩn", "Có người theo dõi tôi", "Có đánh giá mới về tôi", "Có đánh giá mới về phòng của tôi", "Có tin bị báo cáo", "Có chủ trọ mua gói").

`PATCH /me/notification-preferences` · body `{ "items": [{ "type": "new_follower", "enabled": false }] }` đổi **cả bộ trong một giao dịch** rồi trả **200** như `GET`. `items` có 1 đến 6 phần tử, mỗi `type` tối đa một lần, `enabled` phải là boolean thật (chuỗi `"false"` bị từ chối). Gửi lặp cùng giá trị là an toàn.

| Lỗi | Khi nào |
|---|---|
| 400 `NOTIFICATION_TYPE_NOT_APPLICABLE` | Có một `type` hợp lệ nhưng không áp dụng cho loại tài khoản của người gọi (chủ trọ gửi `order_paid`, admin gửi `new_follower`, người tìm trọ được cấp quyền gửi loại nào). **Không phần tử nào đổi**, kể cả các phần tử hợp lệ đứng cùng bộ |
| 400 `VALIDATION_FAILED` | `type` lạ, `type` trùng, mảng rỗng, quá 6 phần tử, `enabled` sai kiểu, thiếu `items`, trường lạ (`errors[].field` nêu rõ, ví dụ `items.0.enabled`). Cũng không đổi gì |
| 403 `PERMISSION_DENIED`, 403 `ACCOUNT_LOCKED`, 401, 429 | Như mục trên |

Cần nhớ về công tắc:
- **Tắt một loại chỉ có hiệu lực về sau.** Sự kiện mới của loại đó không ghi dòng nào cho người đó (việc chính vẫn thành công, và admin khác chưa tắt vẫn nhận). **Bật lại không bù** những cái đã lỡ.
- **Thông báo đã có trước lúc tắt vẫn ở danh sách** và vẫn tính vào số chưa đọc.
- Công tắc tính **theo từng người**: một admin tắt `order_paid` thì admin kia vẫn nhận.

#### Cần nhớ

- **Chữ là chữ thô, FE phải escape.** `body` chứa nguyên văn tiêu đề tin, tên người và lý do admin nhập (ví dụ `<b>` hay `<script>`); backend không lọc HTML.
- **Hỏi lại bằng REST, chưa có kênh đẩy** (không SSE, không WebSocket, không email): thông báo đến lúc người dùng không đăng nhập nằm chờ đến lần mở app kế tiếp.
- **Không có API xóa thông báo**, không đánh dấu nhiều id một lần, không lọc theo `type`. Thông báo giữ mãi, bảng chỉ lớn lên.
- **Không có thông báo cho sự kiện cũ**: sự kiện xảy ra trước ngày triển khai không sinh thông báo (không bù ngược).
- **`npm run seed:demo` có sẵn thông báo mẫu** để chuông không trống sau khi nạp demo: mỗi chủ trọ demo có tối đa 10 thông báo (bốn loại `listing_hidden`, `new_follower`, `new_review`, `new_listing_review`, dựng từ chính dữ liệu demo), trong đó 3 cái mới nhất chưa đọc và các cái còn lại đã đọc; **admin đầu tiên** (tài khoản của `ADMIN_SEED_EMAIL`, vì bộ demo không có admin riêng) có tối đa 10 thông báo `order_paid` theo các đơn demo đã `paid`, cũng 3 cái mới nhất chưa đọc. Thông báo mẫu của admin mang khóa nội bộ bắt đầu bằng `demo:` nên `--reset` xóa đúng chúng, còn thông báo thật của admin thì còn nguyên. **Không có `listing_reported` mẫu** vì demo không có báo cáo tin nào để trỏ tới: muốn thấy loại này thì báo cáo một tin bằng API. `target` của thông báo mẫu trỏ vào tin và đơn demo, nên sau `--reset` thông báo mẫu cũ biến mất cùng dữ liệu cũ, còn thông báo thật của admin về dữ liệu demo cũ có thể trỏ vào thứ không còn mở được (FE phải chịu được, như đã nói ở trên).
- Giới hạn: ba API đọc 120 lần mỗi phút, ba API ghi 60 lần mỗi phút, **mỗi API đếm riêng** theo người dùng (mục 3).

### 6.47 Thống kê đơn mua gói (admin)

`GET /orders/statistics` · quyền `order:report` (**chỉ admin giữ**) và API đọc lại admin trong cơ sở dữ liệu mỗi lần gọi

Bốn con số cho màn hình thống kê đơn của admin: **doanh thu**, **đơn đã trả**, **đơn chờ** và **đơn hủy** của một khoảng ngày, mỗi số kèm số của **kỳ liền trước** cùng độ dài và phần trăm đổi. **BE tính sẵn kỳ trước và phần trăm đổi; FE chỉ hiển thị, không tự trừ.** Cùng quyền, cùng cách đọc lại admin mỗi lần gọi và cùng các lỗi xác thực với 6.37, 6.38 và 6.45. API chỉ đọc. Phản hồi có `Cache-Control: private, no-store`. Không giới hạn tần suất (như `GET /users`).

> **Tiền ở đây là tiền của thanh toán thử** (6.27): `paid` chỉ nghĩa là chủ trọ tự bấm xác nhận. Màn hình đừng gọi các con số này là "doanh thu thật".

Query, hai tham số tùy chọn:

| Tham số | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `from` | `YYYY-MM-DD` | `to` lùi 29 ngày | Ngày đầu của khoảng, là ngày có thật trên lịch, năm từ 2000 đến 2100 |
| `to` | `YYYY-MM-DD` | hôm nay giờ Việt Nam | Ngày cuối của khoảng, cùng luật với `from` |

**Chỉ có hai tham số này**, cùng luật với 6.42 và 6.43: không gửi gì là 30 ngày kết thúc hôm nay; khoảng tính cả hai đầu, dài từ 1 đến 366 ngày; mỗi "ngày" là ngày lịch **giờ Việt Nam** (UTC+7); ngày hôm nay được tính cả ngày dù mới qua một phần. `from` sau `to` hoặc khoảng quá 366 ngày là 400 `VALIDATION_FAILED` ở trường `to`. Tham số lạ (`groupBy`, `status`, `sort`, `days`, `page`, `pageSize`) cũng là 400. **Khác `GET /orders/revenue` (6.38):** ở đó `from` và `to` có thể bỏ trống để không chặn phía nào, còn ở đây khoảng **luôn đóng**.

**200 OK** (ví dụ khoảng mặc định gọi ngày 2026-12-01):

```json
{
  "period": {
    "from": "2026-11-02", "to": "2026-12-01", "days": 30,
    "previousFrom": "2026-10-03", "previousTo": "2026-11-01",
    "timeZone": "Asia/Ho_Chi_Minh"
  },
  "revenue": { "value": 5970000, "previous": 4975000, "changePercent": 20 },
  "paidOrders": { "value": 30, "previous": 25, "changePercent": 20 },
  "pendingOrders": { "value": 4, "previous": 0, "changePercent": null },
  "cancelledOrders": { "value": 6, "previous": 8, "changePercent": -25 }
}
```

| Trường | Ý nghĩa |
|---|---|
| `period` | Sáu trường `from`, `to`, `days`, `previousFrom`, `previousTo`, `timeZone`, cùng nghĩa với `period` của 6.42. Kỳ trước là `days` ngày liền sát trước `from`: cùng độ dài, không chồng, không hở. `timeZone` luôn `Asia/Ho_Chi_Minh` |
| `revenue` | Tổng giá đã chốt (đồng) của các đơn `paid` có **ngày trả** (`paidAt`) trong kỳ |
| `paidOrders` | Số đơn `paid` có ngày trả trong kỳ |
| `pendingOrders` | Số đơn có **ngày tạo** (`createdAt`) trong kỳ mà trạng thái **hiện tại** là `pending` |
| `cancelledOrders` | Số đơn có ngày tạo trong kỳ mà trạng thái hiện tại là `cancelled` |
| `value`, `previous` | Số của kỳ này và của kỳ liền trước, cùng một phép tính |
| `changePercent` | `(value − previous) ÷ previous × 100`, một chữ số thập phân, nửa làm tròn ra xa số 0 (`12,25` ra `12,3`, `-12,25` ra `-12,3`). **`null` khi `previous` bằng 0**, kể cả khi `value` cũng bằng 0 (không chia cho 0; FE hiện "chưa có số kỳ trước", đừng hiện 0% hay vô cực). `-100` khi kỳ này bằng 0 mà kỳ trước lớn hơn 0. Hai kỳ bằng nhau ra `0` |

**Hai trục ngày, đọc kỹ trước khi dựng màn hình.** Doanh thu và đơn đã trả tính theo **ngày trả**; đơn chờ và đơn hủy tính theo **ngày tạo** và trạng thái **lúc gọi**. Hệ quả:
- **Bốn con số không cộng lại thành "số đơn tạo trong kỳ".** Một đơn tạo trong kỳ rồi đã trả không còn là đơn chờ; nó nằm ở `paidOrders` theo ngày trả, có thể là một kỳ khác.
- **Đơn hủy gồm hai lý do không tách được**: chủ trọ tự hủy đơn chờ, và đơn chờ cũ tự hủy khi chủ trọ bắt đầu một đơn mới (6.27). Đừng gọi cả khối là "chủ trọ bỏ đơn".
- Số đơn chờ là số **hiện tại** của các đơn tạo trong kỳ, nên một kỳ cũ có thể đổi số khi một đơn chờ được trả hay bị hủy về sau. Doanh thu của kỳ cũ thì không đổi (giá đã chốt trên đơn, ngày trả không đổi).

Chỉ đơn `paid` được tính vào `revenue` và `paidOrders`; đơn chờ và đơn hủy không bao giờ vào hai số này. Số tiền lấy từ **giá đã chốt trên đơn** nên admin sửa giá gói về sau không làm số cũ đổi. Chủ trọ đã bị khóa hay xóa mềm vẫn có đơn trong các số này. Tổng vượt 2,1 tỷ đồng vẫn đúng.

**Đối chiếu với 6.38.** Với cùng `from` và `to`, `revenue.value` bằng `paidAmount` và `paidOrders.value` bằng `paidCount` của `GET /orders/revenue`; `revenue.previous` và `paidOrders.previous` bằng hai số đó khi gọi 6.38 với `period.previousFrom` và `period.previousTo`. Hai API là hai câu truy vấn riêng, nên một thanh toán xảy ra giữa hai lần gọi có thể làm hai số lệch một đơn trong khoảnh khắc đó. Trong **một** phản hồi của API này, cả tám số đến từ một câu truy vấn nên cùng một ảnh chụp dữ liệu.

**Kỳ không có đơn nào** vẫn là 200: mọi `value` và `previous` bằng 0 và mọi `changePercent` là `null`. Kỳ này có số mà kỳ trước bằng 0 thì `changePercent` là `null`.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | `from` hay `to` sai dạng hoặc không phải ngày có thật, năm ngoài 2000 đến 2100, `from` sau `to` hay khoảng quá 366 ngày (cả hai báo ở trường `to`), hoặc có tham số lạ; `errors[].field` nêu trường sai |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Admin đã bị xóa mềm nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Không phải admin. Quyền được kiểm **trước** tham số, nên người không phải admin gửi tham số sai vẫn nhận 403. Chủ trọ mang token cấp trước 2026-10-21 (có `order:manage`) cũng bị 403 |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa (đọc lại admin trong database mỗi lần gọi) |

Cần nhớ:
- **Ranh giới giờ Việt Nam, đúng từng mili giây.** Đơn trả lúc 17:30 UTC ngày 31/10 (00:30 ngày 01/11 giờ Việt Nam) có mặt khi `from=2026-11-01` và vắng khi `to=2026-10-31`. Đơn chờ tạo lúc `2026-10-31T16:59:59.999Z` thuộc ngày 31/10, còn đơn tạo lúc `2026-10-31T17:00:00.000Z` thuộc ngày 01/11. Kết quả chỉ phụ thuộc giờ Việt Nam, không phụ thuộc múi giờ của máy hay của trình duyệt.
- **Kỳ gồm cả hôm nay**, nên hai lần gọi trong cùng một ngày có thể ra hai số khác nhau.
- Phản hồi **chỉ có số đếm và số tiền**: không có tên, email, số điện thoại, mã đơn hay id nào.
- Đo ở khoảng 50 nghìn đơn giả lập: khoảng 30 ngày mất khoảng 59 mili giây, khoảng 366 ngày khoảng 61 mili giây, khoảng 7 ngày khoảng 39 mili giây (trung vị, đo bằng đồng hồ phía gọi, gồm cả việc đọc lại admin). Bảng đơn chưa có chỉ mục riêng cho ngày trả và ngày tạo, nên mỗi lần gọi quét các đơn trong cửa sổ hai kỳ; chấp nhận ở bản demo.
- Không có giới hạn tần suất riêng và chưa có nhật ký ghi ai đã xem.
- **Chưa có** (đã hoãn): số chủ trọ đang trả, lọc theo gói, chuỗi theo ngày của đơn chờ và đơn hủy, tách đơn hủy theo lý do. Doanh thu theo từng chủ trọ có ở một API riêng, mục 6.48 ngay bên dưới.

### 6.48 Doanh thu theo từng chủ trọ (admin)

`GET /orders/revenue/landlords` · quyền `order:report` (**chỉ admin giữ**) và API đọc lại admin trong cơ sở dữ liệu mỗi lần gọi

Bảng xếp hạng chủ trọ theo số tiền đã trả trong một khoảng ngày, đi cùng màn hình thống kê đơn của admin (6.47). Mỗi dòng là một chủ trọ có ít nhất một đơn `paid` trong kỳ, kèm số của **kỳ liền trước**, tỉ trọng trên tổng, lần trả gần nhất và gói đang dùng. **BE tính sẵn kỳ trước, phần trăm đổi và tỉ trọng; FE chỉ hiển thị, không tự trừ hay tự chia.** Cùng quyền, cùng cách đọc lại admin mỗi lần gọi và cùng các lỗi xác thực với 6.37, 6.38, 6.45 và 6.47. API chỉ đọc. Phản hồi có `Cache-Control: private, no-store`. Không giới hạn tần suất (như `GET /users`).

> **Tiền ở đây là tiền của thanh toán thử** (6.27): `paid` chỉ nghĩa là chủ trọ tự bấm xác nhận. Màn hình đừng gọi bảng này là "doanh thu thật" hay "khách hàng trả nhiều nhất" mà không ghi chú thanh toán thử.

Query, bốn tham số tùy chọn:

| Tham số | Kiểu | Mặc định | Luật |
|---|---|---|---|
| `from` | `YYYY-MM-DD` | `to` lùi 29 ngày | Ngày đầu của khoảng, là ngày có thật trên lịch, năm từ 2000 đến 2100 |
| `to` | `YYYY-MM-DD` | hôm nay giờ Việt Nam | Ngày cuối của khoảng, cùng luật với `from` |
| `page` | số nguyên từ 1 | `1` | Trang cần lấy |
| `pageSize` | số nguyên từ 1 đến 50 | `20` | Số dòng mỗi trang |

**Chỉ có bốn tham số này.** Khoảng ngày cùng luật y hệt 6.47: không gửi gì là 30 ngày kết thúc hôm nay; khoảng tính cả hai đầu, dài từ 1 đến 366 ngày; mỗi "ngày" là ngày lịch **giờ Việt Nam** (UTC+7); ngày hôm nay được tính cả ngày dù mới qua một phần. `from` sau `to` hoặc khoảng quá 366 ngày là 400 `VALIDATION_FAILED` ở trường `to`. Tham số lạ (`sort`, `landlordId`, `planId`, `status`, `groupBy`, `days`) cũng là 400. **Thứ tự dòng cố định, không có tham số `sort`.**

**200 OK** (ví dụ khoảng mặc định gọi ngày 2026-12-01, một trang có một dòng):

```json
{
  "period": {
    "from": "2026-11-02", "to": "2026-12-01", "days": 30,
    "previousFrom": "2026-10-03", "previousTo": "2026-11-01",
    "timeZone": "Asia/Ho_Chi_Minh"
  },
  "items": [
    {
      "landlord": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d03", "name": "Nguyễn Văn Nam", "email": "nam@example.com" },
      "paidCount": 3,
      "revenue": { "value": 597000, "previous": 398000, "changePercent": 50 },
      "sharePercent": 10,
      "lastPaidAt": "2026-11-28T03:00:00.000Z",
      "currentPlan": { "id": "0192f1c2-7a4b-7c3e-9d1a-3b5f6a7c8d02", "name": "Nâng cao" }
    }
  ],
  "total": 12,
  "page": 1,
  "pageSize": 20,
  "summary": { "paidCount": 30, "paidAmount": 5970000 }
}
```

| Trường | Ý nghĩa |
|---|---|
| `period` | Sáu trường như `period` của 6.47. Kỳ trước là `days` ngày liền sát trước `from`: cùng độ dài, không chồng, không hở |
| `items` | Một dòng cho mỗi chủ trọ có ít nhất một đơn `paid` có **ngày trả** (`paidAt`) trong kỳ này. Sắp `revenue.value` giảm dần, rồi `paidCount` giảm dần, rồi `landlord.id` tăng dần |
| `total` | Số chủ trọ có dòng, **không phụ thuộc trang** |
| `page`, `pageSize` | Đúng giá trị đã gửi (hoặc mặc định) |
| `summary` | `paidCount` và `paidAmount`: số đơn `paid` và tổng giá đã chốt (đồng) của **mọi** chủ trọ có dòng, không phụ thuộc trang |
| `landlord` | Chỉ ba trường `id`, `name` (có thể `null`), `email`; lấy từ tài khoản hiện tại của chủ trọ |
| `paidCount` | Số đơn `paid` của chủ trọ này có ngày trả trong kỳ này |
| `revenue` | `value` là tổng giá đã chốt (đồng) các đơn `paid` của **chính chủ trọ này** trong kỳ này, `previous` là tổng của chính họ ở kỳ trước (0 khi họ không trả gì ở kỳ trước), `changePercent` theo luật của 6.47 (`null` khi `previous` bằng 0, kể cả khi `value` cũng bằng 0) |
| `sharePercent` | `revenue.value ÷ summary.paidAmount × 100`, một chữ số thập phân, nửa làm tròn lên. **`null` khi `summary.paidAmount` bằng 0** (hiện "không có tiền để chia", đừng hiện 0%) |
| `lastPaidAt` | Ngày trả lớn nhất của chủ trọ này trong kỳ này, chuỗi ISO có `Z` |
| `currentPlan` | `{ id, name }` của gói thuộc kỳ gói **đang chạy lúc gọi**, hoặc `null` |

**Ai có dòng.** Chỉ chủ trọ có đơn `paid` với ngày trả trong **kỳ này**. Chủ trọ chỉ trả ở kỳ trước thì **không có dòng**, nên bảng không cho thấy "ai đã rời đi". Chủ trọ đã bị khóa hay xóa mềm vẫn có dòng, tên và email vẫn hiện. Đơn chờ và đơn hủy không bao giờ vào bảng này.

**`sharePercent` có thể không cộng đúng 100.** Mỗi dòng làm tròn riêng nên tổng của các dòng có thể lệch 100 vài phần mười (ví dụ 100,1 hay 99,9). FE đừng ép tổng về 100. Gói giá 0 là hợp lệ: chủ trọ chỉ có đơn giá 0 vẫn có dòng (với `revenue.value` bằng 0). Khi cả nền tảng chỉ có đơn giá 0 trong kỳ thì `summary.paidAmount` bằng 0 và mọi `sharePercent` là `null`.

**`currentPlan` là gói của LÚC GỌI, không phải của kỳ đang xem.** Xem một kỳ trong quá khứ vẫn hiện gói chủ trọ đang dùng hôm nay. `name` là tên **hiện tại** của gói (admin đổi tên thì đổi ngay), không phải tên chốt trên đơn. `null` khi chủ trọ không có kỳ gói nào đang chạy: đang dùng thử, kỳ gói đã hết, hoặc kỳ mới chưa bắt đầu. Khi chủ trọ có một kỳ đang chạy và một kỳ nối tiếp chưa bắt đầu thì `currentPlan` là kỳ đang chạy.

**Phân trang.** `total` và `summary` luôn là của cả bảng, nên ở **mọi** trang chúng giống nhau. Trang quá cuối vẫn là 200 với `items` rỗng, `total` và `summary` vẫn đúng. Cộng tay `revenue.value` của các dòng qua mọi trang ra đúng `summary.paidAmount`, cộng `paidCount` ra đúng `summary.paidCount`. Khi một trang chứa hết các dòng (`total` không quá `pageSize`) thì số dòng bằng `total` và các dòng cộng ra đúng `summary`, kể cả khi có thanh toán đang diễn ra lúc gọi.

**Đối chiếu với 6.38 và 6.47.** Với cùng `from` và `to`, `summary.paidAmount` bằng `paidAmount` của `GET /orders/revenue` và bằng `revenue.value` của `GET /orders/statistics`, và `summary.paidCount` bằng `paidCount` và `paidOrders.value` tương ứng. Đây là ba câu truy vấn riêng, nên một thanh toán xảy ra giữa hai lần gọi có thể làm hai số lệch một đơn trong khoảnh khắc đó. Trong **một** phản hồi của API này, các dòng, `total` và `summary` đến từ một câu truy vấn nên cùng một ảnh chụp dữ liệu. Tổng vượt 2,1 tỷ đồng vẫn đúng.

**Kỳ không có đơn nào** vẫn là 200: `items` rỗng, `total` bằng 0 và `summary` là `{ "paidCount": 0, "paidAmount": 0 }`.

**Lỗi**:

| Lỗi | Khi nào |
|---|---|
| 400 `VALIDATION_FAILED` | `from` hay `to` sai dạng hoặc không phải ngày có thật, năm ngoài 2000 đến 2100, `from` sau `to` hay khoảng quá 366 ngày (cả hai báo ở trường `to`), `page` hay `pageSize` ngoài khoảng cho phép, hoặc có tham số lạ; `errors[].field` nêu trường sai |
| 401 `TOKEN_MISSING`, `TOKEN_INVALID`, `TOKEN_EXPIRED` | Chưa đăng nhập, token sai hoặc hết hạn. Admin đã bị xóa mềm nhận 401 `TOKEN_INVALID` dù token còn hạn |
| 403 `PERMISSION_DENIED` | Không phải admin. Quyền được kiểm **trước** tham số, nên người không phải admin gửi tham số sai vẫn nhận 403. Chủ trọ mang token cấp trước 2026-10-21 (có `order:manage`) cũng bị 403 |
| 403 `ACCOUNT_LOCKED` | Admin vừa bị khóa (đọc lại admin trong database mỗi lần gọi) |

Cần nhớ:
- **Ranh giới giờ Việt Nam, đúng từng mili giây**, cùng luật với 6.47: đơn trả lúc 17:30 UTC ngày 31/10 (00:30 ngày 01/11 giờ Việt Nam) có mặt khi `from=2026-11-01` và vắng khi `to=2026-10-31`. Kết quả chỉ phụ thuộc giờ Việt Nam, không phụ thuộc múi giờ của máy hay của trình duyệt.
- **Kỳ gồm cả hôm nay**, nên hai lần gọi trong cùng một ngày có thể ra hai bảng khác nhau.
- Phản hồi **chỉ có các trường đã liệt kê**: từ tài khoản chủ trọ chỉ có `id`, `name`, `email`. Không có số điện thoại, mã đơn hay id đơn.
- Đo ở khoảng 50 nghìn đơn của 1.010 chủ trọ giả lập (đơn rải trong 800 ngày): khoảng 30 ngày mất khoảng 16 đến 26 mili giây, khoảng 366 ngày khoảng 44 mili giây (trung vị, đo bằng đồng hồ phía gọi, gồm cả việc đọc lại admin). Bảng đơn chưa có chỉ mục riêng cho ngày trả, nên mỗi lần gọi đọc cả các đơn đã trả rồi lọc theo hai kỳ; chấp nhận ở bản demo.
- **Chữ là chữ thô, FE phải escape.** `name` và `email` là nguyên văn người dùng nhập; backend không lọc HTML.

## 7. Luồng màn hình gợi ý

### Đăng ký

1. Cho chọn loại: **Người đăng bài** (`landlord`) hoặc **Người tìm trọ** (`tenant`). Nói rõ chọn một lần, không đổi được.
2. Biểu mẫu: email, mật khẩu (8 đến 128 ký tự), tên (không bắt buộc). Chọn người đăng bài thì hiện thêm ô **số điện thoại** (bắt buộc); người tìm trọ thì ô này không bắt buộc.
3. Gọi `POST /auth/register`. Thành công thì làm như đăng nhập (mục 4). Báo lỗi `EMAIL_TAKEN`, `PHONE_TAKEN` ngay ô tương ứng; lỗi `VALIDATION_FAILED` theo `errors[].field`.
4. FE có thể kiểm sơ bộ số điện thoại cho nhanh nhưng **backend là nơi quyết định**; không tự biến đổi số trước khi gửi (backend đã chuẩn hóa).

### Quên mật khẩu (FE cần hai trang)

1. **Trang xin liên kết** (ví dụ `/forgot-password`): nhập email, gọi `POST /auth/forgot-password`, hiện câu `message` trả về (cùng một câu cho mọi email). Có thể thêm đếm ngược trước khi cho bấm gửi lại.
2. **Trang `/reset-password`** (**đường dẫn này cố định**: liên kết trong email luôn trỏ tới `<địa chỉ FE>/reset-password?token=...`):
   - Đọc `token` từ query, rồi xóa nó khỏi thanh địa chỉ (ví dụ `history.replaceState`) để không lọt vào lịch sử hay header `Referer`.
   - Hiện ô mật khẩu mới (và ô nhập lại, kiểm khớp ở FE).
   - Gọi `POST /auth/reset-password`. **204**: báo thành công và chuyển về đăng nhập (mọi phiên cũ đã bị hủy). **400 `RESET_TOKEN_INVALID`**: báo "liên kết không dùng được hoặc đã hết hạn" kèm nút xin liên kết mới. **400 `VALIDATION_FAILED`**: hiện lỗi dưới ô mật khẩu, người dùng nhập lại với cùng liên kết.

### Đổi mật khẩu (trong trang tài khoản)

Hai ô: mật khẩu hiện tại, mật khẩu mới. Gọi `POST /auth/change-password`. **204**: báo thành công, người dùng **vẫn đăng nhập**; thiết bị khác bị đăng xuất, nên nên nói rõ "các thiết bị khác sẽ phải đăng nhập lại". `CURRENT_PASSWORD_WRONG`: báo ở ô mật khẩu hiện tại.

### Quản lý nhà trọ (chủ trọ)

1. **Trang danh sách**: gọi `GET /properties` (phân trang), hiện tên, `fullAddress`, `listingCount` và nút sửa, xóa. Chưa có nhà trọ thì mời tạo nhà trọ đầu tiên. Chỉ hiện cho tài khoản có quyền `property:read` (kiểm `permissions` của `/auth/me`).
2. **Biểu mẫu tạo và sửa** (dùng chung một biểu mẫu):
   - Tên, ô **số nhà và tên đường** (`addressText`), ô chọn **phường hoặc xã** từ `GET /wards` (gửi `code`), và dòng chỉ-đọc hiện tên tỉnh hoặc thành phố đi theo phường đã chọn (`provinceName`). **Không có ô quận huyện.**
   - Phí: tối đa 6 dòng, mỗi loại phí chỉ chọn một lần (ẩn loại đã chọn khỏi danh sách), mỗi dòng gồm giá, đơn vị tính và ghi chú tùy chọn.
   - Tiện ích: nhiều ô chọn từ `GET /amenities` (gửi `key`).
   - Tọa độ (không bắt buộc): nếu có thì phải đủ cả vĩ độ và kinh độ, nằm trong khu vực thành phố (hai khung ở 6.17) và gần phường đã chọn. **FE tự ghim**: dùng dịch vụ bản đồ của FE để đổi địa chỉ thành điểm và cho chủ trọ kéo ghim; backend không tìm tọa độ từ địa chỉ. Khi chủ trọ chọn phường, **zoom bản đồ về `bounds` của phường** (`GET /wards`, mục 6.15) và giới hạn chỗ ghim trong hộp đó: ghim trong `bounds` thì luôn được nhận. Phường có `bounds: null` thì chỉ zoom về cả thành phố. Gặp 400 `COORDINATE_OUT_OF_AREA` hoặc `COORDINATE_FAR_FROM_WARD` thì đánh dấu cả hai ô tọa độ, hiện `message`, mời ghim lại hoặc bỏ tọa độ. **Khi sửa nhà trọ và đổi ô chọn phường**, gửi kèm tọa độ mới trong `bounds` của phường mới (hoặc `latitude` và `longitude` đều `null`); nếu chỉ gửi `wardCode` mà tọa độ đang lưu không hợp phường mới thì nhận `COORDINATE_FAR_FROM_WARD` với câu "tọa độ đang lưu ...".
   - Khi sửa, gửi lại **toàn bộ** `fees` và `amenityKeys` (backend thay cả danh sách). Chỉ gửi các trường người dùng đã đổi cũng được.
3. **Xóa**: hỏi xác nhận; gặp 409 `PROPERTY_HAS_LISTINGS` thì báo phải xóa các tin trước.
4. Lỗi `VALIDATION_FAILED` hiện dưới từng ô theo `errors[].field`; với phí, `field` có dạng `fees.0.price` (số thứ tự trong mảng đã gửi).

### Đăng và quản lý tin (chủ trọ)

0. **Dải trạng thái dùng thử** đầu trang quản lý tin: gọi `GET /me/membership` (6.25) và hiện "Còn N ngày dùng thử · đang hiện X trên Y tin". `state` là `plan` thì hiện "Gói <planName> đến hết ngày <endsAt> · đang hiện X trên Y tin" (thêm "đã trả đến <paidUntil>" khi `paidUntil` khác `endsAt`); `state` là `expired` thì đổi thành lời mời mua gói. `overLimitCount` lớn hơn 0 thì hiện cảnh báo có tin đang bị ẩn khỏi khách. Gọi lại sau mỗi lần đăng, ẩn, hiện, xóa.
1. **Trang quản lý tin**: `GET /me/listings` (lọc theo `status` nếu muốn), mỗi dòng hiện ảnh bìa, tiêu đề, giá, `fullAddress`, `viewCount` và nhãn trạng thái. Với tin `visible` mà `isPublic` là `false`, thêm nhãn "Đang bị ẩn bớt vì vượt hạn mức" (hoặc "Hết dùng thử và chưa có gói"), đừng hiện như một tin đang chạy bình thường. Nút theo trạng thái: `visible` có "Ẩn"; `hidden_by_owner` có "Hiện"; `hidden_by_admin` **không có nút Hiện**, thay bằng nhãn "Bị quản trị viên ẩn" kèm `moderationReason`.
2. **Đăng tin** từ trang một nhà trọ (hoặc chọn nhà trọ trước): biểu mẫu tiêu đề, mô tả, giá, diện tích, tiền cọc và ngày vào ở (không bắt buộc), **cộng ô chọn từ 1 đến 5 ảnh** (bắt buộc ít nhất 1; ảnh đầu là ảnh bìa, nên cho người dùng sắp thứ tự ảnh **trước khi gửi** vì chưa có API đổi thứ tự). Gọi `POST /properties/:propertyId/listings` bằng `FormData` (6.18), **khóa nút Đăng trong lúc gửi** (không có khóa chống trùng). Một ảnh sai thì cả bài chưa được đăng: dùng `errors[].field` (`images.N`) để đánh dấu đúng ảnh sai. **Tin hiện ngay**, nên sau khi thành công có thể mở luôn trang công khai `/<slug>-<code>` cho chủ trọ xem. Chưa có nhà trọ thì dẫn đi tạo nhà trọ trước.
3. **Sửa tin**: mở biểu mẫu bằng `GET /me/listings/:id`, gửi `PATCH` các trường đã đổi (cho phép sửa cả khi tin đang ẩn, kể cả bị admin ẩn). Muốn bỏ tiền cọc hoặc ngày vào ở thì gửi `null`.
4. **Xóa tin**: hỏi xác nhận, `DELETE`. Muốn xóa nhà trọ thì phải xóa hết tin của nó trước.
5. Gặp 409 `LISTING_STATE_INVALID` hoặc 403 `LISTING_HIDDEN_BY_ADMIN` ở nút ẩn, hiện: tải lại tin để lấy trạng thái thật (có thể admin vừa ẩn).
6. **Hạn mức** (đăng tin và nút "Hiện"): gặp 403 `LISTING_QUOTA_REACHED` thì báo "bạn đã dùng hết số tin được hiện, hãy ẩn hoặc xóa bớt một tin" và giữ nguyên biểu mẫu để người dùng không mất chữ đã nhập; gặp 403 `MEMBERSHIP_REQUIRED` thì báo kỳ dùng thử đã hết kèm nút "Mua gói" dẫn tới trang bảng giá (mục "Bảng giá gói" bên dưới); mua xong đăng được ngay. **Không** coi hai lỗi này là lỗi hệ thống, và **không** thử lại tự động. Khi hết dùng thử vẫn cho ẩn, sửa, xóa tin và quản lý nhà trọ bình thường.

7. Tin `visible` vẫn có thể không hiện công khai: chủ trọ hết dùng thử và hết gói, hoặc tin đăng sau bị ẩn bớt vì vượt hạn mức (6.19). **Đừng suy ra từ `status` rằng tin đang hiện với khách; đọc `isPublic`** (6.18), có ở mọi phản hồi tin của chủ trọ.
8. **Ảnh của tin**: các ảnh đầu gửi cùng lúc đăng tin (bước 2); bước này là **thêm ảnh sau** cho tin đã đăng (trong biểu mẫu sửa tin và trang quản lý tin): nút "Thêm ảnh" mở hộp chọn tệp (`accept="image/jpeg,image/png,image/webp"`), gửi **từng ảnh một** bằng `POST /listings/:id/images` (6.28), hiện ảnh từ `url` trả về. Lấy danh sách ảnh từ `images[]` của `GET /me/listings/:id`, mỗi ảnh có nút "Xóa" gọi `DELETE /listings/:id/images/:imageId`; **khi tin chỉ còn 1 ảnh thì tắt nút "Xóa" của ảnh đó** (kèm gợi ý "tải ảnh mới lên trước rồi mới xóa ảnh này") và vẫn xử lý 409 `LISTING_IMAGE_REQUIRED` bằng `message` của backend (có thể gặp khi hai tab cùng xóa). Muốn thay ảnh duy nhất: tải ảnh mới lên rồi xóa ảnh cũ. Ẩn nút thêm khi đã đủ 5 ảnh, nhưng vẫn xử lý 409 `LISTING_IMAGE_LIMIT`, 400 `IMAGE_INVALID` và 413 `PAYLOAD_TOO_LARGE` bằng `message` của backend. Kiểm dung lượng ở FE trước khi gửi nếu muốn (mặc định 5 MiB).

### Màn hình thống kê (chủ trọ)

1. Chỉ hiện mục "Thống kê" khi `user.accountType === 'landlord'` và `permissions` có `statistic:read` (hoặc `statistic:manage` ở token cũ). Gọi `GET /me/statistics` (6.42) không tham số để lấy 30 ngày gần nhất.
2. Bộ chọn khoảng ngày gửi `from` và `to` (`YYYY-MM-DD`, giờ Việt Nam), tối đa 366 ngày. Lỗi 400 ở trường `to` nghĩa là `from` sau `to` hoặc khoảng quá dài.
3. Dựng thẻ tin theo trạng thái từ `listings`, thẻ lượt xem từ `views.inRange` (mũi tên theo dấu của `changePercent`; `null` thì hiện "mới" hoặc dấu gạch), danh sách `views.top`, và biểu đồ từ `series` (đã đủ ngày, vẽ thẳng, không tự điền; bốn cột `views`, `newFavorites`, `newFollowers`, `newConversations` cho bốn đường hay bốn biểu đồ nhỏ).
4. Chủ trọ đăng nhập từ trước khi có API này gặp 403: refresh token rồi gọi lại một lần.
5. Thẻ **quan tâm** từ `interest` (lưu mới, theo dõi mới kèm phần trăm đổi, hai tổng bên cạnh); thẻ **đánh giá** từ `ratings` (hai điểm đặt cạnh nhau và gắn nhãn rõ "chủ trọ" và "các phòng", `average` là `null` thì hiện "chưa có đánh giá"); thẻ **chat** từ `chat` (số cuộc mới, tỉ lệ trả lời kèm điểm đổi, số chưa đọc; `replyRate` là `null` thì hiện dấu gạch); thẻ **chi tiêu** từ `spending` (ghi rõ "thanh toán thử").
6. Thêm chú thích nhỏ cho hai điều dễ gây hiểu nhầm: số lưu và theo dõi mới của kỳ cũ có thể giảm về sau, và `repliedConversations` tính theo ngày mở cuộc nên tăng dần khi chủ trọ trả lời muộn.

### Màn hình tổng quan (admin)

1. Chỉ hiện mục "Tổng quan" khi `user.accountType === 'admin'`. Gọi `GET /statistics/overview` (6.43) không tham số để lấy 30 ngày gần nhất. Gặp 403 `PERMISSION_DENIED` thì ẩn mục này (người dùng không phải admin); gặp 403 `ACCOUNT_LOCKED` thì đăng xuất.
2. Bộ chọn khoảng ngày gửi `from` và `to` (`YYYY-MM-DD`, giờ Việt Nam), tối đa 366 ngày, giống màn hình thống kê của chủ trọ. Lỗi 400 ở trường `to` nghĩa là `from` sau `to` hoặc khoảng quá dài.
3. Dựng khối **tài khoản** từ `accounts` (ba loại, mỗi loại hoạt động và bị khóa) cùng thẻ đăng ký mới từ `accounts.registered` (mũi tên theo dấu của `changePercent`; `null` thì hiện "mới" hoặc dấu gạch). Dựng khối **chủ trọ** từ `landlords` (ba nhóm: có gói, dùng thử, hết kỳ). Dựng khối **tin** từ `listings` (ba trạng thái, `public` và `visibleButNotPublic`, thẻ tin mới từ `listings.created` và bảng hay biểu đồ cột `createdByWard`). Dựng khối **tương tác** từ `engagement` (bảy thẻ có mũi tên theo `changePercent`: lượt xem, cuộc trò chuyện, tin nhắn, đánh giá chủ trọ, đánh giá phòng, theo dõi, lưu; hai loại đánh giá để hai thẻ riêng, đừng gộp). Biểu đồ từ `series` (đã đủ ngày, vẽ thẳng; mười cột, nên gom thành vài biểu đồ nhỏ: người dùng mới `newLandlords` và `newTenants`, tin mới `newListings`, lượt xem `views`, chat `newConversations` và `newMessages`, đánh giá `newLandlordReviews` và `newRoomReviews`, quan tâm `newFollows` và `newFavorites`).
4. Dựng dải **cần xử lý** từ `toHandle` (tin, đánh giá chủ trọ và đánh giá phòng đang bị admin ẩn), mỗi số là một nút dẫn tới danh sách kiểm duyệt tương ứng (`GET /moderation/reviews` và `GET /moderation/listing-reviews` kèm `status=hidden_by_admin`); số bằng 0 thì hiện "không có gì cần xử lý". Dải này không đổi theo bộ chọn khoảng ngày.
5. **Chỉ các số theo kỳ mới có mũi tên tăng giảm.** Số tài khoản, ba nhóm chủ trọ, ba trạng thái tin, `public`, `createdByWard` và `toHandle` là số của lúc đọc, hiện số thường.
6. Thêm chú thích nhỏ cho điều dễ gây hiểu nhầm: số lưu và theo dõi của kỳ cũ có thể giảm về sau, và số đánh giá, theo dõi ở màn hình này gồm cả dòng đang bị ẩn hay của tài khoản bị khóa nên có thể lớn hơn số chủ trọ nhìn thấy ở màn hình của họ.

### Tìm trọ (khách và người tìm trọ)

1. **Trang danh sách**: `GET /listings` với ô tìm kiếm (`q`), ô chọn phường (`wardCode` lấy từ `GET /wards`), khoảng giá (`minPrice`, `maxPrice`) và kiểu sắp xếp (`sort`). Phân trang theo mục 2. Chỉ có tin tóm tắt, **không có số điện thoại**. Hiện `fullAddress` thẳng.
2. **Trang chi tiết** (địa chỉ `/<slug>-<code>`): gọi `GET /listings/:slugCode`, **gửi kèm access token nếu đã đăng nhập** để thấy số điện thoại. Khách thì thay chỗ số bằng nút "Đăng nhập để xem số điện thoại". Nếu `slug` trả về khác `slug` trên địa chỉ thì thay địa chỉ trên thanh địa chỉ (`history.replaceState`). 404 thì báo "tin không còn".
3. Số lượt xem hiện ở `viewCount`. Đừng tự cộng ở FE: backend đã tính theo người xem trong 30 phút.
4. **Ảnh**: dùng `coverImageUrl` làm ảnh nhỏ ở danh sách và `images[]` làm thư viện ở trang chi tiết, nối `url` với địa chỉ API rồi gán vào `<img src>` (không cần token). `coverImageUrl` là `null` thì hiện ảnh thay thế. Ảnh trả 404 (tin vừa bị ẩn hay hết hạn mức) thì ẩn ô ảnh chứ đừng coi là lỗi hệ thống.

### Hồ sơ chủ trọ (khách và người tìm trọ)

1. **Mở từ tên chủ trọ** ở danh sách và chi tiết tin (`landlord.id`): gọi `GET /landlords/:id`, **gửi kèm access token nếu đã đăng nhập** để biết `isFollowing`. 404 thì báo "không tìm thấy chủ trọ".
2. Hiện `name` (`null` thì ghi "Chủ trọ"), `joinedAt`, `followerCount`, `totalViewCount`, `publicListingCount`, và điểm sao: `ratingAverage` kèm `reviewCount` ("4,3 (12 đánh giá)"); `reviewCount` là 0 thì ghi "Chưa có đánh giá", đừng hiện 0 sao.
3. **Nút theo dõi**: người tìm trọ bấm thì `POST /landlords/:id/follow`, bấm lại thì `DELETE`. Mỗi lần gán thẳng hồ sơ trả về vào trang (có `isFollowing` và `followerCount` mới). Khách thì dẫn tới đăng nhập; chủ trọ, admin và hồ sơ của chính mình thì ẩn nút (mục 6.32).
4. **Danh sách tin dưới hồ sơ**: gọi `GET /landlords/:id/listings` (phân trang, **gửi kèm access token nếu đã đăng nhập** để có `isFavorite`), vẽ bằng đúng thẻ tin của trang tìm trọ, kể cả nút tim (mục 6.19 và 6.33). Đây là API riêng nên có thể gọi song song với hồ sơ; hai lệnh cùng nhận 404 `LANDLORD_NOT_FOUND` thì báo "không tìm thấy chủ trọ". `total` bằng `publicListingCount`, nên dùng làm tiêu đề "N tin đang hiện". Danh sách rỗng thì hiện "Chủ trọ chưa có tin nào đang hiện". Không có bộ lọc hay sắp xếp ở trang này.
5. **Đánh giá dưới hồ sơ** (mục 6.40, nhất là "năm điều dễ sai"): chờ phiên xong lượt khôi phục đầu tiên (không gọi khi còn `loading`), rồi gọi `GET /landlords/:id/reviews` (phân trang bằng tham số URL riêng, ví dụ `reviewPage`; **gửi kèm access token nếu là `user`** để có `isMine`; id người dùng nằm trong khóa truy vấn), bỏ các phần tử `isMine === true` vì đánh giá của mình nằm ở thẻ ghim, vẽ sao, `author.name` (`null` thì ghi "Người dùng"), nhận xét (**escape**, giữ xuống dòng) và ngày. Chỉ tài khoản `tenant` có `review:read` gọi thêm `GET /landlords/:id/review`: `review` khác `null` thì ghim đánh giá của mình lên đầu kèm nút sửa, xóa (`PATCH`, `DELETE`) và, nếu `status` là `hidden_by_admin`, nhãn "bị quản trị viên ẩn" kèm `hiddenReason` (khi đó chỉ còn nút xóa); `canReview` là `true` thì hiện biểu mẫu chọn 1 đến 5 sao và ô nhận xét (tối đa 1000 ký tự) gửi `POST`; cả hai không thì ẩn biểu mẫu hoặc ghi "Nhắn tin với chủ trọ và đợi họ trả lời để đánh giá". Gặp 403 `REVIEW_NOT_ELIGIBLE` hay 409 `REVIEW_ALREADY_EXISTS` thì tải lại `GET /landlords/:id/review` rồi vẽ lại. Chủ trọ (kể cả hồ sơ của chính mình), admin và khách không có khối này và không gọi API đó.

### Đánh giá phòng trên chi tiết tin (khách và người tìm trọ)

1. **Trên trang chi tiết tin** (6.20), dưới phần mô tả: hiện điểm của phòng bằng `ratingAverage` kèm `reviewCount` ("4,3 (12 đánh giá)"); `reviewCount` là 0 thì ghi "Chưa có đánh giá", đừng hiện 0 sao. Dựng JSON-LD `aggregateRating` từ hai số này khi `reviewCount` lớn hơn 0. Giữ `id` của chi tiết: các API đánh giá phòng dùng `id` (UUID), không dùng `slug-mã`.
2. **Danh sách đánh giá** (mục 6.41, nhất là "các điều dễ sai"): chờ phiên xong lượt khôi phục đầu tiên (không gọi khi còn `loading`), rồi gọi `GET /listings/:id/reviews` (phân trang bằng tham số URL riêng; **gửi kèm access token nếu là `user`** để có `isMine`; id người dùng và id tin nằm trong khóa truy vấn). Bỏ các phần tử `isMine === true` vì đánh giá của mình nằm ở thẻ ghim. Vẽ sao, `author.name` (`null` thì ghi "Người dùng"), nhận xét (**escape**, giữ xuống dòng) và ngày.
3. **Khối viết đánh giá chỉ cho tài khoản `tenant` có `review:read`**: gọi `GET /listings/:id/review`. `review` khác `null` thì ghim đánh giá của mình lên đầu kèm nút sửa, xóa (`PATCH`, `DELETE`) và, nếu `status` là `hidden_by_admin`, nhãn "bị quản trị viên ẩn" kèm `hiddenReason` (khi đó chỉ còn nút xóa). `canReview` là `true` thì hiện biểu mẫu chọn 1 đến 5 sao và ô nhận xét (tối đa 1000 ký tự) gửi `POST`. Cả hai không thì ghi "Nhắn tin cho chủ trọ về tin này và đợi họ trả lời để đánh giá phòng" kèm nút nhắn tin (6.39). Gặp 403 `LISTING_REVIEW_NOT_ELIGIBLE` hay 409 `LISTING_REVIEW_ALREADY_EXISTS` thì tải lại `GET /listings/:id/review` rồi vẽ lại. Chủ trọ (kể cả chủ của tin), admin và khách không có khối này và không gọi API đó.
4. **Sau `POST`, `PATCH`, `DELETE`**: gán kết quả vào thẻ ghim (`DELETE` thì xóa thẻ), rồi tải lại danh sách và chi tiết tin (`reviewCount`, `ratingAverage` đã đổi).
5. **Tin vừa biến khỏi công khai** (ẩn, hết hạn mức...): chi tiết 404 thì cả khối đánh giá biến mất cùng trang; một API đánh giá 404 `LISTING_NOT_FOUND` khi trang đang mở thì tải lại chi tiết.

### Lưu tin yêu thích (người tìm trọ)

1. **Nút tim** trên mỗi thẻ tin (6.19) và trên trang chi tiết (6.20). Tô theo `isFavorite`: `true` là tim đầy, `false` là tim rỗng, `null` (khách) là tim rỗng nhưng bấm thì dẫn tới đăng nhập. Gửi kèm access token khi gọi danh sách và chi tiết để có cờ.
2. **Bấm tim**: `isFavorite` đang `false` thì gọi `POST /listings/:id/favorite`, đang `true` thì gọi `DELETE`. Khóa nút trong lúc gửi, rồi gán `isFavorite` bằng kết quả trả về. 404 `LISTING_NOT_FOUND` ở `POST` thì báo "tin không còn" và bỏ thẻ khỏi danh sách.
3. **Trang "Tin đã lưu"**: `GET /me/favorites` (phân trang), vẽ thẻ như danh sách tìm trọ và hiện `favoritedAt` ("đã lưu ngày ..."). Bấm tim trên thẻ thì `DELETE` rồi bỏ thẻ khỏi trang. Danh sách rỗng thì mời đi xem tin.
4. Chủ trọ và admin không có nút tim (mục 6.33).

### Bảng giá gói (khách và chủ trọ)

1. **Trang bảng giá**: gọi `GET /plans` (công khai, không cần token), vẽ mỗi gói một thẻ: tên, giá (định dạng đồng), "tối đa N tin", "N ngày". Đã xếp giá tăng dần.
2. Nút "Mua" (chỉ với chủ trọ đã đăng nhập) gọi `POST /orders` với `planId` của thẻ, rồi chuyển sang bước xác nhận đơn. Khách chưa đăng nhập thì dẫn đi đăng nhập; người tìm trọ và admin không có nút "Mua" (sẽ nhận 403). Thanh toán xong thì gọi lại `GET /me/membership` (6.25): có `state = plan`, chủ trọ đăng được ngay và tin hiện lại với khách ngay.
3. **Bước xác nhận đơn**: hiện `planName`, `price`, `maxListings`, `durationDays` của đơn (bản chốt) và nút "Thanh toán thử" gọi `POST /orders/:id/pay`; nút "Hủy đơn" gọi `POST /orders/:id/cancel`. Khóa nút khi đang gửi. Thanh toán xong hiện `endsAt` ("gói đến hết ngày ..."). Gặp 409 `PLAN_INACTIVE` thì báo "gói đã ngừng bán" và cho chọn lại.
4. **Lịch sử đơn**: `GET /orders` (phân trang, mới nhất trước), mỗi dòng hiện `code`, `planName`, `price`, `status`, và `startsAt`, `endsAt` khi đã trả. Đơn `pending` có nút "Tiếp tục thanh toán" và "Hủy".
5. Chỗ dẫn tới trang này: nút "Mua gói" ở lỗi `MEMBERSHIP_REQUIRED` (6.18) và dải trạng thái khi `state` là `expired` (6.25). Chủ trọ đang có gói cũng có thể vào để gia hạn: kỳ mới nối vào cuối, nên bước xác nhận đơn hiện "gói mới bắt đầu sau khi gói hiện tại hết, vào <`paidUntil`>".
6. **Gói đang chạy** (trang tài khoản hoặc dải trạng thái): đọc `subscription` của `GET /me/membership` (6.25), hiện `planName`, "còn `daysLeft` ngày", "đã trả đến `paidUntil`" và hạn mức `listingLimit`.

### Trang hồ sơ cá nhân (mọi người đã đăng nhập)

1. **Mở trang**: gọi `GET /me/profile` (6.35) để điền biểu mẫu: tên và số điện thoại sửa được; email, loại tài khoản và ngày tham gia (`createdAt`) chỉ đọc.
2. **Lưu**: gọi `PATCH /me/profile` với các ô đã đổi. Thành công thì dùng thẳng phản hồi để cập nhật giao diện (tên ở thanh trên cùng...); không cần đăng nhập lại.
3. **Người đăng bài**: ô số điện thoại bắt buộc, không có nút xóa số. Gặp 409 `PHONE_TAKEN` thì báo ở ô số ("số này đã có người đăng bài khác dùng"). Nhắc rằng số này là số liên hệ hiện trên mọi tin của họ. **Người tìm trọ**: ô số không bắt buộc; muốn xóa số thì gửi `null`.
4. Gặp 400 `VALIDATION_FAILED` thì báo theo `errors[].field`. Gặp 403 `ACCOUNT_LOCKED` hoặc 401 thì đưa về trang đăng nhập. Gặp 429 thì đọc `Retry-After`.
5. Chưa có đổi email, ảnh đại diện, xóa tài khoản: đừng làm nút cho các việc này.

### Màn hình admin

- **Chỉnh quyền loại tài khoản**: lấy `GET /permissions` (danh mục) và `GET /account-types` (quyền hiện tại). Vẽ ma trận hành động theo module cho `landlord` và `tenant`. Tắt (không cho chọn) mọi hành động trong `adminActions`. Khi lưu, gửi **toàn bộ** danh sách đang chọn bằng `PATCH /account-types/:key`. Nên ghi chú: người dùng đang đăng nhập nhận quyền mới trong tối đa 15 phút hoặc khi họ refresh.
- **Danh sách người dùng**: bảng lấy từ `GET /users` (phân trang, mục 6.34) với ô tìm kiếm `q` (email, tên hoặc số điện thoại, gõ tên phải đúng dấu), bộ lọc loại tài khoản (`accountType`) và trạng thái (`status`). Mỗi dòng hiện tên, email, số điện thoại, loại, ngày đăng ký, nhãn `active` hoặc `locked` và, khi bị khóa, `lockedReason`. Dòng đang `active` có nút "Khóa", dòng `locked` có nút "Mở khóa"; cả hai mở hộp nhập **lý do bắt buộc** rồi gọi `POST /users/:id/lock` hay `unlock` bằng `id` của dòng (6.10, 6.11). Phản hồi của hai API này **không có `lockedReason` và `createdAt`** nên sau khi gọi, tải lại danh sách hoặc tự ghép `status` mới và lý do vừa nhập vào dòng. Tài khoản admin cũng hiện trong danh sách; khóa chính mình là 409 `CANNOT_LOCK_SELF`, nên ẩn nút ở dòng của chính admin đang đăng nhập. API này kiểm lại admin mỗi lần gọi: gặp 403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập.
- **Khóa, mở khóa**: bắt nhập **lý do** (bắt buộc cả khóa lẫn mở khóa). Khóa xong thì người đó mất phiên ngay. Id của người cần khóa lấy từ danh sách người dùng ngay phía trên (6.34).
- **Quản lý gói**: bảng lấy từ `GET /plans/all` (phân trang), hiện cả gói đã tắt với nhãn "Đã ngừng bán". Biểu mẫu tạo và sửa dùng chung: tên, giá, số tin, số ngày, công tắc "Đang bán"; giới hạn ô nhập theo mục 6.26. Công tắc đổi `isActive` bằng `PATCH`. Nút xóa hỏi xác nhận; gặp 409 `PLAN_IN_USE` thì báo "gói đã có đơn, hãy tắt thay vì xóa". Gặp 409 `PLAN_NAME_TAKEN` thì báo ở ô tên (mục 6.26).
- **Tham số hệ thống**: một trang nhỏ với hai ô số: lấy `GET /settings`, mỗi dòng một ô nhập có giới hạn `min` và `max` lấy từ phản hồi, nút lưu gọi `PATCH /settings/:key` cho từng khóa (mục 6.24). Hiện `updatedAt` và `updatedBy` để biết ai sửa lần cuối. Nên ghi chú: đổi số ngày chỉ áp cho chủ trọ đăng ký sau đó.
- **Kiểm duyệt tin**: bảng lấy từ `GET /moderation/listings` (phân trang) với ô tìm kiếm `q`, bộ lọc `status` và `landlordId` (mục 6.29). Mỗi dòng hiện ảnh bìa, tiêu đề, tên chủ trọ, `fullAddress`, `viewCount` và nhãn trạng thái. Tin `visible` hoặc `hidden_by_owner` có nút "Ẩn"; tin `hidden_by_admin` có nút "Gỡ ẩn" và hiện `moderationReason`. Cả hai nút mở hộp nhập **lý do bắt buộc** (1 đến 500 ký tự) trước khi gửi. Sau khi gọi, thay dòng bằng Mục kiểm duyệt trả về; gặp 409 `LISTING_STATE_INVALID` thì tải lại dòng (có thể chủ trọ hoặc admin khác vừa đổi). Nhắc admin: gỡ ẩn **không** tự hiện tin, chủ trọ phải bấm "Hiện". Chưa có màn hình lịch sử kiểm duyệt (mục 9).
- **Danh mục phường, xã và tiện ích**: hai bảng nhỏ lấy từ `GET /wards` và `GET /amenities`, mỗi bảng có nút thêm, đổi tên và xóa (mục 6.30). Ô mã phường đúng 5 chữ số, mã tỉnh đúng 2 chữ số, khóa tiện ích chữ thường, số, gạch dưới; **không có ô quận huyện**. Mã và khóa chỉ nhập lúc tạo, sau đó chỉ cho đổi tên. Tạo gặp 409 `CATALOG_CODE_TAKEN` thì báo ở ô mã; xóa gặp 409 `CATALOG_IN_USE` thì báo "đang có nhà trọ dùng, không xóa được" (gợi ý đổi tên thay vì xóa).
- **Đơn mua gói của mọi chủ trọ**: bảng lấy từ `GET /orders/all` (phân trang, mục 6.37) với bộ lọc trạng thái (`status`), chủ trọ (`landlordId`, chọn từ danh sách người dùng ở 6.34), gói (`planId`, chọn từ `GET /plans/all`) và hai ô ngày `from`, `to` (ngày tạo đơn, giờ Việt Nam). Mỗi dòng hiện mã đơn (`code`), tên gói, giá đã chốt, trạng thái, ngày tạo, ngày trả, kỳ gói, cùng tên và email chủ trọ (`name` có thể `null`: hiện email). Đặt hai ô lấy từ `summary` phía trên bảng: "Số đơn đã trả" và "Tổng tiền đã trả" của **đúng bộ lọc đang chọn** (không phải của riêng trang đang xem), kèm nhãn "thanh toán thử". Đổi bộ lọc thì về trang 1. Gặp 403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập.
- **Doanh thu**: một trang nhỏ lấy từ `GET /orders/revenue` (mục 6.38) với hai ô ngày `from`, `to` (ngày **trả**, giờ Việt Nam) và công tắc "Theo ngày" hay "Theo tháng" (`groupBy`). Đặt ba phần: ô tổng (`paidAmount`, `paidCount`) kèm nhãn "thanh toán thử"; bảng hoặc biểu đồ cột "theo gói" từ `byPlan`; biểu đồ "theo thời gian" từ `series`. `series` thưa, nên điền ngày hay tháng không có đơn bằng 0 trước khi vẽ. Số ở đây có thể khác ô tổng của màn hình đơn (6.37) vì hai API lọc theo hai loại ngày khác nhau (ngày trả và ngày tạo); ghi chú ngay trên màn hình. Đổi khoảng ngày hay cách gom thì gọi lại API. Đặt thêm một nút **"Tải Excel"** gọi `GET /orders/revenue/export` (mục 6.45) với một ô chọn **loại kỳ** (khoảng ngày, một tháng, một quý, khoảng tháng, một năm, khoảng năm) và các ô tương ứng (ô ngày, ô tháng, ô quý kèm năm, ô năm); gửi `type` cùng đúng các tham số của loại đó, không gửi tham số của loại khác. Nút này có ô chọn riêng, không dùng hai ô ngày `from`, `to` ở trên. FE không tự tính ngày cuối tháng hay quý: server tính. FE tự đặt tên file theo bảng tên file ở mục 6.45. Kỳ tháng, quý hay năm đang diễn ra cho số chưa đầy đủ: nên ghi chú cạnh nút.
- **Thống kê đơn mua gói**: một hàng bốn thẻ lấy từ `GET /orders/statistics` (mục 6.47) với hai ô ngày `from`, `to` (không chọn gì thì để API lấy 30 ngày kết thúc hôm nay, rồi lấy `period` trong phản hồi điền lại hai ô). Bốn thẻ: "Doanh thu" (`revenue`) và "Đơn đã trả" (`paidOrders`), "Đơn chờ" (`pendingOrders`) và "Đơn hủy" (`cancelledOrders`). Mỗi thẻ hiện `value` thật to, bên dưới là `changePercent` (mũi tên lên khi dương, xuống khi âm, "không đổi" khi `0`) và dòng nhỏ "kỳ trước: `previous`", kèm khoảng `previousFrom` đến `previousTo`. **`changePercent` là `null` thì hiện "chưa có số kỳ trước"**, không hiện 0% hay vô cực. **FE không tự trừ hay tự chia**, chỉ hiển thị. Ghi chú ngay trên màn hình hai điều: hai thẻ đầu tính theo **ngày trả** còn hai thẻ sau tính theo **ngày tạo** và trạng thái hiện tại (nên bốn số không cộng lại thành "số đơn tạo trong kỳ"); đơn hủy gồm cả đơn tự hủy khi chủ trọ mua đơn mới. Đặt nhãn "thanh toán thử" cạnh thẻ doanh thu. Đặt cạnh màn hình Doanh thu (6.38): hai API dùng chung kiểu ô ngày nhưng ô của 6.38 có thể bỏ trống, còn API này luôn có khoảng (mặc định 30 ngày); số ở thẻ "Doanh thu" bằng ô tổng của 6.38 khi chọn đúng hai ngày đó. Gặp 400 thì báo theo `errors[].field` (`from sau to` và khoảng quá 366 ngày đều báo ở `to`), 403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập.
- **Doanh thu theo từng chủ trọ**: một bảng đặt ngay dưới bốn thẻ của thống kê đơn, dùng **cùng hai ô ngày** (đổi ngày thì gọi lại cả hai API với cùng `from`, `to`). Lấy từ `GET /orders/revenue/landlords` (mục 6.48), phân trang bằng `page` và `pageSize` (mặc định 20, tối đa 50); lấy `period` trong phản hồi để điền lại hai ô ngày khi chưa chọn. Mỗi dòng hiện: thứ hạng (tự đánh số theo vị trí, nhớ cộng `(page − 1) × pageSize`), tên và email chủ trọ (`name` có thể `null`: hiện email), "Số đơn" (`paidCount`), "Doanh thu" (`revenue.value`) kèm `changePercent` và dòng nhỏ "kỳ trước: `revenue.previous`" (**`changePercent` là `null` thì hiện "chưa có số kỳ trước"**), "Tỉ trọng" (`sharePercent`, `null` thì để trống), "Trả lần cuối" (`lastPaidAt`, đổi sang giờ Việt Nam khi hiển thị) và "Gói đang dùng" (`currentPlan.name`, `null` thì hiện "Chưa có gói"). **FE không tự trừ, tự chia hay tự sắp xếp**; thứ tự là thứ tự trả về. Dòng tổng đặt ở chân bảng lấy từ `summary` (không cộng từ trang hiện tại, vì trang chỉ là một phần của bảng), cùng `total` cho bộ phân trang. Ghi chú trên màn hình ba điều: bảng chỉ có chủ trọ **đã trả trong kỳ này** (chủ trọ chỉ trả ở kỳ trước không có dòng), "Gói đang dùng" là gói **hôm nay** chứ không phải gói lúc trả, và tỉ trọng có thể không cộng đúng 100%. Đặt nhãn "thanh toán thử". Chủ trọ đã khóa vẫn có dòng, nên có thể hiện thêm nhãn nếu bạn muốn nối sang danh sách người dùng (6.34); API này không trả trạng thái khóa. Số ở chân bảng bằng thẻ "Doanh thu" và "Đơn đã trả" của 6.47 khi chọn đúng hai ngày đó. Gặp 400 thì báo theo `errors[].field`, 403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập.
- **Kiểm duyệt đánh giá**: bảng lấy từ `GET /moderation/reviews` (phân trang) với bộ lọc `status`, `landlordId`, `authorId` (mục 6.40). Mỗi dòng hiện số sao, nhận xét, tên người viết và chủ trọ (bấm vào dẫn tới người dùng ở 6.34 theo `author.id` và `landlord.id`), ngày viết và nhãn trạng thái. Dòng `visible` có nút "Ẩn"; dòng `hidden_by_admin` có nút "Gỡ ẩn" và hiện `hiddenReason`. Cả hai nút mở hộp nhập **lý do bắt buộc** (1 đến 500 ký tự) trước khi gửi. Sau khi gọi, thay dòng bằng phần tử trả về; gặp 409 `REVIEW_STATE_INVALID` thì tải lại dòng; gặp 404 `REVIEW_NOT_FOUND` thì bỏ dòng (người viết vừa xóa). Nhắc admin: gỡ ẩn đưa đánh giá thẳng về `visible`, không có bước nào của người viết. Chưa có tìm theo chữ trong nhận xét và chưa có màn hình lịch sử kiểm duyệt (mục 9).
- **Kiểm duyệt đánh giá phòng**: cùng khuôn với màn hình ngay trên nhưng là **một bảng riêng** (hoặc một tab riêng) lấy từ `GET /moderation/listing-reviews` (phân trang) với bộ lọc `status`, `listingId`, `authorId` (mục 6.41); **không có bộ lọc `landlordId`** (tham số lạ là 400). Mỗi dòng hiện số sao, nhận xét, tên người viết (bấm vào dẫn tới người dùng ở 6.34 theo `author.id`), **tiêu đề tin** (`listing.title`, bấm vào mở chi tiết công khai bằng `listing.code`: tin đang ẩn thì chi tiết 404, nên báo "tin không còn hiện công khai"), ngày viết và nhãn trạng thái. Dòng `visible` có nút "Ẩn"; dòng `hidden_by_admin` có nút "Gỡ ẩn" và hiện `hiddenReason`. Cả hai nút mở hộp nhập **lý do bắt buộc** (1 đến 500 ký tự) trước khi gửi. Sau khi gọi, thay dòng bằng phần tử trả về; gặp 409 `LISTING_REVIEW_STATE_INVALID` thì tải lại dòng; gặp 404 `LISTING_REVIEW_NOT_FOUND` thì bỏ dòng (người viết vừa xóa). Đừng dùng chung khóa truy vấn hay chung bảng với đánh giá chủ trọ: `id` của hai loại khác bảng, gọi nhầm route là 404.
- **Báo cáo tin**: bảng lấy từ `GET /moderation/listing-reports` (phân trang, mục 6.44), mặc định đặt bộ lọc `status=open` (việc cần xử lý), thêm bộ lọc `reason`, `listingId`, `reporterId`. Mỗi dòng hiện lý do (nhãn do FE đặt), ghi chú (escape), người báo (`reporter.name` hoặc email), **tiêu đề tin** kèm nhãn `listing.status` và nhãn "đã xóa" khi `listing.isDeleted`, `openReportCount` ("N báo cáo đang chờ" của cùng tin, bấm vào lọc theo `listingId`), ngày báo. Bấm vào dòng mở chi tiết (`GET /moderation/listing-reports/:id`, có `listing.description`). Có hai nút **"Đóng: đã xử lý"** (`resolve`) và **"Đóng: bác bỏ"** (`dismiss`), cả hai mở hộp nhập **ghi chú bắt buộc** (1 đến 500 ký tự). Với tin chưa ẩn, đặt thêm nút **"Ẩn tin"** (gọi `POST /moderation/listings/:id/hide` với `listing.id`, mục 6.29) cạnh các nút đóng: ẩn tin và đóng báo cáo là hai lần gọi riêng, không cái nào kéo theo cái kia. Sau khi đóng, thay dòng bằng phần tử trả về (đã có `resolution`); gặp 409 `LISTING_REPORT_STATE_INVALID` thì tải lại dòng (admin khác vừa đóng). Dòng đã đóng hiện `resolution.reason`, `resolution.resolvedBy.name` và `resolution.resolvedAt`, không còn nút đóng. API kiểm lại admin mỗi lần ghi: gặp 403 `ACCOUNT_LOCKED` hay 401 thì đưa về trang đăng nhập.

### Kịch bản demo (đi qua mọi tính năng)

Một lượt kể chuyện cho buổi demo, theo đúng thứ tự folder **23 Kịch bản demo** của Postman (mỗi bước là một request tự kiểm, chạy riêng được). Cần backend đã `seed` (xem "Chạy thử với backend trên máy" ở mục 2).

| Bước | Ai | Việc làm | API |
|---|---|---|---|
| 1 | Chủ trọ | Đăng ký (nhận kỳ dùng thử), xem hạn mức: 2 tin | `POST /auth/register`, `GET /me/membership` (6.1, 6.25) |
| 2 | Chủ trọ | Tạo nhà trọ, đăng tin thứ nhất kèm ảnh, tải thêm một ảnh, đăng tin thứ hai kèm ảnh | `POST /properties`, `POST /properties/:propertyId/listings`, `POST /listings/:id/images` (6.17, 6.18, 6.28) |
| 3 | Chủ trọ | Đăng tin thứ ba bị chặn: hết hạn mức dùng thử | 403 `LISTING_QUOTA_REACHED` (6.18) |
| 4 | Khách | Tìm tin, xem chi tiết (chưa thấy số điện thoại), xem ảnh | `GET /listings`, `GET /listings/:slugCode`, `GET /api/v1/media/public/<tệp>` (6.19, 6.20, 6.28) |
| 5 | Người tìm trọ | Đăng ký, xem chi tiết (thấy số điện thoại), lưu tin, xem tin đã lưu, theo dõi chủ trọ | `GET /listings/:slugCode` kèm token, `POST /listings/:id/favorite`, `GET /me/favorites`, `POST /landlords/:id/follow` (6.20, 6.33, 6.32) |
| 6 | Khách | Xem hồ sơ chủ trọ (số người theo dõi, số tin, lượt xem) và các tin đang hiện của chủ trọ | `GET /landlords/:id`, `GET /landlords/:id/listings` (6.31, 6.36) |
| 7 | Chủ trọ | Xem bảng giá, tạo đơn, thanh toán thử: `state` thành `plan`, đăng được tin thứ ba | `GET /plans`, `POST /orders`, `POST /orders/:id/pay`, `GET /me/membership` (6.26, 6.27, 6.25) |
| 8 | Admin | Tìm tin của chủ trọ, ẩn kèm lý do: tin biến khỏi công khai, chủ trọ thấy lý do và không tự hiện lại được; gỡ ẩn thì chủ trọ hiện lại | `GET /moderation/listings`, `POST /moderation/listings/:id/hide` và `/unhide`, `POST /listings/:id/show` (6.29, 6.23) |
| 9 | Admin | Tìm chủ trọ trong danh sách người dùng, khóa rồi mở khóa: tin và hồ sơ biến rồi trở lại | `GET /users`, `POST /users/:id/lock` và `/unlock` (6.34, 6.10, 6.11) |
| 10 | Admin | Xem đơn mua gói đã trả và thống kê doanh thu | `GET /orders/all`, `GET /orders/revenue` (6.37, 6.38) |

Mẹo khi demo:
- **Muốn có sẵn dữ liệu thay vì đi từng bước**: backend chạy `npm run seed:demo` (xem "Dữ liệu demo có sẵn" ở mục 2). Các cảnh dưới đây đã dựng sẵn bằng những tài khoản riêng (`mai.dang` hết quyền, `bao.pham` vượt hạn mức, `tam.vo` còn đơn chờ thanh toán).
- **Dựng cảnh "hết quyền"**: admin đặt `trial_days` thành `0` (6.24) rồi đăng ký một chủ trọ mới: hết dùng thử ngay, đăng tin bị 403 `MEMBERSHIP_REQUIRED` và mọi tin của họ biến khỏi công khai (6.1). Mua gói xong là hết.
- **Dựng cảnh "vượt hạn mức"**: admin hạ `trial_listing_limit` (6.24), các tin đăng sau cùng của chủ trọ đang dùng thử biến khỏi công khai nhưng vẫn `visible`; chủ trọ thấy tin nào bị ẩn bớt ở cờ `isPublic` của `GET /me/listings` (6.21).
- **Thanh toán là thanh toán thử**: không có tiền thật, tổng tiền ở màn hình admin cũng vậy; nói rõ với người xem.

### Chat với chủ trọ (người tìm trọ) và hộp thư (cả hai bên)

1. **Nút "Nhắn cho chủ trọ"** ở trang chi tiết tin (6.20): hiện khi `permissions` có `conversation:create` (người tìm trọ). Khách bấm thì dẫn tới đăng nhập; chủ trọ và admin không có nút. Trước khi mở khung chat, gọi `GET /me/conversations?listingId=<id tin>`: có phần tử thì đã có cuộc trò chuyện, mở nó (`GET /conversations/:id/messages`); chưa có thì hiện ô nhập trống.
2. **Gửi tin đầu**: `POST /listings/:id/conversations`. Dùng `conversation.id` trả về cho các lần sau (`POST /conversations/:id/messages`). 404 `LISTING_NOT_FOUND` thì báo "tin không còn".
3. **Màn hình cuộc trò chuyện**: tải `limit` tin mới nhất, vẽ theo thứ tự trả về (cũ ở trên). Hỏi lại bằng `afterSeq` mỗi 3 đến 5 giây, kéo lên thì gọi `beforeSeq` (mục 6.39, "Hỏi lại"). Tin do mình gửi dùng `isMine` để canh phải; khử trùng theo `seq`. Hiện nội dung bằng văn bản đã escape, giữ xuống dòng.
4. **Hộp thư**: `GET /me/conversations` (phân trang, mới nhất trên). Mỗi dòng: ảnh bìa (`listing.coverImageUrl`, `null` thì ảnh thay thế), `listing.title`, `otherUser.name` (`null` thì ghi "Người dùng"), `lastMessage.body` cắt ngắn, `lastMessageAt`. Chủ trọ thấy cuộc trò chuyện của mọi tin của mình ở đây và trả lời từ đây.
5. **Tin không còn hiển thị** (`listing.isPublic` là `false`): vẫn cho nhắn, nhưng ẩn đường dẫn sang tin và ghi nhãn "tin không còn hiển thị".
6. **Người kia không nhận được** (409 `CHAT_PEER_UNAVAILABLE`): vô hiệu ô nhập, hiện `message`, vẫn cho đọc lịch sử.
7. **Chấm "chưa đọc" và cái chuông**: dòng hộp thư có `unreadCount` lớn hơn 0 thì in đậm hoặc hiện chấm; cái chuông ở đầu trang hiện số từ `GET /me/conversations/unread-count` (hỏi lại 15 đến 30 giây). Mở một cuộc trò chuyện thì sau khi vẽ tin, gọi `POST /conversations/:id/read` với `seq` lớn nhất đang hiện, rồi cập nhật dòng hộp thư từ phản hồi và cái chuông ở lần hỏi lại kế tiếp (mục 6.39, "Đánh dấu đã đọc").

### Báo cáo tin (người dùng đã đăng nhập)

1. **Nút "Báo cáo tin"** ở trang chi tiết tin (6.20): hiện khi người xem đã đăng nhập, `permissions` có `report:create`, `user.accountType` không phải `admin` và người xem không phải chủ của tin. Khách bấm thì dẫn tới đăng nhập; admin và chủ tin không thấy nút.
2. **Hộp báo cáo**: một ô chọn trong năm lý do (`false_info`, `scam`, `unavailable`, `inappropriate`, `other`, nhãn tiếng Việt do FE đặt) và một ô ghi chú tối đa 500 ký tự, **bắt buộc khi chọn "Khác"** (`other`). Gọi `POST /listings/:id/reports` với `:id` là **`id` của tin** (giữ từ `GET /listings/:slugCode`, không phải `slug-mã`). Khóa nút trong lúc gửi.
3. **Kết quả**: 201 thì đổi nút thành "Đã báo cáo, đang chờ xử lý" và cảm ơn; 409 `LISTING_REPORT_ALREADY_OPEN` thì cũng đổi thành trạng thái đó; 404 `LISTING_NOT_FOUND` thì báo "tin không còn" và tải lại; 429 thì khóa nút theo cột "Bị chặn trong" (mục 3); 400 thì hiện lỗi dưới ô `reason` hoặc `note` theo `errors[].field`.
4. **Biết "mình đã báo tin này chưa" ngay lúc mở trang**: khi người xem đủ điều kiện hiện nút (mục 1), gọi `GET /me/reports?listingId=<id của tin>&status=open`; `total` lớn hơn 0 thì hiện sẵn "Đã báo cáo, đang chờ xử lý" thay vì nút.
5. **Màn hình "Báo cáo của tôi"**: `GET /me/reports` (phân trang, mới nhất trước), mỗi dòng hiện tiêu đề tin (`listing.title`), nhãn lý do, ghi chú của mình, ngày gửi và nhãn trạng thái: `open` "Đang chờ xử lý", `resolved` "Đã xử lý", `dismissed` "Đã bác bỏ" (nhãn do FE đặt). Có thể lọc bằng `status`. **Không có ghi chú hay tên của admin** để hiện. Tin đã ẩn hay đã xóa vẫn có dòng ở đây: bấm vào tin thì xử lý 404 ("tin không còn hiển thị"). Admin không thấy màn hình này (API trả 403).

### Cái chuông thông báo (chủ trọ và admin)

1. **Chỉ hiện cái chuông khi** đã đăng nhập và `permissions` có `notification:read` (chủ trọ và admin có; người tìm trọ không, đừng gọi, API trả 403).
2. **Số trên chuông**: gọi `GET /me/notifications/unread-count` khi vào app rồi **hỏi lại mỗi 30 giây** (tối đa 120 lần mỗi phút cho mỗi API, nên nhiều tab vẫn dư). Khi tab ẩn thì tạm dừng. Nhận 429 thì dừng theo cột "Bị chặn trong" (mục 3), không tự thử lại. Sau khi đổi token (refresh) mà vẫn 403 thì tài khoản chưa có khóa mới: đăng nhập lại.
3. **Mở chuông** là một danh sách `GET /me/notifications` (phân trang, mới nhất trước); thêm tab "Chưa đọc" bằng `?unread=true`. Chấm hay in đậm dòng có `isRead: false`. Hiện `title` và `body` **đã escape** (chữ thô của người dùng).
4. **Bấm một dòng**: gọi `PATCH /me/notifications/:id/read`, cập nhật dòng từ phản hồi, rồi chuyển trang theo `target.kind`: `listing` mở tin, `landlord` mở hồ sơ chủ trọ, `listing_report` mở báo cáo ở màn hình admin, `order` mở đơn ở màn hình admin; `target` là `null` thì không chuyển trang. **Chịu được `target` trỏ tới thứ đã bị xóa** (xử lý 404 bằng câu "không còn".) Cập nhật số trên chuông ở lần hỏi lại kế tiếp, hoặc trừ ngay một.
5. **Nút "Đánh dấu tất cả đã đọc"**: `POST /me/notifications/read-all`, rồi đặt số chuông về 0.
6. **Màn hình cài đặt thông báo**: `GET /me/notification-preferences` dựng công tắc từ `items` (dùng `label` và `enabled`, đúng thứ tự trả về); đổi một công tắc thì `PATCH` với phần tử đó (hoặc gửi cả bộ). Chỉ dựng công tắc cho các `type` mà API trả về: người tìm trọ được cấp quyền nhận danh sách rỗng. Nhắc người dùng rằng tắt chỉ có hiệu lực về sau.

### Hiển thị theo quyền

Ẩn hoặc làm mờ nút khi thiếu quyền (dựa vào `permissions` của `/auth/me`), nhưng **backend vẫn là nơi kiểm cuối**: gặp 403 `PERMISSION_DENIED` thì báo không đủ quyền chứ đừng coi là lỗi hệ thống.

---

## 8. Quy tắc nghiệp vụ cần nhớ

### 8.1 Nguyên tắc chung (đọc trước, rồi mới đọc từng quy tắc)

1. **Mọi trạng thái kiểu "đang hiện", "còn hạn" đều tính lúc đọc, không có cờ lưu sẵn.** Hạn mức tin, tin có hiện công khai không, số ngày dùng thử còn lại, gói đang chạy, số người theo dõi, tổng lượt xem đều tính từ dữ liệu gốc mỗi lần gọi. Hệ quả cho FE: đừng tự tính hạn dùng thử hay hạn mức; sau mỗi thao tác có ảnh hưởng (đăng, ẩn, hiện, xóa tin, mua gói, admin khóa tài khoản hay đổi tham số) thì gọi lại API đọc liên quan; đừng cache lâu các con số này.
2. **Hai lớp kiểm: quyền theo loại tài khoản và luật cố định trong code.** Quyền (`permissions`) của `landlord` và `tenant` admin chỉnh được. Còn luật chủ sở hữu (`NOT_RESOURCE_OWNER`, áp cả admin), "chỉ chủ trọ mua gói", "admin không theo dõi, không lưu tin, không chat" thì cố định. FE ẩn nút theo `permissions` nhưng luôn xử lý 403, vì backend là nơi quyết định cuối.
3. **Xóa là xóa mềm** (nhà trọ, tin, tài khoản): dữ liệu biến khỏi API nhưng vẫn giữ chỗ. Email và số điện thoại của tài khoản đã xóa vẫn báo `EMAIL_TAKEN`, `PHONE_TAKEN`; phường hoặc tiện ích từng được nhà trọ dùng không xóa được (`CATALOG_IN_USE`).
4. **Ghi lặp lại an toàn ở các thao tác "đặt trạng thái"**: theo dõi, bỏ theo dõi, lưu, bỏ lưu, thanh toán đơn đã trả, hủy đơn đã hủy đều trả 200 với kết quả đúng của lần trước, và nhiều lần gọi cùng lúc cũng không tạo bản trùng. Ngược lại **các thao tác tạo mới không an toàn khi bấm đúp**: tạo nhà trọ, đăng tin, tạo đơn, tải ảnh, gửi tin chat sẽ tạo thêm một bản. FE khóa nút trong lúc đang gửi.
5. **Khi hai bên đua nhau thì có luật thắng thua cố định.** Admin ẩn tin đúng lúc chủ trọ ẩn hoặc hiện: admin thắng. Mỗi chủ trọ chỉ có tối đa một đơn chờ: tạo đơn mới thì đơn chờ cũ tự hủy. Hai yêu cầu đăng tin cùng lúc khi chỉ còn một chỗ: đúng một yêu cầu thành công (kiểm hạn mức và ghi nằm trong cùng một giao dịch có khóa).
6. **Mọi API công khai dùng chung một luật hiển thị**, nên "mở được ở trang chi tiết" và "có trong danh sách, trong tin đã lưu, trong tin của chủ trọ, trong `publicListingCount`, và có ảnh xem được" là cùng một điều kiện. FE tin vào `total`, không lọc thêm.
7. **Không lộ thông tin qua mã lỗi.** Tin đang ẩn trả 404 giống tin không tồn tại (kể cả với chính chủ ở route công khai); sai email và sai mật khẩu cùng một lỗi; "quên mật khẩu" luôn cùng một câu; chủ trọ bị khóa trả 404 như không tồn tại. FE đừng cố phân biệt các trường hợp này trong giao diện công khai.
8. **Thanh toán là thanh toán thử.** `paid` chỉ nghĩa là chủ trọ tự bấm xác nhận; mọi con số tiền (kể cả của admin) là tiền thử.
9. **Thời gian.** Mọi thời điểm trả về là ISO 8601 UTC. "Ngày" ở mọi bộ lọc và thống kê của admin là ngày theo **giờ Việt Nam** (UTC+7, không có giờ mùa hè). `availableFrom` là ngày thuần `YYYY-MM-DD`, không có giờ, không đổi theo múi giờ. Hiển thị thời điểm cho người dùng thì FE tự đổi sang giờ địa phương.

### 8.2 Các máy trạng thái

**Tin đăng (`status`)** (chủ trọ chỉ chuyển giữa hai trạng thái đầu; chỉ admin vào và ra `hidden_by_admin`):

| Đang ở \ Hành động | Chủ trọ `hide` | Chủ trọ `show` | Admin `hide` | Admin `unhide` | Chủ trọ xóa |
|---|---|---|---|---|---|
| `visible` | thành `hidden_by_owner` | 409 `LISTING_STATE_INVALID` | thành `hidden_by_admin` | 409 `LISTING_STATE_INVALID` | xóa mềm |
| `hidden_by_owner` | 409 `LISTING_STATE_INVALID` | thành `visible` (phải qua cửa hạn mức) | thành `hidden_by_admin` | 409 `LISTING_STATE_INVALID` | xóa mềm |
| `hidden_by_admin` | 409 `LISTING_STATE_INVALID` | **403 `LISTING_HIDDEN_BY_ADMIN`** | 409 `LISTING_STATE_INVALID` | thành `hidden_by_owner` (không về `visible`) | xóa mềm |

`status` và "đang hiện với khách" là **hai khái niệm khác nhau**: tin `visible` vẫn có thể không hiện với khách (vượt hạn mức, chủ trọ hết dùng thử và hết gói, chủ trọ bị khóa). Chủ trọ đọc `isPublic` (6.18); khách chỉ thấy tin khi nó thỏa luật ở 6.19.

**Đơn mua gói (`status`)**: `pending` là trạng thái duy nhất còn đổi được.

| Đang ở \ Hành động | `pay` | `cancel` | Tạo đơn mới của cùng chủ trọ |
|---|---|---|---|
| `pending` | thành `paid`, sinh kỳ gói | thành `cancelled` | tự thành `cancelled` |
| `paid` | 200, trả đúng kết quả cũ, **không** sinh kỳ mới | 409 `ORDER_STATE_INVALID` (chưa có hoàn tiền) | không đổi |
| `cancelled` | 409 `ORDER_STATE_INVALID` | 200, trả đúng kết quả cũ | không đổi |

**Quyền đăng tin của chủ trọ (`state` trong `GET /me/membership`)**, tính lúc đọc theo thứ tự ưu tiên: `plan` (có kỳ gói đang chạy, hạn mức là `maxListings` của gói) → `trial` (không có gói và `trialEndsAt` còn ở tương lai, hạn mức là `trial_listing_limit`) → `expired` (hạn mức 0, đăng và hiện tin bị `MEMBERSHIP_REQUIRED`, mọi tin biến khỏi công khai). Gói hết mà dùng thử còn thì quay về `trial`.

**Tài khoản (`status`)**: `active` ⇄ `locked`, chỉ admin đổi. Khóa hủy mọi phiên ngay; mở khóa **không** khôi phục phiên (người dùng đăng nhập lại). Tài khoản bị khóa: đăng nhập đúng mật khẩu nhận `ACCOUNT_LOCKED`, hồ sơ chủ trọ và tin của họ biến khỏi công khai; mở khóa thì trở lại như cũ.

**Đánh giá chủ trọ (`status`)** (spec 0014, mục 6.40): chỉ hai trạng thái; người viết sửa nội dung khi đang `visible`, admin đổi trạng thái, người viết xóa hẳn ở trạng thái nào cũng được.

| Đang ở \ Hành động | Người viết `PATCH` | Người viết `DELETE` | Admin `hide` | Admin `unhide` |
|---|---|---|---|---|
| (chưa có) | 404 `REVIEW_NOT_FOUND` | 404 `REVIEW_NOT_FOUND` | 404 `REVIEW_NOT_FOUND` | 404 `REVIEW_NOT_FOUND` |
| `visible` | vẫn `visible`, `updatedAt` đổi | xóa hẳn dòng | thành `hidden_by_admin` | 409 `REVIEW_STATE_INVALID` |
| `hidden_by_admin` | 409 `REVIEW_HIDDEN` | xóa hẳn dòng | 409 `REVIEW_STATE_INVALID` | thành `visible` (không qua trạng thái trung gian) |

`POST` (viết) tạo dòng `visible` khi người gọi đã đủ điều kiện chat và chưa có đánh giá về chủ trọ đó (đã có thì 409 `REVIEW_ALREADY_EXISTS`).

**Đánh giá phòng (`status`)** (spec 0015, mục 6.41): cùng hai trạng thái và cùng máy trạng thái với đánh giá chủ trọ, chỉ khác mã lỗi; mỗi (người viết, tin) một dòng.

| Đang ở \ Hành động | Người viết `PATCH` | Người viết `DELETE` | Admin `hide` | Admin `unhide` |
|---|---|---|---|---|
| (chưa có) | 404 `LISTING_REVIEW_NOT_FOUND` | 404 `LISTING_REVIEW_NOT_FOUND` | 404 `LISTING_REVIEW_NOT_FOUND` | 404 `LISTING_REVIEW_NOT_FOUND` |
| `visible` | vẫn `visible`, `updatedAt` đổi | xóa hẳn dòng | thành `hidden_by_admin` | 409 `LISTING_REVIEW_STATE_INVALID` |
| `hidden_by_admin` | 409 `LISTING_REVIEW_HIDDEN` | xóa hẳn dòng | 409 `LISTING_REVIEW_STATE_INVALID` | thành `visible` (không qua trạng thái trung gian) |

`POST` (viết) tạo dòng `visible` khi người gọi đã đủ điều kiện chat **về chính tin đó** và chưa có đánh giá về tin đó (đã có thì 409 `LISTING_REVIEW_ALREADY_EXISTS`). Ba hành động của người viết còn cần **tin đang hiện công khai** (không thì 404 `LISTING_NOT_FOUND`, kể cả `DELETE`); hành động của admin thì không cần.

**Báo cáo tin (`status`)** (spec 0019, mục 6.44): ba trạng thái; `resolved` và `dismissed` là **cuối** (không mở lại, không sửa, không xóa, người báo không rút lại được). Người báo chỉ tạo mới; chỉ admin đóng. Đóng báo cáo và ẩn tin là hai việc độc lập: không cái nào đổi cái kia.

| Đang ở \ Hành động | Người báo `POST` (cùng tin) | Admin `resolve` | Admin `dismiss` |
|---|---|---|---|
| (chưa có) | tạo dòng `open` (tin phải đang hiện, không phải tin của mình, người gọi không phải admin) | 404 `LISTING_REPORT_NOT_FOUND` | 404 `LISTING_REPORT_NOT_FOUND` |
| `open` | 409 `LISTING_REPORT_ALREADY_OPEN` | thành `resolved` | thành `dismissed` |
| `resolved` hoặc `dismissed` | tạo **một dòng mới** `open` (báo lại được) | 409 `LISTING_REPORT_STATE_INVALID` | 409 `LISTING_REPORT_STATE_INVALID` |

**Phiên đăng nhập**: tạo khi đăng ký hoặc đăng nhập (tối đa 10 phiên mỗi tài khoản, vượt thì phiên cũ nhất bị hủy), xoay mỗi lần refresh, sống 30 ngày kể từ lúc đăng nhập; bị hủy bởi đăng xuất, đăng xuất mọi thiết bị, đổi hoặc đặt lại mật khẩu, khóa tài khoản, admin thu hồi, hoặc phát hiện dùng lại refresh token cũ ngoài khoảng ân hạn.

### 8.3 Ví dụ có số liệu

**Ví dụ 1: tin nào hiện với khách khi vượt hạn mức.** Chủ trọ Nam đang dùng thử với `trial_listing_limit = 2`, đăng lần lượt ba tin L1 (cũ nhất), L2, L3 (mới nhất). Cả ba là `visible`.
- Khách chỉ thấy L1 và L2. L3 vẫn `visible` nhưng `isPublic: false` ở `GET /me/listings`, và 404 `LISTING_NOT_FOUND` ở chi tiết công khai.
- `GET /me/membership`: `listingLimit 2`, `visibleCount 3`, `remaining 0`, `overLimitCount 1`.
- Nam ẩn L1: tin `visible` còn L2, L3, cả hai nằm trong 2 tin đăng sớm nhất nên **L3 hiện lại ngay**; `visibleCount 2`, `overLimitCount 0`, `remaining 0`.
- Nam bấm "Hiện" lại L1 lúc này: 403 `LISTING_QUOTA_REACHED` (đang hiện 2, hạn mức 2).
- Admin hạ `trial_listing_limit` xuống 1: chỉ L2 hiện với khách; `status` của L3 vẫn `visible`.

**Ví dụ 2: ngày dùng thử còn lại.** Chủ trọ đăng ký lúc `2026-10-01T03:00:00Z`, `trial_days = 30` nên `trialEndsAt = 2026-10-31T03:00:00Z`. Lúc `2026-10-20T04:00:00Z` còn 10 ngày 23 giờ, `trialDaysLeft = 11` (làm tròn **lên**). Đúng lúc `2026-10-31T03:00:00Z` là hết (`state = expired`), không phải còn một giây. Đổi `trial_days` sau này không đổi `trialEndsAt` của người đã đăng ký.

**Ví dụ 3: mua gói nối tiếp và nâng gói phải chờ.** Gói A (5 tin, 30 ngày), gói B (15 tin, 30 ngày). Chủ trọ thanh toán đơn gói A lúc `2026-10-19T03:00:00Z`: kỳ 1 là `10-19T03:00Z` đến `11-18T03:00Z`. Ngày `2026-11-01` họ mua thêm gói B:
- Kỳ 2 bắt đầu **đúng lúc kỳ 1 hết**: `11-18T03:00Z` đến `12-18T03:00Z` (không chồng, không hở).
- Ngày 11-01 `GET /me/membership`: `state plan`, `listingLimit 5`, `subscription.planName` là A, `subscription.endsAt = 11-18T03:00Z`, `paidUntil = 12-18T03:00Z`.
- Từ `11-18T03:00Z` hạn mức mới là 15, `subscription.planName` là B, `endsAt = 12-18T03:00Z`. Không có đổi gói ngay, không hoàn tiền phần gói A chưa dùng.
- Bước xác nhận đơn nên báo: "Gói B bắt đầu sau khi gói A hết, vào 18/11/2026".

**Ví dụ 4: đơn chờ tự thay.** Chủ trọ tạo đơn O1 (gói A, `pending`) rồi đổi ý, tạo đơn O2 (gói B). O1 thành `cancelled` ngay trong lần tạo O2; `GET /orders?status=pending` chỉ còn O2. Nếu tạo O2 thất bại (gói B đã ngừng bán, 409 `PLAN_INACTIVE`) thì O1 **vẫn** `pending`.

**Ví dụ 5: ranh giới ngày giờ Việt Nam.** Đơn thanh toán lúc `2026-10-31T17:30:00Z` là 00:30 ngày `2026-11-01` giờ Việt Nam. Trong thống kê doanh thu gom theo ngày nó thuộc `period = 2026-11-01`, gom theo tháng thuộc `2026-11`; lọc `to=2026-10-31` thì **không** có nó, lọc `from=2026-11-01` thì có.

**Ví dụ 6: lượt xem.** Khách A (IP 1.2.3.4) mở chi tiết tin T hai lần trong 10 phút: `viewCount` tăng 1. Sau 31 phút mở lại: tăng thêm 1. Chủ tin mở tin của mình: không tăng. Người dùng đã đăng nhập được tính theo tài khoản, không theo IP.

### 8.4 Tổng hợp quy tắc theo chủ đề

- **Email** duy nhất toàn hệ thống, không phân biệt hoa thường; tài khoản đã xóa vẫn giữ email của nó (đăng ký lại bằng email đó vẫn báo `EMAIL_TAKEN`).
- **Số điện thoại** của người đăng bài duy nhất toàn hệ thống (kể cả tài khoản đã xóa). Người đăng bài **đổi được số** ở `PATCH /me/profile` (mục 6.35) với đúng luật lúc đăng ký, và không bao giờ để trống. Mục đích của luật duy nhất: mỗi số chỉ nhận một lần dùng thử miễn phí; số không được xác thực bằng mã nên đây chỉ là rào cản nhẹ. Người tìm trọ và admin có thể trùng số hoặc không có số.
- **Loại tài khoản không đổi.** Không có API đổi loại.
- **Địa chỉ hai cấp.** Mọi địa chỉ trong hệ thống theo đơn vị hành chính mới sau sáp nhập: số nhà và đường, phường hoặc xã (`GET /wards`), tỉnh hoặc thành phố. Không có quận huyện. Xem mục 6.15.
- **Nhà trọ** thuộc đúng một chủ trọ (không đổi chủ). Mỗi nhà trọ có tối đa một khoản phí cho mỗi loại trong 6 loại, tiện ích chọn từ danh mục. Xóa nhà trọ là xóa mềm và chỉ được khi không còn tin chưa xóa. Mọi thao tác chỉ trên nhà trọ của chính mình (403 `NOT_RESOURCE_OWNER` nếu khác), kể cả admin.
- **Dùng thử và hạn mức tin** (từ 2026-10-19). Chủ trọ có kỳ dùng thử từ lúc đăng ký (mặc định 30 ngày) và trong kỳ được hiện tối đa 2 tin (admin đổi cả hai con số). Hạn mức hiện hành theo thứ tự: số tin của gói đang chạy nếu có (mục Gói bên dưới), không thì `trial_listing_limit` khi còn trong kỳ dùng thử (so sánh chặt: đúng lúc hết hạn là hết), không thì 0. Chỉ tin `visible` chưa xóa tính vào "đang hiện". Cửa hạn mức chỉ ở **đăng tin** và **hiện lại tin**; ẩn, sửa, xóa tin và mọi thao tác nhà trọ không bị chặn. Hạn mức tính lại mỗi lần gọi, không lưu: đổi tham số hay hết hạn có hiệu lực ngay. Chủ trọ đọc trạng thái ở `GET /me/membership` (6.25) và cờ `isPublic` của từng tin (6.18).
- **Tin đăng** thuộc một nhà trọ, nên chủ tin là chủ nhà trọ (không đổi). Tin **hiện ngay khi đăng**, không nháp, không duyệt. Ba trạng thái: `visible`, `hidden_by_owner`, `hidden_by_admin`. Chủ trọ tự chuyển giữa `visible` và `hidden_by_owner`; tin `hidden_by_admin` chủ trọ không tự hiện lại được nhưng vẫn sửa và xóa được.
- **Một tin hiện ra công khai khi và chỉ khi** tin `visible` và chưa xóa, nhà trọ chưa xóa, và chủ trọ đang hoạt động (không bị khóa, chưa xóa), **tin nằm trong N tin `visible` đăng sớm nhất của chủ trọ**, N là hạn mức hiện hành của chủ trọ (số tin của gói đang chạy, hoặc `trial_listing_limit` khi còn dùng thử, hoặc 0; mục 6.19). Tính lúc đọc nên khóa tài khoản, hết gói và hết dùng thử, hay hạ hạn mức làm tin biến khỏi danh sách ngay, còn mở khóa, nâng hạn mức hay mua gói thì tin hiện lại.
- **Gói** (từ 2026-10-19). Bảng giá công khai chỉ có gói đang bán. Admin tạo, sửa, tắt, xóa gói; xóa chỉ khi chưa có đơn nào đặt gói đó. Giá, số tin và số ngày của một lần mua được chốt vào đơn lúc tạo đơn, nên sửa gói không đổi đơn đã đặt. Mua gói là tạo đơn rồi thanh toán thử (6.27), ra một kỳ 30 ngày; các kỳ nối tiếp nhau. **Gói đang chạy thay hạn mức dùng thử**, kể cả khi nhỏ hơn. Gói hết đúng lúc `endsAt` (so chặt): hạn mức quay về dùng thử nếu còn, không thì 0 và mọi tin biến ngay. Mua gói không đổi hạn dùng thử. Mua thêm khi đang có gói thì kỳ mới nối vào cuối, kể cả gói khác: gói lớn hơn chỉ có hiệu lực từ khi kỳ trước hết.
- **Số điện thoại chủ trọ** chỉ trả ở chi tiết tin và chỉ cho người gọi có access token hợp lệ; không có ở danh sách và không bao giờ có cho khách.
- **Kiểm duyệt tin** (từ 2026-10-20). Không duyệt trước khi tin hiện; admin xử lý sau khi đăng. Admin ẩn tin `visible` hoặc `hidden_by_owner` thành `hidden_by_admin`, và gỡ ẩn tin `hidden_by_admin` về `hidden_by_owner`; mỗi lần bắt buộc có lý do và ghi một dòng lịch sử trong cùng giao dịch (6.29). Admin ẩn đua với chủ trọ thì admin thắng. Admin không sửa hay xóa tin của người khác.
- **Danh mục phường và tiện ích** do admin quản lý (6.30). Xóa chỉ được khi không nhà trọ nào dùng, kể cả nhà trọ đã xóa mềm. Đổi tên phường làm tìm kiếm theo tên mới có hiệu lực ngay.
- **Lượt xem** tính một lần cho mỗi người xem trong 30 phút, chủ tin không tính (6.20).
- **Theo dõi chủ trọ** (6.32): chỉ người tìm trọ, mỗi cặp một lần, gọi lại an toàn, admin và chủ trọ mặc định không theo dõi được. Các con số trên hồ sơ (6.31) tính lúc đọc nên luôn khớp với dữ liệu thật; theo dõi làm tăng một con số và báo chủ trọ một thông báo `new_follower` ẩn danh (6.46), chưa có danh sách.
- **Lưu tin yêu thích** (6.33): chỉ người tìm trọ, mỗi cặp (người dùng, tin) một lần, gọi lại an toàn, không giới hạn số tin, chỉ lưu được tin đang hiện công khai, bỏ lưu không kiểm tin. Danh sách đã lưu dùng đúng luật hiển thị công khai của 6.19 nên luôn khớp với những gì khách mở được; dòng lưu không bị xóa khi tin biến, nên tin hiện lại là quay về. Admin và chủ trọ mặc định không lưu được.
- **Chat** (từ 2026-11-05, 6.39). Mỗi cặp (tin, người nhắn) một cuộc trò chuyện; chủ trọ của cuộc trò chuyện chép từ tin lúc mở. Chỉ người có `conversation:create` (mặc định người tìm trọ) mở được, và chỉ với tin đang hiện công khai; sau đó cuộc trò chuyện sống tiếp dù tin ẩn hay hết hạn mức, miễn tài khoản hai bên còn hoạt động. Hai bên đọc và gửi được, người ngoài (kể cả admin) thì không. Tin nhắn chỉ có chữ, 1 đến 1000 ký tự, không sửa, không xóa, đánh số `seq` liên tiếp theo từng cuộc trò chuyện; thứ tự hiển thị theo `seq`. Số tin chưa đọc là phép trừ theo mốc đã đọc của từng bên: gửi tin dời mốc của chính người gửi, `POST /conversations/:id/read` dời mốc của người gọi (không bao giờ lùi, không vượt tin cuối), mọi `GET` không đổi mốc. Không có kênh đẩy, FE hỏi lại; không có email thông báo.
- **Đánh giá chủ trọ** (từ 2026-11-07, 6.40). Mỗi cặp (người viết, chủ trọ) tối đa một đánh giá: số sao nguyên từ 1 đến 5, nhận xét tùy chọn 1 đến 1000 ký tự. Chỉ người có `review:create` (mặc định người tìm trọ) viết được, và chỉ khi chủ trọ **đã gửi ít nhất một tin** trong một cuộc trò chuyện với họ (kiểm lúc viết, không kiểm lại khi sửa hay xóa). Người viết sửa và xóa của mình; admin ẩn và gỡ ẩn kèm lý do, mỗi lần một dòng nhật ký. Đánh giá bị ẩn không sửa được, chỉ xóa được. `reviewCount` và `ratingAverage` của hồ sơ tính lúc đọc từ đúng tập mà danh sách công khai trả (đánh giá đang hiện của người viết đang hoạt động), nên khóa người viết, ẩn hay xóa đánh giá đổi số ngay. Admin và chủ trọ mặc định không viết đánh giá.
- **Đánh giá từng phòng** (từ 2026-11-09, 6.41). Mỗi cặp (người viết, tin) tối đa một đánh giá, cùng luật giá trị với đánh giá chủ trọ (số sao nguyên từ 1 đến 5, nhận xét tùy chọn 1 đến 1000 ký tự). Viết được khi chủ trọ **đã gửi ít nhất một tin trong cuộc trò chuyện về chính tin đó** (không tính tin khác của cùng chủ trọ; kiểm lúc viết, không kiểm lại khi sửa hay xóa). Mọi API đánh giá phòng chỉ chạy khi tin đang hiện công khai (không thì 404 `LISTING_NOT_FOUND`, kể cả với người viết), các dòng đánh giá còn nguyên và hiện lại cùng tin. `reviewCount` và `ratingAverage` của chi tiết tin tính lúc đọc từ đúng tập mà danh sách công khai trả. Điểm phòng và điểm chủ trọ ở hai bảng riêng, không bao giờ lẫn nhau. Admin ẩn và gỡ ẩn đánh giá phòng kèm lý do bắt buộc ở `/moderation/listing-reviews`, cùng luật với đánh giá chủ trọ: ẩn có hiệu lực ngay trên danh sách và hai con số, gỡ ẩn đưa thẳng về `visible`, mỗi lần đổi đúng một dòng nhật ký kiểm duyệt.
- **Báo cáo tin** (từ 2026-11-30, 6.44). Người đã đăng nhập có `report:create` (mặc định cả người tìm trọ lẫn chủ trọ; không phải admin) báo một tin **đang hiện công khai** bằng một trong năm lý do chọn sẵn, ghi chú tùy chọn 1 đến 500 ký tự (bắt buộc khi lý do là `other`). Chủ trọ không báo được tin của chính mình. Mỗi người tối đa **một báo cáo `open` cho mỗi tin**, DB chặn cả khi gửi đồng thời; admin đóng rồi thì báo lại được. Tối đa 10 lần gửi mỗi giờ mỗi người. Admin xem, lọc và đóng báo cáo bằng `resolve` hay `dismiss` kèm lý do bắt buộc, mỗi lần đóng ghi đúng một dòng nhật ký kiểm duyệt (loại đích `listing_report`). **Báo cáo không bao giờ đổi tin**: không tự ẩn tin, không tự đóng khi tin bị ẩn; ngược lại ẩn tin cũng không đóng báo cáo. Báo cáo là dữ liệu bền: tin bị ẩn, xóa mềm, chủ trọ hay người báo bị khóa đều không làm mất hay đổi trạng thái báo cáo; báo cáo của người báo bị khóa vẫn được admin thấy và đếm. Người báo vô danh với chủ trọ; chỉ admin thấy người báo và email của họ. Mọi nội dung là chữ thô: FE phải escape.
- **Đơn của mọi chủ trọ (admin)** (từ 2026-10-21, 6.37). Chỉ admin xem được (`order:report`); chủ trọ chỉ thấy đơn của mình (6.27). `summary.paidAmount` là tổng giá đã chốt của các đơn `paid` trong đúng tập lọc, tính lúc đọc nên luôn bằng phép cộng tay các dòng. Đó là tiền của thanh toán thử, chưa phải tiền thật.
- **Thống kê doanh thu (admin)** (từ 2026-10-21, 6.38). Chỉ tính đơn `paid`, theo giá đã chốt trên đơn và theo **ngày trả**. Một ngày hay một tháng ở mọi nơi trong API là ngày hay tháng theo giờ Việt Nam. Ba tổng của phản hồi (ngoài cùng, `byPlan`, `series`) luôn bằng nhau. Là tiền của thanh toán thử.
- **File Excel doanh thu (admin)** (từ 2026-11-30, 6.45). Cùng nguồn số với thống kê doanh thu ngay trên: file chỉ là cách mang đúng các số đó ra ngoài, nên số trong file bằng số trên màn hình của cùng hai ngày. Kỳ chọn bằng sáu cách (khoảng ngày, tháng, quý, khoảng tháng, năm, khoảng năm; từ 2026-12-01, trước đó là bốn kỳ 7, 30, 90, 365 ngày kết thúc hôm nay), server tính theo lịch giờ Việt Nam và không phụ thuộc đồng hồ, mọi loại cho cùng số liệu như `dayRange` của hai ngày tương ứng; mỗi gói đang bán một dòng kể cả khi chưa bán được lượt nào; file không có dữ liệu cá nhân và tự ghi rõ đó là thanh toán thử.
- **Thống kê đơn mua gói (admin)** (từ 2026-12-01, 6.47). Bốn con số kèm số của kỳ liền trước cùng độ dài, phần trăm đổi do BE tính. Doanh thu và đơn đã trả tính theo **ngày trả** của đơn `paid` (cùng luật với 6.38, nên khớp với màn hình doanh thu của cùng hai ngày); đơn chờ và đơn hủy tính theo **ngày tạo** và trạng thái hiện tại, nên một đơn tạo trong kỳ rồi đã trả không còn là đơn chờ. `changePercent` là `null` khi kỳ trước bằng 0 và `-100` khi kỳ này bằng 0 mà kỳ trước lớn hơn 0. Cả tám số của một phản hồi đến từ một câu truy vấn. Là tiền của thanh toán thử.
- **Doanh thu theo từng chủ trọ (admin)** (từ 2026-12-01, 6.48). Bảng xếp hạng chủ trọ theo tiền đã trả trong cùng khoảng ngày như 6.47, cùng luật "đơn `paid` theo ngày trả, giá đã chốt trên đơn" nên `summary` khớp 6.38 và 6.47 của cùng hai ngày. Chỉ chủ trọ có đơn trả trong **kỳ này** có dòng; chủ trọ chỉ trả ở kỳ trước thì không có. Thứ tự cố định: tiền giảm dần, rồi số đơn giảm dần, rồi id tăng dần. `total` và `summary` là của cả bảng nên giống nhau ở mọi trang. `sharePercent` là `null` khi tổng bằng 0 và các dòng có thể không cộng đúng 100. `currentPlan` là gói của lúc gọi, `null` khi không có kỳ gói nào đang chạy. Chủ trọ khóa hay xóa mềm vẫn có dòng. Là tiền của thanh toán thử.
- **Thống kê của chủ trọ** (từ 2026-11-16, 6.42; đủ chín khối từ 2026-11-18). Một "ngày" là ngày lịch giờ Việt Nam. Số theo kỳ (lượt xem, lưu mới, theo dõi mới, đánh giá mới, cuộc mới mở, cuộc đã trả lời, tiền và số đơn đã trả trong khoảng) có `previous` và `changePercent`, và `changePercent` là `null` khi kỳ trước bằng 0. Tỉ lệ trả lời (`chat.replyRate`) đổi theo **điểm** phần trăm (`changePoints`). Số của trạng thái hiện tại (tin theo trạng thái, hạn mức, tổng lượt xem, lưu và theo dõi hiện có, điểm đánh giá, chưa đọc, tiền mọi thời) là số thường, không có kỳ trước. `hiddenByQuota` gộp hai nguyên nhân (vượt hạn mức, hết dùng thử và hết gói): đọc `membership.state` để nói đúng lý do. Chỉ chủ trọ xem được, admin cũng bị 403.
- **Khóa tài khoản**: tài khoản bị khóa không đăng nhập, không refresh được và mọi phiên bị hủy lúc khóa. Đăng nhập sai mật khẩu vẫn báo `INVALID_CREDENTIALS` (không lộ tài khoản có bị khóa hay không); chỉ khi đúng mật khẩu mới báo `ACCOUNT_LOCKED`. Admin không tự khóa mình được.
- **Đổi hoặc đặt lại mật khẩu** hủy phiên: đặt lại hủy **tất cả**; đổi (khi đang đăng nhập) hủy tất cả **trừ phiên đang dùng**.
- **Mật khẩu mới** có thể trùng mật khẩu cũ (backend không cấm).
- **Mọi thông báo lỗi** là tiếng Việt, hiển thị trực tiếp được.
- **Dữ liệu cá nhân trả về** ở đăng ký, đăng nhập và `GET /auth/me` chỉ gồm `id, email, name, accountType, phone, status`; hồ sơ cá nhân (6.35) và danh sách người dùng của admin (6.34) thêm `createdAt` (danh sách của admin còn thêm `lockedReason`). Không bao giờ có mật khẩu hay mã băm.

---

## 9. Giới hạn đã biết

- **Quyền trong access token có thể cũ tối đa 15 phút.** Khi admin đổi quyền một loại hoặc khóa một tài khoản, với API thường người đó dùng được quyền cũ đến khi token hết hạn. Các thao tác nhạy cảm (sửa quyền loại, khóa, mở khóa, thu hồi phiên, xem danh sách người dùng, xem đơn của mọi chủ trọ, xem thống kê doanh thu) luôn kiểm lại cơ sở dữ liệu nên có hiệu lực ngay. `GET /auth/me` cũng luôn mới.
- **Cookie phụ thuộc host.** FE và API phải cùng dùng `localhost` (khác cổng thì được). Dùng `127.0.0.1` cho một bên thì refresh lỗi âm thầm.
- **Email quên mật khẩu** gửi qua Gmail SMTP của backend; backend chạy thiếu cấu hình mail sẽ không khởi động. Gửi email lỗi không báo cho người gọi API.
- **Giới hạn tần suất nằm trong bộ nhớ** của backend: khởi động lại là về 0, và nếu sau này chạy nhiều bản backend thì mỗi bản đếm riêng. Chạy localhost không qua proxy thì mọi client cùng một IP.
- Người xấu có thể cố ý gọi đăng nhập dồn bằng email của người khác để **khóa đăng nhập email đó trong 15 phút** (đánh đổi của việc giới hạn theo email). Tương tự, người ta có thể gọi dồn quên mật khẩu bằng email đó để chặn việc xin liên kết mới trong 1 giờ. Liên kết đặt lại đã gửi trước đó vẫn dùng được.
- **Danh sách người dùng của admin** (6.34) tìm tên phải gõ đúng dấu (`nguyen` không ra `Nguyễn`); chưa có chi tiết một tài khoản, `sort`, đếm theo loại hay trạng thái, và chưa có nhật ký ghi ai đã xem danh sách. API không có giới hạn tần suất riêng.
- **Danh sách đơn của admin** (6.37) lọc theo ngày tạo đơn; chưa có tìm theo mã đơn hay email chủ trọ, `sort`, xuất file; không có giới hạn tần suất riêng và chưa có nhật ký ghi ai đã xem. Mọi tổng tiền là tiền của thanh toán thử. Không có chỉ mục riêng cho ngày tạo đơn: đo thật ở khoảng 50 nghìn đơn giả lập thì trang đầu mất khoảng 30 mili giây và trang sâu khoảng 56 mili giây (trung vị). Chấp nhận ở bản demo.
- **Thống kê doanh thu của admin** (6.38) chỉ có hai cách gom (ngày, tháng) và một khoảng ngày trả; chưa có doanh thu theo từng chủ trọ, xuất CSV, múi giờ chọn được (file Excel theo gói có ở mục 6.45; đếm đơn chờ, đơn hủy và so sánh với kỳ trước có ở mục 6.47). Chuỗi `series` thưa nên FE tự điền ô trống. Mọi con số là tiền của thanh toán thử. Không có chỉ mục riêng cho ngày trả: đo thật ở khoảng 50 nghìn đơn giả lập thì toàn bộ thời gian mất khoảng 47 đến 53 mili giây (trung vị). Chấp nhận ở bản demo.
- **File Excel doanh thu của admin** (6.45) chọn kỳ bằng sáu cách (khoảng ngày, một tháng, một quý, khoảng tháng, một năm, khoảng năm), một sheet doanh thu theo gói cho cả kỳ; chưa có xuất CSV, sheet chia theo từng ngày, tháng hay năm, doanh thu theo chủ trọ hay so với kỳ trước trong file. Không giới hạn độ dài kỳ ngoài khoảng năm 2000 đến 2100; kỳ đang diễn ra cho số chưa đầy đủ. Server không đặt được tên file cho trình duyệt (FE tự đặt, vì `Content-Disposition` không đọc được qua CORS). Mọi con số là tiền của thanh toán thử. File dựng hết trong bộ nhớ nên chỉ hợp với vài dòng gói, không hợp để xuất danh sách đơn. Đo thật ở khoảng 50 nghìn đơn giả lập thì kỳ 365 ngày mất khoảng 220 mili giây. Chấp nhận ở bản demo.
- **Thống kê đơn mua gói của admin** (6.47) chỉ có bốn con số của một khoảng ngày (1 đến 366 ngày, luôn đóng) kèm kỳ trước; chưa có số chủ trọ đang trả, lọc theo gói, chuỗi theo ngày của đơn chờ và đơn hủy, tách đơn hủy theo lý do (doanh thu theo từng chủ trọ có ở một API riêng, mục 6.48). Hai trục ngày (ngày trả cho doanh thu và đơn đã trả, ngày tạo cho đơn chờ và đơn hủy) nên bốn số không cộng thành "số đơn tạo trong kỳ". Số đơn chờ và đơn hủy của một kỳ cũ có thể đổi về sau khi đơn đổi trạng thái. Mọi con số là tiền của thanh toán thử. Không có chỉ mục riêng cho ngày trả và ngày tạo: mỗi lần gọi quét các đơn trong cửa sổ hai kỳ (tối đa 732 ngày). Chấp nhận ở bản demo.
- **Doanh thu theo từng chủ trọ của admin** (6.48) là bảng xếp hạng của một khoảng ngày (1 đến 366 ngày, luôn đóng) kèm kỳ trước, có phân trang; chưa có tham số `sort` (thứ tự cố định), lọc theo gói hay theo chủ trọ, sheet theo chủ trọ trong file Excel, và chủ trọ chỉ trả ở kỳ trước **không có dòng** nên bảng không cho thấy "ai đã rời đi". `currentPlan` là gói của lúc gọi chứ không phải của kỳ đang xem. `sharePercent` làm tròn từng dòng nên tổng có thể lệch 100 vài phần mười. Mọi con số là tiền của thanh toán thử. Cùng chuyện chỉ mục với 6.47: mỗi lần gọi quét các đơn trong cửa sổ hai kỳ. Chấp nhận ở bản demo.
- **Hồ sơ cá nhân** (6.35) chỉ sửa tên và số điện thoại; chưa đổi email, ảnh đại diện, xóa tài khoản. Số điện thoại không được xác thực bằng mã, và đổi số giải phóng số cũ cho người khác đăng ký. Hai người đăng bài đặt cùng một số cùng lúc: chỉ một người được lưu, người kia thường nhận 409 nhưng hiếm khi nhận 500.
- **Lượt xem tính trong bộ nhớ** của backend: khởi động lại thì mọi người xem được tính lại từ đầu (cộng dư vài lượt), và nếu sau này chạy nhiều bản backend thì mỗi bản tính riêng. Nhiều người không đăng nhập dùng chung một IP chỉ tính một lượt mỗi 30 phút.
- **Số điện thoại với tài khoản vừa bị khóa**: access token còn hạn (tối đa 15 phút) vẫn được coi là đã đăng nhập ở trang chi tiết tin, nên tài khoản vừa bị khóa còn thấy số điện thoại đến khi token hết hạn. Mọi phiên của tài khoản đã bị hủy nên không refresh được.
- **Thanh toán là thanh toán thử**: `paid` chỉ nghĩa là chủ trọ tự bấm, không thu tiền, không biên lai, không hoàn tiền và không đổi gói giữa kỳ (mua gói mới luôn nối vào cuối). Admin xem được đơn của mọi chủ trọ ở `GET /orders/all` (6.37), nhưng tổng tiền ở đó cũng chỉ là tiền của thanh toán thử. Đơn chờ không tự hết hạn. Tin không tự hết hạn: phòng đã cho thuê mà chủ trọ quên ẩn thì tin vẫn nằm đó.
- **Phép nối kỳ gói ở đọc công khai chưa đo riêng** ở hàng chục nghìn tin; nó cộng thêm vào chi phí đã nói ở trên. Chấp nhận ở bản demo.
- **`isPublic` và `GET /me/membership` chỉ nhìn tin và hạn mức**, không nhìn tài khoản đã bị khóa hay nhà trọ đã xóa: `isPublic` là `true` nghĩa là tin nằm trong hạn mức, còn khóa tài khoản chặn tin ở API công khai theo luật ở mục 8. Chủ trọ vừa bị khóa chỉ còn gọi được trong tối đa 15 phút (token còn hạn). Đừng tự tính hạn dùng thử hay hạn mức ở FE, luôn lấy từ `GET /me/membership`.
- **Chủ trọ đăng ký trước 2026-10-16** nhận hạn dùng thử bằng thời điểm chạy migration cộng 30 ngày (không phải thời điểm họ đăng ký).
- **Chat** (6.39) **không có kênh đẩy**: FE hỏi lại vài giây một lần, mỗi người đang mở trang tốn vài request mỗi phút, và bộ đếm giới hạn (120 lần mỗi phút cho mỗi API đọc) nằm trong bộ nhớ nên mất khi backend khởi động lại. **Không có email hay thông báo**: chủ trọ chỉ biết có tin khi mở trang. Đếm chưa đọc chỉ là phép trừ theo mốc: gửi tin dời mốc đã đọc của chính người gửi tới tin cuối, nên một tin của bên kia chưa kịp xem sẽ được tính là đã đọc nếu mình gửi tin từ một tab khác; chưa có "đã xem" cho bên kia. **Không sửa, không xóa, không báo cáo, không chặn người**; một tin xấu ở lại mãi, admin không xem được cuộc trò chuyện để điều tra, chỉ khóa được tài khoản. Cuộc trò chuyện sống tiếp dù tin bị admin ẩn vì vi phạm, cho tới khi tài khoản chủ trọ bị khóa. Nội dung là chữ thô: FE phải escape. Tin nhắn lưu mãi, chưa có chính sách giữ hay xóa. Một người hỏi ba tin của cùng một chủ trọ ra ba cuộc trò chuyện riêng. Không chống gửi trùng khi bấm đúp (mỗi lần gửi là một tin): FE khóa nút trong lúc gửi.
- **Đánh giá chủ trọ** (6.40): chat chỉ là bằng chứng đã liên hệ, **không phải đã ở trọ**. Một chủ trọ có thể tự lập tài khoản người tìm trọ, nhắn cho chính mình, tự trả lời rồi chấm 5 sao (số điện thoại chỉ bắt buộc duy nhất với tài khoản chủ trọ); chưa có biện pháp chống, nên điểm trung bình chưa phải số tin cậy tuyệt đối. Chưa có số đánh giá tối thiểu trước khi hiện điểm, nên một đánh giá duy nhất là cả điểm trung bình (FE hiện kèm `reviewCount`). **Tên người viết hiện công khai** cạnh nhận xét (không có lựa chọn ẩn danh), có thể bị trả đũa. Xóa là xóa hẳn dòng: người viết xóa một đánh giá đang bị ẩn thì admin mất luôn nội dung (nhật ký chỉ còn lý do). Đánh giá đang bị ẩn không sửa được nên muốn sửa lỗi chỉ có cách xóa rồi viết lại. Chủ trọ bị khóa thì người viết cũng chưa xóa được đánh giá của mình cho tới khi mở khóa. Nhận xét là chữ thô: FE phải escape. **Chưa có**: chủ trọ trả lời đánh giá, nút báo cáo đánh giá, phân bố số sao, lọc hay sắp theo sao, ảnh trong đánh giá, bình chọn "hữu ích", đánh giá riêng cho từng nhà trọ, tìm theo chữ trong nhận xét cho admin, thông báo cho người viết khi đánh giá của họ bị ẩn (thông báo "có đánh giá mới" cho chủ trọ đã có từ 2026-12-01, mục 6.46). Đo thật trên 50 nghìn đánh giá giả lập, một chủ trọ có 5 nghìn: trang đầu của danh sách 0,06 mili giây, trang cuối 3,6 mili giây, đếm 2,3 mili giây, hai con số của hồ sơ 2,1 mili giây (trung vị); không chỉnh vì là bản demo.
- **Đánh giá từng phòng** (6.41): cũng chỉ dựa vào chat nên chỉ là bằng chứng đã liên hệ về tin đó, không phải đã ở phòng đó; một chủ trọ có thể tự lập tài khoản người tìm trọ, nhắn về chính tin của mình, tự trả lời rồi chấm 5 sao, chưa có biện pháp chống. Chưa có số đánh giá tối thiểu trước khi hiện điểm. **Tin là đơn vị được đánh giá**: chủ trọ đăng lại cùng một căn phòng thành tin mới thì đánh giá cũ ở lại với tin cũ và tin mới bắt đầu từ 0. **Điểm phòng chỉ có ở chi tiết tin**: bốn danh sách thẻ tin chưa có sao. Tin không hiện công khai thì người viết cũng không đọc, sửa hay xóa được đánh giá của mình cho tới khi tin hiện lại. Dùng chung khóa quyền `review:*` với đánh giá chủ trọ nên không bật tắt riêng được. Tên người viết hiện công khai, nội dung là chữ thô (FE escape).
- **Báo cáo tin** (6.44): từ 2026-12-01 mỗi báo cáo mới báo mọi admin bằng thông báo `listing_reported` (6.46), nhưng người báo vẫn phải gọi lại `GET /me/reports` mới biết báo cáo đã đóng chưa, và chủ trọ không biết tin mình bị báo, nên tin vi phạm vẫn hiện nếu admin không xem chuông. Không lưu bản chụp nội dung tin lúc bị báo: chủ trọ sửa tin sau khi bị báo thì admin chỉ thấy bản hiện tại, và `listing.updatedAt` cũng đổi khi tin bị ẩn hay gỡ ẩn nên chỉ là tín hiệu thô. Báo cáo và việc ẩn tin là hai thao tác riêng, admin có thể ẩn mà quên đóng hoặc ngược lại; một tin có N báo cáo thì đóng N lần, chưa có đóng hàng loạt. Chủ trọ cũng báo cáo được, nên một chủ trọ có thể báo tin của đối thủ: chỉ có giới hạn 10 lần mỗi giờ, báo cáo đã bác bỏ vẫn cho báo lại, chưa có điểm uy tín của người báo (admin có bộ lọc `reporterId` để nhận ra người báo bừa). Người báo không rút lại hay sửa được báo cáo `open`; báo cáo mà admin không đóng giữ cặp (người, tin) ở 409 cho tới khi đóng. Sau khi admin ẩn tin, ảnh của tin không còn xem được ở `/media/public` nên màn hình báo cáo chỉ còn tiêu đề và mô tả. Lọc `listingId` trên mọi trạng thái không có chỉ mục riêng, và danh sách admin đọc thêm ba lần (số đếm, lý do ẩn, kết quả đóng): chấp nhận ở bản demo. `note` và ghi chú của admin là chữ thô, backend không lọc HTML hay liên kết. Token cấp trước ngày triển khai chưa có khóa `report:*` cho tới lần refresh kế tiếp. **Chưa có**: bản chụp nội dung tin, thông báo cho người báo và chủ trọ, rút lại báo cáo, đóng hàng loạt, tự ẩn tin khi đủ N người báo, báo cáo đánh giá, tin nhắn hay người dùng, điểm uy tín của người báo, tham số `sort`.
- **Thông báo trong app** (6.46) **không có kênh đẩy và không có email**: FE hỏi lại số chưa đọc (mỗi người đang mở app tốn vài request mỗi phút), và bộ đếm giới hạn (120 lần mỗi phút cho mỗi API đọc, 60 cho mỗi API ghi) nằm trong bộ nhớ nên mất khi backend khởi động lại. Cả sáu loại đã sinh thông báo thật (mốc 2 nối bốn loại cuối). Mỗi người theo dõi hay người viết đánh giá chỉ báo chủ trọ **một lần** cho mỗi chủ trọ (hay mỗi phòng) mãi mãi, nên người theo dõi lại sau khi bỏ, hay người xóa rồi viết lại đánh giá, không làm chủ trọ biết lần nữa. Không có API xóa thông báo, không lọc theo loại, không đánh dấu nhiều id một lần, không dọn thông báo cũ (bảng chỉ lớn lên). Thông báo là bản chụp: không bị thu hồi khi nguồn đổi (ví dụ chủ trọ vẫn thấy "tin đã bị ẩn" sau khi tin được gỡ ẩn). Mỗi báo cáo hay đơn `paid` ghi một dòng cho **từng** admin: vài admin thì không đáng kể, hàng nghìn admin thì cần thiết kế lại. Tắt một loại không bù thông báo đã lỡ khi bật lại, và sự kiện trước ngày triển khai không có thông báo. Chữ trong thông báo là chữ thô, FE phải escape. Chủ trọ cũng chưa được báo khi tin của họ bị báo cáo, khi được gỡ ẩn hay khi đánh giá về họ bị ẩn (đã hoãn). Không đo thời gian riêng ở mốc 1 (chấp nhận ở bản demo). Mốc 2 đổi bốn API từ một câu SQL thành giao dịch ngắn: mỗi lần theo dõi, viết đánh giá hay báo cáo thêm một vòng đi về database (chấp nhận).
- **Chưa có kháng nghị** khi bị ẩn tin: chủ trọ sửa tin xong vẫn phải liên hệ admin ngoài hệ thống.
- **Lịch sử kiểm duyệt chưa có API đọc.** Mỗi lần ẩn hoặc gỡ ẩn tin ghi một dòng vào bảng `moderation_logs`, nhưng ra ngoài chỉ có `moderationReason` (lý do ẩn gần nhất) trong API tin. Lý do gỡ ẩn và các lần ẩn cũ chỉ xem được trong cơ sở dữ liệu.
- **Đổi tên phường dựng lại từ khóa từng tin một** trong một giao dịch, nên phường có hàng chục nghìn tin sẽ đổi tên chậm. Một tin đang được đăng đúng lúc phường đổi tên có thể mang tên phường cũ trong từ khóa tìm kiếm cho tới lần sửa tin kế tiếp (hiển thị `fullAddress` vẫn đúng vì ghép lúc đọc). Chấp nhận ở bản demo.
- **Danh mục không có tìm kiếm hay phân trang** (`GET /wards` trả cả 168 đơn vị một lần, và admin quản lý trên cùng danh sách đó).
- **Đăng tin kèm ảnh giữ cả 5 ảnh trong bộ nhớ** của backend trong lúc xử lý (mặc định đến 25 MiB mỗi yêu cầu), nên nhiều chủ trọ đăng cùng lúc tốn bộ nhớ theo đó. Tệp được ghi khi giao dịch còn mở và giữ khóa dòng chủ trọ cùng nhà trọ (giao dịch hết hạn sau 15 giây). Chưa có sửa tin kèm ảnh trong một lần (`PATCH` vẫn là JSON, ảnh sửa riêng ở 6.28), chưa có đổi thứ tự hay chọn ảnh bìa, và gửi lại sau lỗi phải gửi lại cả ảnh. Chấp nhận ở bản demo.
- **Ảnh tin không được xử lý**: không nén, không đổi kích thước, giữ nguyên dữ liệu EXIF (có thể chứa vị trí GPS và kiểu máy ảnh), không có API đổi thứ tự ảnh. Nếu backend dừng đúng giữa lúc ghi tệp và ghi cơ sở dữ liệu thì có thể còn tệp ảnh mồ côi trên ổ đĩa, và xóa mềm tin cũng giữ ảnh nên ổ đĩa chỉ tăng. Chấp nhận ở bản demo.
- **Chủ trọ không xem được ảnh của tin đang ẩn của chính mình** qua `/media/public` (đường đó chỉ phục vụ tin đang hiện công khai và thẻ ảnh không gửi token); hiện lại tin là thấy. Ảnh của tin vừa bị ẩn còn nằm trong bộ nhớ đệm trình duyệt tối đa một ngày.
- **Tìm kiếm** chỉ khớp theo từng từ (không sửa lỗi chính tả, không tìm gần đúng). Từ ngắn dưới 3 ký tự vẫn tìm được nhưng chậm hơn khi có hàng chục nghìn tin.
- **Số tổng `total` của danh sách** là một phép đếm riêng nên chậm dần khi có hàng chục nghìn tin. Đo thật trên 60 nghìn tin giả lập: phép đếm và các trang sâu mất từ vài trăm mili giây đến vài giây tùy cách tin phân bố giữa các chủ trọ, trong khi dưới vài nghìn tin thì không thấy. Chấp nhận ở bản demo; không phải bản chạy thật.
- **Số người theo dõi có thể bị tăng ảo** bằng nhiều tài khoản người tìm trọ giả: chỉ có giới hạn đăng ký 10 lần mỗi giờ theo IP và việc admin khóa tài khoản chặn lại, không có chống gian lận nào khác.
- **Theo dõi chỉ là một con số và một thông báo ẩn danh**: chủ trọ được báo "có người theo dõi mới" nhưng không biết ai (6.46), không có thông báo cho người theo dõi, không danh sách "đang theo dõi", chủ trọ không xem được ai theo dõi mình. Phần còn lại đã hoãn.
- **Danh sách tin trên hồ sơ chủ trọ** (6.36) chỉ có phân trang, xếp mới đăng trước: chưa có sắp xếp theo giá, lọc theo phường hay theo nhà trọ, và chưa nhúng trang đầu vào chính hồ sơ (FE gọi hai API). Mỗi phần tử vẫn mang `landlord` giống nhau. Mỗi lần mở chạy hai câu đếm và lấy trang qua luật xếp hạng; đo thật ở 60 nghìn tin giả lập cho chủ trọ có 300 tin thì khoảng 12 mili giây (chủ trọ có 20 tin thì dưới 1 mili giây), nhanh hơn nhiều so với `GET /listings` toàn hệ thống nhờ thu hẹp theo chủ trọ. Chấp nhận ở bản demo.
- **Tin biến khỏi danh sách đã lưu mà không báo gì**: không có số tin đang bị ẩn, không thông báo, và FE không thấy được tin bị ẩn trong danh sách đã lưu để bỏ lưu (chỉ bỏ lưu được nếu còn giữ id). Không giới hạn số tin được lưu, nên người lưu hàng nghìn tin sẽ thấy trang cuối và `total` chậm hơn. Đo thật trên 60 nghìn tin giả lập: người lưu 200 tin mất vài mili giây, người lưu 5 nghìn tin mất khoảng 50 mili giây ở trang cuối và ở phép đếm. Chấp nhận ở bản demo.
- **`GET /listings` không cache chung được nữa** (từ 2026-10-21): vì có `isFavorite` theo người xem nên phản hồi là `Cache-Control: private, no-store`. Proxy hay CDN không cache chung danh sách công khai.
- **Thống kê của chủ trọ (6.42) tính lúc đọc, không lưu số nào**: mỗi lần gọi chạy khoảng mười truy vấn. Số "mới trong kỳ" của lưu và theo dõi của một kỳ cũ có thể giảm về sau vì bỏ lưu hay bỏ theo dõi xóa dòng; không có bảng chụp theo ngày nên các số của trạng thái hiện tại (tin theo trạng thái, hạn mức, điểm đánh giá, chưa đọc) không có kỳ trước. Đo thật trên database thử cỡ demo (60 nghìn tin, khoảng 420 nghìn lượt lưu, 400 nghìn dòng lượt xem theo ngày, 50 nghìn cuộc trò chuyện với 150 nghìn tin nhắn, 20 nghìn đơn), với một chủ trọ có khoảng 1.000 tin, 7 nghìn lượt lưu và 810 cuộc trò chuyện: cả route mất khoảng 84 mili giây (trung vị) cho 30 ngày và 94 mili giây cho 366 ngày. Phép đếm lưu chậm nhất (khoảng 67 mili giây) vì `favorites` không có chỉ mục theo tin; chấp nhận ở bản demo, không thêm chỉ mục.
- **Thống kê tổng quan của admin (6.43) tính lúc đọc, không lưu số nào, và chậm khi có hàng chục nghìn tin**: mỗi lần gọi chạy mười sáu truy vấn song song. Đo thật trên database thử cỡ demo (60 nghìn tin, khoảng 420 nghìn lượt lưu, 400 nghìn dòng lượt xem theo ngày, 50 nghìn cuộc trò chuyện với 150 nghìn tin nhắn, 30 nghìn lượt theo dõi, 70 nghìn đánh giá, 600 chủ trọ mỗi người khoảng 100 tin): **cả route mất khoảng 3,4 giây (trung vị) cho 30 ngày và 3,5 giây cho 366 ngày**. Gần hết thời gian nằm ở `listings.public` (khoảng 4,4 giây khi đo riêng bằng `EXPLAIN ANALYZE`): đó là luật hiển thị công khai (xếp hạng từng tin trong hạn mức của chủ trọ) nên cùng chi phí với phép đếm `total` của `GET /listings` ở mục trên. Mọi truy vấn còn lại dưới 215 mili giây (đếm lưu 143 đến 214, tin nhắn 78 đến 100, lượt xem theo ngày 68, các đếm khác dưới 165); đều quét cả bảng vì không có chỉ mục theo `created_at`. Đã chấp nhận ở bản demo, không chỉnh. Số liệu thật ở bản demo (vài chục tin) không chậm. FE nên coi đây là màn hình tải chậm (hiện khung chờ) và không gọi lại liên tục; không có bộ nhớ đệm.
- **Thống kê tổng quan của admin (6.43), về số liệu**: số tương tác của một kỳ cũ có thể giảm về sau (bỏ lưu, bỏ theo dõi xóa dòng); lượt xem chỉ có từ 2026-11-16; mọi số tương tác đếm cả dòng đang bị ẩn hay của tài khoản bị khóa nên khác với màn hình của chủ trọ; không có số của trạng thái hiện tại ở kỳ trước (không có bảng chụp theo ngày), nên tài khoản, nhóm chủ trọ, tin theo trạng thái, `public` và `toHandle` không có mũi tên tăng giảm; `visibleButNotPublic` gộp ba lý do (chủ trọ bị khóa, hết dùng thử hay hết gói, vượt hạn mức) và chưa tách; `createdByWard` chỉ có kỳ này và không cắt top.
- **Lượt xem theo ngày chỉ có từ 2026-11-16**: lượt xem trước ngày đó chỉ nằm trong `views.allTime`, không có trong `views.inRange` hay `series`. Số của trạng thái hiện tại (tin theo trạng thái, hạn mức) không có kỳ trước vì lịch sử trạng thái không được lưu.
- Ghi phí hoặc tiện ích khi sửa nhà trọ là **thay cả danh sách** (không có API thêm hay bỏ từng khoản), nên hai thiết bị cùng sửa một nhà trọ thì bản gửi sau thắng.

---

## 10. Chưa có (đã lên kế hoạch)

Tính đến 2026-10-22 **không còn tính năng nào đã lên kế hoạch mà backend chưa làm**: hai mục từng nằm ở đây (dùng thử và hạn mức tin, mua gói và thanh toán thử) đã xong và nằm ở mục 6 (6.24 đến 6.27). Phần "Chưa có" của từng API nằm ngay trong mục của nó, và những việc đã hoãn nằm ở mục 9.

**Chat đã xong cả hai mốc (2026-11-05, mục 6.39).** Có cả đếm tin chưa đọc và đánh dấu đã đọc, nên FE dựng được chấm "chưa đọc" và cái chuông. Việc "liên hệ chủ trọ" từng bỏ khỏi kế hoạch (dưới đây) nay được thay bằng chat.

**Đã bỏ khỏi kế hoạch (2026-10-11), FE đừng làm màn hình cho các phần này:** duyệt tin trước khi hiển thị, thanh toán qua VNPay, xác thực chủ trọ bằng giấy tờ, liên hệ chủ trọ có giới hạn mỗi ngày, đẩy tin và tin nổi bật, kiểm tra tại chỗ, quảng cáo, báo cáo thu chi và dashboard, tìm quanh địa điểm mốc, đổi loại tài khoản.

**Báo cáo tin xấu đã quay lại kế hoạch (2026-11-30)** và có ở mục 6.44 (gửi báo cáo, admin xem và đóng, người báo xem lại báo cáo của mình ở `GET /me/reports`).

**Một ngoại lệ nhỏ (2026-10-21):** admin đã có hai API đọc để kiểm tra tiền của thanh toán thử: danh sách đơn của mọi chủ trọ (mục 6.37) và thống kê doanh thu theo gói, theo ngày hoặc tháng (mục 6.38). Đó chỉ là dữ liệu thô: **vẫn không có** dashboard dựng sẵn, biểu đồ, báo cáo thu chi; FE tự vẽ nếu cần. Từ 2026-11-30 admin còn tải được một file Excel doanh thu theo gói (mục 6.45); xuất CSV và xuất danh sách đơn vẫn chưa có. Từ 2026-12-01 admin xem thêm được bốn con số của đơn mua gói kèm kỳ trước (mục 6.47), và bảng xếp hạng chủ trọ theo doanh thu kèm kỳ trước (mục 6.48). (Thống kê cho chủ trọ đã quay lại kế hoạch ngày 2026-11-16 và có ở mục 6.42.)

**Về danh sách quyền ở mục 5:** từ 2026-10-12 danh mục quyền chỉ gồm các module của MVP (nay là 18, mục 5), khớp với các tính năng ở bảng trên. Các module thuộc phần đã bỏ đã được gỡ khỏi backend (xem nhật ký 2026-10-12).

---

## 11. Nhật ký thay đổi

Mới nhất ở trên cùng. Mục nào **phá vỡ** cách FE đang gọi sẽ ghi rõ "ĐỔI KHÁC VỚI TRƯỚC".

### 2026-12-01 · Xuất Excel doanh thu: chọn kỳ theo sáu cách, bỏ `days` (hàng 30, spec 0020, mốc 3 và 4)

- **ĐỔI KHÁC VỚI TRƯỚC: `days` đã bỏ.** `GET /orders/revenue/export?days=7|30|90|365` (mặc định 30) không còn. Nay **bắt buộc có `type`**, một trong `dayRange`, `month`, `quarter`, `monthRange`, `year`, `yearRange`, kèm đúng các tham số của loại đó (mục 6.45). `days=30` là 400 ở trường `days`; gọi không tham số nào là 400 ở trường `type`. FE đang gọi cách cũ sẽ lỗi cho tới khi cập nhật.
- **Sáu cách chọn kỳ**: khoảng ngày (`from`, `to`), một tháng (`month=YYYY-MM`), một quý (`year` và `quarter=1..4`, quý dương lịch), khoảng tháng (`fromMonth`, `toMonth`, tính cả tháng cuối), một năm (`year`), khoảng năm (`fromYear`, `toYear`, tính cả năm cuối). Server tự tính ngày đầu và ngày cuối theo lịch giờ Việt Nam (tháng 2 nhuận, tháng 30 hay 31 ngày); FE không phải tính. Kỳ không phụ thuộc đồng hồ.
- **Luật tham số**: mọi tham số là chuỗi đúng mẫu (năm 2000 đến 2100); mỗi loại chỉ nhận tham số của nó (gửi tham số của loại khác là 400); hai đầu bằng nhau hợp lệ; kỳ ngược báo ở `to`, `toMonth` hay `toYear`. Kỳ đang diễn ra và kỳ ở tương lai đều được phép (kỳ tương lai ra file toàn `0`); không giới hạn độ dài kỳ ngoài khoảng năm.
- **File**: vẫn một bảng doanh thu theo gói cho cả kỳ, bố cục, số liệu và quyền giữ nguyên; chỉ ô `A3` có nhãn kỳ (`tháng 11/2026`, `quý 4/2026`, `năm 2026`...) rồi hai ngày thật, và **tên file đổi theo loại kỳ** (ví dụ `doanh-thu-quy-2026-Q4.xlsx`). Mọi loại cho cùng số liệu như `dayRange` của hai ngày tương ứng.
- **Không đổi**: các route khác (`GET /orders/revenue`, `GET /orders/all`, `GET /orders/statistics`, `GET /orders/revenue/landlords` và route đơn của chủ sở hữu). Không migration, không quyền mới, không mã lỗi mới, không thư viện mới.
- **Cần làm từ phía FE**: đổi nút "Tải Excel" từ ô chọn bốn kỳ sang ô chọn loại kỳ và các ô tương ứng (mục 7), gửi `type`, tự đặt tên file theo bảng tên file ở mục 6.45.
- **Chưa có** (việc đã hoãn): sheet chia theo từng tháng hay năm cho kỳ dài, xuất CSV, sheet theo từng ngày, doanh thu theo chủ trọ trong file.
- **Đã kiểm thật** (mốc 4, cùng ngày): cả sáu loại kỳ, biên tháng nhuận, bốn quý, biên mili giây, ba múi giờ phiên và mọi ca 400 đều khớp phép tính độc lập từ dữ liệu thô; số trong file bằng màn hình `GET /orders/revenue` của hai ngày ở `A3`. Đo ở khoảng 50 nghìn đơn: kỳ một năm khoảng 190 mili giây (số đo đầy đủ ở mục 6.45).

### 2026-12-01 · Admin xem doanh thu theo từng chủ trọ (hàng 28, spec 0022, mốc 2 trong hai mốc; phần thống kê đơn mua gói của admin xong)

- **Một API mới** (mục 6.48): `GET /orders/revenue/landlords`, quyền `order:report` (chỉ admin giữ) và đọc lại admin mỗi lần gọi, như bốn API admin của đơn (6.37, 6.38, 6.45, 6.47). Query tùy chọn `from`, `to` (`YYYY-MM-DD`, giờ Việt Nam, cùng luật y hệt 6.47: không gửi gì là 30 ngày kết thúc hôm nay, khoảng 1 đến 366 ngày tính cả hai đầu) và `page`, `pageSize` (mặc định 1 và 20, tối đa 50). Phản hồi có `period` (sáu trường), `items`, `total`, `page`, `pageSize` và `summary` (`paidCount`, `paidAmount`).
- **Bảng xếp hạng**: mỗi dòng là một chủ trọ có đơn `paid` với ngày trả trong kỳ này, sắp tiền giảm dần, rồi số đơn giảm dần, rồi id tăng dần. Mỗi dòng có `landlord` (chỉ `id`, `name`, `email`), `paidCount`, `revenue` (`value`, `previous`, `changePercent` do BE tính), `sharePercent`, `lastPaidAt` và `currentPlan`. Chủ trọ chỉ trả ở kỳ trước không có dòng; chủ trọ khóa hay xóa mềm vẫn có dòng.
- **Ba điều dễ hiểu sai**: `sharePercent` làm tròn từng dòng nên tổng các dòng có thể lệch 100 vài phần mười, và là `null` khi tổng tiền bằng 0; `currentPlan` là gói của **lúc gọi** chứ không phải của kỳ đang xem (và `null` khi không có kỳ gói nào đang chạy); `total` và `summary` là của cả bảng, giống nhau ở mọi trang.
- **ĐỔI KHÁC VỚI TRƯỚC: không có.** Không đổi một trường nào của `GET /orders/statistics`, `GET /orders/revenue`, `GET /orders/all`, `GET /orders/revenue/export` hay của các route đơn của chủ sở hữu; `GET /me/statistics` và `GET /statistics/overview` cho kết quả y như trước. Chỉ thêm. Không migration, không quyền mới và không mã lỗi mới.
- **Route mới không bị `GET /orders/:id` bắt nhầm**: gọi `GET /orders/revenue/landlords` ra 200 chứ không phải 400 `INVALID_ID`.
- **Chưa có** (việc đã hoãn): sheet theo chủ trọ trong file Excel, số chủ trọ đang trả, lọc theo gói hay theo chủ trọ, tham số `sort`, chủ trọ đã rời đi (chỉ trả ở kỳ trước), tách đơn hủy theo lý do, chuỗi theo ngày của đơn chờ và đơn hủy. FE đừng dựng giao diện cho các phần này vội.
- **FE cần làm** (tùy chọn): thêm bảng xếp hạng dưới bốn thẻ của màn hình thống kê đơn (mục 7), dùng chung hai ô ngày. Escape `name` và `email`.

### 2026-12-01 · Admin xem bốn con số của đơn mua gói kèm kỳ trước (hàng 28, spec 0022, mốc 1 trong hai mốc)

- **Một API mới** (mục 6.47): `GET /orders/statistics`, quyền `order:report` (chỉ admin giữ) và đọc lại admin mỗi lần gọi, như ba API admin của đơn (6.37, 6.38, 6.45). Query tùy chọn `from`, `to` (`YYYY-MM-DD`, giờ Việt Nam): không gửi gì là 30 ngày kết thúc hôm nay, khoảng 1 đến 366 ngày tính cả hai đầu, cùng luật với 6.42 và 6.43. Phản hồi có `period` (sáu trường) và bốn khối `revenue`, `paidOrders`, `pendingOrders`, `cancelledOrders`, mỗi khối `{ value, previous, changePercent }`: số của kỳ này, của kỳ liền trước cùng độ dài, và phần trăm đổi do BE tính (một chữ số thập phân, `null` khi kỳ trước bằng 0, `-100` khi kỳ này bằng 0 mà kỳ trước lớn hơn 0).
- **Hai trục ngày**: doanh thu và đơn đã trả theo **ngày trả** (cùng luật với 6.38, nên khớp màn hình doanh thu của cùng hai ngày); đơn chờ và đơn hủy theo **ngày tạo** và trạng thái hiện tại. Bốn số không cộng thành "số đơn tạo trong kỳ"; đơn hủy gồm cả đơn chờ cũ tự hủy khi chủ trọ mua đơn mới.
- **ĐỔI KHÁC VỚI TRƯỚC: không có.** Không đổi một trường nào của `GET /orders/revenue`, `GET /orders/all`, `GET /orders/revenue/export` hay của các route đơn của chủ sở hữu; `GET /me/statistics` và `GET /statistics/overview` cho kết quả y như trước. Chỉ thêm. Không migration, không quyền mới và không mã lỗi mới.
- **Route mới không bị `GET /orders/:id` bắt nhầm**: gọi `GET /orders/statistics` ra 200 chứ không phải 400 `INVALID_ID`.
- **Chưa có** (mốc 2 của hàng 28 và việc đã hoãn): doanh thu theo từng chủ trọ (`GET /orders/revenue/landlords`), số chủ trọ đang trả, lọc theo gói, chuỗi theo ngày của đơn chờ và đơn hủy, tách đơn hủy theo lý do. FE đừng dựng giao diện cho các phần này vội.

### 2026-12-01 · Thông báo trong app: bốn loại còn lại, theo dõi, đánh giá chủ trọ, đánh giá phòng và báo cáo tin (hàng 31, spec 0021, mốc 2, kèm thông báo mẫu trong `seed:demo`; hàng 31 xong cả hai mốc)

- **Không có API mới.** Sáu API của mục 6.46 giữ nguyên hình dạng; từ nay **cả sáu loại** thông báo đều có sự kiện thật. Mốc 1 chỉ nối `listing_hidden` và `order_paid`.
- **Bốn loại mới sinh thông báo**: `new_follower` (chủ trọ được báo khi có người theo dõi mới, ẩn danh), `new_review` (chủ trọ được báo khi có đánh giá chủ trọ mới), `new_listing_review` (chủ trọ của tin được báo khi có đánh giá phòng mới) và `listing_reported` (**mỗi** admin chưa bị xóa tài khoản, kể cả admin đang bị khóa, được báo khi một tin bị báo cáo). Mỗi thông báo ghi **trong cùng giao dịch** với sự kiện.
- **Bốn API cũ có thêm hành vi, phản hồi KHÔNG đổi**: `POST /landlords/:id/follow` (6.32), `POST /landlords/:id/review` (6.40), `POST /listings/:id/review` (6.41) và `POST /listings/:id/reports` (6.44). Từng trường, mã trạng thái và mã lỗi giữ nguyên. Trước đây mỗi API ghi bằng một câu SQL, nay là một giao dịch ngắn gồm dòng gốc và thông báo; việc ghi thông báo lỗi thì cả sự kiện cũng không lưu và request trả 500.
- **Không thừa, không lộ**: mỗi người theo dõi tối đa một thông báo cho mỗi chủ trọ, mỗi người viết tối đa một thông báo cho mỗi chủ trọ (hay mỗi phòng), mãi mãi (theo dõi lại, xóa rồi viết lại, bấm đúp hay 20 lần đồng thời đều không thêm). Báo lại sau khi admin đã đóng báo cáo cũ thì có thông báo mới. Thông báo theo dõi không có tên hay id người theo dõi; thông báo báo cáo không có người báo và ghi chú của người báo (chỉ mã lý do); thông báo đánh giá không có nhận xét.
- **Công tắc có hiệu lực thật**: người nhận đã tắt loại nào thì sự kiện loại đó không ghi dòng cho họ (admin khác vẫn nhận), và việc chính vẫn thành công. Bật lại không bù cái đã lỡ.
- **Cần làm từ phía FE**: không phải sửa gì ở danh sách, tab chưa đọc và màn công tắc (đã dựng đủ sáu loại từ mốc 1). Chuông của admin giờ nhận `listing_report`: dùng `target.id` mở `GET /moderation/listing-reports/:id` (6.44). Chuông của chủ trọ giờ nhận `target.kind` là `landlord` (hồ sơ của chính họ) và `listing`; `new_follower` có `target` là `null` (không chuyển trang).
- **Cần làm từ phía backend dev**: **không có migration mới** (hai bảng đã có từ mốc 1). `npm run seed:demo` nay **nạp thông báo mẫu** (chủ trọ demo và admin đầu tiên, xem mục 6.46), và `npm run seed:demo -- --reset` **đã dọn** thông báo và công tắc của tài khoản demo trước khi xóa tài khoản, nên không còn hỏng với `notifications_recipient_id_fk` (lỗi đã nói ở mục nhật ký mốc 1 ngay dưới). Chạy `npm run seed:demo -- --reset` một lần để có thông báo mẫu. Ngoại lệ có chủ ý duy nhất với quy ước "`seed:demo` chỉ đụng tài khoản demo": vài thông báo mẫu `order_paid` ghi cho admin đầu tiên, gắn nhãn `demo:` và chỉ bị xóa đúng các dòng đó.

### 2026-12-01 · Thông báo trong app: cái chuông, danh sách, đánh dấu đã đọc, công tắc; admin ẩn tin báo chủ trọ, thanh toán báo admin (hàng 31, spec 0021, mốc 1 trong hai mốc)

- **Sáu API mới** (mục 6.46), tất cả dưới `/me/`: `GET /me/notifications` (phân trang, `unread=true` để lọc chưa đọc), `GET /me/notifications/unread-count`, `PATCH /me/notifications/:id/read`, `POST /me/notifications/read-all` (trả **200**), `GET` và `PATCH /me/notification-preferences`. Chỉ đọc và đổi thông báo của chính người gọi, kể cả admin. Cả sáu trả `Cache-Control: private, no-store`.
- **Hai loại thông báo thật** từ mốc này: `listing_hidden` (chủ trọ được báo khi admin ẩn tin, kèm tiêu đề tin và lý do) và `order_paid` (mọi admin được báo khi một đơn thành `paid`). Mỗi thông báo ghi **trong cùng giao dịch** với sự kiện. Bốn loại còn lại (`new_follower`, `new_review`, `new_listing_review`, `listing_reported`) có trong danh sách công tắc nhưng **chưa sinh thông báo nào**, mốc 2 mới nối.
- **Quyền mới** `notification:read` và `notification:update` (module `notification`, danh mục thành 18 module). Mặc định chỉ `landlord` giữ cả hai; `tenant` không giữ nên người tìm trọ nhận 403; admin giữ qua `manage` trong code. Hai mã lỗi mới: `NOTIFICATION_NOT_FOUND` (404) và `NOTIFICATION_TYPE_NOT_APPLICABLE` (400). Hai nhóm giới hạn mới: ba API đọc 120 lần mỗi phút, ba API ghi 60 lần mỗi phút, mỗi API đếm riêng theo người dùng.
- **Hai API cũ có thêm hành vi, phản hồi KHÔNG đổi**: `POST /moderation/listings/:id/hide` (mục 6.29) và `POST /orders/:id/pay` (mục 6.27) ghi thông báo trong giao dịch có sẵn. Từng trường và mã trạng thái của hai phản hồi giữ nguyên.
- **Sửa một lỗi tiềm ẩn khi nối**: lúc đo, việc admin ẩn tin đúng lúc chủ trọ hiện cùng tin gây deadlock ở 40 trên 40 vòng thử (21 lần `hide` trả 500) vì hai bên khóa dòng chủ trọ và dòng tin theo thứ tự ngược nhau. `hide` nay khóa dòng chủ trọ trước khi đổi tin, như `show` và `create`; đo lại 50 vòng đua không còn lỗi hay deadlock nào, và admin vẫn luôn thắng. Hệ quả duy nhất: `hide` có thể phải chờ ngắn nếu chủ trọ đang đăng hay hiện tin đúng lúc đó.
- **Cần làm từ phía FE**: dựng cái chuông hỏi `GET /me/notifications/unread-count` mỗi 30 giây; danh sách, tab "Chưa đọc", chuyển trang theo `target.kind`, màn hình công tắc dùng `label` và `enabled`; **escape `title` và `body`** (chữ thô); chịu được `target` trỏ tới thứ đã bị xóa; **chủ trọ và admin phải refresh token (hoặc đăng nhập lại)** mới có khóa `notification:*`, trước đó nhận 403; người tìm trọ không gọi các API này. Chưa có kênh đẩy hay email.
- **Cần làm từ phía backend dev**: chạy `npm run migration:deploy` trên database của bạn (một migration: hai bảng, các ràng buộc và quyền mặc định cho chủ trọ). **`npm run seed:demo -- --reset` sẽ hỏng** nếu tài khoản demo đã có thông báo hay công tắc, cho tới mốc 2 (bước dọn của chúng nằm ở mốc 2); mốc 1 chưa có thông báo mẫu trong `seed:demo`.

### 2026-11-30 · File Excel doanh thu: font Times New Roman cỡ 13 và khung đen quanh bảng (không đổi API)

- **Chỉ đổi kiểu hiển thị của file** ở `GET /orders/revenue/export` (mục 6.45): mọi chữ là Times New Roman cỡ 13 (tiêu đề `A1` trước là cỡ 14, nay cũng 13 và đậm); bảng từ dòng tiêu đề cột đến dòng tổng có khung đen mảnh quanh từng ô, khối đầu không có khung.
- **ĐỔI KHÁC VỚI TRƯỚC**: không đổi đường dẫn, tham số, header, mã lỗi, vị trí ô hay giá trị ô nào. FE không cần làm gì.
- **Cần làm từ phía backend dev**: không có.

### 2026-11-30 · Admin tải file Excel doanh thu theo gói (hàng 30, spec 0020, hai mốc)

- **Một API mới** (mục 6.45): `GET /orders/revenue/export?days=N`, quyền `order:report` (chỉ admin giữ) và đọc lại admin mỗi lần gọi, như hai API admin của đơn (6.37, 6.38). `days` tùy chọn, là **chuỗi** `7`, `30`, `90` hoặc `365` (mặc định `30`); mọi giá trị khác và mọi tham số lạ là 400 `VALIDATION_FAILED`. Trả **200** với thân là file `.xlsx` (một sheet tên `Doanh thu`), kèm `Content-Type` xlsx, `Content-Disposition`, `Content-Length` đúng số byte và `Cache-Control: private, no-store`.
- **Nội dung file**: số đơn đã trả trong kỳ, mỗi gói đang bán một dòng (kể cả `0` và `0`), gói đã tắt chỉ có dòng khi có đơn trong kỳ, rồi một dòng tổng. Số lấy từ **đúng câu truy vấn của `GET /orders/revenue`** nên khớp màn hình khi gọi màn hình bằng hai ngày ghi ở ô `A3`. Tiền là số thật định dạng `#,##0`, không công thức; file ghi rõ "thanh toán thử" ở ô `A2` và không có dữ liệu cá nhân nào.
- **Kỳ** là `N` ngày lịch giờ Việt Nam kết thúc hôm nay (cả ngày hôm nay), tính theo **ngày trả** như 6.38.
- **FE cần biết**: lỗi vẫn là JSON nên phải kiểm `response.ok` trước khi đọc `blob`; `Content-Disposition` không đọc được qua CORS (chưa có `exposedHeaders`) nên FE tự đặt tên file `doanh-thu-<days>-ngay-<ngày hôm nay>.xlsx`; kỳ gồm cả hôm nay nên hai lần tải trong ngày có thể khác số.
- **ĐỔI KHÁC VỚI TRƯỚC**: không đổi API nào đang chạy, chỉ thêm. Không migration, không quyền mới và không mã lỗi mới (admin giữ sẵn `order:report`, nên không cần refresh token thêm).
- **Cần làm từ phía backend dev**: chạy `npm install` (có thêm thư viện `exceljs`) và build lại image Docker nếu đang dùng. Không cần migration hay biến môi trường mới.
- **Cần làm từ phía FE**: thêm nút "Tải Excel" cùng ô chọn bốn kỳ trên màn hình doanh thu của admin (mục "Doanh thu" ở phần màn hình admin).

### 2026-11-30 · Báo cáo tin: người báo xem lại báo cáo của mình (mốc 2 của báo cáo tin; báo cáo tin xong cả hai mốc)

- **Một API mới** (mục 6.44): `GET /me/reports?page=&pageSize=&status=&listingId=` cần `report:read` (mặc định người tìm trọ và chủ trọ đều giữ, quyền này đã có từ mốc 1 nên **không cần refresh token thêm** nếu đã refresh sau mốc 1). Trả **200** `{ items, total, page, pageSize }`, **mới nhất trước**, chỉ báo cáo do **chính người gọi** gửi. Mỗi phần tử đúng hình dạng kết quả của `POST /listings/:id/reports` (bảy trường, `listing { id, code, slug, title }`), nên dùng chung một kiểu `MyListingReport`. `status` và `listingId` lọc tùy chọn; giá trị sai và tham số lạ (kể cả `reporterId`) là 400 `VALIDATION_FAILED`.
- **Biết "mình đã báo tin này chưa"** bằng `GET /me/reports?listingId=<id của tin>&status=open`: `total` lớn hơn 0 là đã báo và đang chờ xử lý.
- **Người báo không thấy ghi chú của admin**: phần tử không có `resolution`, tên hay id của admin, người báo nào khác hay thông tin chủ trọ. Báo cáo đã đóng chỉ đổi `status` (`resolved` hay `dismissed`) và `updatedAt` (lúc admin đóng). **Chủ trọ của tin chỉ thấy báo cáo do chính họ gửi**: không có API nào cho họ thấy báo cáo hay số báo cáo về tin của mình.
- **Tin đã ẩn hay đã xóa mềm vẫn hiện** trong danh sách này (là hồ sơ của chính người báo), nên bấm vào tin phải xử lý 404.
- **Admin gọi nhận 403 `PERMISSION_DENIED`** dù có quyền; khách 401. Giới hạn **300 lần mỗi phút theo IP** (nhóm đọc công khai, API này đếm riêng), kèm `Cache-Control: private, no-store`.
- **ĐỔI KHÁC VỚI TRƯỚC**: không đổi API nào đang chạy, chỉ thêm. Không migration mới, không đổi `GET /permissions`.
- **Cần làm từ phía backend dev**: không có (mốc 1 đã có migration; nếu chưa chạy thì chạy `npm run migration:deploy`).
- **Cần làm từ phía FE**: hiện sẵn "Đã báo cáo, đang chờ xử lý" ở chi tiết tin bằng `?listingId=...&status=open`; dựng màn hình "Báo cáo của tôi" (mục "Báo cáo tin" ở phần màn hình).

### 2026-11-30 · Báo cáo tin có nội dung không phù hợp: gửi báo cáo, admin xem và đóng (mốc 1 của báo cáo tin)

- **Bốn nhóm API mới** (mục 6.44). Người đã đăng nhập, **không phải admin**, có `report:create` (mặc định cả người tìm trọ lẫn chủ trọ) gọi `POST /listings/:id/reports` với body `{ "reason", "note"? }`: `reason` là một trong `false_info`, `scam`, `unavailable`, `inappropriate`, `other`; `note` tùy chọn, 1 đến 500 ký tự, **bắt buộc khi `reason` là `other`**. Trả **201** báo cáo của mình (bảy trường, `status` là `open`). **`:id` là UUID của tin** (trường `id` của chi tiết công khai), không phải `slug-mã`. Admin có ba API đọc và ghi cần `report:moderate` (chỉ admin giữ): `GET /moderation/listing-reports` (phân trang, lọc `status`, `reason`, `listingId`, `reporterId`), `GET /moderation/listing-reports/:id` (thêm `listing.description`), `POST /moderation/listing-reports/:id/resolve` và `/dismiss` (body `{ "reason" }` bắt buộc, trả **200** phần tử chi tiết). **`:id` của ba API admin là id của báo cáo.**
- **Báo cáo chỉ để ghi nhận, không đổi tin**: không tự ẩn tin, không tự đóng khi tin bị ẩn. Admin ẩn tin bằng `POST /moderation/listings/:id/hide` (6.29) rồi đóng báo cáo bằng một lần gọi riêng.
- **Luật chính**: chỉ báo được tin **đang hiện công khai** (không thì 404 `LISTING_NOT_FOUND`); chủ trọ không báo được tin của mình (409); mỗi người một báo cáo `open` mỗi tin (409 `LISTING_REPORT_ALREADY_OPEN`, DB chặn cả khi gửi đồng thời), đóng rồi thì báo lại được; **admin gọi `POST` nhận 403** dù có quyền; tối đa **10 lần mỗi giờ** mỗi người, mọi lần gọi đều tính kể cả 400 và 409 (429 `RATE_LIMITED`). Người báo vô danh với chủ trọ: chỉ admin thấy người báo và `reporter.email`; phản hồi của người báo không có `resolution`, email hay id nào.
- **Phần tử admin** có `reporter { id, name, email }`, `listing { id, code, slug, title, status, isDeleted, moderationReason, updatedAt, landlord }`, `openReportCount` (số báo cáo `open` của chính tin, của mọi người báo), `resolution` (`null` khi còn `open`, sau khi đóng là `{ reason, resolvedBy, resolvedAt }`). Báo cáo của tin đã ẩn hay đã xóa mềm và của người báo bị khóa **vẫn hiện và vẫn được đếm**.
- **Bốn mã lỗi mới**: `LISTING_REPORT_NOT_FOUND` (404), `LISTING_REPORT_ALREADY_OPEN` (409), `LISTING_REPORT_STATE_INVALID` (409), `CANNOT_REPORT_OWN_LISTING` (409). Một nhóm giới hạn mới `reportWrite` (10 mỗi giờ theo người dùng). Bốn API của admin không có giới hạn thêm.
- **ĐỔI KHÁC VỚI TRƯỚC (chỉ thêm, không bớt)**: danh mục quyền từ 16 lên **17 module** (`GET /permissions` thêm module `report` với `read`, `create`, `moderate`; `moderate` chỉ admin giữ); mặc định `tenant` từ 15 lên 17 quyền và `landlord` từ 18 lên 20 quyền (thêm `report:create` và `report:read`). Hợp đồng các API đang chạy **không đổi trường nào**.
- **Cần làm từ phía backend dev**: chạy `npm run migration:deploy` (bảng `listing_reports` và quyền mặc định). Không có dữ liệu mẫu trong `seed:demo` (FE tự tạo báo cáo bằng API khi demo); `seed:demo -- --reset` đã xóa được báo cáo dính vào dữ liệu demo.
- **Cần làm từ phía FE**: **người dùng và admin phải refresh token** (hoặc đăng nhập lại) mới có khóa `report:*`, trước đó `POST` và các API admin nhận 403. Escape `note` và ghi chú của admin (chữ thô). Lúc đó `GET /me/reports` (người báo xem lại báo cáo của mình) chưa có; mốc 2 đã thêm ở mục ngay trên.

### 2026-11-18 · Thống kê tổng quan cho admin: tương tác, việc cần xử lý và chuỗi đủ mười cột (mốc 2 của thống kê tổng quan admin; phần thống kê tổng quan admin xong)

- **`GET /statistics/overview` (6.43) nay có đủ bảy khối**: thêm `toHandle` (tin, đánh giá chủ trọ và đánh giá phòng đang bị admin ẩn: ba số của lúc đọc, không kỳ trước, không đổi theo khoảng ngày) và sáu Metric còn lại của `engagement`: `conversations`, `messages`, `landlordReviews`, `roomReviews`, `follows`, `favorites` (mỗi số có `previous` và `changePercent`). Mỗi phần tử của `series` có thêm sáu cột `newConversations`, `newMessages`, `newLandlordReviews`, `newRoomReviews`, `newFollows`, `newFavorites`; tổng từng cột bằng `value` của Metric tương ứng.
- **ĐỔI KHÁC VỚI TRƯỚC (chỉ thêm, không bớt)**: phản hồi từ sáu khóa thành bảy khóa, `engagement` từ `{ views }` thành bảy Metric, phần tử của `series` từ bốn cột thành mười cột. FE đọc theo tên khóa nên không vỡ; FE nào so sánh đúng bộ khóa hay đúng hình dạng của một điểm `series` thì cần sửa.
- **Sáu số tương tác đếm mọi dòng đang tồn tại, không áp luật công khai**: đánh giá đang bị admin ẩn, lượt theo dõi và lượt lưu của tài khoản bị khóa, tin nhắn và lượt lưu của tin đã xóa mềm đều vẫn tính. Khác màn hình chủ trọ (6.42) chỉ đếm cái đang hiện công khai, nên hai bên không đối chiếu được với nhau.
- **`toHandle` khớp hai danh sách kiểm duyệt**: `hiddenLandlordReviews` và `hiddenRoomReviews` bằng `total` của `GET /moderation/reviews` và `GET /moderation/listing-reviews` khi lọc `status=hidden_by_admin`; `hiddenListings` bằng `listings.hiddenByAdmin`. Tin bị chủ trọ ẩn và tin đã xóa mềm không tính.
- **Cần nhớ khi hiển thị**: số lưu và theo dõi của một khoảng đã qua có thể giảm về sau (bỏ lưu, bỏ theo dõi xóa dòng); lượt xem theo ngày chỉ có từ 2026-11-16.
- **Không đổi API đang chạy**: không bảng, cột, chỉ mục, biến môi trường, migration hay mã lỗi mới.
- **Cần làm từ phía backend dev**: không có migration. Chạy `npm run seed:demo -- --reset` để có số liệu xem thử.

### 2026-11-18 · Thống kê tổng quan cho admin: tài khoản, chủ trọ theo gói, tin và lượt xem (mốc 1 của thống kê tổng quan admin)

- **API mới** (mục 6.43): `GET /statistics/overview`, cần quyền `statistic:report` (chỉ admin giữ) và luôn đọc lại admin trong cơ sở dữ liệu. Nhận hai query tùy chọn `from` và `to` (`YYYY-MM-DD`, giờ Việt Nam; mặc định 30 ngày kết thúc hôm nay, tối đa 366 ngày), cùng luật với `GET /me/statistics`. Trả sáu khối: `period`, `accounts` (ba loại, mỗi loại hoạt động và bị khóa, kèm đăng ký mới theo kỳ), `landlords` (có gói, đang dùng thử, hết kỳ), `listings` (ba trạng thái, `public`, `visibleButNotPublic`, tin mới theo kỳ, tin mới theo phường), `engagement` (mới có `views`) và `series` (đủ từng ngày, bốn cột). BE tính sẵn mọi con số; FE chỉ hiển thị.
- **Quyền mới `statistic:report`**: hành động chỉ admin của module `statistic`, nằm trong code (không migration). `GET /permissions` liệt kê `statistic` với `adminActions: ["report"]`; cấp `statistic:report` hay `statistic:manage` cho `landlord` hoặc `tenant` qua `PATCH /account-types/:key` là 400 `PERMISSION_ADMIN_ONLY`.
- **ĐỔI KHÁC VỚI TRƯỚC (chỉ ở token)**: token chủ trọ cấp từ nay mang `statistic:read` chứ **không còn gộp thành `statistic:manage`** (vì module nay có hai hành động). Chủ trọ đang đăng nhập với token cũ vẫn xem được `GET /me/statistics` đến khi token hết hạn. FE kiểm quyền màn hình thống kê của chủ trọ bằng `statistic:read` hoặc `statistic:manage` (đã ghi ở 6.42); đừng chỉ kiểm `statistic:manage`.
- **Chủ trọ không xem được API mới, kể cả mang token cũ**: luôn 403 `PERMISSION_DENIED`, vì backend đọc lại quyền từ cơ sở dữ liệu. Admin vừa bị khóa mang token còn hạn nhận 403 `ACCOUNT_LOCKED`. Token admin đã mang `statistic:manage` nên **không cần đăng nhập lại**.
- **Mốc 1 chưa có** khối `toHandle`, sáu số tương tác còn lại của `engagement` (`conversations`, `messages`, `landlordReviews`, `roomReviews`, `follows`, `favorites`) và sáu cột còn lại của `series`; chúng thêm ở mốc 2 (chỉ thêm khóa, không đổi khóa đang có).
- **Cần nhớ khi hiển thị**: số trạng thái hiện tại (tài khoản, nhóm chủ trọ, tin theo trạng thái, `public`, `createdByWard`) không có kỳ trước nên không có mũi tên tăng giảm; "đăng ký mới" và "tin mới" đếm cả dòng sau đó bị khóa hay xóa mềm nên có thể không khớp với độ tăng của tổng; màn hình này đếm mọi dòng, khác với màn hình của chủ trọ chỉ đếm cái đang hiện công khai, nên hai bên không cộng lại bằng nhau; lượt xem theo ngày chỉ có từ 2026-11-16.
- **Không đổi API đang chạy**: chỉ thêm một đường dẫn mới và một khóa quyền; không bảng, cột, chỉ mục, biến môi trường hay mã lỗi mới.
- **Cần làm từ phía backend dev**: không có migration. Chạy `npm run seed:demo -- --reset` để có số liệu xem thử.

### 2026-11-18 · Thống kê cho chủ trọ: lưu, theo dõi, đánh giá, chat và tiền đã chi (mốc 2 của thống kê chủ trọ; phần thống kê chủ trọ xong)

- **`GET /me/statistics` (6.42) nay có đủ chín khối**: thêm `interest` (lưu mới và theo dõi mới theo kỳ kèm kỳ trước và `changePercent`, cộng hai tổng hiện tại), `ratings` (`landlord` là điểm của chủ trọ, `rooms` là điểm gộp của các phòng, mỗi khối có `average`, `count` và `newInRange`), `chat` (cuộc mới mở và đã trả lời theo kỳ, `replyRate` kèm `changePoints`, tổng cuộc, số chưa đọc) và `spending` (tiền và số đơn đã trả theo kỳ, cộng tổng mọi thời). Mỗi phần tử của `series` có thêm ba cột `newFavorites`, `newFollowers`, `newConversations`.
- **ĐỔI KHÁC VỚI TRƯỚC (chỉ thêm, không bớt)**: phần tử của `series` từ `{ date, views }` thành `{ date, views, newFavorites, newFollowers, newConversations }`, và phản hồi từ năm khóa thành chín khóa. FE đọc theo tên khóa nên không vỡ; FE nào so sánh đúng bộ khóa hay đúng hình dạng của một điểm `series` thì cần sửa.
- **Tỉ lệ trả lời đổi theo điểm phần trăm**: `chat.replyRate` là `{ value, previous, changePoints }`, không phải Metric; kỳ không mở cuộc nào thì tỉ lệ của kỳ đó là `null`, không phải 0%.
- **Không đổi quyền, mã lỗi hay API khác**: vẫn `statistic:read`, vẫn chỉ tài khoản `landlord`, không mã lỗi mới, không bảng hay cột mới, không biến môi trường mới.
- **Cần nhớ khi hiển thị**: số lưu và theo dõi mới của một kỳ cũ có thể giảm về sau (bỏ lưu, bỏ theo dõi xóa dòng); `repliedConversations` tính theo ngày mở cuộc nên tăng dần khi chủ trọ trả lời muộn; tiền ở `spending` là thanh toán thử; hai điểm đánh giá khác nhau, đừng gộp.
- **Cần làm từ phía backend dev**: chạy `npm run migration:deploy` nếu chưa chạy (migration quyền và bảng `listing_daily_views` của mốc 1), rồi `npm run seed:demo -- --reset` để có số liệu xem thử.

### 2026-11-16 · Thống kê cho chủ trọ: tin, hạn mức, lượt xem và chuỗi theo ngày (mốc 1 của thống kê chủ trọ)

- **API mới** (mục 6.42): `GET /me/statistics`, cần quyền `statistic:read` và phải là tài khoản `landlord`. Nhận hai query tùy chọn `from` và `to` (`YYYY-MM-DD`, giờ Việt Nam; mặc định 30 ngày kết thúc hôm nay, tối đa 366 ngày). Trả năm khối: `period`, `listings` (bốn bucket cộng lại bằng `total`), `membership` (giống `GET /me/membership`), `views` (`inRange` kèm kỳ trước và `changePercent`, `allTime`, `top` tối đa 5 tin) và `series` (đủ từng ngày, ngày trống là 0). BE tính sẵn mọi con số; FE chỉ hiển thị.
- **Quyền mới `statistic:read`**: migration thêm cho `landlord` (không thêm cho `tenant`), danh mục quyền có thêm module `statistic` (`GET /permissions` dài thêm một mục, nay 16 module). Admin giữ quyền trong code nhưng API trả 403 cho admin; người tìm trọ được cấp quyền cũng vẫn 403.
- **Chủ trọ đang đăng nhập cần refresh token một lần** để token mang quyền mới; trước đó API này trả 403 `PERMISSION_DENIED`.
- **Mốc 1 chưa có** các khối `interest`, `ratings`, `chat`, `spending` và ba cột còn lại của `series`; chúng thêm ở mốc 2. Lượt xem theo ngày chỉ có từ 2026-11-16 (lúc backend bắt đầu ghi theo ngày).
- **Không đổi API đang chạy**: chỉ thêm một đường dẫn mới và một khóa quyền.
- **Cần làm từ phía backend dev**: chạy `npm run migration:deploy` (migration quyền, và bảng `listing_daily_views` nếu chưa chạy), rồi `npm run seed:demo -- --reset` để có số liệu xem thử.

### 2026-11-09 · Admin ẩn và gỡ ẩn đánh giá phòng, kèm dữ liệu demo (mốc 2 của đánh giá phòng; phần đánh giá phòng xong)

- **Ba API mới** (mục 6.41), cần quyền `review:moderate` (chỉ admin giữ, không thêm quyền): `GET /moderation/listing-reviews` (mọi đánh giá phòng, mọi trạng thái, kể cả của tin đang ẩn hay đã xóa, phân trang, lọc `status`, `listingId`, `authorId`; mỗi phần tử có id và tên người viết, `{ id, code, title }` của tin, `hiddenReason`), `POST /moderation/listing-reviews/:id/hide` và `POST /moderation/listing-reviews/:id/unhide` (body `{ "reason": "..." }` bắt buộc, 1 đến 500 ký tự; trả **200** phần tử admin). **`:id` của hai API ghi là id của đánh giá**, không phải UUID của tin. Mỗi lệnh ghi đúng một dòng nhật ký kiểm duyệt (loại đích `listing_review`) kèm lý do trong cùng giao dịch. Không có giới hạn tần suất thêm.
- **Ẩn có hiệu lực ngay**: đánh giá bị ẩn rời danh sách công khai và hai con số `reviewCount`, `ratingAverage` của chi tiết tin; gỡ ẩn thì trở lại và đưa thẳng về `visible`. Người viết thấy `status` `hidden_by_admin` và `hiddenReason` ở `GET /listings/:id/review`; sửa bị 409 `LISTING_REVIEW_HIDDEN`, xóa vẫn được. Mã `LISTING_REVIEW_STATE_INVALID` (409) được dùng từ mốc này.
- **Không đổi API đang chạy**: chỉ thêm đường dẫn mới. Đánh giá chủ trọ (6.40) và `/moderation/reviews` giữ nguyên; hai loại có hai danh sách kiểm duyệt riêng, id của loại này không dùng được ở route của loại kia (404).
- **Dữ liệu demo**: `npm run seed:demo` nay dựng thêm **16 đánh giá phòng** trên 6 tin (và 16 cuộc trò chuyện làm bằng chứng chat, mở trên đúng tin được đánh giá), nên tổng là 51 cuộc trò chuyện. Cảnh dựng sẵn: tin nhiều đánh giá với điểm lẻ làm tròn nửa lên (phòng 18m² của Khoa: 4 đánh giá tính, 4,25 hiện 4,3), tin chỉ một đánh giá, tin chưa có đánh giá, đánh giá chỉ có sao, nhận xét nhiều dòng, đánh giá đã sửa, một đánh giá bị admin ẩn kèm lý do (Quân), đánh giá của người viết bị khóa (Sơn) và đánh giá của tin đang bị chủ trọ ẩn. Chạy `npm run seed:demo -- --reset` để nhận phần mới; `--reset` xóa thêm mọi đánh giá phòng có người viết hoặc tin là dữ liệu demo (kể cả của người thật về tin demo) cùng nhật ký ẩn của chúng. Xem bảng "Số liệu để đối chiếu" ở mục 2.
- **FE cần làm**: màn hình kiểm duyệt đánh giá phòng (mục 7, "Kiểm duyệt đánh giá phòng"); thẻ ghim của người viết xử lý trạng thái `hidden_by_admin` (đã dặn từ mốc 1).
- **Cần làm từ phía backend dev**: chạy `npm run migration:deploy` (bảng `listing_reviews` từ mốc 1, nếu chưa chạy) rồi `npm run seed:demo -- --reset` để thấy đánh giá phòng mẫu.

### 2026-11-09 · Đánh giá từng phòng: viết, sửa, xóa, đọc và điểm phòng trên chi tiết tin (mốc 1 của đánh giá phòng)

- **Năm API mới** (mục 6.41): `GET /listings/:id/reviews` (công khai, đọc đăng nhập tùy chọn, phân trang, mới viết trước), `GET /listings/:id/review` (đánh giá của tôi và `canReview`), `POST`, `PATCH`, `DELETE /listings/:id/review`. **`:id` là UUID của tin** (trường `id` của chi tiết), không nhận `slug-mã`. Bốn API của người viết dùng chung bốn quyền `review:*` với đánh giá chủ trọ (không thêm quyền, không đổi quyền mặc định); admin gọi bốn API này luôn nhận 403 `PERMISSION_DENIED`.
- **Chi tiết công khai `GET /listings/:slugCode` có thêm hai trường** (6.20): `reviewCount` (số nguyên từ 0) và `ratingAverage` (trung bình làm tròn một chữ số thập phân, `null` khi chưa có đánh giá). Chỉ chi tiết công khai có; bốn danh sách thẻ tin và chi tiết riêng của chủ trọ không đổi. **Không phá vỡ cách gọi cũ**: chỉ thêm trường.
- **Điều kiện viết khác đánh giá chủ trọ**: chủ trọ phải đã trả lời trong cuộc trò chuyện về **chính tin này** (không tính tin khác của cùng chủ trọ). Chưa đủ: 403 `LISTING_REVIEW_NOT_ELIGIBLE`.
- **Hiển thị đi theo tin**: tin không hiện công khai thì cả năm API 404 `LISTING_NOT_FOUND` (kể cả `DELETE` của người viết); dòng còn nguyên và hiện lại cùng tin. Người viết bị khóa hay xóa thì đánh giá rời danh sách và hai con số ngay.
- **Mã lỗi mới** (đã thêm vào bảng mục 3 và kiểu `ErrorCode` ở Phụ lục B): `LISTING_REVIEW_NOT_FOUND` (404), `LISTING_REVIEW_NOT_ELIGIBLE` (403), `LISTING_REVIEW_ALREADY_EXISTS` (409), `LISTING_REVIEW_HIDDEN` (409), `LISTING_REVIEW_STATE_INVALID` (409, dùng ở mốc 2, mục ngay trên). Dùng lại `LISTING_NOT_FOUND` và `CANNOT_REVIEW_SELF`.
- **Giới hạn tần suất**: không thêm nhóm. Ba API ghi dùng nhóm `reviewWrite` (20 lần mỗi giờ theo người dùng, mỗi route đếm riêng); hai API đọc dùng `publicRead` (300 lần mỗi phút theo IP, mỗi route đếm riêng). **Route đọc đăng nhập tùy chọn thành sáu** (mục 2, 4.1): thêm `GET /listings/:id/reviews`.
- **Cần làm từ phía backend dev**: chạy `npm run migration:deploy` (bảng `listing_reviews`, không có phần dữ liệu). Đánh giá phòng mẫu trong `seed:demo` có ở mốc 2 (mục ngay trên).
- **Mốc 2 (cùng ngày)**: admin ẩn và gỡ ẩn đánh giá phòng (ba API `/moderation/listing-reviews`) và dữ liệu demo, xem mục ngay trên.

### 2026-11-07 · Làm rõ cách dựng khối đánh giá trên hồ sơ chủ trọ (không đổi API)

- **Chỉ sửa tài liệu**, backend và hợp đồng API giữ nguyên. Mục 6.40 có thêm phần "Dựng khối đánh giá trên hồ sơ chủ trọ: năm điều dễ sai": điều kiện hiện khối là `accountType === 'tenant'` (admin có `review:*` nhưng bị 403), danh sách chờ phiên xong và có id người dùng trong khóa truy vấn, đánh giá của mình ghim ở một nơi duy nhất, hai bộ phân trang cần hai tham số URL khác nhau, đánh giá bị ẩn chỉ người viết thấy qua `GET /review`.
- **Sửa một chỗ sót**: mục 2 và 4.1 còn ghi "bốn route đọc đăng nhập tùy chọn"; từ khi có `GET /landlords/:id/reviews` là **năm**. Route này cũng cần chờ phiên và refresh chủ động trước khi gọi (nếu không `isMine` là `null` và không ghim được đánh giá của mình).

### 2026-11-07 · Dữ liệu demo có thêm đánh giá chủ trọ (không đổi API)

- `npm run seed:demo` nay dựng thêm **30 đánh giá chủ trọ** và **35 cuộc trò chuyện** (30 là bằng chứng chat cho các đánh giá, vì chỉ người đã được chủ trọ trả lời mới đánh giá được; 5 là cảnh riêng). Chạy `npm run seed:demo -- --reset` trên database đã có dữ liệu demo để nhận phần mới.
- Cảnh dựng sẵn: chủ trọ nhiều đánh giá (Khoa 4,5), điểm lẻ làm tròn nửa lên (Bảo 3,25 hiện 3,3), chỉ một đánh giá (Tâm), chưa có đánh giá (Mai, Hà), đánh giá chỉ có sao, nhận xét nhiều dòng, đánh giá đã sửa, một đánh giá bị admin ẩn (Quân về Nhung), đánh giá của người viết bị khóa (Sơn về Khoa, không hiện công khai) và về chủ trọ bị khóa (Lan, hồ sơ 404). Lan Anh và Việt đã được Phát trả lời mà chưa đánh giá (thử viết); Tuấn nhắn Bảo chưa được trả lời (không viết được).
- `--reset` xóa thêm mọi đánh giá có người viết hoặc chủ trọ là tài khoản demo, kể cả đánh giá của người thật về chủ trọ demo, cùng nhật ký ẩn của chúng.
- Chỉ là dữ liệu mẫu cho tài khoản demo; không có đánh giá giả nào được thêm vào tài khoản thật của bạn.

### 2026-11-07 · Admin ẩn và gỡ ẩn đánh giá chủ trọ (mốc 2 của đánh giá chủ trọ; phần đánh giá xong)

- **Ba API mới** (mục 6.40), cần quyền `review:moderate` (chỉ admin giữ): `GET /moderation/reviews` (mọi đánh giá, mọi trạng thái, phân trang, lọc `status`, `landlordId`, `authorId`; mỗi phần tử có id và tên người viết lẫn chủ trọ, `hiddenReason`), `POST /moderation/reviews/:id/hide` và `POST /moderation/reviews/:id/unhide` (body `{ "reason": "..." }` bắt buộc, 1 đến 500 ký tự; trả **200** phần tử admin). Mỗi lệnh ghi đúng một dòng nhật ký kiểm duyệt kèm lý do trong cùng giao dịch.
- **Ẩn có hiệu lực ngay**: đánh giá bị ẩn rời danh sách công khai và hai con số của hồ sơ; gỡ ẩn thì trở lại. Gỡ ẩn đưa đánh giá thẳng về `visible` (khác tin đăng). Người viết thấy `status` `hidden_by_admin` và `hiddenReason` ở `GET /landlords/:id/review`; sửa bị 409 `REVIEW_HIDDEN`, xóa vẫn được.
- **Mã lỗi** đã có từ mốc 1: `REVIEW_STATE_INVALID` (409) khi ẩn đánh giá đã ẩn hoặc gỡ ẩn đánh giá đang hiện, `REVIEW_NOT_FOUND` (404).
- **Không giới hạn tần suất thêm** cho ba API này (chỉ admin gọi). Hai API ghi đọc lại tài khoản admin từ database mỗi lần gọi.
- **Đua**: admin ẩn đúng lúc người viết sửa thì sửa bị chặn (409 `REVIEW_HIDDEN`) và không mất cập nhật nào; đúng lúc người viết xóa thì xóa thắng và lệnh ẩn nhận 404.
- Bộ request Postman folder 26 có thêm các request kiểm duyệt; folder 03 và 18 đã cập nhật theo quyền và hồ sơ mới.

### 2026-11-07 · Đánh giá chủ trọ: viết, sửa, xóa, đọc và hai con số trên hồ sơ (mốc 1 của đánh giá chủ trọ)

- **Năm API mới** (mục 6.40): `GET /landlords/:id/reviews` (công khai, đọc đăng nhập tùy chọn, phân trang, mới viết trước), `GET /landlords/:id/review` (đánh giá của tôi và `canReview`), `POST /landlords/:id/review` (201), `PATCH /landlords/:id/review` (200), `DELETE /landlords/:id/review` (204). Số sao nguyên 1 đến 5, nhận xét tùy chọn 1 đến 1000 ký tự. Chỉ người tìm trọ **đã được chủ trọ trả lời trong chat** viết được (403 `REVIEW_NOT_ELIGIBLE`), mỗi chủ trọ một đánh giá (409 `REVIEW_ALREADY_EXISTS`).
- **Hồ sơ chủ trọ từ bảy lên chín trường**: `GET /landlords/:id` và kết quả `POST`, `DELETE /landlords/:id/follow` có thêm `reviewCount` (số nguyên từ 0) và `ratingAverage` (làm tròn một chữ số thập phân, `null` khi chưa có đánh giá). Chỉ thêm trường, FE cũ đọc theo tên không vỡ; chỗ nào kiểm đúng bảy khóa thì cần cập nhật. Hai số tính lúc đọc từ đúng tập mà danh sách công khai trả.
- **Quyền mới**: `review:read`, `review:create`, `review:update`, `review:delete`, `review:moderate` (danh mục thành 15 module). Mặc định `tenant` giữ bốn khóa đầu; `landlord` không giữ khóa nào; `review:moderate` chỉ admin giữ. **Admin giữ mọi quyền nhưng bốn API của người viết trả 403 `PERMISSION_DENIED`.** Cần chạy `npm run migration:deploy` trên database hiện có để tạo bảng và thêm khóa mặc định; token cấp trước đó chưa mang quyền mới đến lần refresh kế tiếp (tối đa 15 phút), `GET /auth/me` thấy ngay.
- **Mã lỗi mới** (đã thêm vào bảng mục 3 và kiểu `ErrorCode` ở Phụ lục B): `REVIEW_NOT_FOUND` (404), `REVIEW_NOT_ELIGIBLE` (403), `REVIEW_ALREADY_EXISTS` (409), `CANNOT_REVIEW_SELF` (409), `REVIEW_HIDDEN` (409), `REVIEW_STATE_INVALID` (409).
- **Giới hạn tần suất**: viết, sửa, xóa mỗi API 20 lần mỗi giờ theo người dùng (đếm riêng); hai API đọc dùng nhóm đọc công khai, 300 lần mỗi phút theo IP, mỗi API đếm riêng.
- **Ba API ghi đọc lại tài khoản từ database mỗi lần gọi**: tài khoản vừa bị khóa nhận 403 `ACCOUNT_LOCKED` ngay.
- **Cần FE làm**: escape `comment` khi hiện; hiện `reviewCount` kèm `ratingAverage`; khách nhận `isMine: null`; API danh sách đọc đăng nhập tùy chọn không bao giờ 401 nên làm mới token trước khi gọi; có thể dựng JSON-LD `aggregateRating` từ hai con số cho SEO trang hồ sơ.

### 2026-11-05 · Chat: đếm tin chưa đọc và đánh dấu đã đọc (mốc 2 của chat; phần chat xong)

- **Hai API mới** (mục 6.39), cần đăng nhập: `GET /me/conversations/unread-count` (trả `{ unreadConversations, unreadMessages }`, cho cái chuông) và `POST /conversations/:id/read` (body `{ "upToSeq": số nguyên }`, trả **200** một phần tử cuộc trò chuyện với `unreadCount` mới). Mốc đã đọc chỉ tăng và không vượt tin cuối; gọi lặp an toàn; tin đến sau lúc FE nhìn vẫn còn chưa đọc.
- **Thêm trường, không đổi gì đang chạy**: mỗi phần tử cuộc trò chuyện (hộp thư, `GET /conversations/:id`, `conversation` của route mở, kết quả của `read`) có thêm **`unreadCount`**, số tin của bên kia mà người gọi chưa đọc (số nguyên từ 0; luôn `0` ở route mở). Các trường cũ giữ nguyên. Mốc đã đọc của ai vẫn **không** có trong phản hồi.
- **Quyền**: không có khóa mới. `conversation:read` cho `unread-count`, `conversation:update` cho `read`; cả hai đã có sẵn từ mốc 1 (mặc định `tenant` và `landlord` đều giữ). Admin vẫn bị 403 ở cả bảy API chat. Hai API mới lấy quyền từ token như các API đọc, nên đổi quyền có hiệu lực sau lần refresh kế tiếp.
- **Giới hạn tần suất**: cả hai thuộc nhóm đọc, 120 lần mỗi phút theo người dùng, **mỗi API đếm riêng** (năm API trong nhóm này). Hỏi `unread-count` mỗi 15 đến 30 giây là dư.
- **Chấm "chưa đọc" và cái chuông** dựng được từ bây giờ (mục 7, bước 7 của luồng chat). Bộ request Postman folder 25 có thêm các request cho hai API mới.
- **Giới hạn đã biết**: gửi tin dời mốc đã đọc của chính người gửi tới tin cuối, nên một tin của bên kia chưa kịp xem sẽ được tính là đã đọc nếu mình gửi tin từ một tab khác. Chưa có "đã xem" cho bên kia.

### 2026-11-05 · Chat giữa người tìm trọ và chủ trọ: mở cuộc trò chuyện, gửi tin, đọc tin, hộp thư (mốc 1 của chat)

- **API mới** (mục 6.39), cả năm cần đăng nhập: `POST /listings/:id/conversations` (mở cuộc trò chuyện hoặc nhắn tiếp từ một tin, 201 `{ conversation, message }`), `POST /conversations/:id/messages` (gửi tin, 201), `GET /conversations/:id/messages` (đọc theo con trỏ `seq`: `limit`, `afterSeq`, `beforeSeq`, trả `{ items, hasMore, lastSeq }`), `GET /conversations/:id` (một phần tử) và `GET /me/conversations` (hộp thư có phân trang, lọc `listingId`). Tin nhắn chỉ có chữ, 1 đến 1000 ký tự. Hỏi lại bằng REST, chưa có kênh đẩy.
- **Quyền mới**: `conversation:read`, `conversation:create`, `conversation:update`, `message:create` (danh mục thành 14 module). Mặc định `tenant` giữ cả bốn, `landlord` giữ ba (không có `conversation:create`, nên chỉ trả lời, không tự mở). **Admin giữ mọi quyền nhưng cả năm API đều trả 403 `PERMISSION_DENIED`.** Cần chạy `npm run migration:deploy` trên database hiện có để thêm khóa mặc định; token cấp trước đó chưa mang quyền mới đến lần refresh kế tiếp (tối đa 15 phút), `GET /auth/me` thấy ngay.
- **Mã lỗi mới** (đã thêm vào bảng mục 3 và kiểu `ErrorCode` ở Phụ lục B): `CONVERSATION_NOT_FOUND` (404), `CANNOT_CHAT_WITH_SELF` (409), `CHAT_PEER_UNAVAILABLE` (409).
- **Giới hạn tần suất mới** (mục 3): mở cuộc trò chuyện 20 lần mỗi giờ, gửi tin 30 lần mỗi phút, mỗi API đọc 120 lần mỗi phút, đều theo người dùng, mỗi API đếm riêng.
- **Hai API gửi đọc lại tài khoản từ database mỗi lần gọi**: tài khoản vừa bị khóa nhận 403 `ACCOUNT_LOCKED` ngay. Người bên kia bị khóa hoặc đã xóa thì gửi nhận 409 `CHAT_PEER_UNAVAILABLE`, đọc vẫn được.
- **Không đổi**: mọi API cũ. Chỉ `isPublic` của chat dùng chung luật hiển thị công khai với danh sách và chi tiết tin.
- **Mốc 2** (đếm tin chưa đọc và đánh dấu đã đọc) nằm ở mục nhật ký ngay trên. Bộ request Postman có folder 25 cho các API chat.

### 2026-11-05 · Tọa độ nhà trọ phải gần phường đã chọn, và `GET /wards` có `bounds` (mốc 2 của giới hạn tọa độ: hộp của từng phường; phần giới hạn tọa độ xong)

- **ĐỔI KHÁC VỚI TRƯỚC**: `POST /properties` và `PATCH /properties/:id` (mục 6.17) giờ trả thêm **400 `COORDINATE_FAR_FROM_WARD`** (mã mới, đã thêm vào bảng mã lỗi ở mục 3 và kiểu `ErrorCode` ở Phụ lục B) khi cặp `latitude`, `longitude` nằm trong khung thành phố nhưng ngoài **hộp của phường đã chọn nới thêm 0.0045 độ mỗi phía (khoảng 500 m)**; đúng biên tính là trong. `errors` có hai dòng (`latitude` và `longitude`, cùng `code`), câu lỗi nêu tên phường. Lỗi thì không có gì được lưu. Điểm ngoài cả hai khung vẫn nhận `COORDINATE_OUT_OF_AREA` (khung kiểm trước).
- **ĐỔI KHÁC VỚI TRƯỚC (đổi phường)**: `PATCH /properties/:id` chỉ đổi `wardCode` sang phường khác, không gửi tọa độ, mà nhà trọ đang có tọa độ: tọa độ **đang lưu** được kiểm với phường mới bằng cả hai lớp, và trượt thì 400 `COORDINATE_OUT_OF_AREA` hoặc `COORDINATE_FAR_FROM_WARD` với câu nói rõ đây là tọa độ đang lưu. FE nên gửi kèm tọa độ mới ghim trong `bounds` của phường mới, hoặc `latitude` và `longitude` đều `null`. Nhà trọ chưa có tọa độ thì đổi phường bình thường. Gửi đúng phường đang lưu, hoặc không gửi `wardCode`, thì không kiểm gì.
- **Thêm `bounds`**: `GET /wards`, `POST /wards` và `PATCH /wards/:code` (mục 6.15 và 6.30) mỗi phường trả thêm `bounds`: `{ minLatitude, maxLatitude, minLongitude, maxLongitude }` (hộp thô, chưa nới lề) hoặc `null`. Các trường cũ giữ nguyên, nên FE cũ không bị vỡ. Sau `npm run seed`, cả 168 phường mặc định có hộp; phường admin thêm qua API luôn `null` (API không nhận hộp). Phường lồng trong nhà trọ và tin (`ward`) **không đổi**, không có `bounds`. FE dùng `bounds` để zoom bản đồ về phường và giới hạn chỗ ghim.
- **Thứ tự kiểm lỗi**: `VALIDATION_FAILED`, `WARD_UNKNOWN`, `AMENITY_UNKNOWN`, `COORDINATE_OUT_OF_AREA`, `COORDINATE_FAR_FROM_WARD`. Ở `PATCH`, 404 và 403 `NOT_RESOURCE_OWNER` đứng trước `WARD_UNKNOWN`.
- **Không đổi**: miền ±90 và ±180 cùng luật "gửi cả hai hoặc không gửi"; quyền; giới hạn 30 lần ghi mỗi giờ; hình dạng nhà trọ và tin; các `GET` nhà trọ và tin trả tọa độ đã lưu nguyên xi, kể cả dòng cũ lệch phường. Không gửi tọa độ và không đổi phường thì không kiểm gì, và `null` cả hai luôn xóa được tọa độ.
- **Giới hạn đã biết**: hộp là hình chữ nhật bao quanh, không phải đường ranh chính xác, nên góc hộp không thuộc phường vẫn qua; hộp Côn Đảo rộng (phần lớn là biển). Backend vẫn **không** tự tìm tọa độ từ địa chỉ và không gọi dịch vụ bản đồ nào: FE tự ghim.
- **Dữ liệu demo**: hai nhà trọ demo (Phú Nhuận, Bình Trị Đông) đã dời vào trong hộp phường của chúng; chạy lại `npm run seed:demo` để cập nhật. Muốn có hộp phường trên DB hiện có: `npm run migration:deploy` rồi `npm run seed` (một lần). Nếu seed chưa chạy thì hộp rỗng và lớp "gần phường" im lặng tắt cho tới khi seed chạy.

### 2026-11-05 · Tọa độ nhà trọ phải nằm trong khu vực thành phố (mốc 1 của giới hạn tọa độ: hai khung bao quanh thành phố)

- **ĐỔI KHÁC VỚI TRƯỚC**: `POST /properties` và `PATCH /properties/:id` (mục 6.17) giờ trả **400 `COORDINATE_OUT_OF_AREA`** (mã mới, đã thêm vào bảng mã lỗi ở mục 3 và kiểu `ErrorCode` ở Phụ lục B) khi cặp `latitude`, `longitude` nằm ngoài cả hai khung: đất liền (vĩ độ 10.2 đến 11.7, kinh độ 106.2 đến 107.7) và Côn Đảo (vĩ độ 8.4 đến 8.9, kinh độ 105.9 đến 106.9); đúng biên tính là trong. Trước đây mọi cặp trong miền ±90 và ±180 đều được lưu, kể cả Hà Nội hay giữa biển. `errors` có hai dòng (`latitude` và `longitude`, cùng `code`). Lỗi thì không có gì được lưu hay đổi.
- **Thứ tự kiểm lỗi**: sau `VALIDATION_FAILED` (miền ±90 và ±180, chỉ một tọa độ: giữ nguyên), `WARD_UNKNOWN` và `AMENITY_UNKNOWN`. Ở `PATCH`, 404 và 403 `NOT_RESOURCE_OWNER` đứng trước.
- **Không gửi tọa độ thì không kiểm gì**, và gửi `null` cả hai luôn xóa được tọa độ. Nhà trọ cũ đang giữ tọa độ ngoài vùng vẫn đọc ra đúng như đã lưu và vẫn sửa được tên, địa chỉ, phí, tiện ích; chỉ bị kiểm khi gửi tọa độ mới.
- **FE tự ghim tọa độ từ địa chỉ** bằng dịch vụ bản đồ của FE; backend không tìm tọa độ từ địa chỉ và không gọi dịch vụ bản đồ nào, chỉ kiểm lại điểm gửi lên.
- **Mốc 2 (cùng ngày)**: kiểm điểm có gần đúng phường đã chọn không (mã `COORDINATE_FAR_FROM_WARD`) và `bounds` của từng phường trong `GET /wards` để FE zoom bản đồ. Xem mục ngay trên.
- **Không đổi**: quyền `property:create` và `property:update`, giới hạn 30 lần ghi mỗi giờ, hình dạng nhà trọ và tin, các `GET`. Không bảng, cột hay migration mới.

### 2026-11-02 · Không xóa được ảnh cuối cùng của tin (mốc 2 của đăng tin kèm ảnh; phần đăng tin kèm ảnh xong)

- **ĐỔI KHÁC VỚI TRƯỚC**: `DELETE /listings/:id/images/:imageId` (mục 6.28) khi tin chỉ còn một ảnh giờ trả **409 `LISTING_IMAGE_REQUIRED`** (mã mới, đã thêm vào bảng mã lỗi ở mục 3 và kiểu `ErrorCode` ở Phụ lục B). Dòng ảnh và tệp còn nguyên. Trước đây xóa được ảnh cuối và tin về 0 ảnh.
- **Còn từ 2 ảnh trở lên thì xóa như cũ** (204, ảnh nhỏ nhất còn lại thành ảnh bìa). Hai lần xóa đồng thời hai ảnh của tin có đúng 2 ảnh: đúng một lần 204, lần kia 409. Hai lần xóa cùng một ảnh: một lần 204, lần kia 404 `NOT_FOUND`.
- **Thứ tự kiểm lỗi**: 404 `LISTING_NOT_FOUND` hoặc 403 `NOT_RESOURCE_OWNER`, rồi 404 `NOT_FOUND` (ảnh không có), rồi 409. Nên người không phải chủ tin nhận 403 chứ không phải 409, và tin cũ chưa có ảnh nào xóa ảnh bất kỳ vẫn là 404 `NOT_FOUND` như trước.
- **Muốn thay ảnh duy nhất**: tải ảnh mới lên trước (`POST /listings/:id/images`), rồi mới xóa ảnh cũ.
- **FE cần làm**: tắt nút "Xóa" của ảnh khi tin chỉ còn 1 ảnh, và vẫn hiện `message` của backend nếu gặp 409 (mục 7, bước 8 của Chủ trọ).
- **Không đổi**: quyền `listing:update`, việc xóa ảnh không bị giới hạn tần suất, `POST /listings/:id/images`, đăng tin, các `GET` và `/media/public/<tệp>`. Không bảng, cột hay migration mới.

### 2026-11-02 · Đăng tin kèm ảnh trong một lần gọi (mốc 1 của đăng tin kèm ảnh)

- **ĐỔI KHÁC VỚI TRƯỚC**: `POST /properties/:propertyId/listings` (mục 6.18) giờ **chỉ nhận `multipart/form-data`**: các trường chữ của tin cộng từ 1 đến 5 tệp ở trường `images`. Đường JSON cũ **đã bỏ**: gửi JSON nhận 400 `IMAGE_INVALID`. FE, script và bộ Postman gọi bằng JSON phải đổi sang `FormData` cùng đợt (ví dụ ở 6.18).
- **Tất cả hoặc không gì cả**: tin, các dòng ảnh và các tệp ảnh được lưu cùng lúc; một ảnh sai, một trường sai, hết hạn mức hay lỗi ghi tệp thì không có tin, không dòng ảnh và không tệp ảnh nào được giữ lại.
- **Phản hồi 201** vẫn là "Tin của chủ trọ" (hình dạng không đổi), nhưng giờ `images[]` có từ 1 đến 5 ảnh đúng thứ tự gửi và `coverImageUrl` là ảnh đầu (trước đây luôn `[]` và `null` lúc vừa đăng).
- **`IMAGE_INVALID` có `errors`** ở đường này: `field` là `images` (thiếu ảnh) hoặc `images.N` (ảnh thứ N sai, đếm từ 0), `code` là `imagesRequired`, `wrongField` hoặc `notImage`. Hơn 5 tệp là 400 `BAD_REQUEST` chung; một ảnh quá dung lượng là 413 `PAYLOAD_TOO_LARGE`.
- **Số trong form** đến dạng chuỗi và chỉ chuỗi số thập phân thường được nhận (`1e5`, `0x10`, khoảng trắng, chuỗi rỗng là 400 `VALIDATION_FAILED`); trường tùy chọn thì bỏ hẳn khỏi form.
- **Thứ tự báo lỗi mới** ghi ở 6.18 (ảnh sai được báo trước lỗi nhà trọ của người khác). Quyền, hạn mức, giới hạn 60 lần mỗi giờ và việc tin hiện ngay **không đổi**.
- **Không đổi**: `POST /listings/:id/images` (vẫn thêm được ảnh cho tin đã đăng, kể cả tin cũ chưa có ảnh), `PATCH /listings/:id` (JSON), ẩn, hiện, xóa tin, các `GET` và `/media/public/<tệp>`.
- **Mốc 2 đã làm** (xem mục ngay phía trên): `DELETE /listings/:id/images/:imageId` không còn xóa được ảnh cuối cùng của một tin.

### 2026-10-23 · Thêm bộ dữ liệu demo cho FE: `npm run seed:demo` (không đổi API)

- **API không đổi.** Backend có thêm lệnh nạp dữ liệu để FE có thứ mà dựng màn hình: 9 chủ trọ và 10 người tìm trọ ở đủ các trạng thái (gói còn hạn và đã gia hạn trước, đang dùng thử, hết dùng thử, gói hết hạn, vượt hạn mức, bị khóa, mới đăng ký), 12 nhà trọ, 53 tin kèm hơn 200 ảnh minh họa (37 tin hiện công khai), đơn, kỳ gói, theo dõi và tin đã lưu. Danh sách tài khoản và số liệu để đối chiếu nằm ở mục 2, "Dữ liệu demo có sẵn".
- **Chạy riêng, không nằm trong `seed`**; mốc thời gian tính từ lúc chạy nên cần `npm run seed:demo -- --reset` để làm mới sau vài tuần. Mọi tài khoản demo dùng chung mật khẩu `DEMO_SEED_PASSWORD` trong `.env` của backend.
- **Postman**: chưa đổi vì không có API nào đổi.

### 2026-10-23 · Rà soát lại tài liệu theo code, thêm hướng dẫn Next.js, nguyên tắc nghiệp vụ và phụ lục tra nhanh (không đổi API)

- **API không đổi.** Đọc lại toàn bộ controller, DTO, mapper và service rồi đối chiếu với file này (đối chiếu bằng đọc code, không chạy API): 69 route, quyền yêu cầu, giới hạn tần suất, hình dạng phản hồi, luật nhập liệu và 55 mã lỗi đều khớp. Chỉ sửa chỗ sai và bổ sung chỗ thiếu.
- **Sửa cho đúng**:
  - **`Retry-After` và `X-Request-Id` không đọc được bằng JS khi FE khác origin với API**, vì backend bật CORS nhưng chưa khai báo `Access-Control-Expose-Headers`. Trước đây file hướng dẫn FE "đọc `Retry-After`" như thể luôn làm được (mục 2 và 3). Đã ghi cách xử lý (dùng cột "Bị chặn trong" của bảng giới hạn làm dự phòng).
  - Mục 2 chỉ nêu `GET /listings/:slugCode` là đọc đăng nhập tùy chọn; thực tế là **bốn** route (thêm `GET /listings`, `GET /landlords/:id`, `GET /landlords/:id/listings`).
  - Mục 3 và 4 dặn "chỉ refresh khi gặp 401" trong khi bốn route trên **không bao giờ trả 401** khi token hết hạn mà lặng lẽ trả bản khách (mất số điện thoại, tim, theo dõi). Đã thêm quy tắc refresh chủ động trước khi gọi (mục 4, 4.1).
  - `q` của tìm kiếm là khớp một phần (chuỗi con), không phải khớp nguyên từ, và không tìm trong tên tỉnh; `page` tối đa 1.000.000; mã tin viết hoa không khớp; `DB_UNAVAILABLE` chỉ gặp ở thao tác ghi sau khi backend tự thử lại 3 lần; `SESSION_EXPIRED` là hạn cố định 30 ngày kể từ lúc đăng nhập (refresh không gia hạn); refresh của tài khoản đã xóa trả `SESSION_REVOKED`.
- **Thêm**: mục 4.1 (Next.js: SSR, SEO và phiên chỉ nằm trong bộ nhớ, kèm cảnh báo `SameSite=Strict`, giới hạn refresh của khách và IP khi server FE gọi API); bảng "Ai làm được gì" ở mục 5; mục 8.1 đến 8.3 (nguyên tắc chung, các máy trạng thái, sáu ví dụ có số liệu); Phụ lục A (bảng tra nhanh 69 API), B (kiểu TypeScript) và C (bảng luật nhập liệu).
- **Postman**: chưa đổi vì không có API nào đổi.
- **Đề xuất cho backend, chưa làm**: thêm `exposedHeaders: ['Retry-After', 'X-Request-Id']` vào `app.enableCors` ở `src/app.factory.ts` để FE khác origin đọc được hai header này. Khi làm xong thì sửa lại các dòng nói về chuyện này ở mục 2 và 3.

### 2026-10-22 · Rà soát tài liệu: sửa chỗ cũ, thêm hướng dẫn chạy thử và kịch bản demo (không đổi API)

- **API không đổi.** Chỉ sửa tài liệu và bộ Postman cho khớp code. Đã đối chiếu tự động từng route, quyền yêu cầu, tên trường phản hồi, mã lỗi (và mã HTTP của chúng) và các con số giới hạn với code: khớp.
- **Sửa cho đúng**: bảng quyền ở mục 5 (cột "Đã có API" ghi "chưa" cho `catalog`, `listing:moderate`, `favorite`, `plan`, `subscription` dù API đã chạy); mục 10 (không còn mục nào chờ làm, bỏ dòng "còn lại: đo tốc độ" đã cũ); câu mở đầu bảng giới hạn tần suất ở mục 3 (sáu API đọc, không phải năm); danh sách API phân trang ở mục 2; mô tả `NOT_RESOURCE_OWNER` và `RATE_LIMITED`; thêm mã `UNAUTHORIZED` vào bảng lỗi; câu "dữ liệu cá nhân trả về" ở mục 8.
- **Thêm**: "Chạy thử với backend trên máy" ở mục 2 (cổng, origin, dữ liệu sau `seed`) và "Kịch bản demo" ở mục 7.
- **Postman**: thêm folder **23 Kịch bản demo** và **24 Lỗi đăng ký trùng** (cả hai chạy riêng, không cần folder nào chạy trước); thêm ca lỗi còn thiếu vào folder 01 (đăng nhập sai), 03 (loại tài khoản không có, người thường xem danh mục quyền), 04 (lỗi khóa, mở khóa, thu hồi phiên), 08 và 09 (quyền của người tìm trọ, sửa và xóa tin hoặc nhà trọ không tồn tại hay của người khác); sửa mô tả cũ ở folder 09, 10 và phần giới thiệu bộ.

### 2026-10-21 · Admin xem thống kê doanh thu (mốc 2 của đơn và doanh thu cho admin; phần đơn và doanh thu xong)

- **API mới** (mục 6.38): `GET /orders/revenue`, cùng quyền `order:report` (chỉ admin giữ). Query tùy chọn: `from`, `to` (ngày **trả**, giờ Việt Nam, luật y hệt `GET /orders/all`) và `groupBy` (`day` hoặc `month`, mặc định `month`). Không có phân trang hay `status`: tham số lạ là 400. Trả `{ from, to, groupBy, timeZone, paidCount, paidAmount, byPlan, series }`.
- `byPlan` có một phần tử cho mỗi gói có đơn `paid` trong khoảng: `{ planId, planName, paidCount, paidAmount }`, `planName` là tên hiện tại của gói, `paidAmount` cộng giá đã chốt trên từng đơn, xếp tiền giảm dần. `series` có một phần tử cho mỗi ngày (`YYYY-MM-DD`) hoặc tháng (`YYYY-MM`) giờ Việt Nam có đơn, xếp tăng dần; **chuỗi thưa**, FE tự điền ô trống.
- **Ba tổng luôn bằng nhau** (`paidAmount` ngoài cùng, tổng `byPlan`, tổng `series`) vì cùng một câu truy vấn, kể cả khi có thanh toán đang diễn ra. Đơn chờ và đơn hủy không bao giờ tính. Tổng vượt 2,1 tỷ đồng vẫn đúng.
- **Hai API dùng hai loại ngày khác nhau**: `GET /orders/all` lọc theo ngày tạo, `GET /orders/revenue` lọc theo ngày trả, nên cùng khoảng ngày có thể cho hai tổng khác nhau (mục 6.38). Không lọc ngày thì hai tổng bằng nhau.
- **Không mã lỗi mới, không giới hạn tần suất.** Kiểm lại admin mỗi lần gọi (`@FreshAuth`) như `GET /orders/all`. Chỉ **thêm đường dẫn mới**, không phá FE đang chạy. Tiền là tiền của thanh toán thử.
- **FE cần làm** (tùy chọn): trang doanh thu cho admin (mục 7, Màn hình admin).

### 2026-10-21 · Admin xem đơn mua gói của mọi chủ trọ (mốc 1 của đơn và doanh thu cho admin)

- **API mới** (mục 6.37): `GET /orders/all`, quyền `order:report` (chỉ admin giữ). Phân trang như mục 2, bộ lọc `status`, `landlordId`, `planId` và hai ngày `from`, `to` (ngày **tạo** đơn, tính theo giờ Việt Nam). Trả `{ items, total, page, pageSize, summary }`, đơn mới nhất nằm trên. Mỗi phần tử là **một đơn đúng như ở 6.27 (mười ba trường) thêm `landlord: { id, name, email }`**. `summary` là `{ paidCount, paidAmount }`: số đơn `paid` và tổng giá đã chốt của đúng tập đang lọc.
- **Quyền mới `order:report`** (hành động chỉ admin của module `order`): `GET /permissions` liệt kê nó; cấp cho `landlord` hay `tenant` qua `PATCH /account-types/:key` là 400 `PERMISSION_ADMIN_ONLY`. Quyền mặc định của chủ trọ **không đổi** (`order:create`, `order:read`, `order:cancel`).
- **Không mã lỗi mới**: dùng `VALIDATION_FAILED`, `TOKEN_MISSING`, `TOKEN_INVALID`, `PERMISSION_DENIED`, `ACCOUNT_LOCKED`.
- **Kiểm lại admin mỗi lần gọi** (`@FreshAuth`): admin vừa bị khóa nhận 403 `ACCOUNT_LOCKED`, admin đã bị xóa nhận 401 `TOKEN_INVALID`, chủ trọ mang token cấp từ trước vẫn bị 403, dù token còn hạn.
- **Token mới của chủ trọ có ba khóa lẻ** `order:create`, `order:read`, `order:cancel` thay cho khóa gộp `order:manage` (vì module `order` giờ có một hành động chỉ admin nên không gộp được nữa). FE đọc quyền ở `GET /auth/me` (đã mở rộng từng hành động) nên **không bị ảnh hưởng**; chỉ ai tự giải mã token mới thấy khác. Token cũ vẫn dùng được cho các API đơn của chủ trọ cho đến khi hết hạn.
- `GET /orders` và `GET /orders/:id` **giữ nguyên** (chỉ đơn của chính người gọi, admin vẫn bị 403 `NOT_RESOURCE_OWNER` khi mở đơn người khác). Phản hồi mới có `Cache-Control: private, no-store`. Chỉ **thêm đường dẫn mới**, không phá FE đang chạy.
- Thống kê doanh thu theo gói và theo ngày hoặc tháng được làm ở mốc 2, ngay bên dưới (mục 6.38).
- **FE cần làm** (tùy chọn): màn hình đơn mua gói cho admin (mục 7, Màn hình admin).

### 2026-10-21 · Tin đang hiện trên hồ sơ chủ trọ

- **API mới** (mục 6.36): `GET /landlords/:id/listings`, công khai, đọc đăng nhập tùy chọn. Chỉ nhận `page` và `pageSize`; xếp mới đăng trước; trả `{ items, total, page, pageSize }`. Mỗi phần tử **giống hệt phần tử của `GET /listings`** (15 trường, kể cả `landlord` và `isFavorite`), nên dùng lại một thẻ tin.
- **Cùng luật hiển thị với `GET /listings`**, nên `total` luôn bằng `publicListingCount` của hồ sơ cùng chủ trọ. Chủ trọ hết dùng thử và hết gói thì 200 với `items` rỗng và `total` 0.
- **Không mã lỗi mới**: dùng `LANDLORD_NOT_FOUND` (cùng định nghĩa với hồ sơ: chủ trọ bị khóa, đã xóa hay không phải chủ trọ đều 404), `INVALID_ID`, `VALIDATION_FAILED` (tham số lạ như `sort` hay `q` cũng bị 400), `RATE_LIMITED`.
- **Giới hạn tần suất**: 300 lần mỗi phút theo IP, bộ đếm riêng của API này (mục 3).
- Hồ sơ `GET /landlords/:id` **giữ nguyên bảy trường**, `GET /listings` không đổi. Chỉ thêm một đường dẫn mới, **không phá FE đang chạy**.
- **FE cần làm** (tùy chọn): đặt danh sách tin dưới trang hồ sơ chủ trọ, gọi song song với hồ sơ (mục 7).

### 2026-10-21 · Hồ sơ cá nhân

- **API mới** (mục 6.35): `GET /me/profile` (quyền `profile:read`) và `PATCH /me/profile` (quyền `profile:update`). Chỉ sửa được `name` và `phone`. Phản hồi có đúng bảy trường: `id`, `email`, `name`, `phone`, `accountType`, `status`, `createdAt`. Không có tham số id: luôn là hồ sơ của người trong token.
- **ĐỔI KHÁC VỚI TRƯỚC**: người đăng bài **đổi được số điện thoại** (trước đây không đổi được sau khi đăng ký). Luật như lúc đăng ký: bắt buộc, đúng định dạng, không trùng số người đăng bài khác (tính cả tài khoản đã xóa); gửi lại đúng số của mình là hợp lệ. Người đăng bài gửi `phone: null` bị 400. Mục 8 đã sửa theo.
- **Không mã lỗi mới**: dùng `VALIDATION_FAILED` (kể cả câu "Người đăng bài phải có số điện thoại." ở trường `phone`), `PHONE_TAKEN`, `TOKEN_MISSING`, `TOKEN_INVALID`, `PERMISSION_DENIED`, `ACCOUNT_LOCKED`, `RATE_LIMITED`.
- **Giới hạn tần suất mới**: `PATCH /me/profile` 30 lần mỗi giờ theo người dùng; `GET` không giới hạn (mục 3).
- Hai API **đọc lại tài khoản trong database mỗi lần gọi**: tài khoản bị khóa nhận 403 `ACCOUNT_LOCKED`, tài khoản đã xóa nhận 401 `TOKEN_INVALID`, dù token còn hạn.
- Quyền `profile:read` và `profile:update` đã có trong danh mục và trong quyền mặc định của người tìm trọ và chủ trọ từ trước; giờ có API thật (mục 5). Quyền mặc định **không đổi**. `GET /auth/me` giữ nguyên.

### 2026-10-21 · Danh sách người dùng cho admin

- **API mới** (mục 6.34): `GET /users`, quyền `user:read` (chỉ admin giữ). Phân trang như mục 2, bộ lọc `accountType` và `status`, tìm `q` theo email, tên hoặc số điện thoại. Trả `{ items, total, page, pageSize }`, người mới đăng ký nằm trên; mỗi phần tử có tám trường `id`, `email`, `name`, `phone`, `accountType`, `status`, `lockedReason`, `createdAt`.
- **Tìm kiếm**: không phân biệt hoa thường kể cả chữ Việt có dấu, nhưng dấu phải khớp (`nguyen` không ra `Nguyễn`). Số điện thoại tìm được dù gõ có khoảng trắng, dấu chấm, dấu gạch hay dạng `+84`. `%`, `_` và `\` là chính chúng.
- **Không mã lỗi mới**: dùng `VALIDATION_FAILED`, `TOKEN_MISSING`, `TOKEN_INVALID`, `PERMISSION_DENIED`, `ACCOUNT_LOCKED`.
- **Kiểm lại admin mỗi lần gọi** (`@FreshAuth`): vì danh sách có email và số điện thoại của mọi người, admin vừa bị khóa nhận 403 `ACCOUNT_LOCKED` ngay và admin đã bị xóa nhận 401 `TOKEN_INVALID`, dù token còn hạn. Đây là API đọc đầu tiên áp dụng việc này.
- Phản hồi có `Cache-Control: private, no-store`. Quyền `user:read` đã có trong danh mục quyền, giờ có API thật (mục 5); quyền mặc định của các loại tài khoản **không đổi**.
- Phản hồi của `POST /users/:id/lock` và `unlock` **không đổi** (sáu trường, không có `lockedReason` và `createdAt`): FE tải lại danh sách hoặc tự ghép.
- Chỉ **thêm đường dẫn mới**, không đổi API đang chạy.
- **FE cần làm** (tùy chọn): màn hình quản lý người dùng cho admin (mục 7, Màn hình admin).

### 2026-10-21 · Cờ isFavorite ở danh sách và chi tiết tin công khai (mốc 2 của lưu tin yêu thích; phần lưu tin xong)

- **Thêm trường `isFavorite`** vào mỗi phần tử của `GET /listings` (6.19) và vào `GET /listings/:slugCode` (6.20): `null` với khách, token sai hoặc token hết hạn (không bao giờ 401); `true` hoặc `false` với người đã đăng nhập, theo dòng lưu của chính họ (chủ trọ và admin nhận `false`). Các trường khác giữ nguyên.
- **Đổi cách đọc**: `GET /listings` từ không đọc token sang **đọc đăng nhập tùy chọn**, và phản hồi giờ có `Cache-Control: private, no-store` (trước đó không có, chi tiết tin vốn đã có). Proxy hay CDN không cache chung danh sách này nữa.
- Danh sách tin của chủ trọ (`GET /me/listings`, `GET /me/listings/:id`), danh sách kiểm duyệt của admin và danh sách tin đã lưu **không đổi**: hai danh sách đầu không có `isFavorite`, danh sách tin đã lưu luôn `true`.
- Chỉ **thêm một trường**: không phá FE cũ (FE kiểm chặt danh sách trường của mỗi phần tử thì cần thêm `isFavorite`).
- **FE cần làm** (tùy chọn): nút tim trên thẻ tin và trang chi tiết, gửi kèm access token khi gọi hai API này nếu đã đăng nhập (mục 7).

### 2026-10-21 · Lưu tin yêu thích: lưu, bỏ lưu và danh sách đã lưu (mốc 1 của lưu tin yêu thích)

- **API mới** (mục 6.33): `POST /listings/:id/favorite` (quyền `favorite:create`), `DELETE /listings/:id/favorite` (quyền `favorite:delete`) và `GET /me/favorites` (quyền `favorite:read`). `POST` và `DELETE` không có body, trả 200 `{ listingId, isFavorite }`, gọi lại an toàn. `GET /me/favorites` trả `{ items, total, page, pageSize }`, tin mới lưu nằm trên, mỗi phần tử là tin tóm tắt công khai cộng `favoritedAt` và `isFavorite: true`.
- **Không mã lỗi mới**: dùng `LISTING_NOT_FOUND` (lưu tin không hiện công khai), `INVALID_ID`, `PERMISSION_DENIED`, `TOKEN_MISSING`, `RATE_LIMITED`.
- **Quyền**: mặc định chỉ `tenant` giữ `favorite:*`. **Admin giữ mọi quyền nhưng vẫn nhận 403 `PERMISSION_DENIED`** ở cả ba API (backend kiểm loại tài khoản).
- **Giới hạn tần suất**: `POST` và `DELETE` mỗi API 120 lần mỗi giờ theo người dùng; `GET /me/favorites` 300 lần mỗi phút theo IP (mục 3).
- Tin không còn hiện công khai thì biến khỏi danh sách đã lưu nhưng dòng lưu vẫn còn: tin hiện lại thì quay về đúng chỗ.
- Chỉ thêm đường dẫn mới, **không đổi API đang chạy** ở mốc này (cờ `isFavorite` ở danh sách và chi tiết tin là mốc 2, ngay bên dưới).
- **FE cần làm** (tùy chọn): nút tim và trang "Tin đã lưu" (mục 7).

### 2026-10-20 · Theo dõi và bỏ theo dõi chủ trọ (mốc 2 của theo dõi chủ trọ, phần ghi)

- **API mới** (mục 6.32): `POST /landlords/:id/follow` (quyền `follow:create`) và `DELETE /landlords/:id/follow` (quyền `follow:delete`). Không có body. Cả hai trả 200 kèm hồ sơ mới của chủ trọ (bảy trường như 6.31) với `isFollowing` và `followerCount` đã cập nhật, nên FE không cần gọi lại `GET`. Gọi lại an toàn: theo dõi khi đã theo dõi, bỏ theo dõi khi chưa theo dõi đều 200 và số không đổi.
- **Mã lỗi mới**: `CANNOT_FOLLOW_SELF` (409), đã thêm vào bảng mã lỗi (mục 3). `LANDLORD_NOT_FOUND` giờ cũng trả ở hai API này.
- **Quyền**: mặc định chỉ `tenant` giữ `follow:create` và `follow:delete`. **Admin giữ mọi quyền nhưng vẫn nhận 403 `PERMISSION_DENIED`** ở hai API này (backend kiểm loại tài khoản). Chủ trọ được admin cấp quyền thì theo dõi được chủ trọ khác nhưng không theo dõi được chính mình (409).
- **Giới hạn tần suất**: hai API mỗi API 60 lần mỗi giờ theo người dùng (mục 3).
- **`isFollowing` của người đã đăng nhập giờ có thể là `true`** ở `GET /landlords/:id` (trước đó luôn là `false` vì chưa có API ghi).
- Chỉ thêm đường dẫn mới, **không đổi API đang chạy**: không phá FE cũ.
- **FE cần làm** (tùy chọn): nút theo dõi trên trang hồ sơ chủ trọ (mục 7).

### 2026-10-20 · Hồ sơ công khai của chủ trọ (mốc 1 của theo dõi chủ trọ, phần đọc)

- **API mới** (mục 6.31): `GET /landlords/:id`, công khai, đọc đăng nhập tùy chọn. Trả đúng bảy trường: `id`, `name`, `joinedAt`, `followerCount`, `totalViewCount`, `publicListingCount`, `isFollowing`. Không có email, số điện thoại hay danh sách người theo dõi.
- **Mã lỗi mới**: `LANDLORD_NOT_FOUND` (404), đã thêm vào bảng mã lỗi (mục 3). Chủ trọ bị khóa hoặc đã xóa thì hồ sơ trả 404, mở khóa thì trở lại.
- **Giới hạn tần suất**: `GET /landlords/:id` được 300 lần mỗi phút theo IP (mục 3).
- **Chưa có API theo dõi và bỏ theo dõi** (mốc 2). Cho tới khi có, `followerCount` chưa tăng được từ giao diện và `isFollowing` của người đã đăng nhập luôn là `false`.
- Chỉ thêm một đường dẫn mới, **không đổi API đang chạy**: không phá FE cũ.
- **FE cần làm** (tùy chọn): trang hồ sơ chủ trọ, mở từ tên chủ trọ ở danh sách và chi tiết tin. Nút theo dõi chờ mốc 2.

### 2026-10-20 · Admin kiểm duyệt tin và quản lý danh mục (mốc 5 của nhà trọ và tin; phần nhà trọ và tin xong)

- **API mới** (mục 6.29): `GET /moderation/listings` (danh sách kiểm duyệt có lọc `status`, `landlordId`, `q` và phân trang), `POST /moderation/listings/:id/hide` và `POST /moderation/listings/:id/unhide` (bắt buộc `reason` 1 đến 500 ký tự; ẩn và gỡ ẩn cần đăng nhập còn mới). Gỡ ẩn đưa tin về `hidden_by_owner`, chủ trọ tự hiện lại.
- **API mới** (mục 6.30): `POST /wards`, `PATCH /wards/:code`, `DELETE /wards/:code`, `POST /amenities`, `PATCH /amenities/:key`, `DELETE /amenities/:key` (quyền `catalog:*`, chỉ admin). Đây là thêm method mới trên hai đường dẫn đã có; `GET /wards` và `GET /amenities` công khai **giữ nguyên**. Chỉ thêm, không đổi API đang chạy: không phá FE cũ.
- **Hai mã lỗi bắt đầu được trả**: `CATALOG_CODE_TAKEN` (409) và `CATALOG_IN_USE` (409), đã thêm vào bảng mã lỗi (mục 3). `LISTING_STATE_INVALID` và `LISTING_NOT_FOUND` giờ còn gặp ở API kiểm duyệt của admin.
- Đổi tên phường làm mới tìm kiếm theo tên mới ngay; `fullAddress` đổi theo tên phường ngay.
- `moderationReason` ở API tin của chủ trọ (6.18, 6.21) **đã có từ trước**, giờ có dữ liệu thật khi admin ẩn tin. Hình dạng phản hồi nào đang chạy cũng **không đổi**.
- **Giới hạn tần suất**: API của admin (kiểm duyệt, danh mục) không có giới hạn thêm (mục 3).
- **FE cần làm** (tùy chọn): màn hình kiểm duyệt tin và màn hình quản lý danh mục cho admin (mục 7, Màn hình admin).
- Mục 10 đã bỏ dòng "phần còn lại của nhà trọ và tin" vì đã xong.

### 2026-10-19 · Ảnh của tin: tải lên, xóa và xem ảnh (mốc 4 của nhà trọ và tin)

- **API mới** (mục 6.28): `POST /listings/:id/images` (gửi `multipart/form-data`, một tệp `file`), `DELETE /listings/:id/images/:imageId` và `GET /api/v1/media/public/<uuid>.<đuôi>` (công khai, không cần token). Chỉ thêm, không đổi API đang chạy: không phá FE cũ.
- `coverImageUrl` ở danh sách và `images[]` ở chi tiết, ở tin của chủ trọ **giờ có dữ liệu thật** (trước đó luôn là `null` và `[]`). Hình dạng phản hồi **không đổi**.
- Tối đa 5 ảnh mỗi tin; chỉ nhận JPEG, PNG, WebP kiểm bằng nội dung tệp; dung lượng tối đa mỗi ảnh mặc định 5 MiB. Ảnh chỉ phục vụ khi tin của nó đang hiện công khai; ảnh của tin ẩn, bị xóa hay hết hạn mức trả 404.
- **Ba mã lỗi bắt đầu được trả**: `LISTING_IMAGE_LIMIT` (409) và `IMAGE_INVALID` (400) đã thêm vào bảng mã lỗi (mục 3); `PAYLOAD_TOO_LARGE` (413) giờ còn gặp khi ảnh quá dung lượng.
- **Giới hạn tần suất**: `POST /listings/:id/images` 60 lần mỗi giờ theo người dùng (mục 3). Xóa ảnh và xem ảnh không bị giới hạn.
- Hai biến môi trường mới của backend `UPLOAD_DIR` và `MAX_UPLOAD_BYTES` đều có mặc định; FE không phải làm gì.
- **FE cần làm** (tùy chọn): nút thêm và xóa ảnh trong biểu mẫu tin (mục 7, bước 8), hiện ảnh bìa và thư viện ảnh ở trang tìm trọ (mục 7, bước 4 của Tìm trọ).

### 2026-10-19 · Gói đổi hạn mức tin và hiển thị công khai (mốc 3 của mua gói)

- **ĐỔI KHÁC VỚI TRƯỚC**: chủ trọ có gói đang chạy giờ dùng hạn mức của gói **thay** hạn mức dùng thử. Hệ quả: chủ trọ hết dùng thử mua gói xong **đăng được tin ngay** (hết nhận 403 `MEMBERSHIP_REQUIRED`); tin `visible` của họ **hiện lại ngay** trong `GET /listings` và `GET /listings/:slugCode`; gói hết hạn (đúng lúc `endsAt`) mà dùng thử đã hết thì mọi tin biến ngay, không cần việc nền.
- `GET /me/membership` (mục 6.25): `state` có thêm giá trị `plan`; **thêm trường `subscription`** (`null` khi không có gói đang chạy, ngược lại `orderCode`, `planName`, `startsAt`, `endsAt`, `daysLeft`, `paidUntil`). Hợp đồng từ **bảy lên tám trường**. Chỉ thêm trường, FE cũ đọc theo tên không vỡ; FE kiểm `state` bằng `switch` đầy đủ cần xử lý thêm `plan`.
- **ĐỔI KHÁC VỚI TRƯỚC**: `trialDaysLeft` giờ **chỉ phụ thuộc `trialEndsAt`**, không phụ thuộc `state`. Chủ trọ đang có gói mà dùng thử còn vẫn thấy số ngày dùng thử còn lại. Hết dùng thử vẫn là 0, không có `trialEndsAt` vẫn là `null`.
- `listingLimit`, `remaining`, `overLimitCount` và cờ `isPublic` tính theo hạn mức của gói khi `state = plan`. Gói nhỏ hơn hạn mức dùng thử vẫn thay nó (gói 1 tin trong lúc dùng thử 2 tin thì hạn mức là 1). Gói hết mà dùng thử còn thì `state` về `trial` và `subscription` về `null`.
- Phản hồi của các API khác **không đổi hình dạng**. Không migration, không biến môi trường mới.
- **FE cần làm**: thêm nhánh `plan` vào dải trạng thái (mục 7, bước 0 và mục Bảng giá gói); sau khi thanh toán thử thành công thì gọi lại `GET /me/membership` rồi báo "gói đã có hiệu lực"; bỏ lời dặn "đừng hứa tin hiện lại ngay" của mốc 2 (đã lỗi thời); ở bước xác nhận đơn, nếu đã có gói thì báo "gói mới bắt đầu sau khi gói hiện tại hết".

### 2026-10-19 · Đơn mua gói, thanh toán thử và kỳ gói nối tiếp (mốc 2 của mua gói)

- **API mới** (mục 6.27): `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/pay`, `POST /orders/:id/cancel`. Chỉ thêm, không đổi API đang chạy: không phá FE cũ.
- Chỉ chủ trọ tạo được đơn (admin và người tìm trọ nhận 403 `PERMISSION_DENIED`). Mỗi chủ trọ tối đa một đơn chờ: tạo đơn mới thì đơn chờ cũ tự thành `cancelled`. Đơn chốt tên, giá, số tin và số ngày của gói lúc tạo.
- **Thanh toán thử** biến đơn thành `paid` và tạo một kỳ gói; các kỳ nối tiếp nhau, không chồng. Bấm hai lần hoặc bấm đồng thời an toàn (200, cùng kết quả, một kỳ).
- **Ba mã lỗi từng chưa có API nào trả nay đã trả được**: `PLAN_INACTIVE`, `ORDER_NOT_FOUND`, `ORDER_STATE_INVALID`; `PLAN_NOT_FOUND` giờ còn gặp khi đặt đơn và `PLAN_IN_USE` gặp được khi gói đã có đơn (mục 3).
- **Giới hạn tần suất**: nhóm `orderWrite` đã áp thật, 30 lần mỗi giờ cho mỗi API trong ba API ghi đơn (mục 3).
- **Chưa có**: gói **chưa đổi hạn mức tin**. `GET /me/membership` chưa có `state = plan` hay `subscription`; chủ trọ đã hết dùng thử mua gói xong vẫn nhận 403 `MEMBERSHIP_REQUIRED` khi đăng tin. Phần này thuộc mốc 3.
- Không có migration hay biến môi trường mới (ba bảng đã có từ mốc 1). Cần `npm run migration:deploy` và `npm run seed` nếu chưa chạy.
- **FE cần làm** (tùy chọn): nút "Mua" ở bảng giá, bước xác nhận đơn kèm thanh toán thử, trang lịch sử đơn (mục 7).

### 2026-10-19 · Bảng giá gói và quản lý gói (mốc 1 của mua gói)

- **API mới** (mục 6.26): `GET /plans` công khai (bảng giá: chỉ gói đang bán, giá tăng dần, phân trang, năm trường mỗi gói) và API admin `GET /plans/all`, `POST /plans`, `PATCH /plans/:id`, `DELETE /plans/:id` (quyền `plan:*`; ba lệnh ghi đọc lại quyền từ cơ sở dữ liệu). Chỉ thêm, không đổi API đang chạy: không phá FE cũ.
- `npm run seed` thêm ba gói mẫu còn thiếu: Cơ bản 5 tin 99.000 đ, Nâng cao 15 tin 199.000 đ, Chuyên nghiệp 50 tin 399.000 đ, mỗi gói 30 ngày. Chạy lại không ghi đè gói admin đã sửa; gói mẫu admin đã xóa sẽ quay lại ở lần seed sau.
- **Sáu mã lỗi mới** vào bảng mã lỗi (mục 3): `PLAN_NOT_FOUND`, `PLAN_NAME_TAKEN`, `PLAN_IN_USE` dùng được ngay; `PLAN_INACTIVE`, `ORDER_NOT_FOUND`, `ORDER_STATE_INVALID` chưa API nào trả (dành cho đơn, mốc sau).
- **Giới hạn tần suất**: `GET /plans` 300 lần mỗi phút theo IP (mục 3). Nhóm `orderWrite` (30 lần mỗi giờ cho tạo, thanh toán, hủy đơn) có trong code từ mốc này và được áp thật ở mốc 2.
- **Chưa có**: tạo đơn, thanh toán thử, kỳ gói. Gói **chưa đổi hạn mức tin**; `GET /me/membership` chưa có `state = plan` hay `subscription`. Chủ trọ hết dùng thử vẫn chưa có cách đăng tiếp.
- Cần chạy `npm run migration:deploy` (migration tạo ba bảng `plans`, `orders`, `subscriptions` và phần mở rộng `btree_gist`) rồi `npm run seed`.
- **FE cần làm** (tùy chọn): trang bảng giá (nút "Mua" chưa làm việc được) và màn hình admin quản lý gói (mục 7).

### 2026-10-19 · Xem trạng thái dùng thử và cờ `isPublic` (mốc 4 của dùng thử)

- **API mới `GET /me/membership`** (quyền `subscription:read`, mục 6.25): trả `state` (`trial` hoặc `expired`), `trialEndsAt`, `trialDaysLeft`, `listingLimit`, `visibleCount`, `remaining`, `overLimitCount`. Thay cho dòng "Chưa có" của hai mốc trước. Người tìm trọ nhận 403 `PERMISSION_DENIED`, người chưa đăng nhập 401.
- **Thêm trường `isPublic`** (boolean) vào mọi phản hồi **tin của chủ trọ**: kết quả `POST` đăng tin, `PATCH`, `hide`, `show`, `GET /me/listings` (từng dòng) và `GET /me/listings/:id`. `true` khi `status` là `visible` và tin nằm trong hạn mức hiện hành; `false` với tin ẩn, tin bị ẩn bớt vì vượt hạn mức, và mọi tin khi hết dùng thử. **Chỉ thêm trường, không đổi gì đang có**: không phá FE cũ. API công khai (`GET /listings`, `GET /listings/:slugCode`) không có trường này.
- Sửa mô tả sai ở mục 6.24 và 9: hạ `trial_listing_limit` **có** ẩn bớt tin khỏi công khai ngay (từ mốc 3), mô tả cũ nói "chưa ẩn" đã lỗi thời.
- **FE cần làm**: thêm dải trạng thái dùng thử ở trang quản lý tin (mục 7, bước 0); hiện nhãn cho tin `visible` có `isPublic` là `false`; gọi lại `GET /me/membership` sau mỗi lần đăng, ẩn, hiện, xóa tin. Chưa cần trang mua gói.

### 2026-10-19 · Tin biến khỏi công khai khi hết dùng thử hoặc vượt hạn mức (mốc 3 của dùng thử)

- **ĐỔI KHÁC VỚI TRƯỚC**: `GET /listings` và `GET /listings/:slugCode` giờ chỉ trả tin của chủ trọ **còn trong kỳ dùng thử** và nằm trong **hạn mức** của họ. Mục này thay cho dòng "Chưa có (mốc sau)" của mốc 2 bên dưới: tin của chủ trọ hết dùng thử **không còn hiện** công khai.
- Hết kỳ dùng thử (so chặt: đúng lúc `trial_ends_at` là hết) mà chưa có gói thì mọi tin của chủ trọ biến khỏi danh sách và chi tiết công khai (chi tiết 404 `LISTING_NOT_FOUND`) ngay, không cần việc nền. Chủ trọ vẫn xem, sửa, ẩn, xóa tin của mình ở `/me/listings`.
- Admin hạ `trial_listing_limit` thấp hơn số tin đang hiện của một chủ trọ thì chỉ các tin **đăng sớm nhất** (theo `createdAt`, rồi `id`) còn hiện công khai. Tin còn lại bị ẩn bớt khỏi danh sách và chi tiết, nhưng `status` vẫn là `visible` và vẫn tính vào số tin đang hiện. Chủ trọ ẩn hoặc xóa một tin thì tin đăng sớm nhất kế tiếp trong số bị ẩn bớt hiện lại. Nâng hạn mức thì hiện lại ngay.
- Hình dạng phản hồi **không đổi**; `total` và phân trang của `GET /listings` đã tính theo luật mới, nên số trang có thể ít đi so với trước. Chủ trọ hết dùng thử gọi chi tiết tin của chính mình ở route công khai cũng 404 (dùng `/me/listings/:id`).
- Admin không có kỳ dùng thử nên tin do admin sở hữu (nếu có) không hiện công khai.
- **Chưa có** (mốc sau): `GET /me/membership` và cờ `isPublic` để chủ trọ biết tin nào đang bị ẩn bớt.
- **FE cần làm**: trang tìm trọ không cần đổi gì. Trang chi tiết đã xử lý 404 thì nay gặp thêm các tin vừa biến mất vì hết dùng thử hoặc hạn mức (báo "tin không còn hiển thị"). Trang quản lý tin của chủ trọ chưa phân biệt được tin bị ẩn bớt, chờ cờ `isPublic`.

### 2026-10-19 · Dùng thử và chặn đăng tin theo hạn mức (mốc 2 của dùng thử)

- **Đăng ký chủ trọ chạy lại bình thường** (lỗi 500 tạm thời của mốc 1 đã hết). Chủ trọ đăng ký xong có kỳ dùng thử tính từ lúc đăng ký, mặc định 30 ngày (admin đổi `trial_days`). Phản hồi đăng ký **không đổi** (`user` vẫn 6 trường, không có hạn dùng thử). Đăng ký người tìm trọ không đổi.
- **ĐỔI KHÁC VỚI TRƯỚC**: hai API `POST /properties/:propertyId/listings` (đăng tin) và `POST /listings/:id/show` (hiện lại tin) giờ có thể trả **hai mã lỗi mới**, đều **403**: `MEMBERSHIP_REQUIRED` (hết dùng thử, chưa có gói) và `LISTING_QUOTA_REACHED` (còn dùng thử nhưng số tin đang hiện đã bằng hoặc vượt hạn mức, mặc định 2). Đã thêm vào bảng mã lỗi ở mục 3. Chỉ tin `visible` chưa xóa tính vào "đang hiện".
- Thứ tự báo lỗi của đăng tin: 404 `PROPERTY_NOT_FOUND` và 403 `NOT_RESOURCE_OWNER` trước, rồi `MEMBERSHIP_REQUIRED`, rồi `LISTING_QUOTA_REACHED`. Của hiện lại tin: 404 hoặc 403 sở hữu, rồi `LISTING_HIDDEN_BY_ADMIN` hoặc `LISTING_STATE_INVALID`, rồi `MEMBERSHIP_REQUIRED`, rồi `LISTING_QUOTA_REACHED`.
- **Không bị chặn** dù hết dùng thử: ẩn, sửa, xóa tin; tạo, sửa, xóa nhà trọ. Ẩn hoặc xóa một tin trả lại một chỗ ngay. Đổi `trial_listing_limit` có hiệu lực ngay ở lần đăng hoặc hiện kế tiếp.
- Hai yêu cầu đăng hoặc hiện cùng lúc của cùng một chủ trọ khi chỉ còn một chỗ: đúng một yêu cầu thành công, yêu cầu kia nhận `LISTING_QUOTA_REACHED`.
- Tài khoản admin không có kỳ dùng thử nên đăng tin bị `MEMBERSHIP_REQUIRED`.
- **Chưa có** (mốc sau): tin của chủ trọ hết dùng thử hoặc vượt hạn mức biến khỏi danh sách và chi tiết công khai; `GET /me/membership`; cờ `isPublic`. Nên **hiện tại tin vẫn hiện công khai dù chủ trọ đã hết dùng thử**.
- **FE cần làm**: xử lý hai mã lỗi mới ở nút đăng tin và nút "Hiện" (mục 7, bước 6): hiện `message`, giữ nguyên biểu mẫu, gợi ý ẩn hoặc xóa bớt tin hoặc mua gói. Chưa cần làm trang trạng thái dùng thử.

### 2026-10-16 · Tham số hệ thống: admin đổi số ngày và số tin dùng thử (mốc 1 của dùng thử)

- Thêm 2 API cho admin: `GET /settings` và `PATCH /settings/:key`. Xem mục 6.24. Quyền `setting:read` và `setting:update` (chỉ admin giữ). Hai khóa: `trial_days` (mặc định 30, từ 0 đến 365) và `trial_listing_limit` (mặc định 2, từ 0 đến 100).
- **Mới lưu và đọc ra, chưa áp vào đâu**: đăng ký chủ trọ chưa có hạn dùng thử và đăng tin chưa bị chặn theo hạn mức. Hai việc đó thuộc mốc 2 và 3 của tính năng; FE đừng dựng giao diện hạn mức vội.
- **Tạm thời, ảnh hưởng tới FE** (đã hết từ 2026-10-19, xem mục nhật ký đó): migration của mốc này thêm ràng buộc "chủ trọ phải có hạn dùng thử", nhưng đăng ký chưa đặt hạn đó. Vì vậy trên cơ sở dữ liệu đã chạy migration, `POST /auth/register` với `accountType: "landlord"` **trả 500 `INTERNAL_ERROR`** cho đến khi xong mốc 2. Đăng ký `tenant` và mọi API khác không đổi.
- Không thêm mã lỗi mới (lỗi dùng `VALIDATION_FAILED`, `NOT_FOUND`, `PERMISSION_DENIED` đã có).
- **FE cần làm**: (tùy chọn) trang tham số cho admin theo luồng ở mục 7; chưa cần làm gì khác.

### 2026-10-16 · Tin đăng: đăng, xem công khai, ẩn và hiện

- Thêm 9 API: `POST /properties/:propertyId/listings` (201), `GET /listings` (công khai, có lọc và phân trang), `GET /listings/:slugCode` (công khai, đọc đăng nhập tùy chọn), `GET /me/listings`, `GET /me/listings/:id`, `PATCH /listings/:id`, `DELETE /listings/:id` (204, xóa mềm), `POST /listings/:id/hide`, `POST /listings/:id/show`. Xem mục 6.18 đến 6.23. Quyền `listing:create`, `listing:read`, `listing:update`, `listing:delete` (landlord đã có sẵn); người tìm trọ nhận 403 `PERMISSION_DENIED` ở các API của chủ trọ.
- **Tin hiện ngay khi đăng**, không nháp, không duyệt. Đường dẫn công khai của tin là `<slug>-<code>`, chỉ phần `code` (8 ký tự) dùng để tra.
- **Số điện thoại chủ trọ chỉ có ở chi tiết tin và chỉ khi gửi access token hợp lệ**; danh sách không bao giờ có. Token sai hoặc hết hạn ở trang chi tiết không bị 401, chỉ mất số điện thoại.
- Mỗi người xem được cộng một lượt xem cho mỗi tin trong 30 phút; chủ tin không tính.
- Ba mã lỗi bắt đầu được trả: `LISTING_NOT_FOUND`, `LISTING_STATE_INVALID`, `LISTING_HIDDEN_BY_ADMIN` (đã thêm vào bảng ở mục 3). Còn lại của đợt 2026-10-14 (`CATALOG_*`, `LISTING_IMAGE_LIMIT`, `IMAGE_INVALID`) vẫn chưa có API trả, FE đừng xử lý trước.
- **Giới hạn tần suất mới** (mục 3): năm API ghi tin mỗi API 60 lần mỗi giờ theo người dùng; `GET /listings` 300 lần mỗi phút theo IP; `GET /listings/:slugCode` 300 lần mỗi phút theo IP và 60 lần mỗi phút cho người đăng nhập.
- `listingCount` ở `GET /properties` giờ có số thật; xóa nhà trọ còn tin trả 409 `PROPERTY_HAS_LISTINGS` (đã chạy từ trước, giờ gặp được qua API).
- Không đổi API nào đang chạy.
- **FE cần làm**: trang quản lý tin và biểu mẫu đăng, sửa tin cho chủ trọ; trang danh sách có bộ lọc và trang chi tiết cho khách (nhớ gửi access token ở trang chi tiết khi đã đăng nhập); xử lý nhãn trạng thái và `moderationReason`; xử lý 429 ở các biểu mẫu ghi.

### 2026-10-16 · Nhà trọ của chủ trọ

- Thêm 5 API cho chủ trọ: `POST /properties` (201), `GET /properties` (có phân trang), `GET /properties/:id`, `PATCH /properties/:id`, `DELETE /properties/:id` (204, xóa mềm). Xem mục 6.17. Quyền `property:create`, `property:read`, `property:update`, `property:delete` (landlord đã có sẵn từ trước). Người tìm trọ nhận 403 `PERMISSION_DENIED`.
- **Địa chỉ trả sẵn `fullAddress`** (số nhà và đường, phường hoặc xã, tỉnh hoặc thành phố; không có quận huyện). FE hiển thị thẳng, không tự ghép.
- Thêm **quy ước phân trang** chung (mục 2): `page`, `pageSize` (tối đa 50), trả `{ items, total, page, pageSize }`. Mới `GET /properties` dùng.
- Bốn mã lỗi bắt đầu được trả: `WARD_UNKNOWN`, `AMENITY_UNKNOWN`, `PROPERTY_NOT_FOUND`, `PROPERTY_HAS_LISTINGS` (đã thêm vào bảng ở mục 3). `NOT_RESOURCE_OWNER` lần đầu có API dùng đến. Bảy mã còn lại của đợt 2026-10-14 (`CATALOG_*`, `LISTING_*`, `IMAGE_INVALID`) vẫn chưa có API trả, FE đừng xử lý trước.
- **Giới hạn tần suất mới**: ba API ghi nhà trọ (`POST`, `PATCH`, `DELETE`) mỗi API bị giới hạn 30 lần mỗi giờ cho mỗi người dùng (đếm riêng từng API), vượt thì 429 `RATE_LIMITED` (mục 3, phần "Lỗi 429"). Các API đọc không bị giới hạn.
- Không đổi API nào đang chạy.
- **FE cần làm**: trang danh sách và biểu mẫu tạo, sửa nhà trọ cho chủ trọ (luồng gợi ý ở mục 7); xử lý 429 ở các biểu mẫu ghi; hiển thị `fullAddress` thẳng.

### 2026-10-14 · Danh sách phường, xã, đặc khu và tiện ích (địa chỉ mới sau sáp nhập)

- Thêm `GET /wards` và `GET /amenities`, **công khai**. Xem mục 6.15 và 6.16.
- **Địa chỉ theo đơn vị hành chính hai cấp sau sáp nhập**: phường, xã, đặc khu của Thành phố Hồ Chí Minh (168 đơn vị, mã 5 chữ số), **không có quận huyện**. `name` đã kèm loại đơn vị.
- Không đổi API nào đang chạy. Thêm 11 mã lỗi vào bảng mã lỗi của backend (`WARD_UNKNOWN`, `AMENITY_UNKNOWN`, `CATALOG_CODE_TAKEN`, `CATALOG_IN_USE`, `PROPERTY_NOT_FOUND`, `PROPERTY_HAS_LISTINGS`, `LISTING_NOT_FOUND`, `LISTING_STATE_INVALID`, `LISTING_HIDDEN_BY_ADMIN`, `LISTING_IMAGE_LIMIT`, `IMAGE_INVALID`); chưa API nào trả chúng, FE đừng xử lý trước, sẽ được ghi ở mục 3 khi API tương ứng ra mắt.
- **FE cần làm**: ô chọn phường hoặc xã lấy từ `GET /wards`; **không làm ô quận huyện**.

### 2026-10-12 · Giới hạn tần suất, lỗi 429 (ĐỔI KHÁC VỚI TRƯỚC)

- **Không thêm endpoint**, nhưng **sáu API có thể trả lỗi mới 429 `RATE_LIMITED`** kèm header `Retry-After` (giây): `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/change-password`. Bảng giới hạn và cách xử lý nằm ở mục 3, phần "Lỗi 429".
- Thêm mã lỗi `RATE_LIMITED` (429). Mỗi lần đăng nhập sai cũng được đếm; email so không phân biệt hoa thường.
- **ĐỔI KHÁC VỚI TRƯỚC**: `POST /auth/change-password` giờ bị giới hạn 10 lần mỗi 15 phút cho một người dùng (kể cả lần sai mật khẩu hiện tại). Giới hạn này nằm ngoài thiết kế ban đầu, thêm để chặn dò mật khẩu bằng token bị đánh cắp.
- **FE cần làm**: xử lý 429 ở các biểu mẫu đăng ký, đăng nhập, quên mật khẩu, đặt lại và đổi mật khẩu (hiện "thử lại sau N giây", khóa nút); không tự thử lại; chỉ gọi `refresh` khi gặp `TOKEN_EXPIRED` và gom nhiều request thành một lần refresh.

### 2026-10-12 · Dọn danh mục quyền theo MVP (ĐỔI KHÁC VỚI TRƯỚC)

- **Không thêm hay bỏ endpoint nào**, nhưng nội dung ba API đọc quyền **đã đổi**:
  - `GET /permissions` từ 23 module còn **12 module** (`profile`, `user`, `account_type`, `catalog`, `setting`, `property`, `listing`, `favorite`, `follow`, `plan`, `order`, `subscription`). Module `product` đổi tên thành `plan`. Module `order` chỉ còn hành động `create`, `read`, `cancel`.
  - `GET /account-types`: quyền mặc định của `landlord` từ 18 còn **14**, của `tenant` từ 9 còn **7**. Quyền của `admin` (toàn bộ) cũng ngắn lại theo danh mục.
  - `GET /auth/me`: `permissions` của người dùng ngắn lại theo, token cấp mới sau thay đổi này không còn khóa cũ.
- **Khóa đã bỏ**: `contact:reveal`, `report:*`, `verification:*`, `boost:*`, `product:*`, `inspection:*`, `ad:*`, `expense:*`, `finance:*`, `dashboard:*`, `stats:*`, `order:refund`, `order:gift`. Gửi chúng lên `PATCH /account-types/:key` nhận **400 `PERMISSION_UNKNOWN`** (trước đây một số khóa nhận `PERMISSION_ADMIN_ONLY`).
- **FE cần làm**: nếu màn hình chọn quyền hay phân nhóm quyền đang cứng các module trên thì gỡ ra, nên vẽ theo `GET /permissions`. Token cấp trước thay đổi có thể còn mang khóa cũ đến lần refresh kế tiếp, vô hại vì không route nào dùng chúng.

### 2026-10-11 · Đổi kế hoạch: bỏ duyệt tin, bỏ VNPay, thu gọn phạm vi MVP

- **Chỉ đổi kế hoạch, chưa đổi API nào đang chạy.** Không có endpoint, mã lỗi hay trường nào thay đổi.
- Tin đăng sẽ **hiện ngay khi đăng**; không có hàng chờ duyệt. Admin ẩn tin vi phạm sau khi đăng.
- Mua gói là **thanh toán thử**, không chuyển sang VNPay.
- Thêm hàng 12 (lưu phòng yêu thích) vào kế hoạch; xem danh sách phần đã bỏ ở mục 10.

### 2026-10-08 · Quên mật khẩu, đặt lại mật khẩu, đổi mật khẩu

- Thêm `POST /auth/forgot-password` (202), `POST /auth/reset-password` (204), `POST /auth/change-password` (204). Xem 6.7 đến 6.9.
- Thêm mã lỗi `RESET_TOKEN_INVALID` (400) và `CURRENT_PASSWORD_WRONG` (400).
- **FE cần làm**: trang `/reset-password` đọc `token` từ query (đường dẫn cố định), trang xin liên kết, và biểu mẫu đổi mật khẩu.
- Thêm file này và bộ Postman `postman-collection.json`.

### 2026-10-08 · Loại tài khoản, phân quyền, khóa tài khoản (ĐỔI KHÁC VỚI TRƯỚC)

- **ĐỔI KHÁC VỚI TRƯỚC**: `POST /auth/register` bắt buộc có `accountType` (`landlord` hoặc `tenant`), landlord bắt buộc có `phone`. Không còn nhận `roles`.
- **ĐỔI KHÁC VỚI TRƯỚC**: login và refresh chỉ trả `{ accessToken, expiresIn }`, không còn trả `user`. Gọi `GET /auth/me` để lấy người dùng và quyền. Register vẫn trả `user`.
- **ĐỔI KHÁC VỚI TRƯỚC**: access token mang `type` và `perms` thay cho `roles`. FE không nên giải mã token; dùng `/auth/me`.
- **ĐỔI KHÁC VỚI TRƯỚC**: đã bỏ `GET /users/me` và `GET /users`. Dùng `GET /auth/me`.
- **ĐỔI KHÁC VỚI TRƯỚC**: mọi `message` lỗi, thông báo kiểm tra dữ liệu giờ là tiếng Việt (`code` vẫn là tiếng Anh).
- Thêm `GET /auth/me`, `GET /permissions`, `GET /account-types`, `PATCH /account-types/:key`, `POST /users/:id/lock`, `POST /users/:id/unlock`, `POST /users/:id/revoke-sessions`.
- Thêm mã lỗi `PHONE_TAKEN`, `PERMISSION_UNKNOWN`, `PERMISSION_ADMIN_ONLY`, `SYSTEM_TYPE_PROTECTED`, `ACCOUNT_TYPE_NOT_FOUND`, `USER_NOT_FOUND`, `CANNOT_LOCK_SELF`, `ACCOUNT_ALREADY_LOCKED`, `ACCOUNT_NOT_LOCKED`.

### Trước 2026-10-08 · Nền

- Đăng ký, đăng nhập, access token 15 phút và refresh token xoay vòng trong cookie `rt`, đăng xuất, đăng xuất mọi thiết bị.
- Dạng lỗi chung `{ status, code, message, errors?, requestId }`.

---

## 12. Cách giữ file này luôn đúng

Mỗi lần backend thêm, đổi hoặc bỏ một API, mã lỗi, quy tắc nghiệp vụ hay biến cấu hình mà FE thấy được, **trong cùng lần làm đó** phải:

1. Sửa đúng mục trong mục 6 (hoặc thêm mục mới), bảng mã lỗi mục 3, mục 5 nếu đụng quyền, mục 8 nếu đổi quy tắc.
2. Thêm một dòng vào **Nhật ký thay đổi** (mục 11) với ngày; ghi "ĐỔI KHÁC VỚI TRƯỚC" nếu FE đang chạy sẽ hỏng.
3. Cập nhật dòng "Cập nhật lần cuối" ở đầu file và bảng trạng thái ở mục 1; chuyển tính năng từ mục 10 sang mục 6 khi làm xong.
4. Cập nhật [`postman-collection.json`](postman-collection.json): thêm request mới vào đúng folder, kèm kiểm tra tự động và mô tả; sửa request đã đổi.
5. Cập nhật ba phụ lục bên dưới: dòng của API trong **Phụ lục A** (quyền, giới hạn, mã thành công), kiểu trong **Phụ lục B** nếu hình dạng phản hồi đổi, dòng trong **Phụ lục C** nếu luật nhập liệu đổi.

---

## Phụ lục A. Bảng tra nhanh mọi API

Tổng cộng **82 API**. Mọi đường dẫn nằm dưới `/api/v1`. Quy ước cột:
- **Cần**: "công khai" là không cần đăng nhập; "công khai + token tùy chọn" là route đọc đăng nhập tùy chọn (mục 2, mục 4.1); "đăng nhập" là chỉ cần access token hợp lệ; `module:hành_động` là quyền cần có (lấy từ `permissions` của `GET /auth/me`). **"đọc lại DB"** nghĩa là backend không tin quyền trong token mà đọc lại tài khoản từ database mỗi lần gọi: admin vừa bị khóa nhận 403 `ACCOUNT_LOCKED`, admin đã bị xóa nhận 401 `TOKEN_INVALID`, dù token còn hạn.
- **Giới hạn**: giới hạn tần suất (mục 3); ô ghi "không" nghĩa là API đó không bị giới hạn. "Theo người" là theo tài khoản đang đăng nhập. Mỗi API có bộ đếm riêng, kể cả khi dùng chung một con số.
- **OK**: mã HTTP khi thành công.

**Thứ tự kiểm lỗi chung** (mọi API): 401 (token) → 403 (quyền, hoặc `ACCOUNT_LOCKED` ở API "đọc lại DB") → 429 (giới hạn tần suất) → 400 (`INVALID_ID`, `VALIDATION_FAILED`) → 404 hoặc 403 `NOT_RESOURCE_OWNER` (tồn tại và chủ sở hữu) → luật nghiệp vụ (409, 403 hạn mức...). Thứ tự riêng từng API nằm ở mục tương ứng ở mục 6.

**Phản hồi có `Cache-Control: private, no-store`** (đừng cho proxy hay CDN cache): `GET /listings`, `GET /listings/:slugCode`, `GET /landlords/:id`, `GET /landlords/:id/listings`, `POST` và `DELETE /landlords/:id/follow`, `POST` và `DELETE /listings/:id/favorite`, `GET /me/favorites`, `GET` và `PATCH /me/profile`, `GET /users`, `GET /orders/all`, `GET /orders/revenue`, cả bảy API chat (A.9) và cả năm API đánh giá `/landlords/:id/review` và `/landlords/:id/reviews` (A.5 và A.10). Ảnh `/media/public/...` thì `public, max-age=86400`.

### A.1 Hệ thống và đăng nhập

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /` | công khai | không | 200 (chữ thuần) | 6.0 |
| `POST /auth/register` | công khai | 10 lần mỗi giờ theo IP | 201 | 6.1 |
| `POST /auth/login` | công khai | 30 mỗi 15 phút theo IP; 10 mỗi 15 phút theo email | 200 | 6.2 |
| `POST /auth/refresh` | công khai, cookie `rt`, kiểm `Origin` | 60 mỗi phút theo IP | 200 | 6.3 |
| `POST /auth/logout` | công khai, cookie `rt`, kiểm `Origin` | không | 204 | 6.4 |
| `POST /auth/logout-all` | đăng nhập | không | 204 | 6.5 |
| `GET /auth/me` | đăng nhập (tự đọc database) | không | 200 | 6.6 |
| `POST /auth/forgot-password` | công khai | 10 mỗi giờ theo IP; 3 mỗi giờ theo email | 202 | 6.7 |
| `POST /auth/reset-password` | công khai | 20 mỗi giờ theo IP | 204 | 6.8 |
| `POST /auth/change-password` | đăng nhập | 10 mỗi 15 phút theo người | 204 | 6.9 |

### A.2 Tài khoản, quyền, hồ sơ

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /me/profile` | `profile:read` (tự đọc database) | không | 200 | 6.35 |
| `PATCH /me/profile` | `profile:update` (tự đọc database) | 30 mỗi giờ theo người | 200 | 6.35 |
| `GET /users` | `user:read`, đọc lại DB | không | 200 | 6.34 |
| `POST /users/:id/lock` | `user:lock`, đọc lại DB | không | 200 | 6.10 |
| `POST /users/:id/unlock` | `user:lock`, đọc lại DB | không | 200 | 6.11 |
| `POST /users/:id/revoke-sessions` | `user:revoke`, đọc lại DB | không | 204 | 6.12 |
| `GET /permissions` | `account_type:read` | không | 200 | 6.13 |
| `GET /account-types` | `account_type:read` | không | 200 | 6.14 |
| `PATCH /account-types/:key` | `account_type:update`, đọc lại DB | không | 200 | 6.14 |

### A.3 Danh mục phường và tiện ích

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /wards` | công khai | không | 200 | 6.15 |
| `POST /wards` | `catalog:create` | không | 201 | 6.30 |
| `PATCH /wards/:code` | `catalog:update` | không | 200 | 6.30 |
| `DELETE /wards/:code` | `catalog:delete` | không | 204 | 6.30 |
| `GET /amenities` | công khai | không | 200 | 6.16 |
| `POST /amenities` | `catalog:create` | không | 201 | 6.30 |
| `PATCH /amenities/:key` | `catalog:update` | không | 200 | 6.30 |
| `DELETE /amenities/:key` | `catalog:delete` | không | 204 | 6.30 |

### A.4 Chủ trọ: nhà trọ, tin, ảnh

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `POST /properties` | `property:create` | 30 mỗi giờ theo người | 201 | 6.17 |
| `GET /properties` | `property:read` | không | 200 | 6.17 |
| `GET /properties/:id` | `property:read` | không | 200 | 6.17 |
| `PATCH /properties/:id` | `property:update` | 30 mỗi giờ theo người | 200 | 6.17 |
| `DELETE /properties/:id` | `property:delete` | 30 mỗi giờ theo người | 204 | 6.17 |
| `POST /properties/:propertyId/listings` (`multipart/form-data` kèm 1 đến 5 ảnh) | `listing:create` | 60 mỗi giờ theo người | 201 | 6.18 |
| `GET /me/listings` | `listing:read` | không | 200 | 6.21 |
| `GET /me/listings/:id` | `listing:read` | không | 200 | 6.21 |
| `PATCH /listings/:id` | `listing:update` | 60 mỗi giờ theo người | 200 | 6.22 |
| `DELETE /listings/:id` | `listing:delete` | 60 mỗi giờ theo người | 204 | 6.22 |
| `POST /listings/:id/hide` | `listing:update` | 60 mỗi giờ theo người | 200 | 6.23 |
| `POST /listings/:id/show` | `listing:update` | 60 mỗi giờ theo người | 200 | 6.23 |
| `POST /listings/:id/images` | `listing:update` | 60 mỗi giờ theo người | 201 | 6.28 |
| `DELETE /listings/:id/images/:imageId` | `listing:update` | không | 204 | 6.28 |

Ba API ghi nhà trọ đếm riêng nhau (mỗi API 30 lần mỗi giờ); năm API ghi tin đếm riêng nhau (mỗi API 60 lần mỗi giờ).

`DELETE /listings/:id/images/:imageId` trả 409 `LISTING_IMAGE_REQUIRED` khi tin chỉ còn một ảnh (từ 2026-11-02, mục 6.28).

### A.5 Đọc công khai

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /listings` | công khai + token tùy chọn | 300 mỗi phút theo IP | 200 | 6.19 |
| `GET /listings/:slugCode` | công khai + token tùy chọn | 300 mỗi phút theo IP; thêm 60 mỗi phút theo người nếu có token hợp lệ | 200 | 6.20 |
| `GET /media/public/:file` | công khai | không | 200 (tệp ảnh) | 6.28 |
| `GET /landlords/:id` | công khai + token tùy chọn | 300 mỗi phút theo IP | 200 | 6.31 |
| `GET /landlords/:id/listings` | công khai + token tùy chọn | 300 mỗi phút theo IP (bộ đếm riêng) | 200 | 6.36 |
| `GET /landlords/:id/reviews` | công khai + token tùy chọn | 300 mỗi phút theo IP (bộ đếm riêng) | 200 | 6.40 |
| `GET /listings/:id/reviews` | công khai + token tùy chọn | 300 mỗi phút theo IP (bộ đếm riêng) | 200 | 6.41 |
| `GET /plans` | công khai | 300 mỗi phút theo IP | 200 | 6.26 |

### A.6 Người tìm trọ: theo dõi, lưu tin

Admin gọi các API này luôn nhận 403 `PERMISSION_DENIED` dù có quyền.

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `POST /landlords/:id/follow` | `follow:create` | 60 mỗi giờ theo người | 200 | 6.32 |
| `DELETE /landlords/:id/follow` | `follow:delete` | 60 mỗi giờ theo người | 200 | 6.32 |
| `POST /listings/:id/favorite` | `favorite:create` | 120 mỗi giờ theo người | 200 | 6.33 |
| `DELETE /listings/:id/favorite` | `favorite:delete` | 120 mỗi giờ theo người | 200 | 6.33 |
| `GET /me/favorites` | `favorite:read` | 300 mỗi phút theo IP | 200 | 6.33 |

### A.7 Chủ trọ: dùng thử, gói, đơn

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /me/membership` | `subscription:read` | không | 200 | 6.25 |
| `GET /me/statistics` | `statistic:read`, phải là tài khoản `landlord` | 300 mỗi phút theo IP | 200 | 6.42 |
| `POST /orders` | `order:create`, phải là tài khoản `landlord` | 30 mỗi giờ theo người | 201 | 6.27 |
| `GET /orders` | `order:read` | không | 200 | 6.27 |
| `GET /orders/:id` | `order:read` | không | 200 | 6.27 |
| `POST /orders/:id/pay` | `order:create` | 30 mỗi giờ theo người | 200 | 6.27 |
| `POST /orders/:id/cancel` | `order:cancel` | 30 mỗi giờ theo người | 200 | 6.27 |

### A.8 Admin vận hành

Admin không bị giới hạn tần suất ở nhóm này.

| API | Cần | OK | Mục |
|---|---|---|---|
| `GET /plans/all` | `plan:read` | 200 | 6.26 |
| `POST /plans` | `plan:create`, đọc lại DB | 201 | 6.26 |
| `PATCH /plans/:id` | `plan:update`, đọc lại DB | 200 | 6.26 |
| `DELETE /plans/:id` | `plan:delete`, đọc lại DB | 204 | 6.26 |
| `GET /settings` | `setting:read` | 200 | 6.24 |
| `PATCH /settings/:key` | `setting:update`, đọc lại DB | 200 | 6.24 |
| `GET /moderation/listings` | `listing:moderate` | 200 | 6.29 |
| `POST /moderation/listings/:id/hide` | `listing:moderate`, đọc lại DB | 200 | 6.29 |
| `POST /moderation/listings/:id/unhide` | `listing:moderate`, đọc lại DB | 200 | 6.29 |
| `GET /moderation/reviews` | `review:moderate` | 200 | 6.40 |
| `POST /moderation/reviews/:id/hide` | `review:moderate`, đọc lại DB | 200 | 6.40 |
| `POST /moderation/reviews/:id/unhide` | `review:moderate`, đọc lại DB | 200 | 6.40 |
| `GET /moderation/listing-reviews` | `review:moderate` | 200 | 6.41 |
| `POST /moderation/listing-reviews/:id/hide` | `review:moderate`, đọc lại DB | 200 | 6.41 |
| `POST /moderation/listing-reviews/:id/unhide` | `review:moderate`, đọc lại DB | 200 | 6.41 |
| `GET /orders/all` | `order:report`, đọc lại DB | 200 | 6.37 |
| `GET /orders/revenue` | `order:report`, đọc lại DB | 200 | 6.38 |
| `GET /orders/revenue/export` | `order:report`, đọc lại DB | 200 (thân là file `.xlsx`, không phải JSON) | 6.45 |
| `GET /orders/revenue/landlords` | `order:report`, đọc lại DB | 200 | 6.48 |
| `GET /orders/statistics` | `order:report`, đọc lại DB | 200 | 6.47 |
| `GET /statistics/overview` | `statistic:report`, đọc lại DB | 200 | 6.43 |
| `GET /moderation/listing-reports` | `report:moderate` | 200 | 6.44 |
| `GET /moderation/listing-reports/:id` | `report:moderate` | 200 | 6.44 |
| `POST /moderation/listing-reports/:id/resolve` | `report:moderate`, đọc lại DB | 200 | 6.44 |
| `POST /moderation/listing-reports/:id/dismiss` | `report:moderate`, đọc lại DB | 200 | 6.44 |

### A.9 Chat giữa người tìm trọ và chủ trọ

Admin gọi cả bảy API này luôn nhận 403 `PERMISSION_DENIED` dù có quyền. Giới hạn tính theo người dùng đang đăng nhập, mỗi API một bộ đếm.

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `POST /listings/:id/conversations` | `conversation:create`, đọc lại DB | 20 mỗi giờ | 201 | 6.39 |
| `POST /conversations/:id/messages` | `message:create`, đọc lại DB | 30 mỗi phút | 201 | 6.39 |
| `GET /conversations/:id/messages` | `conversation:read` | 120 mỗi phút | 200 | 6.39 |
| `GET /conversations/:id` | `conversation:read` | 120 mỗi phút | 200 | 6.39 |
| `GET /me/conversations` | `conversation:read` | 120 mỗi phút | 200 | 6.39 |
| `GET /me/conversations/unread-count` | `conversation:read` | 120 mỗi phút | 200 | 6.39 |
| `POST /conversations/:id/read` | `conversation:update` | 120 mỗi phút | 200 | 6.39 |

### A.10 Đánh giá chủ trọ (người viết)

Admin gọi cả bốn API này luôn nhận 403 `PERMISSION_DENIED` dù có quyền. Hai API đọc (danh sách công khai và kiểm duyệt) nằm ở A.5 và A.8. Giới hạn tính theo người dùng đang đăng nhập (trừ API đọc: theo IP), mỗi API một bộ đếm.

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /landlords/:id/review` | `review:read` | 300 mỗi phút theo IP | 200 | 6.40 |
| `POST /landlords/:id/review` | `review:create`, đọc lại DB | 20 mỗi giờ | 201 | 6.40 |
| `PATCH /landlords/:id/review` | `review:update`, đọc lại DB | 20 mỗi giờ | 200 | 6.40 |
| `DELETE /landlords/:id/review` | `review:delete`, đọc lại DB | 20 mỗi giờ | 204 | 6.40 |

### A.11 Đánh giá từng phòng (người viết)

Admin gọi cả bốn API này luôn nhận 403 `PERMISSION_DENIED` dù có quyền. Danh sách công khai nằm ở A.5, ba API kiểm duyệt của admin ở A.8. `:id` là **UUID của tin**, không phải `slug-mã` (riêng ba API kiểm duyệt, `:id` là id của đánh giá). Giới hạn tính theo người dùng và **mỗi route đếm riêng**.

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /listings/:id/review` | `review:read` | 300 mỗi phút theo IP | 200 | 6.41 |
| `POST /listings/:id/review` | `review:create`, đọc lại DB | 20 mỗi giờ | 201 | 6.41 |
| `PATCH /listings/:id/review` | `review:update`, đọc lại DB | 20 mỗi giờ | 200 | 6.41 |
| `DELETE /listings/:id/review` | `review:delete`, đọc lại DB | 20 mỗi giờ | 204 | 6.41 |

### A.12 Báo cáo tin (người báo)

Admin gọi hai API này luôn nhận 403 `PERMISSION_DENIED` dù có quyền. Bốn API của admin nằm ở A.8. `:id` của `POST` là **UUID của tin**, không phải `slug-mã`. Giới hạn của `POST` tính theo người dùng đang đăng nhập; mọi lần gọi đều tính, kể cả lần bị 400 hay 409. `GET /me/reports` tính theo IP, quyền lấy từ token.

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `POST /listings/:id/reports` | `report:create`, đọc lại DB | 10 mỗi giờ | 201 | 6.44 |
| `GET /me/reports` | `report:read` | 300 mỗi phút theo IP | 200 | 6.44 |

### A.13 Thông báo trong app (chủ trọ và admin)

Người tìm trọ gọi cả sáu API nhận 403 `PERMISSION_DENIED`. Mọi API chỉ đọc và đổi thông báo của **chính người gọi**, kể cả admin. Giới hạn tính theo người dùng đang đăng nhập và **mỗi API đếm riêng**. Cả sáu API trả `Cache-Control: private, no-store`.

| API | Cần | Giới hạn | OK | Mục |
|---|---|---|---|---|
| `GET /me/notifications?page=&pageSize=&unread=true` | `notification:read` | 120 mỗi phút | 200 | 6.46 |
| `GET /me/notifications/unread-count` | `notification:read` | 120 mỗi phút | 200 | 6.46 |
| `PATCH /me/notifications/:id/read` | `notification:update`, đọc lại DB | 60 mỗi phút | 200 | 6.46 |
| `POST /me/notifications/read-all` | `notification:update`, đọc lại DB | 60 mỗi phút | **200** (không phải 201) | 6.46 |
| `GET /me/notification-preferences` | `notification:read` | 120 mỗi phút | 200 | 6.46 |
| `PATCH /me/notification-preferences` | `notification:update`, đọc lại DB | 60 mỗi phút | 200 | 6.46 |

---

## Phụ lục B. Kiểu TypeScript của phản hồi

Sao chép được thẳng vào FE. Kiểu viết tay theo đúng code backend (thời điểm 2026-11-05); khi API đổi, mục 12 yêu cầu sửa lại phụ lục này. Mọi `Date` của backend đi qua JSON thành chuỗi ISO 8601 UTC, nên ở đây là `IsoDateTime`. Mọi số tiền là số nguyên đồng.

```ts
// ---------- Kiểu dùng chung ----------
type Uuid = string;
type IsoDateTime = string; // "2026-10-19T03:00:00.000Z", luôn UTC
type DateOnly = string; // "YYYY-MM-DD", không có giờ, không đổi theo múi giờ
type AccountType = 'admin' | 'landlord' | 'tenant';
type UserStatus = 'active' | 'locked';
type PermissionKey = string; // "module:hành_động", ví dụ "favorite:create"

interface Page<T> {
  items: T[];
  total: number; // tổng số dòng thỏa điều kiện, không phải số dòng của trang này
  page: number;
  pageSize: number;
}

interface FieldError {
  field: string; // trường lồng nhau có dạng "fees.0.price"
  code: string;
  message: string; // tiếng Việt
}

interface ApiError {
  status: number;
  code: ErrorCode;
  message: string; // tiếng Việt, hiển thị thẳng được
  // Có ở VALIDATION_FAILED và vài lỗi nêu rõ trường sai (WARD_UNKNOWN, AMENITY_UNKNOWN,
  // COORDINATE_OUT_OF_AREA, COORDINATE_FAR_FROM_WARD, PERMISSION_UNKNOWN, PERMISSION_ADMIN_ONLY, PLAN_NAME_TAKEN).
  // Một trường có thể lặp nhiều lần.
  errors?: FieldError[];
  requestId: string;
}

type ErrorCode =
  | 'VALIDATION_FAILED' | 'INVALID_ID' | 'BAD_REQUEST' | 'PAYLOAD_TOO_LARGE' | 'RATE_LIMITED'
  | 'TOKEN_MISSING' | 'TOKEN_INVALID' | 'TOKEN_EXPIRED' | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS' | 'REFRESH_TOKEN_MISSING' | 'SESSION_REVOKED' | 'SESSION_EXPIRED'
  | 'ACCOUNT_LOCKED' | 'ORIGIN_NOT_ALLOWED' | 'PERMISSION_DENIED' | 'NOT_RESOURCE_OWNER' | 'FORBIDDEN'
  | 'NOT_FOUND' | 'EMAIL_TAKEN' | 'PHONE_TAKEN' | 'RESET_TOKEN_INVALID' | 'CURRENT_PASSWORD_WRONG'
  | 'PERMISSION_UNKNOWN' | 'PERMISSION_ADMIN_ONLY' | 'SYSTEM_TYPE_PROTECTED' | 'ACCOUNT_TYPE_NOT_FOUND'
  | 'USER_NOT_FOUND' | 'CANNOT_LOCK_SELF' | 'ACCOUNT_ALREADY_LOCKED' | 'ACCOUNT_NOT_LOCKED'
  | 'WARD_UNKNOWN' | 'AMENITY_UNKNOWN' | 'CATALOG_CODE_TAKEN' | 'CATALOG_IN_USE'
  | 'PROPERTY_NOT_FOUND' | 'PROPERTY_HAS_LISTINGS' | 'COORDINATE_OUT_OF_AREA' | 'COORDINATE_FAR_FROM_WARD'
  | 'LISTING_NOT_FOUND' | 'LISTING_STATE_INVALID' | 'LISTING_HIDDEN_BY_ADMIN' | 'LISTING_IMAGE_LIMIT' | 'LISTING_IMAGE_REQUIRED' | 'IMAGE_INVALID'
  | 'MEMBERSHIP_REQUIRED' | 'LISTING_QUOTA_REACHED'
  | 'PLAN_NOT_FOUND' | 'PLAN_NAME_TAKEN' | 'PLAN_IN_USE' | 'PLAN_INACTIVE'
  | 'ORDER_NOT_FOUND' | 'ORDER_STATE_INVALID'
  | 'LANDLORD_NOT_FOUND' | 'CANNOT_FOLLOW_SELF'
  | 'CONVERSATION_NOT_FOUND' | 'CANNOT_CHAT_WITH_SELF' | 'CHAT_PEER_UNAVAILABLE'
  | 'REVIEW_NOT_FOUND' | 'REVIEW_NOT_ELIGIBLE' | 'REVIEW_ALREADY_EXISTS' | 'CANNOT_REVIEW_SELF' | 'REVIEW_HIDDEN' | 'REVIEW_STATE_INVALID'
  | 'LISTING_REVIEW_NOT_FOUND' | 'LISTING_REVIEW_NOT_ELIGIBLE' | 'LISTING_REVIEW_ALREADY_EXISTS' | 'LISTING_REVIEW_HIDDEN' | 'LISTING_REVIEW_STATE_INVALID'
  | 'DB_UNAVAILABLE' | 'INTERNAL_ERROR' | 'HTTP_ERROR';

// ---------- Đăng nhập, tài khoản ----------
interface TokenResponse { accessToken: string; expiresIn: number } // login, refresh; expiresIn tính bằng giây
interface User { id: Uuid; email: string; name: string | null; accountType: AccountType; phone: string | null; status: UserStatus }
interface RegisterResponse extends TokenResponse { user: User }
interface MeResponse { user: User; permissions: PermissionKey[] } // permissions đã mở rộng từng hành động
interface MessageResponse { message: string } // forgot-password
interface Profile { id: Uuid; email: string; name: string | null; phone: string | null; accountType: AccountType; status: UserStatus; createdAt: IsoDateTime }
interface AdminUserListItem extends Profile { lockedReason: string | null }
interface PermissionCatalogEntry { module: string; actions: string[]; ownerScoped: boolean; adminActions: string[] }
interface AccountTypeView { key: AccountType; name: string; description: string | null; permissions: PermissionKey[] }

// ---------- Danh mục, nhà trọ ----------
interface Ward { code: string; name: string; provinceCode: string; provinceName: string } // lồng trong nhà trọ và tin: không có bounds
/** Hộp bao thô của phường, độ; chưa nới lề 0.0045 độ (khoảng 500 m) mà backend cộng khi kiểm tọa độ. */
interface WardBounds { minLatitude: number; maxLatitude: number; minLongitude: number; maxLongitude: number }
/** Phường trong danh mục (GET /wards, POST /wards, PATCH /wards/:code). `bounds` null khi phường chưa có hộp (admin thêm qua API). */
interface CatalogWard extends Ward { bounds: WardBounds | null }
interface Amenity { key: string; name: string }
type FeeKind = 'electricity' | 'water' | 'internet' | 'parking' | 'service' | 'other';
type FeeUnit = 'per_kwh' | 'per_m3' | 'per_month' | 'per_person_month' | 'per_vehicle_month';
interface PropertyFee { kind: FeeKind; price: number; unit: FeeUnit; note: string | null }
interface Property {
  id: Uuid; name: string; addressText: string; fullAddress: string; ward: Ward;
  latitude: number | null; longitude: number | null;
  fees: PropertyFee[]; // thứ tự cố định: electricity, water, internet, parking, service, other
  amenities: Amenity[]; // theo tên tiếng Việt
  createdAt: IsoDateTime; updatedAt: IsoDateTime;
}
interface PropertyListItem extends Property { listingCount: number }

// ---------- Tin đăng ----------
type ListingStatus = 'visible' | 'hidden_by_owner' | 'hidden_by_admin';
interface ListingImage { id: Uuid; position: number; url: string } // url tương đối: "/api/v1/media/public/<uuid>.<đuôi>"
interface ListingSummary {
  id: Uuid; code: string; slug: string; title: string;
  price: number; areaM2: number; deposit: number | null; availableFrom: DateOnly | null;
  coverImageUrl: string | null;
  ward: Pick<Ward, 'code' | 'name'>; addressText: string; fullAddress: string;
  landlord: { id: Uuid; name: string | null };
  createdAt: IsoDateTime;
}
// GET /listings và GET /landlords/:id/listings
interface PublicListingSummary extends ListingSummary { isFavorite: boolean | null }
// GET /me/favorites
interface SavedListing extends ListingSummary { favoritedAt: IsoDateTime; isFavorite: true }
// GET /moderation/listings và kết quả hide/unhide của admin (không có isPublic, không có phone)
interface ModerationListing extends ListingSummary { status: ListingStatus; moderationReason: string | null; viewCount: number }
type PropertyInListing = Pick<Property, 'id' | 'name' | 'addressText' | 'fullAddress' | 'ward' | 'latitude' | 'longitude' | 'fees' | 'amenities'>;
// GET /listings/:slugCode
interface ListingDetail extends Omit<ListingSummary, 'landlord'> {
  description: string; viewCount: number; images: ListingImage[]; property: PropertyInListing;
  isFavorite: boolean | null;
  reviewCount: number; // đánh giá phòng đang hiện của tin này (từ 0); chỉ chi tiết công khai có
  ratingAverage: number | null; // trung bình một chữ số thập phân; null khi reviewCount là 0
  landlord: { id: Uuid; name: string | null; phone: string | null }; // phone là null với khách
}
// GET /me/listings
interface OwnerListingSummary extends Omit<ListingSummary, 'landlord'> {
  status: ListingStatus; moderationReason: string | null; viewCount: number; isPublic: boolean;
}
// GET /me/listings/:id và kết quả của POST, PATCH, hide, show
interface OwnerListingDetail extends Omit<ListingDetail, 'landlord' | 'isFavorite'> {
  status: ListingStatus; moderationReason: string | null; isPublic: boolean;
}
interface FavoriteResult { listingId: Uuid; isFavorite: boolean } // POST/DELETE /listings/:id/favorite

// ---------- Hồ sơ chủ trọ ----------
interface LandlordProfile {
  id: Uuid; name: string | null; joinedAt: IsoDateTime;
  followerCount: number; totalViewCount: number; publicListingCount: number;
  reviewCount: number; ratingAverage: number | null; // null khi reviewCount là 0
  isFollowing: boolean | null; // null với khách
}

// ---------- Chat ----------
interface ChatMessage { id: Uuid; seq: number; senderId: Uuid; isMine: boolean; body: string; createdAt: IsoDateTime } // đừng nhầm với MessageResponse { message: string } ở trên
interface ConversationItem { // phần tử hộp thư, GET /conversations/:id, và conversation của route mở
  id: Uuid;
  myRole: 'tenant' | 'landlord'; // 'tenant' khi người gọi là người mở cuộc trò chuyện
  listing: { id: Uuid; code: string; slug: string; title: string; price: number; coverImageUrl: string | null; isPublic: boolean }; // coverImageUrl luôn null khi isPublic = false
  otherUser: { id: Uuid; name: string | null }; // không có số điện thoại hay email
  lastMessage: Omit<ChatMessage, 'id'>;
  lastMessageAt: IsoDateTime; createdAt: IsoDateTime;
  unreadCount: number; // số tin của bên kia mà người gọi chưa đọc; luôn 0 ở conversation của route mở
}
interface UnreadSummary { unreadConversations: number; unreadMessages: number } // GET /me/conversations/unread-count
interface OpenConversationResult { conversation: ConversationItem; message: ChatMessage } // POST /listings/:id/conversations
interface ChatMessagesPage { items: ChatMessage[]; hasMore: boolean; lastSeq: number } // items luôn seq tăng dần

// ---------- Đánh giá chủ trọ ----------
type ReviewStatus = 'visible' | 'hidden_by_admin';
interface PublicReview { // phần tử của GET /landlords/:id/reviews
  id: Uuid; stars: number; comment: string | null; // comment là chữ thô: escape khi hiện
  author: { name: string | null }; // không có email, số điện thoại hay id người viết
  isMine: boolean | null; // null với khách
  createdAt: IsoDateTime; updatedAt: IsoDateTime;
}
interface MyReview { // đánh giá của tôi: GET /landlords/:id/review, kết quả của POST và PATCH
  id: Uuid; stars: number; comment: string | null; status: ReviewStatus;
  hiddenReason: string | null; // lý do admin ẩn gần nhất khi đang hidden_by_admin
  createdAt: IsoDateTime; updatedAt: IsoDateTime;
}
interface MyReviewState { review: MyReview | null; canReview: boolean } // GET /landlords/:id/review
interface AdminReview { // GET /moderation/reviews, kết quả của hide và unhide
  id: Uuid; status: ReviewStatus; stars: number; comment: string | null; hiddenReason: string | null;
  author: { id: Uuid; name: string | null }; landlord: { id: Uuid; name: string | null };
  createdAt: IsoDateTime; updatedAt: IsoDateTime;
}
// Đánh giá từng phòng (6.41) dùng lại PublicReview, MyReview và MyReviewState ở trên, chỉ khác đường dẫn:
//   GET /listings/:id/reviews -> Page<PublicReview>   (:id là UUID của tin)
//   GET /listings/:id/review  -> MyReviewState
//   POST, PATCH /listings/:id/review -> MyReview     DELETE -> 204
interface AdminListingReview { // GET /moderation/listing-reviews, kết quả của hide và unhide (:id là id của đánh giá)
  id: Uuid; status: ReviewStatus; stars: number; comment: string | null; hiddenReason: string | null;
  author: { id: Uuid; name: string | null };
  listing: { id: Uuid; code: string; title: string }; // id là UUID của tin; code dùng mở chi tiết công khai
  createdAt: IsoDateTime; updatedAt: IsoDateTime;
}

// ---------- Báo cáo tin (6.44) ----------
type ListingReportReason = 'false_info' | 'scam' | 'unavailable' | 'inappropriate' | 'other';
type ListingReportStatus = 'open' | 'resolved' | 'dismissed';
interface MyListingReport { // kết quả của POST /listings/:id/reports (:id là UUID của tin) và phần tử của GET /me/reports (Page<MyListingReport>); không có người báo, resolution hay ghi chú của admin
  id: Uuid; reason: ListingReportReason; note: string | null; status: ListingReportStatus;
  listing: { id: Uuid; code: string; slug: string; title: string }; // slug tính từ tiêu đề lúc đọc, dùng đúng giá trị trả về
  createdAt: IsoDateTime; updatedAt: IsoDateTime;
}
interface AdminListingReport { // GET /moderation/listing-reports (phần tử) và kết quả của GET :id, resolve, dismiss (:id là id của báo cáo)
  id: Uuid; reason: ListingReportReason; note: string | null; status: ListingReportStatus;
  reporter: { id: Uuid; name: string | null; email: string }; // email chỉ có ở phản hồi của admin
  listing: {
    id: Uuid; code: string; slug: string; title: string;
    status: ListingStatus; isDeleted: boolean;
    moderationReason: string | null; // lý do admin ẩn gần nhất khi status là hidden_by_admin, còn lại null
    updatedAt: IsoDateTime; // chỉ là tín hiệu thô: cũng đổi khi tin bị ẩn hay gỡ ẩn
    landlord: { id: Uuid; name: string | null };
    description?: string; // chỉ có ở chi tiết, resolve và dismiss, không có ở danh sách
  };
  openReportCount: number; // số báo cáo open của chính tin này, của mọi người báo
  resolution: { reason: string; resolvedBy: { id: Uuid; name: string | null }; resolvedAt: IsoDateTime } | null; // null khi còn open
  createdAt: IsoDateTime; updatedAt: IsoDateTime; // updatedAt là lúc admin đóng khi đã đóng
}

// ---------- Thông báo trong app (6.46) ----------
type NotificationType = 'listing_hidden' | 'new_follower' | 'new_review' | 'new_listing_review' | 'listing_reported' | 'order_paid';
type NotificationTargetKind = 'listing' | 'landlord' | 'listing_report' | 'order';
interface AppNotification { // phần tử của GET /me/notifications (Page<AppNotification>) và kết quả của PATCH /me/notifications/:id/read; không có data thô, recipientId hay danh tính người theo dõi, người báo
  id: Uuid; type: NotificationType;
  title: string; body: string; // dựng sẵn ở backend; body chứa chữ thô người dùng nhập, FE phải escape
  target: { kind: NotificationTargetKind; id: Uuid } | null; // new_follower luôn null; có thể trỏ tới thứ đã bị xóa mềm
  isRead: boolean; readAt: IsoDateTime | null; createdAt: IsoDateTime;
}
interface UnreadCount { count: number } // GET /me/notifications/unread-count
interface MarkAllReadResult { updated: number } // POST /me/notifications/read-all
interface NotificationPreferences { // GET và PATCH /me/notification-preferences
  items: { type: NotificationType; label: string; enabled: boolean }[]; // chủ trọ 4 loại, admin 2 loại, người tìm trọ được cấp quyền: []
}

// ---------- Dùng thử, gói, đơn ----------
type MembershipState = 'plan' | 'trial' | 'expired';
interface Subscription { orderCode: string; planName: string; startsAt: IsoDateTime; endsAt: IsoDateTime; daysLeft: number; paidUntil: IsoDateTime }
interface Membership {
  state: MembershipState; trialEndsAt: IsoDateTime | null; trialDaysLeft: number | null;
  subscription: Subscription | null; listingLimit: number; visibleCount: number; remaining: number; overLimitCount: number;
}
interface Metric { value: number; previous: number; changePercent: number | null } // changePercent null khi previous = 0
interface StatisticsTopListing { id: Uuid; code: string; title: string; status: ListingStatus; isPublic: boolean; viewsInRange: number; viewsAllTime: number }
interface RateMetric { value: number | null; previous: number | null; changePoints: number | null } // null khi kỳ không có mẫu số; changePoints là hiệu theo điểm phần trăm
interface RatingBlock { average: number | null; count: number; newInRange: Metric } // average null khi count = 0
interface Statistics { // GET /me/statistics (đủ chín khối từ mốc 2, 2026-11-18)
  period: { from: DateOnly; to: DateOnly; days: number; previousFrom: DateOnly; previousTo: DateOnly; timeZone: 'Asia/Ho_Chi_Minh' };
  listings: { total: number; public: number; hiddenByQuota: number; hiddenByOwner: number; hiddenByAdmin: number };
  membership: Membership;
  views: { inRange: Metric; allTime: number; top: StatisticsTopListing[] };
  interest: { newFavorites: Metric; newFollowers: Metric; totalFavorites: number; totalFollowers: number };
  ratings: { landlord: RatingBlock; rooms: RatingBlock }; // hai điểm khác nhau, không bao giờ cộng vào nhau
  chat: {
    conversationsOpened: Metric; repliedConversations: Metric; replyRate: RateMetric;
    totalConversations: number; unreadConversations: number; unreadMessages: number;
  };
  spending: { spent: Metric; paidOrders: Metric; spentAllTime: number }; // đồng, chỉ đơn đã trả, thanh toán thử
  series: { date: DateOnly; views: number; newFavorites: number; newFollowers: number; newConversations: number }[]; // đúng period.days phần tử, ngày tăng dần, ngày trống là 0
}
interface AccountCounts { total: number; active: number; locked: number } // total = active + locked
interface AdminOverview { // GET /statistics/overview (đủ bảy khối từ mốc 2, 2026-11-18)
  period: { from: DateOnly; to: DateOnly; days: number; previousFrom: DateOnly; previousTo: DateOnly; timeZone: 'Asia/Ho_Chi_Minh' };
  accounts: AccountCounts & { // chỉ tài khoản chưa xóa mềm, số của lúc đọc (không kỳ trước)
    byType: { admin: AccountCounts; landlord: AccountCounts; tenant: AccountCounts };
    registered: { total: Metric; landlords: Metric; tenants: Metric }; // đếm mọi dòng tạo trong khoảng, không đếm admin
  };
  landlords: { total: number; onPlan: number; onTrial: number; trialExpired: number }; // cộng lại bằng total, kể cả chủ trọ bị khóa
  listings: {
    total: number; visible: number; hiddenByOwner: number; hiddenByAdmin: number; // tin chưa xóa mềm theo trạng thái
    public: number; visibleButNotPublic: number; // visible = public + visibleButNotPublic
    created: Metric; // mọi trạng thái, kể cả tin đã xóa mềm
    createdByWard: { wardCode: string; wardName: string; count: number }[]; // chỉ kỳ này, count giảm dần rồi wardCode tăng dần, [] khi không có tin mới
  };
  engagement: { // mỗi số đếm MỌI dòng đang tồn tại, không áp luật công khai (kể cả đánh giá bị ẩn, theo dõi của tài khoản bị khóa)
    views: Metric; conversations: Metric; messages: Metric;
    landlordReviews: Metric; roomReviews: Metric; // hai loại đánh giá khác nhau, không cộng vào nhau
    follows: Metric; favorites: Metric;
  };
  toHandle: { hiddenListings: number; hiddenLandlordReviews: number; hiddenRoomReviews: number }; // số của lúc đọc, không kỳ trước, không đổi theo khoảng ngày
  series: { // đúng period.days phần tử, ngày tăng dần, ngày trống là 0; tổng mỗi cột bằng value của Metric tương ứng
    date: DateOnly; newLandlords: number; newTenants: number; newListings: number; views: number;
    newConversations: number; newMessages: number; newLandlordReviews: number; newRoomReviews: number; newFollows: number; newFavorites: number;
  }[];
}
interface Plan { id: Uuid; name: string; price: number; maxListings: number; durationDays: number }
interface AdminPlan extends Plan { isActive: boolean; createdAt: IsoDateTime; updatedAt: IsoDateTime }
type OrderStatus = 'pending' | 'paid' | 'cancelled';
interface Order {
  id: Uuid; code: string; planId: Uuid;
  planName: string; price: number; maxListings: number; durationDays: number; // bản chốt lúc tạo đơn
  status: OrderStatus; paidAt: IsoDateTime | null; cancelledAt: IsoDateTime | null;
  startsAt: IsoDateTime | null; endsAt: IsoDateTime | null; createdAt: IsoDateTime;
}
interface AdminOrder extends Order { landlord: { id: Uuid; name: string | null; email: string } }
interface AdminOrderPage extends Page<AdminOrder> { summary: { paidCount: number; paidAmount: number } }
interface RevenueResponse {
  from: DateOnly | null; to: DateOnly | null; groupBy: 'day' | 'month'; timeZone: 'Asia/Ho_Chi_Minh';
  paidCount: number; paidAmount: number;
  byPlan: { planId: Uuid; planName: string; paidCount: number; paidAmount: number }[];
  series: { period: string; paidCount: number; paidAmount: number }[]; // "YYYY-MM-DD" hoặc "YYYY-MM"; thưa
}
interface OrderStatistics { // GET /orders/statistics (mục 6.47); Metric khai báo ở khối Dùng thử, gói, đơn phía trên
  period: { from: DateOnly; to: DateOnly; days: number; previousFrom: DateOnly; previousTo: DateOnly; timeZone: 'Asia/Ho_Chi_Minh' };
  revenue: Metric;         // tổng giá đã chốt (đồng) của đơn paid, theo ngày TRẢ
  paidOrders: Metric;      // số đơn paid, theo ngày TRẢ
  pendingOrders: Metric;   // số đơn tạo trong kỳ có trạng thái HIỆN TẠI là pending, theo ngày TẠO
  cancelledOrders: Metric; // số đơn tạo trong kỳ có trạng thái HIỆN TẠI là cancelled, theo ngày TẠO (gồm đơn tự hủy khi mua đơn mới)
}
interface LandlordRevenueItem { // một dòng của GET /orders/revenue/landlords (mục 6.48)
  landlord: { id: Uuid; name: string | null; email: string }; // chỉ ba trường này
  paidCount: number;            // số đơn paid của chủ trọ trong kỳ này
  revenue: Metric;              // value: tiền kỳ này của chính chủ trọ, previous: kỳ trước (0 nếu không trả)
  sharePercent: number | null;  // value ÷ summary.paidAmount × 100, một chữ số thập phân; null khi tổng bằng 0
  lastPaidAt: IsoDateTime;      // paid_at lớn nhất của chủ trọ trong kỳ này
  currentPlan: { id: Uuid; name: string } | null; // gói của LÚC GỌI (tên hiện tại); null khi không có kỳ gói đang chạy
}
interface LandlordRevenuePage extends Page<LandlordRevenueItem> {
  period: { from: DateOnly; to: DateOnly; days: number; previousFrom: DateOnly; previousTo: DateOnly; timeZone: 'Asia/Ho_Chi_Minh' };
  summary: { paidCount: number; paidAmount: number }; // của MỌI chủ trọ có dòng, không phụ thuộc trang
}

// ---------- Tham số hệ thống ----------
interface Setting {
  key: 'trial_days' | 'trial_listing_limit'; value: number; min: number; max: number;
  updatedAt: IsoDateTime | null; updatedBy: Uuid | null;
}
```

**Thân yêu cầu (body) hay dùng**, để đối chiếu với Phụ lục C:

```ts
interface RegisterBody { email: string; password: string; name?: string; accountType: 'landlord' | 'tenant'; phone?: string } // landlord bắt buộc phone
interface LoginBody { email: string; password: string }
interface ChangePasswordBody { currentPassword: string; newPassword: string }
interface ResetPasswordBody { token: string; newPassword: string }
interface ReasonBody { reason: string } // lock, unlock, moderation hide, unhide
interface UpdateProfileBody { name?: string | null; phone?: string | null }
interface PropertyBody { name: string; addressText: string; wardCode: string; latitude?: number | null; longitude?: number | null; fees?: PropertyFee[]; amenityKeys?: string[] } // PATCH: mọi trường tùy chọn
interface ListingBody { title: string; description: string; price: number; areaM2: number; deposit?: number | null; availableFrom?: DateOnly | null } // PATCH: mọi trường tùy chọn
interface PlanBody { name: string; price: number; maxListings: number; durationDays?: number; isActive?: boolean } // PATCH: mọi trường tùy chọn
interface CreateOrderBody { planId: Uuid }
interface SendMessageBody { body: string } // mở cuộc trò chuyện và gửi tin
interface CreateReviewBody { stars: number; comment?: string | null } // stars nguyên 1 đến 5; comment bỏ trống hoặc null là không có nhận xét
interface UpdateReviewBody { stars?: number; comment?: string | null } // phải có ít nhất một trường; comment null xóa nhận xét
interface UpdateSettingBody { value: number }
interface UpdateAccountTypeBody { permissions: PermissionKey[] } // thay toàn bộ danh sách
```

---

## Phụ lục C. Bảng luật nhập liệu

Dùng để dựng kiểm tra ở FE cho khớp backend, **nhằm báo lỗi sớm cho người dùng; backend vẫn là nơi quyết định** và trả `VALIDATION_FAILED` kèm `errors[].field`. Chuỗi được backend cắt khoảng trắng hai đầu trước khi kiểm (trừ mật khẩu). Gửi trường không có trong bảng của API đó là 400. Giới hạn `≤` nghĩa là "tối đa, tính cả".

**Chung**

| Trường | Luật |
|---|---|
| Id trên đường dẫn (`:id`, `:propertyId`, `:imageId`) | UUID; sai dạng là 400 `INVALID_ID` (riêng `:code` của phường và `:key` của tiện ích không phải UUID) |
| `page` | Số nguyên từ 1 đến 1.000.000, mặc định 1 |
| `pageSize` | Số nguyên từ 1 đến 50, mặc định 20 |
| Thân JSON | ≤ 100 KB, quá là 413 `PAYLOAD_TOO_LARGE` |

**Tài khoản**

| Trường | Luật |
|---|---|
| `email` | Email hợp lệ, ≤ 254 ký tự; backend đổi chữ thường |
| `password` lúc đăng nhập | Chuỗi không rỗng, ≤ 128 (không kiểm độ dài tối thiểu, để không chặn nhầm tài khoản cũ) |
| `password`, `newPassword` lúc đặt mới | 8 đến 128 ký tự; **không** cắt khoảng trắng |
| `currentPassword` | Chuỗi không rỗng, ≤ 128 |
| `name` | ≤ 100 ký tự; ở `PATCH /me/profile`, `null` hoặc rỗng là xóa tên |
| `accountType` lúc đăng ký | `landlord` hoặc `tenant` |
| `phone` | Sau khi bỏ dấu cách, chấm, gạch và đổi đầu `+84` hoặc `84` thành `0`: khớp `^0(3\|5\|7\|8\|9)\d{8}$`. Chủ trọ bắt buộc và không xóa được; người tìm trọ tùy chọn |
| `token` (đặt lại mật khẩu) | Chuỗi không rỗng, ≤ 200 |
| `reason` (khóa, mở khóa, ẩn, gỡ ẩn) | 1 đến 500 ký tự sau khi cắt |
| `permissions` (đổi quyền loại tài khoản) | Mảng ≤ 300 chuỗi, mỗi chuỗi ≤ 60 ký tự, dạng `module:hành_động` có trong `GET /permissions` |

**Nhà trọ**

| Trường | Luật |
|---|---|
| `name` | 2 đến 100 ký tự |
| `addressText` | 5 đến 200 ký tự (chỉ số nhà và đường) |
| `wardCode` | Đúng 5 chữ số và có trong `GET /wards` |
| `latitude`, `longitude` | Gửi **cùng nhau**: số trong [-90, 90] và [-180, 180]; hoặc cùng `null` để xóa (PATCH); hoặc không gửi. Cặp số còn phải nằm trong một trong hai khung thành phố: đất liền (vĩ độ 10.2 đến 11.7, kinh độ 106.2 đến 107.7) hoặc Côn Đảo (vĩ độ 8.4 đến 8.9, kinh độ 105.9 đến 106.9), đúng biên tính là trong; ngoài thì 400 `COORDINATE_OUT_OF_AREA`. Rồi phải nằm trong hộp của phường đã chọn nới 0.0045 độ mỗi phía (khoảng 500 m; đúng biên tính là trong), nếu không là 400 `COORDINATE_FAR_FROM_WARD`; phường có `bounds: null` thì bỏ kiểm này. Đổi `wardCode` mà không gửi tọa độ thì tọa độ đang lưu cũng bị kiểm với phường mới (PATCH, mục 6.17) |
| `fees` | Mảng ≤ 6 khoản, mỗi `kind` một khoản |
| `fees[].kind` | `electricity`, `water`, `internet`, `parking`, `service`, `other` |
| `fees[].price` | Số nguyên từ 0 đến 100.000.000 |
| `fees[].unit` | `per_kwh`, `per_m3`, `per_month`, `per_person_month`, `per_vehicle_month` |
| `fees[].note` | ≤ 100 ký tự; rỗng thì lưu `null` |
| `amenityKeys` | Mảng ≤ 30 khóa không trùng, mỗi khóa ≤ 30 ký tự và có trong `GET /amenities` |

**Tin đăng**

| Trường | Luật |
|---|---|
| `title` | 5 đến 120 ký tự |
| `description` | 10 đến 5000 ký tự |
| `price` | Số nguyên từ 100.000 đến 100.000.000. Trong form đăng tin (6.18) là chuỗi số thập phân thường (`1e5`, `0x10`, khoảng trắng, chuỗi rỗng bị từ chối) |
| `areaM2` | Số từ 1 đến 1000, tối đa một chữ số thập phân |
| `deposit` | Số nguyên từ 0 đến 1.000.000.000, hoặc `null` |
| `availableFrom` | `YYYY-MM-DD` là ngày có thật (năm 1000 đến 9999; ngày đã qua vẫn được), hoặc `null` |
| Ảnh khi đăng tin (`POST /properties/:propertyId/listings`) | `multipart/form-data`, từ 1 đến 5 tệp, tên trường đúng là `images` (lặp lại), JPEG/PNG/WebP (nhận bằng nội dung tệp), mỗi ảnh ≤ `MAX_UPLOAD_BYTES`; thiếu ảnh hoặc sai loại là 400 `IMAGE_INVALID`, hơn 5 tệp là 400 `BAD_REQUEST` |
| Ảnh (`POST /listings/:id/images`) | `multipart/form-data`, đúng một tệp ở trường `file`, JPEG/PNG/WebP (nhận bằng nội dung tệp), ≤ `MAX_UPLOAD_BYTES` (mặc định 5 MiB, cấu hình 1 byte đến 10 MiB), tối đa 5 ảnh mỗi tin, tối đa 5 tệp mỗi yêu cầu |

**Tìm kiếm và lọc**

| Tham số | Luật |
|---|---|
| `GET /listings` `q` | ≤ 500 ký tự; 6 từ đầu, mỗi từ cắt còn 50 ký tự; khớp một phần, không phân biệt dấu và hoa thường |
| `wardCode` | Đúng 5 chữ số |
| `minPrice`, `maxPrice` | Số nguyên từ 0 đến 100.000.000; `minPrice` > `maxPrice` là 400 |
| `sort` | `newest` (mặc định), `price_asc`, `price_desc` |
| `GET /me/listings` `status`, `GET /moderation/listings` `status` | `visible`, `hidden_by_owner`, `hidden_by_admin` |
| `GET /moderation/listings` `landlordId`, `q` | UUID; `q` như trên (≤ 500) |
| `GET /users` | `accountType` (`admin`, `landlord`, `tenant`), `status` (`active`, `locked`), `q` ≤ 254 ký tự (email, tên hoặc số điện thoại chứa chuỗi) |
| `GET /orders` `status` | `pending`, `paid`, `cancelled` |
| `GET /orders/all` | `status`, `landlordId` (UUID), `planId` (UUID), `from` và `to` (`YYYY-MM-DD` có thật, năm 2000 đến 2100; `to` không trước `from`) |
| `GET /orders/revenue` | `from`, `to` như trên; `groupBy` là `day` hoặc `month` (mặc định `month`); **không** nhận `page`, `pageSize`, `status` |
| `GET /orders/revenue/export` | `type` bắt buộc, một trong `dayRange`, `month`, `quarter`, `monthRange`, `year`, `yearRange` (không gửi gì là 400 ở `type`), kèm đúng tham số của loại đó: `dayRange` (`from`, `to` dạng `YYYY-MM-DD`), `month` (`month` dạng `YYYY-MM`), `quarter` (`year` dạng `YYYY` và `quarter` là `1` đến `4`), `monthRange` (`fromMonth`, `toMonth`), `year` (`year`), `yearRange` (`fromYear`, `toYear`). Mọi tham số là chuỗi đúng mẫu, năm 2000 đến 2100; hai đầu bằng nhau hợp lệ, kỳ ngược báo ở `to`, `toMonth` hay `toYear`; tham số của loại khác, `days` (đã bỏ từ 2026-12-01) và mọi tham số lạ là 400 |
| `GET /orders/statistics` | Chỉ nhận `from` và `to` (`YYYY-MM-DD` có thật, năm 2000 đến 2100). Không gửi `to` là hôm nay giờ Việt Nam, không gửi `from` là `to` lùi 29 ngày; khoảng 1 đến 366 ngày tính cả hai đầu (`from` sau `to` hay quá 366 ngày báo ở `to`); mọi tham số lạ (`groupBy`, `status`, `sort`, `days`, `page`, `pageSize`) là 400 |
| `GET /orders/revenue/landlords` | Nhận `from`, `to` (luật y hệt dòng `GET /orders/statistics` ngay trên: mặc định 30 ngày kết thúc hôm nay, 1 đến 366 ngày, lỗi khoảng báo ở `to`) và `page` (từ 1), `pageSize` (1 đến 50, mặc định 20); mọi tham số lạ (`sort`, `landlordId`, `planId`, `status`, `groupBy`, `days`) là 400 |
| `GET /landlords/:id/listings`, `GET /me/favorites` | Chỉ nhận `page`, `pageSize` |

**Chat**

| Trường | Luật |
|---|---|
| `body` (mở cuộc trò chuyện, gửi tin) | Chuỗi, bỏ khoảng trắng hai đầu, 1 đến 1000 ký tự Unicode (một emoji là một ký tự), không chứa ký tự NUL; xuống dòng ở giữa được giữ. Không nhận trường nào khác |
| `GET /conversations/:id/messages` `limit` | Số nguyên từ 1 đến 100, mặc định 30 |
| `afterSeq`, `beforeSeq` | `afterSeq` số nguyên từ 0, `beforeSeq` số nguyên từ 1, tối đa 2147483647; **không gửi cả hai** (400) |
| `GET /me/conversations` | `page`, `pageSize` như mục chung; `listingId` (UUID, tùy chọn); không nhận tham số khác |

**Đánh giá chủ trọ**

| Trường | Luật |
|---|---|
| `stars` (viết, sửa) | Số nguyên từ 1 đến 5 (chuỗi `"5"`, `4.5`, `null` bị từ chối). Bắt buộc khi viết |
| `comment` (viết, sửa) | Vắng hoặc `null` là không có nhận xét (ở sửa, `null` xóa nhận xét, vắng thì giữ nguyên); đã là chuỗi thì bỏ khoảng trắng hai đầu, 1 đến 1000 ký tự Unicode (một emoji là một ký tự), không chứa ký tự NUL; chuỗi rỗng hay toàn khoảng trắng bị từ chối. Xuống dòng ở giữa được giữ |
| `PATCH /landlords/:id/review` | Phải có ít nhất một trong `stars` và `comment` (body rỗng là 400) |
| `GET /landlords/:id/reviews` | Chỉ nhận `page`, `pageSize` |
| `GET /moderation/reviews` | `page`, `pageSize` như mục chung; `status` (`visible` hoặc `hidden_by_admin`), `landlordId` (UUID), `authorId` (UUID), tùy chọn; không nhận tham số khác |
| `reason` (ẩn, gỡ ẩn đánh giá) | Như `reason` ở bảng Tài khoản: 1 đến 500 ký tự sau khi cắt, bắt buộc |

**Đánh giá từng phòng**

| Trường | Luật |
|---|---|
| `stars`, `comment` (viết, sửa) | Giống hệt bảng Đánh giá chủ trọ ở trên (cùng DTO) |
| `:id` của `/listings/:id/review` và `/listings/:id/reviews` | UUID của tin (trường `id` của chi tiết công khai); `slug-mã` hay `code` là 400 `INVALID_ID` |
| `PATCH /listings/:id/review` | Phải có ít nhất một trong `stars` và `comment` (body rỗng là 400) |
| `GET /listings/:id/reviews` | Chỉ nhận `page`, `pageSize` |
| `GET /moderation/listing-reviews` | `page`, `pageSize` như mục chung; `status` (`visible` hoặc `hidden_by_admin`), `listingId` (UUID), `authorId` (UUID), tùy chọn; không nhận tham số khác (kể cả `landlordId`) |
| `reason` (ẩn, gỡ ẩn đánh giá phòng) | Như `reason` của đánh giá chủ trọ: 1 đến 500 ký tự sau khi cắt, bắt buộc. `:id` của hai API này là id của đánh giá, 400 `INVALID_ID` nếu không phải UUID |

**Báo cáo tin (6.44)**

| Trường | Luật |
|---|---|
| `:id` của `POST /listings/:id/reports` | UUID của tin (trường `id` của chi tiết công khai); `slug-mã` hay `code` là 400 `INVALID_ID`. `INVALID_ID` đến trước `VALIDATION_FAILED` khi cả hai cùng sai |
| `reason` (gửi báo cáo) | Bắt buộc, đúng một trong `false_info`, `scam`, `unavailable`, `inappropriate`, `other` (phân biệt hoa thường) |
| `note` (gửi báo cáo) | Tùy chọn: vắng hoặc `null` là không có ghi chú. Đã là chuỗi thì bỏ khoảng trắng hai đầu, 1 đến 500 ký tự Unicode sau khi bỏ, không chứa ký tự NUL; rỗng hay toàn khoảng trắng bị từ chối. **Bắt buộc khi `reason` là `other`**. Không nhận `reporterId`, `listingId`, `status` hay trường lạ |
| `GET /me/reports` | `page`, `pageSize` như mục chung; `status` (`open`, `resolved` hoặc `dismissed`) và `listingId` (UUID của tin, không phải `slug-mã`), tùy chọn; không nhận tham số khác (kể cả `reporterId`, `reason`): người báo luôn là người trong token |
| `GET /moderation/listing-reports` | `page`, `pageSize` như mục chung; `status` (`open`, `resolved` hoặc `dismissed`), `reason` (một trong năm mã), `listingId` (UUID), `reporterId` (UUID), tùy chọn; không nhận tham số khác |
| `:id` của `GET /moderation/listing-reports/:id`, `resolve`, `dismiss` | Id của báo cáo (UUID), 400 `INVALID_ID` nếu không phải UUID |
| `reason` (`resolve`, `dismiss`) | Ghi chú của admin, bắt buộc, 1 đến 500 ký tự sau khi cắt (cùng luật với `reason` của kiểm duyệt tin và đánh giá) |
| `GET /me/notifications` | `page`, `pageSize` như mục chung; `unread` tùy chọn và **chỉ nhận đúng `true`** (`false`, `1`, `TRUE`, rỗng là 400); không nhận tham số khác (kể cả `recipientId`, `type`): người nhận luôn là người trong token |
| `:id` của `PATCH /me/notifications/:id/read` | UUID; không phải UUID là 400 `INVALID_ID`; id không có hoặc của người khác là 404 `NOTIFICATION_NOT_FOUND` |
| `items` của `PATCH /me/notification-preferences` | Bắt buộc, mảng 1 đến 6 phần tử; mỗi phần tử đúng hai trường `type` (một trong sáu loại, phân biệt hoa thường) và `enabled` (boolean thật); mỗi `type` tối đa một lần; không nhận trường lạ. `type` hợp lệ nhưng không áp dụng cho loại tài khoản của người gọi là 400 `NOTIFICATION_TYPE_NOT_APPLICABLE` |

**Gói, đơn, tham số, danh mục (admin)**

| Trường | Luật |
|---|---|
| `plans.name` | 2 đến 60 ký tự, không trùng gói khác |
| `plans.price` | Số nguyên từ 0 đến 100.000.000 |
| `plans.maxListings` | Số nguyên từ 1 đến 1000 |
| `plans.durationDays` | Số nguyên từ 1 đến 365; mặc định 30 khi tạo |
| `plans.isActive` | boolean; mặc định `true` khi tạo |
| `orders.planId` | UUID của gói đang bán |
| `settings.value` | Số nguyên (không phải chuỗi). `trial_days`: 0 đến 365; `trial_listing_limit`: 0 đến 100. Dùng `min`, `max` trong `GET /settings` |
| `wards.code` | Đúng 5 chữ số, không đổi được sau khi tạo |
| `wards.provinceCode` | Đúng 2 chữ số, không đổi được |
| `wards.name`, `wards.provinceName` | 2 đến 100 ký tự |
| `amenities.key` | `^[a-z][a-z0-9_]{1,29}$` (chữ thường, số, gạch dưới, bắt đầu bằng chữ), không đổi được |
| `amenities.name` | 2 đến 50 ký tự |
