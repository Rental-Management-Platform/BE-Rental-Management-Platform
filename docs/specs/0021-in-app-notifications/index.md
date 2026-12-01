# 0021. Thông báo trong app cho chủ trọ và admin

**Date**: 2026-12-01
**Status**: In Progress

## Summary

Chủ trọ và admin có một danh sách thông báo riêng trong app, kèm số chưa đọc để FE hỏi lại định kỳ. Chủ trọ được báo khi admin ẩn tin của họ (kèm lý do), khi có người theo dõi mới và khi có đánh giá mới (chủ trọ hay phòng); admin được báo khi một tin bị báo cáo và khi một đơn mua gói thành `paid`. Mỗi thông báo được ghi trong cùng giao dịch (một nhóm câu SQL cùng thành công hoặc cùng hủy) với sự kiện gốc, nên không mất và không thừa; mỗi người bật hay tắt được từng loại. Spec thêm hai bảng, sáu route và một module quyền `notification`, không thêm thư viện hay việc chạy nền, và chạm sáu module đã xong ở những điểm phát sinh sự kiện.

## Requirements

**User stories**:
- Là chủ trọ, tôi muốn biết khi tin của tôi bị admin ẩn và vì sao, khi có người theo dõi tôi và khi có người đánh giá tôi hay phòng của tôi, để không phải tự mở từng trang kiểm tra.
- Là admin, tôi muốn biết ngay khi một tin bị báo cáo (tin nào của chủ trọ nào) và khi một chủ trọ mua gói thành công, để xử lý mà không phải mở màn hình quản lý liên tục.
- Là người nhận, tôi muốn thấy số thông báo chưa đọc, đánh dấu đã đọc từng cái hoặc tất cả, và tắt loại thông báo tôi không cần.
- Là người theo dõi hay người báo cáo, tôi muốn danh tính của mình không bị lộ qua thông báo gửi cho chủ trọ.

**Acceptance criteria** (hợp đồng build, mỗi điều kiểm được riêng):
- **AC-1**: Khi admin ẩn tin bằng `POST /moderation/listings/:id/hide` và câu chuyển trạng thái đổi đúng một dòng, chủ trọ của tin có đúng một thông báo `listing_hidden` chưa đọc, ghi trong cùng giao dịch với dòng `moderation_logs`; `data` có `listingId`, `listingTitle` và `reason` (lý do admin nhập). Ẩn thất bại (404, 409 `LISTING_STATE_INVALID`) không ghi thông báo. Gỡ ẩn không sinh thông báo.
- **AC-2**: `POST /landlords/:id/follow` ghi dòng theo dõi mới thì chủ trọ có một thông báo `new_follower` chưa đọc, `data` rỗng (không tên, không id người theo dõi). Cặp đã theo dõi gọi lại không thêm thông báo; bỏ theo dõi rồi theo dõi lại không thêm thông báo nữa (mỗi người theo dõi tối đa một thông báo cho mỗi chủ trọ, mãi mãi); 20 yêu cầu đồng thời của cùng một cặp ra đúng một thông báo. Bỏ theo dõi không xóa thông báo cũ.
- **AC-3**: `POST /landlords/:id/review` ghi đánh giá mới thì chủ trọ có một thông báo `new_review` với `data` gồm `reviewId`, `authorName` (có thể `null`) và `stars`; không nhận xét, không id người viết. Đánh giá bị từ chối (409, 403, 400, 404) không sinh thông báo; sửa đánh giá không sinh; xóa rồi viết lại không sinh thêm (tối đa một thông báo cho mỗi cặp người viết và chủ trọ); đồng thời cùng một cặp ra đúng một thông báo.
- **AC-4**: `POST /listings/:id/review` ghi đánh giá phòng mới thì chủ trọ của tin có một thông báo `new_listing_review` với `data` gồm `listingId`, `listingTitle`, `reviewId`, `authorName`, `stars`. Cùng luật không thừa như AC-3, tính theo cặp (người viết, tin): cùng một người đánh giá hai phòng của cùng chủ trọ ra hai thông báo.
- **AC-5**: `POST /listings/:id/reports` ghi báo cáo mới thì mỗi admin chưa xóa mềm (kể cả đang bị khóa) có một thông báo `listing_reported` chưa đọc, `data` gồm `reportId`, `listingId`, `listingTitle`, `landlordId`, `landlordName` (có thể `null`) và `reason` (mã lý do chọn sẵn); không có người báo và không có ghi chú của người báo. Báo bị từ chối (409 `LISTING_REPORT_ALREADY_OPEN`, 404, 403, 400) không sinh thông báo; báo lại sau khi admin đã đóng báo cáo cũ là một báo cáo mới nên sinh thông báo mới.
- **AC-6**: Đơn chuyển từ `pending` sang `paid` ở `POST /orders/:id/pay` thì mỗi admin chưa xóa mềm có một thông báo `order_paid` chưa đọc, `data` gồm `orderId`, `orderCode`, `landlordId`, `landlordName` (có thể `null`), `planName`, `price`. Bấm thanh toán lần hai (đơn đã `paid` trả kết quả cũ) và hai lần bấm đồng thời ra đúng một bộ thông báo (một dòng cho mỗi admin). Thanh toán lỗi (409 `PLAN_INACTIVE`, `ORDER_STATE_INVALID`, 403, 404) và hủy đơn không sinh thông báo.
- **AC-7**: Thông báo và sự kiện gốc cùng thành công hoặc cùng hủy. Nếu câu ghi thông báo lỗi thì sự kiện gốc cũng không lưu (không có dòng ẩn, theo dõi, đánh giá, báo cáo hay đơn `paid` mồ côi và request trả lỗi), và sự kiện gốc không ghi được thì không có thông báo nào. Việc đua giữa admin ẩn tin và chủ trọ hiện tin cùng lúc không bao giờ ra 500 và trạng thái cuối nhất quán với thông báo.
- **AC-8**: `GET /me/notifications` (quyền `notification:read`; query `page`, `pageSize`, `unread?` chỉ nhận giá trị `true`; tham số khác hay giá trị sai bị 400) trả `{ items, total, page, pageSize }` chỉ gồm thông báo của chính người gọi, mới nhất trước (`created_at` giảm dần rồi `id` giảm dần). `unread=true` chỉ gồm thông báo chưa đọc, và `total` đếm đúng tập đã lọc. Mỗi phần tử có `id`, `type`, `title`, `body`, `target` (`{ kind, id }` hoặc `null`), `isRead`, `readAt` (`null` nếu chưa đọc), `createdAt`; không có trường `data` thô. Phản hồi có `Cache-Control: private, no-store`.
- **AC-9**: `GET /me/notifications/unread-count` trả `{ count }`, đúng số thông báo chưa đọc của người gọi, luôn bằng `total` của `GET /me/notifications?unread=true`. Phản hồi có `Cache-Control: private, no-store`.
- **AC-10**: `PATCH /me/notifications/:id/read` đặt `read_at` bằng `now` của request khi đang chưa đọc và trả 200 thông báo với `isRead: true`; gọi lại trả 200 với `readAt` không đổi. Id của người khác hoặc id không có đều 404 `NOTIFICATION_NOT_FOUND` và không đổi dòng nào; id sai định dạng 400 `INVALID_ID`. Chỉ đúng thông báo đó đổi.
- **AC-11**: `POST /me/notifications/read-all` đặt `read_at` cho mọi thông báo chưa đọc của người gọi và trả 200 `{ updated }` là số dòng vừa đổi; gọi lại trả `{ updated: 0 }`; không đụng thông báo của người khác; thông báo sinh sau đó vẫn chưa đọc.
- **AC-12**: `GET /me/notification-preferences` trả `{ items: [{ type, label, enabled }] }` gồm đủ các loại áp dụng cho loại tài khoản của người gọi, theo thứ tự cố định (chủ trọ: `listing_hidden`, `new_follower`, `new_review`, `new_listing_review`; admin: `listing_reported`, `order_paid`), mặc định `enabled: true`. `PATCH /me/notification-preferences` với body `{ items: [{ type, enabled }] }` (1 đến 6 phần tử, không trùng `type`) đổi cả bộ trong một giao dịch rồi trả 200 như `GET`. `type` hợp lệ nhưng không áp dụng cho loại tài khoản của người gọi (chủ trọ gửi `order_paid`) 400 `NOTIFICATION_TYPE_NOT_APPLICABLE`; `type` lạ, trùng, mảng rỗng, quá dài hay `enabled` sai kiểu 400 `VALIDATION_FAILED`; cả hai trường hợp không đổi gì.
- **AC-13**: Người nhận đã tắt một loại thì sự kiện mới của loại đó không ghi dòng nào cho người đó (admin khác chưa tắt vẫn nhận), và sự kiện gốc vẫn thành công như thường. Bật lại thì sự kiện sau đó sinh thông báo, không bù những cái đã lỡ. Thông báo đã có trước lúc tắt vẫn ở danh sách và vẫn tính vào số chưa đọc.
- **AC-14**: Người nhận chỉ gồm tài khoản chưa xóa mềm: tài khoản đang bị khóa vẫn được ghi (mở khóa xem lại), tài khoản đã xóa mềm không có dòng nào; thông báo cho admin chỉ tới các tài khoản `account_type = 'admin'`; không có admin nào thì không ghi gì và sự kiện gốc vẫn thành công. Không có đường nào ghi thông báo cho người tìm trọ.
- **AC-15**: Mỗi người chỉ đọc, đếm và đánh dấu đã đọc thông báo của chính mình: mọi route lọc theo `recipient_id` là người trong token, query không nhận `recipientId` (400). Phản hồi không có mật khẩu, mã băm, email, số điện thoại, hay id và tên người theo dõi hoặc người báo cáo; thông báo `listing_reported` không có ghi chú của người báo.
- **AC-16**: Module quyền mới `notification` có hai hành động `read` và `update`, `ownerScoped: true`, không có hành động chỉ admin. Sau migration `landlord` giữ cả hai khóa, `tenant` không giữ, admin giữ qua `manage` trong code. Người tìm trọ gọi bất kỳ route nào trong sáu route nhận 403 `PERMISSION_DENIED`; khách 401; ba route ghi có `@FreshAuth()` nên tài khoản vừa bị khóa mà token còn hạn nhận 403 `ACCOUNT_LOCKED` ngay. Admin chỉnh hai khóa cho `landlord` và `tenant` bằng API quyền có sẵn. Mọi route mới khai báo đúng một kiểu truy cập và có `@RateLimited` (test duyệt route bắt lỗi này).
- **AC-17**: Hai nhóm giới hạn mới theo từng người dùng: `notificationRead` (120 lần mỗi phút) cho ba route `GET`, `notificationWrite` (60 lần mỗi phút) cho ba route ghi. Mỗi route đếm riêng; lần vượt trả 429 `RATE_LIMITED` kèm `Retry-After`.
- **AC-18**: DB tự từ chối khi ghi thẳng: `type` lạ (cả hai bảng), `data` không phải object JSON, `dedupe_key` rỗng hay dài hơn 200 ký tự, `recipient_id` hay `user_id` không tồn tại, hai dòng `notifications` cùng (`recipient_id`, `dedupe_key`), hai dòng `notification_preferences` cùng (`user_id`, `type`).
- **AC-19**: Thông báo là bản chụp lúc xảy ra sự kiện: ẩn hay xóa đánh giá, gỡ ẩn tin, đóng báo cáo, đổi tên hay xóa mềm tin sau đó không đổi hay xóa thông báo nào. `title`, `body` và `target` dựng lúc đọc từ `type` và `data` bằng câu tiếng Việt cố định (bảng ở "Câu chữ"), nên sửa câu chữ không cần migration; tên rỗng thì dùng "Một người tìm trọ" hay "Một chủ trọ".
- **AC-20**: `npm run seed:demo` tạo vài thông báo mẫu cho chủ trọ và admin demo (cả chưa đọc và đã đọc). `npm run seed:demo -- --reset` chạy không lỗi khi đã có thông báo và công tắc của tài khoản demo: xóa chúng trước khi xóa tài khoản; thông báo của tài khoản không phải demo còn nguyên; chạy hai lần liên tiếp vẫn đúng.
- **AC-21**: Không đổi hợp đồng API nào đang chạy: ẩn tin, theo dõi, hai loại đánh giá, báo cáo tin, thanh toán đơn giữ nguyên từng trường và mã trạng thái của phản hồi; `GET /permissions` chỉ thêm module `notification`.

## Decision

**Chosen option**: Option 1: Hai bảng `notifications` và `notification_preferences`, mỗi thông báo ghi bằng một câu `INSERT ... SELECT` trong chính giao dịch của sự kiện gốc, đọc qua sáu route `/me/...`

Mỗi thông báo là một dòng cho từng người nhận (admin thì mỗi admin một dòng). Dòng mang `type`, một bản chụp `data` (jsonb, tức cột lưu object JSON) và `dedupe_key` để DB chặn thông báo thừa. Nơi phát sinh sự kiện gọi `NotificationsWriter` trong giao dịch của mình, chỉ khi dòng gốc thật sự mới được ghi; bốn nơi hiện ghi bằng một câu SQL ngoài giao dịch (theo dõi, hai loại đánh giá, báo cáo) được bọc vào một giao dịch ngắn. Chữ hiển thị do BE dựng lúc đọc từ `type` và `data`, FE chỉ hiện và dùng `target` để chuyển trang. Người dùng tắt từng loại bằng bảng `notification_preferences` chỉ ghi các loại đã tắt; loại đã tắt thì không ghi dòng nào. Không thêm thư viện, biến môi trường hay việc chạy nền; thêm một module quyền, hai nhóm giới hạn tần suất và hai mã lỗi.

**Implementation skills**: `nestjs-best-practices` (`kadajett/agent-nestjs-skills`, `.agents/skills/nestjs-best-practices/`) · `supabase-postgres-best-practices` (`supabase/agent-skills`, `.agents/skills/supabase-postgres-best-practices/`) · `prisma-client-api` (`prisma/skills`, `.agents/skills/prisma-client-api/`) · `prisma-cli` (`prisma/skills`, `.agents/skills/prisma-cli/`)

## Feature design

Quy ước chung theo 0001 đến 0020: Repository bọc Prisma, id `uuidv7()` do DB sinh, `timestamptz`, tên bảng và cột `snake_case` qua `@@map` và `@map`, ràng buộc đặt tên `<bảng>_<cột>_unique|idx|fk|check`, SQL thô chỉ nằm trong file `*.repository.ts` (luật lint), giao dịch qua `TransactionRunner`, mọi khóa ngoại `RESTRICT` vì tài khoản chỉ xóa mềm.

**Data model** (một migration; mô hình đã được bạn xác nhận):

| Bảng | Khóa chính | Cột | Ràng buộc và chỉ mục |
|---|---|---|---|
| `notifications` | `id` (uuid, `uuidv7()`) | `recipient_id` (uuid, bắt buộc, FK `users`), `type` (text, bắt buộc), `data` (jsonb, bắt buộc, mặc định `{}`), `dedupe_key` (text, bắt buộc), `read_at` (timestamptz, rỗng được), `created_at` (timestamptz, mặc định `now()`) | CHECK `notifications_type_check` (sáu loại: `listing_hidden`, `new_follower`, `new_review`, `new_listing_review`, `listing_reported`, `order_paid`); CHECK `notifications_data_check` (`jsonb_typeof(data) = 'object'`); CHECK `notifications_dedupe_key_check` (`char_length` từ 1 đến 200); duy nhất `notifications_recipient_id_dedupe_key_unique` trên (`recipient_id`, `dedupe_key`); chỉ mục `notifications_recipient_id_created_at_idx` trên (`recipient_id`, `created_at` giảm dần, `id` giảm dần) cho danh sách; chỉ mục một phần `notifications_recipient_id_unread_created_at_idx` trên cùng ba cột `WHERE read_at IS NULL` cho số chưa đọc và `?unread=true`; FK `notifications_recipient_id_fk` |
| `notification_preferences` | ghép (`user_id`, `type`), tên `notification_preferences_pkey` | `user_id` (uuid, FK `users`), `type` (text), `created_at` (timestamptz, mặc định `now()`) | CHECK `notification_preferences_type_check` (cùng sáu loại); FK `notification_preferences_user_id_fk`. Có dòng nghĩa là loại đó đang tắt, không có dòng nghĩa là đang bật |

Quan hệ: `users` 1:N `notifications` (người nhận), `users` 1:N `notification_preferences`. Cố ý không có khóa ngoại tới tin, đơn, đánh giá hay báo cáo: các id đó nằm trong `data`, nên thông báo sống sót khi tin bị xóa mềm, và tin hay đơn không bị `RESTRICT` chặn. Không có `updated_at` vì một dòng chỉ đổi đúng một lần, ở `read_at`. Khóa ngoại và CHECK không ép được "người nhận đúng loại tài khoản của `type`": `NotificationsWriter` lo (người nhận của mỗi loại cố định ở bảng dưới). Chỉ mục một phần là SQL viết tay ở migration (Prisma không diễn đạt được, `migrate diff` vẫn phải rỗng). `schema.prisma` thêm model `Notification` và `NotificationPreference`, quan hệ tên riêng trên `User`. Phần dữ liệu của migration thêm khóa quyền mặc định cho `landlord` (xem Security model).

**Sáu loại thông báo** (mỗi loại một người nhận cố định, mỗi loại một nơi phát sinh):

| `type` | Người nhận | Sự kiện (chỉ khi dòng gốc thật sự mới được ghi) | Nơi phát sinh | `dedupe_key` |
|---|---|---|---|---|
| `listing_hidden` | chủ trọ của tin | `hide` đổi đúng một dòng `listings` | `src/listings/` (hàng 8), giao dịch có sẵn | `listing_hidden:` cộng một uuid sinh trong câu `INSERT` (câu chuyển trạng thái có điều kiện đã bảo đảm mỗi lần ẩn một sự kiện, và ẩn, hiện lại, ẩn lần nữa là sự kiện mới) |
| `new_follower` | chủ trọ được theo dõi | `addFollow` chèn một dòng mới | `src/landlords/` (hàng 11), giao dịch mới | `new_follower:<followerId>` |
| `new_review` | chủ trọ được đánh giá | `insertIfAbsent` trả dòng | `src/reviews/` (hàng 22), giao dịch mới | `new_review:<authorId>` |
| `new_listing_review` | chủ trọ của tin | `insertIfAbsent` trả dòng | `src/listing-reviews/` (hàng 24), giao dịch mới | `new_listing_review:<listingId>:<authorId>` |
| `listing_reported` | mọi admin chưa xóa mềm | `insertIfNoOpen` trả dòng | `src/listing-reports/` (hàng 29), giao dịch mới | `listing_reported:<reportId>` |
| `order_paid` | mọi admin chưa xóa mềm | `markPaid` đổi đúng một dòng và đơn chưa `paid` | `src/orders/` (hàng 10), giao dịch có sẵn | `order_paid:<orderId>` |

**State transitions**:

| Đối tượng | Từ | Sang | Ai, bằng gì |
|---|---|---|---|
| Thông báo | (chưa có) | chưa đọc (`read_at` rỗng) | `NotificationsWriter`, trong giao dịch của sự kiện gốc |
| Thông báo | chưa đọc | đã đọc | người nhận, `PATCH .../:id/read` hay `POST .../read-all` |
| Công tắc | đang bật (không có dòng) | đang tắt (có dòng) | người dùng, `PATCH /me/notification-preferences` |
| Công tắc | đang tắt | đang bật | như trên (xóa dòng) |

Đã đọc là trạng thái cuối: không đánh dấu lại thành chưa đọc, không sửa, không xóa (không có route xóa), không thu hồi khi nguồn đổi.

**API surface** (tiền tố `/api/v1`; cả sáu route dưới `/me/`):

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/me/notifications` | GET | `page`, `pageSize`, `unread?` (chỉ `true`) | `{ items, total, page, pageSize }` | `notification:read` | 400 `VALIDATION_FAILED`, 403, 401, 429 |
| `/me/notifications/unread-count` | GET | không có | `{ count }` | `notification:read` | 403, 401, 429 |
| `/me/notifications/:id/read` | PATCH | `id` | 200 thông báo | `notification:update`, `@FreshAuth` | 400 `INVALID_ID`, 404 `NOTIFICATION_NOT_FOUND`, 403, 401, 429 |
| `/me/notifications/read-all` | POST | không có | 200 `{ updated }` | `notification:update`, `@FreshAuth` | 403, 401, 429 |
| `/me/notification-preferences` | GET | không có | `{ items: [{ type, label, enabled }] }` | `notification:read` | 403, 401, 429 |
| `/me/notification-preferences` | PATCH | `items: [{ type, enabled }]` | 200 như `GET` | `notification:update`, `@FreshAuth` | 400 `VALIDATION_FAILED`, 400 `NOTIFICATION_TYPE_NOT_APPLICABLE`, 403, 401, 429 |

Hình dạng một thông báo (phần tử của danh sách và kết quả của `PATCH .../:id/read`):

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

`target.kind` là một trong `listing`, `landlord`, `listing_report`, `order`, hoặc `target` là `null` (`new_follower` không có đích). FE tự chọn trang theo `kind`; BE không biết đường dẫn của FE. Bảng đích:

| `type` | `target` |
|---|---|
| `listing_hidden` | `{ kind: 'listing', id: listingId }` (tin của chính chủ trọ) |
| `new_follower` | `null` |
| `new_review` | `{ kind: 'landlord', id: <id người nhận> }` (hồ sơ của chính chủ trọ, nơi hiện đánh giá) |
| `new_listing_review` | `{ kind: 'listing', id: listingId }` |
| `listing_reported` | `{ kind: 'listing_report', id: reportId }` |
| `order_paid` | `{ kind: 'order', id: orderId }` |

Mã lỗi mới (hai mã, thêm vào bảng `ErrorCode`, tiếng Việt như các mã khác): `NOTIFICATION_NOT_FOUND` (404, "Không tìm thấy thông báo."), `NOTIFICATION_TYPE_NOT_APPLICABLE` (400, "Loại thông báo này không áp dụng cho tài khoản của bạn."). Dùng lại `INVALID_ID`, `VALIDATION_FAILED`, `PERMISSION_DENIED`, `ACCOUNT_LOCKED`, `TOKEN_MISSING`, `RATE_LIMITED`.

**Câu chữ** (dựng lúc đọc ở `notification-messages.ts`, thuần hàm, có test; tên rỗng dùng "Một người tìm trọ" cho người viết, "Một chủ trọ" cho chủ trọ; giá có dấu chấm ngăn hàng nghìn):

| `type` | `title` | `body` | `label` (màn hình công tắc) |
|---|---|---|---|
| `listing_hidden` | Tin của bạn đã bị ẩn | Tin "{listingTitle}" đã bị admin ẩn. Lý do: {reason} | Tin của tôi bị admin ẩn |
| `new_follower` | Có người theo dõi mới | Một người tìm trọ vừa bắt đầu theo dõi bạn. | Có người theo dõi tôi |
| `new_review` | Bạn có đánh giá mới | {authorName} đã đánh giá bạn {stars} sao. | Có đánh giá mới về tôi |
| `new_listing_review` | Phòng của bạn có đánh giá mới | {authorName} đã đánh giá phòng "{listingTitle}" {stars} sao. | Có đánh giá mới về phòng của tôi |
| `listing_reported` | Có tin bị báo cáo | Tin "{listingTitle}" của {landlordName} bị báo cáo: {reasonLabel}. | Có tin bị báo cáo |
| `order_paid` | Có chủ trọ vừa mua gói | {landlordName} đã thanh toán gói "{planName}" ({price} đồng), đơn {orderCode}. | Có chủ trọ mua gói |

`reasonLabel` của báo cáo: `false_info` là "thông tin hoặc ảnh sai sự thật", `scam` là "nghi lừa đảo", `unavailable` là "phòng đã cho thuê", `inappropriate` là "nội dung không phù hợp", `other` là "lý do khác".

**Quy tắc đầu vào, đầu ra và biên**:
- **Ghi thông báo** (một câu cho một sự kiện, ở `NotificationsRepository`): `INSERT INTO notifications (recipient_id, type, data, dedupe_key) SELECT u.id, ... FROM users u WHERE <người nhận> AND u.deleted_at IS NULL AND NOT EXISTS (công tắc tắt của u cho loại này) ON CONFLICT (recipient_id, dedupe_key) DO NOTHING`, trong đó `<người nhận>` là `u.id` của một chủ trọ (suy ra từ tin hay từ đường dẫn) hoặc `u.account_type = 'admin'`. `data` dựng ngay trong câu từ id và từ các bảng `users`, `listings`, `orders` (chỉ đọc), nên không có lần đọc thêm trong giao dịch và tên, tiêu đề đúng lúc xảy ra. Một câu xử lý cả ba việc: bỏ người nhận đã tắt loại này, bỏ tài khoản đã xóa mềm, bỏ trùng.
- **Chỉ ghi khi dòng gốc mới**: `addFollow` đổi kiểu trả về thành "đã chèn hay chưa" (từ `count` của `createMany`); `insertIfAbsent` và `insertIfNoOpen` đã trả dòng hay `null`; `hide` dùng cờ `changed` có sẵn; `pay` gọi sau `markPaid` thành công và chỉ trên nhánh đơn chưa `paid`. Nơi gọi: `await writer.<loại>(tx, ...)` ngay sau câu ghi gốc, tuần tự, không `Promise.all` (bài học Prisma trong giao dịch: nhiều truy vấn song song trên một kết nối làm pg cảnh báo).
- **Bọc giao dịch cho bốn nơi**: theo dõi, hai loại đánh giá và báo cáo hiện ghi bằng một câu ngoài giao dịch. Mỗi nơi chuyển thành `transactions.run(async (tx) => { câu ghi gốc(tx); nếu mới thì writer(tx) })`; Repository của nơi đó nhận thêm tham số `tx` tùy chọn cho câu ghi, và phần đọc lại kết quả vẫn nằm sau giao dịch. Hợp đồng phản hồi của bốn route không đổi.
- **Danh sách và số chưa đọc**: lọc `recipient_id` là người trong token, thêm `read_at IS NULL` khi có `unread=true`, sắp (`created_at` giảm dần, `id` giảm dần), phân trang bằng `PaginationQueryDto` và `Page<T>` có sẵn; `total` và `count` dùng cùng điều kiện nên `unread-count` bằng `total` của `?unread=true`. Số chưa đọc là số chính xác, không cắt trần.
- **Đánh dấu đã đọc**: một câu `UPDATE notifications SET read_at = COALESCE(read_at, $now) WHERE id = $id AND recipient_id = $user RETURNING ...`; không dòng nào thì 404 `NOTIFICATION_NOT_FOUND` (id của người khác và id không có cho cùng kết quả, không lộ sự tồn tại). `read-all` là `UPDATE ... SET read_at = $now WHERE recipient_id = $user AND read_at IS NULL`, trả số dòng đổi. `now` do controller lấy một lần mỗi request và truyền xuống dạng chuỗi ISO có `Z`.
- **Công tắc**: `GET` ghép danh sách loại áp dụng (`NOTIFICATION_TYPES_BY_ACCOUNT_TYPE[accountType]`) với các dòng `notification_preferences` của người gọi. `PATCH` kiểm sau pipe: mỗi `type` phải thuộc danh sách áp dụng (không thì 400 `NOTIFICATION_TYPE_NOT_APPLICABLE`), rồi trong một giao dịch: `enabled: false` chèn dòng (`ON CONFLICT DO NOTHING`), `enabled: true` xóa dòng. Tài khoản không có loại nào áp dụng (ví dụ `tenant` được admin cấp quyền) nhận `items: []` ở `GET` và 400 `NOTIFICATION_TYPE_NOT_APPLICABLE` ở `PATCH`.
- **Người nhận**: chủ trọ lấy từ tin (`properties.landlord_id` của `listings.property_id`) hay từ đường dẫn, không bao giờ từ body; admin là mọi `users` có `account_type = 'admin'` và `deleted_at IS NULL`, kể cả đang bị khóa.
- **Cache**: cả sáu route trả `Cache-Control: private, no-store`.
- **Module**: `src/notifications/` gồm `NotificationsRepository` (nơi duy nhất chạm hai bảng), `NotificationsWriter` (sáu hàm theo loại, mỗi hàm gọi một câu ghi), `NotificationsService` (đọc, đánh dấu, công tắc), `NotificationsController` (sáu route), `notification-type.ts` (`NOTIFICATION_TYPES`, `NOTIFICATION_TYPES_BY_ACCOUNT_TYPE`, dùng chung cho DTO, CHECK và test), `notification-messages.ts`, mapper, `dto/`. `NotificationsDataModule` chỉ xuất `NotificationsWriter` (cùng mẫu `ReviewsDataModule`) để sáu module phát sinh sự kiện import một chiều mà không vòng; `NotificationsModule` vào `AppModule`. Ngoài thư mục này chỉ sửa: các sổ đăng ký chung (`schema.prisma`, `permission-catalog.ts`, `error-code.ts`, `rate-limits.ts`, `app.module.ts`), sáu module phát sinh sự kiện ở đúng điểm đã nêu (mỗi module phải được bạn đồng ý lúc `/develop`), và `src/database/seed-demo.ts` cùng một file dữ liệu mẫu mới `src/database/demo/demo-notifications.ts`.

**Giới hạn tần suất** (hai nhóm mới, dùng `@RateLimited`):

| Nhóm | Route | Bộ đếm |
|---|---|---|
| `notificationRead` (mới) | `GET /me/notifications`, `GET /me/notifications/unread-count`, `GET /me/notification-preferences` | `user`: 120 lần mỗi phút (FE hỏi số chưa đọc mỗi 30 giây chỉ tốn 2 lần mỗi phút, còn dư cho nhiều tab) |
| `notificationWrite` (mới) | `PATCH /me/notifications/:id/read`, `POST /me/notifications/read-all`, `PATCH /me/notification-preferences` | `user`: 60 lần mỗi phút |

**Value sourcing** (mọi giá trị mỗi hành động tạo ra hoặc hiển thị đều có nguồn):

| Hành động | Giá trị | Nguồn |
|---|---|---|
| Mọi route | người gọi và loại tài khoản | `userId` và `accountType` trong `RequestUser` (từ token) |
| Mọi lần ghi | `id`, `created_at` | `uuidv7()` và `now()` của DB |
| Mọi lần ghi | công tắc của người nhận | có hay không dòng `notification_preferences` (`user_id`, `type`) |
| `listing_hidden` | người nhận | `properties.landlord_id` của tin, tin là `:id` của route `hide` |
| `listing_hidden` | `listingId`, `listingTitle`, `reason` | `:id` của route; `listings.title`; `reason` trong body của `hide` (`ModerationReasonDto`) |
| `new_follower` | người nhận, `dedupe_key` | `:id` của `POST /landlords/:id/follow`; `userId` trong token (chỉ để dựng khóa, không vào `data`) |
| `new_review` | người nhận | `:id` của `POST /landlords/:id/review` |
| `new_review` | `reviewId`, `authorName`, `stars` | `id` của dòng vừa chèn (`RETURNING`); `users.name` của người trong token (có thể `null`); `stars` trong body, đã kiểm 1 đến 5 |
| `new_listing_review` | người nhận | `properties.landlord_id` của tin, tin là `:id` của `POST /listings/:id/review` |
| `new_listing_review` | `listingId`, `listingTitle`, `reviewId`, `authorName`, `stars` | `:id`; `listings.title`; như `new_review` |
| `listing_reported` | người nhận | mọi `users` có `account_type = 'admin'` và `deleted_at IS NULL` |
| `listing_reported` | `reportId`, `listingId`, `listingTitle`, `landlordId`, `landlordName`, `reason` | `id` dòng vừa chèn; `:id` của `POST /listings/:id/reports`; `listings.title`; chủ trọ qua nhà trọ của tin (`users.id`, `users.name`, có thể `null`); `reason` trong body (mã, không phải ghi chú) |
| `order_paid` | người nhận | mọi admin như trên |
| `order_paid` | `orderId`, `orderCode`, `planName`, `price`, `landlordId`, `landlordName` | `orders.id`, `orders.code`, `orders.plan_name`, `orders.price` (đã chốt trên đơn, spec 0004); `orders.user_id` và `users.name` của chủ trọ |
| Danh sách, `PATCH .../:id/read` | `title`, `body`, `target` | dựng từ `type` và `data` (và `recipient_id` cho `target` của `new_review`) bằng `notification-messages.ts` |
| Danh sách | `isRead`, `readAt`, `createdAt` | `read_at IS NOT NULL`, `read_at`, `created_at` |
| Danh sách | thứ tự, `total`, `page`, `pageSize`, bộ lọc `unread` | `created_at` giảm dần rồi `id` giảm dần; `count(*)` cùng điều kiện; query qua `PaginationQueryDto` và `@IsIn(['true'])` |
| `unread-count` | `count` | `count(*)` các dòng có `recipient_id` là `userId` trong token và `read_at IS NULL` |
| `PATCH .../:id/read`, `read-all` | `read_at` | `now` do controller lấy một lần mỗi request, truyền xuống dạng chuỗi ISO có `Z` |
| `read-all` | `updated` | số dòng câu `UPDATE` đổi |
| Công tắc | các loại áp dụng, thứ tự | `NOTIFICATION_TYPES_BY_ACCOUNT_TYPE[accountType]` |
| Công tắc | `enabled`, `label` | không có dòng `notification_preferences` của (`userId`, `type`); `label` ở `notification-messages.ts` |

**Key invariants**:
- Một thông báo tồn tại khi và chỉ khi sự kiện gốc đã thật sự ghi và loại đó chưa bị người nhận tắt lúc ghi: cùng một giao dịch, cùng thành công hay cùng hủy.
- Mỗi (`recipient_id`, `dedupe_key`) có tối đa một dòng (DB, kể cả khi gửi đồng thời); `type` thuộc sáu giá trị và `data` là object (DB).
- Người nhận không bao giờ lấy từ body hay query; mọi route đọc và ghi chỉ theo `recipient_id` là người trong token.
- `data` không bao giờ chứa email, số điện thoại, mã băm, id hay tên người theo dõi, id hay tên người báo cáo, hay ghi chú của người báo.
- `read_at` chỉ đổi một lần từ `NULL` sang một thời điểm; không đặt lại.
- Không loại thông báo nào có người nhận là người tìm trọ; `NotificationsWriter` chỉ ghi cho chủ trọ hoặc admin theo bảng loại.
- `NotificationsWriter` chỉ chạy trong giao dịch của nơi gọi (nhận `tx` bắt buộc); không có đường ghi thông báo nào ngoài giao dịch.

**Security model**:
- Cả sáu route cần quyền: `notification:read` canh ba route `GET`, `notification:update` canh ba route ghi. Module `notification` trong `PERMISSION_CATALOG`: `actions: ['read', 'update']`, `ownerScoped: true`, `adminActions: []`.
- Quyền mặc định đi bằng migration dữ liệu của spec này (không dùng seed): `landlord` nhận `notification:read` và `notification:update` theo mẫu `20261116100000_landlord_statistic_permission` (chỉ thêm khóa còn thiếu, mỗi khóa một dòng, tên loại ở `WHERE "key"`). `tenant` không được cấp, nên người tìm trọ nhận 403 ở mọi route; admin giữ qua `ADMIN_PERMISSIONS` (`manage` mọi module trong code). Landlord giữ cả hai hành động nên token gộp thành `notification:manage`; vì module không có hành động chỉ admin nên không dính 400 `PERMISSION_ADMIN_ONLY`, và không có hành động nào thêm vào module đã có nên không gặp bẫy "`manage` bung ra hành động mới".
- Chủ trọ và admin đều tự đọc thông báo của chính mình; không có route nào đọc thông báo của người khác, kể cả admin. Id thông báo của người khác trả 404 như id không có.
- Ba route ghi dùng `@FreshAuth` (đọc lại trạng thái và quyền từ DB), nên tài khoản vừa bị khóa dừng ngay; ba route `GET` theo quyền trong token như thường. Token cấp trước migration chưa có khóa `notification:*`: chủ trọ và admin phải refresh token mới dùng được route mới.
- Phản hồi không lộ danh tính người theo dõi hay người báo (xem Key invariants). `reason` của lần ẩn tin là chữ admin nhập và chỉ chủ trọ của tin thấy; tên người viết đánh giá vốn đã công khai ở danh sách đánh giá.
- Chữ trong `body` (lý do ẩn, tên, tiêu đề tin) là chữ thô do người dùng nhập, lưu nguyên dạng thô: backend không lọc HTML, FE phải escape khi hiện. Không dòng log hay thông báo lỗi nào chứa `data` hay `body`; chỉ `requestId`.

**Configuration required**: không có biến môi trường, không dịch vụ ngoài, không thư viện mới. Một migration (hai bảng, các CHECK, duy nhất, hai chỉ mục trên `notifications` trong đó một chỉ mục một phần viết tay, các FK, và phần dữ liệu thêm `notification:read`, `notification:update` cho `landlord`); test `migration-defaults.spec.ts` đọc mảng `ARRAY` của migration quyền theo dạng "mỗi khóa một dòng, tên loại ở `WHERE "key"`" nên phần dữ liệu viết đúng dạng đó. DB dev cần `npm run migration:deploy`, rồi `npm run seed:demo -- --reset` để có thông báo mẫu. Hai nhóm giới hạn tần suất và hai mã lỗi mới trong code.

**Critical test scenarios** (mỗi dòng ứng với một AC):
- Happy path: admin ẩn một tin kèm lý do, chủ trọ có `listing_hidden` chưa đọc với `reason` đúng và `target` đúng tin; `unread-count` là 1; `PATCH .../:id/read` làm `isRead` thành `true`, `unread-count` về 0; gỡ ẩn không thêm thông báo, verifies **AC-1**, **AC-8**, **AC-9**, **AC-10**
- Failure case: `hide` lần hai vào tin đã bị admin ẩn (409), tin không có (404): không thêm thông báo; ẩn tin của chủ trọ đã xóa mềm không ghi dòng nào cho người đó, verifies **AC-1**, **AC-14**
- Happy path: người tìm trọ theo dõi, chủ trọ có `new_follower` với `data` rỗng; theo dõi lặp, bỏ rồi theo dõi lại, 20 lần đồng thời: vẫn đúng một thông báo (điều khiển âm: bỏ `ON CONFLICT` của thông báo, và dùng khóa theo `follows.id` thay vì theo người theo dõi), verifies **AC-2**
- Happy path: đánh giá chủ trọ và đánh giá phòng ra `new_review` và `new_listing_review` đúng `authorName` và `stars`; `authorName` là `null` khi người viết không có tên thì câu chữ dùng "Một người tìm trọ"; sửa đánh giá, xóa rồi viết lại, 409 trùng: không thêm; một người đánh giá hai phòng ra hai thông báo, verifies **AC-3**, **AC-4**, **AC-19**
- Happy path: tenant báo một tin, mọi admin chưa xóa mềm (kể cả một admin bị khóa) có `listing_reported` đúng tin, chủ trọ, mã lý do, không có người báo và ghi chú; báo trùng (409) không thêm; admin đóng báo cáo rồi báo lại ra thông báo thứ hai; một admin đã xóa mềm không có dòng, verifies **AC-5**, **AC-14**, **AC-15**
- Happy path: chủ trọ tạo và thanh toán đơn, mọi admin có `order_paid` đúng mã đơn, tên gói, giá; bấm thanh toán hai lần và 20 lần đồng thời ra đúng một dòng cho mỗi admin; hủy đơn và thanh toán gói đã tắt (409) không sinh, verifies **AC-6**
- Failure case (điều khiển nguyên tử): ép câu ghi thông báo lỗi trong từng nơi trong sáu nơi (ví dụ làm CHECK lỗi tạm thời ở bản scratch) thì sự kiện gốc không lưu và request trả lỗi; ngược lại ép câu ghi gốc lỗi thì không có thông báo; đua `hide` với `show` cùng tin 50 lần không ra 500 và trạng thái cuối khớp với việc có hay không `listing_hidden` (điều khiển âm: chạy thông báo ngoài giao dịch phải bị bắt), verifies **AC-7**
- Happy path: danh sách đúng thứ tự mới nhất trước, `page` và `pageSize` ở các biên, `unread=true` lọc đúng và `total` khớp `unread-count`, `unread=false` hay tham số lạ 400, `recipientId` trong query 400, không có trường `data` thô, `Cache-Control` đúng; người này không thấy, không đếm, không đánh dấu thông báo của người kia, verifies **AC-8**, **AC-9**, **AC-15**
- Failure case: `PATCH .../:id/read` với id của người khác và id không có đều 404 `NOTIFICATION_NOT_FOUND` mà dòng của người kia vẫn chưa đọc; id `abc` 400 `INVALID_ID`; gọi lại giữ nguyên `readAt`; `read-all` trả `updated` đúng, gọi lại 0, thông báo mới sau đó vẫn chưa đọc, verifies **AC-10**, **AC-11**
- Happy path: `GET /me/notification-preferences` ra bốn loại cho chủ trọ và hai cho admin theo đúng thứ tự, mặc định bật; tắt `new_follower` rồi người theo dõi mới không sinh thông báo mà theo dõi vẫn 200, `listing_hidden` vẫn sinh; bật lại thì sinh trở lại, không bù; thông báo cũ vẫn ở danh sách; một admin tắt `order_paid` thì admin kia vẫn nhận, verifies **AC-12**, **AC-13**
- Failure case: chủ trọ gửi `order_paid` 400 `NOTIFICATION_TYPE_NOT_APPLICABLE`; `type` lạ, trùng, mảng rỗng, bảy phần tử, `enabled` kiểu chuỗi 400 `VALIDATION_FAILED`; bộ có một phần tử sai thì không phần tử nào đổi, verifies **AC-12**
- Auth/permission: người tìm trọ 403 ở cả sáu route; khách 401; chủ trọ bị khóa mà token còn hạn 403 `ACCOUNT_LOCKED` ở ba route ghi; sau migration `landlord` giữ đúng hai khóa `notification:read` và `notification:update` và `tenant` không giữ; test duyệt route thấy sáu route khai báo đủ kiểu truy cập và nhóm giới hạn, verifies **AC-16**
- Failure case: vượt 120 lần mỗi phút ở một route `GET` và 60 lần mỗi phút ở một route ghi: 429 kèm `Retry-After`, route khác không bị đếm chung, verifies **AC-17**
- Failure case: `INSERT` thẳng `type` lạ, `data` là mảng, `dedupe_key` rỗng và dài 201, `recipient_id` không có, hai dòng cùng (`recipient_id`, `dedupe_key`), hai dòng công tắc cùng (`user_id`, `type`): DB từ chối cả bảy, verifies **AC-18**
- Happy path: sau khi tin bị ẩn rồi gỡ ẩn, một đánh giá bị admin ẩn, một báo cáo đã đóng, và chủ trọ đổi tên, thông báo cũ vẫn nguyên nội dung và vẫn đọc được; `title` và `body` khớp bảng câu chữ, verifies **AC-19**
- Happy path: `seed:demo` ra thông báo cho chủ trọ và admin demo, cả chưa đọc và đã đọc; `seed:demo -- --reset` chạy hai lần liên tiếp không lỗi khi đã có thông báo và công tắc của tài khoản demo; thông báo của admin thật vẫn còn, verifies **AC-20**
- Happy path: các script kiểm của 0002, 0004, 0005, 0014, 0015, 0019 chạy lại không lỗi (ẩn tin, thanh toán, theo dõi, hai loại đánh giá, báo cáo không đổi trường hay mã trạng thái nào), `GET /permissions` thêm đúng module `notification`, verifies **AC-21**
- Đo bằng `EXPLAIN` và thời gian (không phải test tự động): `GET /me/notifications` và `unread-count` với 100 nghìn thông báo của một người nhận; một báo cáo mới khi có 20 admin; đo một lần, ghi số vào `verify.md`, không chỉnh nếu chậm vì đây là bản demo.

## Build plan

Hướng build theo Skateboard (bản mỏng nhất dùng được trước, rồi mới mở rộng). Mốc 1 làm một vòng chạy thật cho cả hai loại tài khoản: bảng, quyền, sáu route và hai nơi phát sinh sự kiện đã có giao dịch (admin ẩn tin cho chủ trọ, đơn `paid` cho admin), nên FE đã có chuông chạy thật. Mốc 2 bọc bốn nơi còn lại vào giao dịch ngắn rồi thêm bốn loại, dữ liệu demo và tài liệu. Mỗi mốc là một lần `/develop` rồi dừng cho bạn review. Mỗi mốc đổi API thì cập nhật `docs/api/api-for-frontend.md` ngay trong mốc đó (quy tắc tài liệu sống; bộ Postman đã bỏ từ 2026-11-16), và gắn `@RateLimited` ngay khi tạo route. Quy tắc dự án: `/develop` phải hỏi bạn trước khi chạm từng module đã xong, và chỉ làm khi bạn đồng ý; mốc 1 chạm `src/listings/` và `src/orders/`, mốc 2 chạm `src/landlords/`, `src/reviews/`, `src/listing-reviews/`, `src/listing-reports/` và `src/database/seed-demo.ts`.

**Mốc 1: lõi, và hai nơi phát sinh sẵn giao dịch**
1. Thêm model `Notification` và `NotificationPreference` vào `schema.prisma` (quan hệ tên riêng trên `User`) và một migration tạo hai bảng, các CHECK, duy nhất, hai chỉ mục trên `notifications` (chỉ mục một phần viết tay), các FK, và phần dữ liệu thêm `notification:read` và `notification:update` cho `landlord`; áp lên DB thử, hỏi schema thật, `migrate diff` không lệch, satisfies **AC-16**, **AC-18**
2. Sổ đăng ký chung: module quyền `notification` trong `PERMISSION_CATALOG`; hai mã lỗi kèm bảng ánh xạ; hai nhóm `notificationRead` và `notificationWrite` trong `RATE_LIMITS` kèm test bảng giới hạn; `notification-type.ts` với `NOTIFICATION_TYPES` và `NOTIFICATION_TYPES_BY_ACCOUNT_TYPE`, satisfies **AC-12**, **AC-16**, **AC-17**
3. `src/notifications/` phía đọc: `NotificationsRepository` (danh sách, đếm, `UPDATE` đã đọc, `read-all`, công tắc), `NotificationsService`, `NotificationsController` với sáu route (`@RequirePermissions`, `@FreshAuth` ở ba route ghi, `@RateLimited`, `uuidParam()` ở `:id`, `Cache-Control: private, no-store`), `NotificationsQueryDto` và `UpdateNotificationPreferencesDto`, `notification-messages.ts`, mapper, `NotificationsDataModule` và `NotificationsModule` vào `AppModule`, satisfies **AC-8**, **AC-9**, **AC-10**, **AC-11**, **AC-12**, **AC-15**, **AC-19**
4. `NotificationsWriter` và câu `INSERT ... SELECT` chung (người nhận, bỏ công tắc tắt, bỏ đã xóa mềm, `ON CONFLICT DO NOTHING`), thêm hàm `listingHidden` và `orderPaid` (bốn hàm còn lại ở mốc 2), satisfies **AC-13**, **AC-14**
5. Nối hai nơi (mỗi nơi sau khi bạn đồng ý chạm module đó): `ListingModerationService.hide` gọi `writer.listingHidden(tx, ...)` trong giao dịch sẵn có khi `changed`; `OrdersService.pay` gọi `writer.orderPaid(tx, ...)` sau `markPaid` thành công trong giao dịch sẵn có, trên nhánh đơn chưa `paid`, satisfies **AC-1**, **AC-6**, **AC-7**
6. Test đơn vị (Writer, Repository, Service, controller, DTO, câu chữ, bảng mã lỗi, duyệt route khai báo quyền và giới hạn, migration mặc định), kiểm thật trên DB thử (hai loại thông báo, công tắc, đọc, đọc hết, 404 id lạ, cô lập hai người, người tìm trọ 403, 429, ràng buộc DB bằng `INSERT` thẳng, nguyên tử hai chiều, đua `hide` với `show`, chạy lại script kiểm của 0002 và 0004), điều khiển âm (bỏ lọc `recipient_id`, bỏ `NOT EXISTS` công tắc, ghi ngoài giao dịch, bỏ cờ `changed`; mỗi điều khiển phải đổi hành vi thật, không chỉ đổi chữ), đo một lần theo mục test cuối, `api-for-frontend.md` (mục mới 6.46: sáu route, hình dạng, `target`, mã lỗi, giới hạn, quyền, cách FE hỏi lại số chưa đọc, escape; sửa các dòng cũ nói "chưa có thông báo" ở mục `hide` và thanh toán), `verify.md`, satisfies **AC-1**, **AC-6** đến **AC-19**, **AC-21**

**Mốc 2: bốn nơi còn lại, dữ liệu demo, tài liệu**
7. Thêm bốn hàm vào `NotificationsWriter` (`newFollower`, `newReview`, `newListingReview`, `listingReported`), rồi bọc bốn nơi vào giao dịch ngắn (mỗi nơi sau khi bạn đồng ý chạm module đó): `LandlordsRepository.addFollow` trả "đã chèn hay chưa" và nhận `tx`; `ReviewsRepository.insertIfAbsent`, `ListingReviewsRepository.insertIfAbsent`, `ListingReportsRepository.insertIfNoOpen` nhận `tx`; bốn Service gọi `transactions.run`, ghi gốc, và gọi writer chỉ khi dòng mới; phần đọc lại và hợp đồng phản hồi giữ nguyên, satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**, **AC-7**, **AC-21**
8. Dữ liệu demo: `src/database/demo/demo-notifications.ts` (vài thông báo mẫu cho chủ trọ và admin demo, cả chưa đọc và đã đọc, dựng từ dữ liệu demo sẵn có) và bước nạp trong `seed-demo.ts`; thêm bước xóa `notifications` và `notification_preferences` của tài khoản demo vào `deleteDemoData` trước khi xóa tài khoản (quên bước này thì `--reset` hỏng với `notifications_recipient_id_fk`), satisfies **AC-20**
9. Test đơn vị, kiểm thật trên DB thử (theo dõi lặp, bỏ rồi theo dõi lại, 20 lần đồng thời, đánh giá sửa, xóa rồi viết lại, hai phòng của một chủ trọ, báo cáo rồi đóng rồi báo lại, nhiều admin kèm một admin khóa và một admin xóa mềm, công tắc từng admin, nguyên tử hai chiều cho từng nơi, `seed:demo --reset` hai lần có thông báo, chạy lại script kiểm của 0005, 0014, 0015, 0019), điều khiển âm (khóa chống trùng theo `follows.id`, bỏ bọc giao dịch, ghi thông báo cả khi `ON CONFLICT` của dòng gốc không chèn, đưa ghi chú của người báo hay tên người theo dõi vào `data`), mở rộng `api-for-frontend.md` và các dòng cũ nói theo dõi, đánh giá, báo cáo "chưa có thông báo", `verify.md`, satisfies **AC-2** đến **AC-5**, **AC-7**, **AC-15**, **AC-19**, **AC-20**, **AC-21**

## Consequences

**Positive**:
- Một vòng khép kín cho cả hai loại tài khoản mà không thêm thư viện, biến môi trường hay việc chạy nền: mọi sự kiện đã xảy ra trong một request có sẵn, nên ghi cùng giao dịch là đủ (đúng nhận định của scope hàng 31, và là chỗ spec 0005, 0006, 0013, 0014, 0019 từng hoãn vì "cần việc nền").
- Ghi trong cùng giao dịch cho đúng điều bạn đòi: không mất thông báo khi sập giữa chừng, không thừa khi bấm lặp (DB chặn bằng khóa duy nhất, không dựa vào kiểm trước), và đưa tính đúng sai vào một chỗ có thể kiểm bằng điều khiển âm.
- Một câu `INSERT ... SELECT` lo cả người nhận, công tắc, xóa mềm và chống trùng, kể cả khi fan out cho nhiều admin; không có lần đọc thêm trong giao dịch.
- BE dựng chữ nên FE chỉ hiện và dùng `target`; sửa câu chữ không cần migration, và `data` jsonb thêm trường không cần đổi bảng.
- Danh tính người theo dõi và người báo cáo không rò qua thông báo, giữ đúng quyết định của spec 0005 và 0019.

**Negative / tradeoffs**:
- Ghi thông báo lỗi thì việc chính lỗi theo (theo dõi, đánh giá, báo cáo, thanh toán, ẩn tin trả lỗi). Chấp nhận vì câu ghi là một `INSERT` không có đường lỗi tự nhiên nào ngoài lỗi DB, mà lỗi DB thì việc chính cũng lỗi.
- Bốn nơi đang là một câu SQL nay thành giao dịch ngắn: thêm một vòng đi về DB, đổi chữ ký Repository và làm đổi test của bốn module đã xong. Chạm sáu module đã xong; mỗi module cần bạn đồng ý lúc `/develop`.
- Đua giữa `hide` (khóa dòng tin rồi cần khóa khóa ngoại của dòng chủ trọ) và `show` hay `create` (khóa dòng chủ trọ rồi mới tới dòng tin) có thể tạo deadlock hiếm; PostgreSQL hủy một bên và `TransactionRunner` thử lại tối đa 3 lần khi gặp P2034. `verify.md` phải chạy thật phép đua để chắc deadlock đúng là ra P2034 và không ra 500; nếu không, `hide` phải khóa dòng chủ trọ trước khi cập nhật tin để giữ thứ tự khóa của dự án (users, properties, listings).
- Không thu hồi thông báo khi nguồn đổi: chủ trọ vẫn thấy "X đánh giá bạn 5 sao" sau khi đánh giá đó bị ẩn (chỉ lộ tên và số sao, vốn đã từng công khai); admin vẫn thấy thông báo báo cáo đã được đóng.
- Một người chỉ sinh tối đa một thông báo theo dõi hay đánh giá cho mỗi chủ trọ (hay mỗi phòng) mãi mãi, nên người theo dõi lại sau khi bỏ, hay người xóa rồi viết lại đánh giá, không làm chủ trọ biết lần nữa.
- Tắt một loại chỉ có hiệu lực về sau: không bù thông báo đã lỡ khi bật lại. Sự kiện trước ngày triển khai không sinh thông báo (không backfill).
- Mỗi báo cáo hay đơn `paid` ghi một dòng cho từng admin; với vài admin thì không đáng kể, với hàng nghìn admin thì cần thiết kế lại. Bảng chỉ lớn lên, không có việc dọn: đo ở 100 nghìn dòng một người nhận rồi bỏ qua theo quy tắc MVP.
- Không có kênh đẩy: người nhận chỉ biết khi mở app và FE hỏi lại; thông báo đến lúc họ không đăng nhập nằm chờ. Chủ trọ không có thông báo khi tin của họ bị báo cáo, khi đánh giá bị ẩn hay khi tin được gỡ ẩn (đã hoãn).
- Thông báo của admin thật về sự kiện trên dữ liệu demo còn lại sau `seed:demo --reset` với `target` trỏ vào tin hay đơn đã xóa (thông báo là bản chụp, không có khóa ngoại); FE phải chịu được `target` không còn mở được.
- Tên người viết, tiêu đề tin chụp lúc xảy ra, đổi tên sau đó thì thông báo cũ giữ tên cũ. Chữ là chữ thô, FE phải escape.
- Dùng module quyền mới nên token cấp trước migration chưa có `notification:*` cho tới lần refresh kế tiếp; chủ trọ và admin cầm token cũ nhận 403 ở route mới cho tới lúc đó.

**Neutral**:
- Thêm module `src/notifications/`, hai bảng, một module quyền, hai nhóm giới hạn, hai mã lỗi, sáu route; hợp đồng các API đang chạy không đổi trường hay mã trạng thái nào, chỉ thêm hành vi (ghi thông báo) ở sáu route.
- DB dev cần `npm run migration:deploy` rồi `npm run seed:demo -- --reset` để có thông báo mẫu.
- Người tìm trọ chưa có thông báo nào, nhưng thêm loại cho họ về sau chỉ cần thêm `type`, hàm ghi và cấp quyền.
- Số `0021` không trùng ai vì mỗi spec nằm trong thư mục riêng.

## Follow-up

- [ ] FE (không thuộc backend, ghi vào `api-for-frontend.md`): chuông hỏi `GET /me/notifications/unread-count` mỗi 30 giây (tối đa 120 lần mỗi phút mỗi route); tab "Chưa đọc" dùng `?unread=true`; chọn trang theo `target.kind` (`listing`, `landlord`, `listing_report`, `order`, hoặc không chuyển trang khi `null`); màn công tắc dùng `label` và `enabled` từ `GET /me/notification-preferences`; escape `title` và `body`; chịu được `target` trỏ tới thứ đã bị xóa; người dùng phải refresh token để có khóa `notification:*` sau khi triển khai; người tìm trọ không gọi các route này (403).
- [ ] Hoãn, thêm lại bằng `/scope` khi cần: email và đẩy thời gian thực (SSE hoặc WebSocket), thông báo cho người tìm trọ, cho chủ trọ khi đánh giá bị ẩn, khi tin được gỡ ẩn hay khi tin của họ bị báo, cảnh báo admin khi một tin bị nhiều báo cáo cùng lúc, thông báo admin về tài khoản mới, xóa thông báo, lọc theo `type`, đánh dấu nhiều id một lần, giữ hay dọn thông báo cũ (cần việc nền hoặc dọn lúc ghi), bù thông báo đã lỡ khi bật lại, backfill sự kiện cũ, các thông báo theo thời gian (sắp hết gói, sắp hết dùng thử) và "chủ trọ đã theo dõi đăng tin mới" (cần việc nền và fan out lớn).
- [ ] Sau khi build, `/sync` tạo `src/notifications/AGENTS.md` và thêm dòng trỏ tới nó ở `AGENTS.md` gốc; ghi module quyền `notification` và hai nhóm giới hạn vào `src/common/AGENTS.md`; ghi "nay ghi thông báo trong cùng giao dịch" vào `AGENTS.md` của `src/listings/`, `src/orders/`, `src/reviews/`, `src/listing-reviews/`, `src/listing-reports/` (và một ghi chú cho `src/landlords/` nếu có file); ghi bước xóa `notifications` vào ghi chú `deleteDemoData` ở `src/database/AGENTS.md` và `src/database/demo/AGENTS.md`; gắn cờ các dòng đã cũ ở spec 0005 (Consequences nói theo dõi không có thông báo), 0013, 0014, 0019 (Consequences nói không có thông báo cho ai) và các dòng "chưa có thông báo" ở `docs/api/api-for-frontend.md`.
- [ ] `/develop` đánh dấu hàng 31 và đưa spec này sang `In Progress` rồi `Accepted` theo vòng đời tính năng; các mục "Hoãn" của 0005, 0013, 0014, 0019 trong `docs/scope/scope.md` đã trỏ sang hàng 31, không cần sửa thêm.

## Rationale

Lý giải và các phương án: xem [rationale.md](rationale.md).
