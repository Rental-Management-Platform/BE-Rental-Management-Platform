import { HttpStatus } from '@nestjs/common';

/** `code` là hằng số tiếng Anh cho FE; `message` trong ERRORS là chữ người dùng thấy, viết bằng tiếng Việt (spec 0004). */
export enum ErrorCode {
	// Common
	VALIDATION_FAILED = 'VALIDATION_FAILED',
	INVALID_ID = 'INVALID_ID',
	PAYLOAD_TOO_LARGE = 'PAYLOAD_TOO_LARGE',
	BAD_REQUEST = 'BAD_REQUEST',
	UNAUTHORIZED = 'UNAUTHORIZED',
	FORBIDDEN = 'FORBIDDEN',
	NOT_FOUND = 'NOT_FOUND',
	HTTP_ERROR = 'HTTP_ERROR',
	DB_UNAVAILABLE = 'DB_UNAVAILABLE',
	INTERNAL_ERROR = 'INTERNAL_ERROR',
	RATE_LIMITED = 'RATE_LIMITED',

	// Đăng nhập và token (spec 0002)
	TOKEN_MISSING = 'TOKEN_MISSING',
	TOKEN_INVALID = 'TOKEN_INVALID',
	TOKEN_EXPIRED = 'TOKEN_EXPIRED',
	INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
	REFRESH_TOKEN_MISSING = 'REFRESH_TOKEN_MISSING',
	SESSION_REVOKED = 'SESSION_REVOKED',
	SESSION_EXPIRED = 'SESSION_EXPIRED',
	ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
	ORIGIN_NOT_ALLOWED = 'ORIGIN_NOT_ALLOWED',
	EMAIL_TAKEN = 'EMAIL_TAKEN',
	PHONE_TAKEN = 'PHONE_TAKEN',
	RESET_TOKEN_INVALID = 'RESET_TOKEN_INVALID',
	CURRENT_PASSWORD_WRONG = 'CURRENT_PASSWORD_WRONG',

	// Loại tài khoản và phân quyền (spec 0003)
	PERMISSION_DENIED = 'PERMISSION_DENIED',
	NOT_RESOURCE_OWNER = 'NOT_RESOURCE_OWNER',
	PERMISSION_UNKNOWN = 'PERMISSION_UNKNOWN',
	PERMISSION_ADMIN_ONLY = 'PERMISSION_ADMIN_ONLY',
	SYSTEM_TYPE_PROTECTED = 'SYSTEM_TYPE_PROTECTED',
	ACCOUNT_TYPE_NOT_FOUND = 'ACCOUNT_TYPE_NOT_FOUND',
	USER_NOT_FOUND = 'USER_NOT_FOUND',
	CANNOT_LOCK_SELF = 'CANNOT_LOCK_SELF',
	ACCOUNT_ALREADY_LOCKED = 'ACCOUNT_ALREADY_LOCKED',
	ACCOUNT_NOT_LOCKED = 'ACCOUNT_NOT_LOCKED',

	// Nhà trọ, tin đăng và danh mục phường, tiện ích (spec 0002)
	WARD_UNKNOWN = 'WARD_UNKNOWN',
	AMENITY_UNKNOWN = 'AMENITY_UNKNOWN',
	CATALOG_CODE_TAKEN = 'CATALOG_CODE_TAKEN',
	CATALOG_IN_USE = 'CATALOG_IN_USE',
	PROPERTY_NOT_FOUND = 'PROPERTY_NOT_FOUND',
	PROPERTY_HAS_LISTINGS = 'PROPERTY_HAS_LISTINGS',
	LISTING_NOT_FOUND = 'LISTING_NOT_FOUND',
	LISTING_STATE_INVALID = 'LISTING_STATE_INVALID',
	LISTING_HIDDEN_BY_ADMIN = 'LISTING_HIDDEN_BY_ADMIN',
	LISTING_IMAGE_LIMIT = 'LISTING_IMAGE_LIMIT',
	LISTING_IMAGE_REQUIRED = 'LISTING_IMAGE_REQUIRED',
	IMAGE_INVALID = 'IMAGE_INVALID',

	// Dùng thử và hạn mức tin (spec 0003)
	MEMBERSHIP_REQUIRED = 'MEMBERSHIP_REQUIRED',
	LISTING_QUOTA_REACHED = 'LISTING_QUOTA_REACHED',

	// Gói, đơn mua gói và thanh toán thử (spec 0004)
	PLAN_NOT_FOUND = 'PLAN_NOT_FOUND',
	PLAN_NAME_TAKEN = 'PLAN_NAME_TAKEN',
	PLAN_IN_USE = 'PLAN_IN_USE',
	PLAN_INACTIVE = 'PLAN_INACTIVE',
	ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
	ORDER_STATE_INVALID = 'ORDER_STATE_INVALID',

	// Theo dõi chủ trọ và hồ sơ công khai (spec 0005)
	LANDLORD_NOT_FOUND = 'LANDLORD_NOT_FOUND',
	CANNOT_FOLLOW_SELF = 'CANNOT_FOLLOW_SELF',

	// Giới hạn tọa độ nhà trọ (spec 0012)
	COORDINATE_OUT_OF_AREA = 'COORDINATE_OUT_OF_AREA',
	COORDINATE_FAR_FROM_WARD = 'COORDINATE_FAR_FROM_WARD',

	// Chat giữa người tìm trọ và chủ trọ (spec 0013)
	CONVERSATION_NOT_FOUND = 'CONVERSATION_NOT_FOUND',
	CANNOT_CHAT_WITH_SELF = 'CANNOT_CHAT_WITH_SELF',
	CHAT_PEER_UNAVAILABLE = 'CHAT_PEER_UNAVAILABLE',

	// Đánh giá chủ trọ (spec 0014)
	REVIEW_NOT_FOUND = 'REVIEW_NOT_FOUND',
	REVIEW_NOT_ELIGIBLE = 'REVIEW_NOT_ELIGIBLE',
	REVIEW_ALREADY_EXISTS = 'REVIEW_ALREADY_EXISTS',
	CANNOT_REVIEW_SELF = 'CANNOT_REVIEW_SELF',
	REVIEW_HIDDEN = 'REVIEW_HIDDEN',
	REVIEW_STATE_INVALID = 'REVIEW_STATE_INVALID',

	// Đánh giá từng phòng trên tin đăng (spec 0015). Dùng lại LISTING_NOT_FOUND và CANNOT_REVIEW_SELF.
	LISTING_REVIEW_NOT_FOUND = 'LISTING_REVIEW_NOT_FOUND',
	LISTING_REVIEW_NOT_ELIGIBLE = 'LISTING_REVIEW_NOT_ELIGIBLE',
	LISTING_REVIEW_ALREADY_EXISTS = 'LISTING_REVIEW_ALREADY_EXISTS',
	LISTING_REVIEW_HIDDEN = 'LISTING_REVIEW_HIDDEN',
	LISTING_REVIEW_STATE_INVALID = 'LISTING_REVIEW_STATE_INVALID',

	// Báo cáo tin có nội dung không phù hợp (spec 0019). Dùng lại LISTING_NOT_FOUND và PERMISSION_DENIED.
	LISTING_REPORT_NOT_FOUND = 'LISTING_REPORT_NOT_FOUND',
	LISTING_REPORT_ALREADY_OPEN = 'LISTING_REPORT_ALREADY_OPEN',
	LISTING_REPORT_STATE_INVALID = 'LISTING_REPORT_STATE_INVALID',
	CANNOT_REPORT_OWN_LISTING = 'CANNOT_REPORT_OWN_LISTING',

	// Thông báo trong app (spec 0021). Dùng lại INVALID_ID, VALIDATION_FAILED, PERMISSION_DENIED, ACCOUNT_LOCKED, RATE_LIMITED.
	NOTIFICATION_NOT_FOUND = 'NOTIFICATION_NOT_FOUND',
	NOTIFICATION_TYPE_NOT_APPLICABLE = 'NOTIFICATION_TYPE_NOT_APPLICABLE',
}

export interface ErrorDefinition {
	readonly status: HttpStatus;
	readonly message: string;
}

export const ERRORS: Record<ErrorCode, ErrorDefinition> = {
	[ErrorCode.VALIDATION_FAILED]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Dữ liệu gửi lên không hợp lệ.',
	},
	[ErrorCode.INVALID_ID]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Mã định danh không hợp lệ.',
	},
	[ErrorCode.PAYLOAD_TOO_LARGE]: {
		status: HttpStatus.PAYLOAD_TOO_LARGE,
		message: 'Dữ liệu gửi lên quá lớn.',
	},
	[ErrorCode.BAD_REQUEST]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Yêu cầu không hợp lệ.',
	},
	[ErrorCode.UNAUTHORIZED]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Bạn chưa đăng nhập.',
	},
	[ErrorCode.FORBIDDEN]: {
		status: HttpStatus.FORBIDDEN,
		message: 'Bạn không có quyền thực hiện thao tác này.',
	},
	[ErrorCode.NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy nội dung bạn yêu cầu.',
	},
	// Status thật lấy từ lỗi gốc; đây chỉ là giá trị dự phòng.
	[ErrorCode.HTTP_ERROR]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Không thể xử lý yêu cầu.',
	},
	[ErrorCode.DB_UNAVAILABLE]: {
		status: HttpStatus.SERVICE_UNAVAILABLE,
		message: 'Hệ thống đang tạm thời không khả dụng. Vui lòng thử lại sau.',
	},
	[ErrorCode.INTERNAL_ERROR]: {
		status: HttpStatus.INTERNAL_SERVER_ERROR,
		message: 'Đã xảy ra lỗi hệ thống.',
	},
	// Kèm header `Retry-After` (giây) do AppThrottlerGuard đặt (spec 0002 AC-10).
	[ErrorCode.RATE_LIMITED]: {
		status: HttpStatus.TOO_MANY_REQUESTS,
		message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
	},
	[ErrorCode.TOKEN_MISSING]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Thiếu mã xác thực. Vui lòng đăng nhập.',
	},
	[ErrorCode.TOKEN_INVALID]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Mã xác thực không hợp lệ.',
	},
	[ErrorCode.TOKEN_EXPIRED]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Mã xác thực đã hết hạn.',
	},
	[ErrorCode.INVALID_CREDENTIALS]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Email hoặc mật khẩu không đúng.',
	},
	[ErrorCode.REFRESH_TOKEN_MISSING]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Thiếu mã làm mới phiên đăng nhập.',
	},
	[ErrorCode.SESSION_REVOKED]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.',
	},
	[ErrorCode.SESSION_EXPIRED]: {
		status: HttpStatus.UNAUTHORIZED,
		message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
	},
	[ErrorCode.ACCOUNT_LOCKED]: {
		status: HttpStatus.FORBIDDEN,
		message: 'Tài khoản của bạn đã bị khóa.',
	},
	[ErrorCode.ORIGIN_NOT_ALLOWED]: {
		status: HttpStatus.FORBIDDEN,
		message: 'Nguồn gửi yêu cầu không được phép.',
	},
	[ErrorCode.EMAIL_TAKEN]: {
		status: HttpStatus.CONFLICT,
		message: 'Địa chỉ email này đã được sử dụng.',
	},
	[ErrorCode.PHONE_TAKEN]: {
		status: HttpStatus.CONFLICT,
		message:
			'Số điện thoại này đã được dùng cho một tài khoản đăng bài khác.',
	},
	[ErrorCode.RESET_TOKEN_INVALID]: {
		status: HttpStatus.BAD_REQUEST,
		message:
			'Liên kết đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được dùng.',
	},
	[ErrorCode.CURRENT_PASSWORD_WRONG]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Mật khẩu hiện tại không đúng.',
	},
	[ErrorCode.PERMISSION_DENIED]: {
		status: HttpStatus.FORBIDDEN,
		message: 'Bạn không có quyền thực hiện thao tác này.',
	},
	[ErrorCode.NOT_RESOURCE_OWNER]: {
		status: HttpStatus.FORBIDDEN,
		message: 'Bạn chỉ được thao tác trên dữ liệu của chính mình.',
	},
	[ErrorCode.PERMISSION_UNKNOWN]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Danh sách quyền có khóa không tồn tại.',
	},
	[ErrorCode.PERMISSION_ADMIN_ONLY]: {
		status: HttpStatus.BAD_REQUEST,
		message:
			'Không thể cấp quyền chỉ dành cho quản trị viên cho loại tài khoản này.',
	},
	[ErrorCode.SYSTEM_TYPE_PROTECTED]: {
		status: HttpStatus.CONFLICT,
		message: 'Không thể sửa quyền của quản trị viên.',
	},
	[ErrorCode.ACCOUNT_TYPE_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy loại tài khoản.',
	},
	[ErrorCode.USER_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy người dùng.',
	},
	[ErrorCode.CANNOT_LOCK_SELF]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn không thể tự khóa tài khoản của chính mình.',
	},
	[ErrorCode.ACCOUNT_ALREADY_LOCKED]: {
		status: HttpStatus.CONFLICT,
		message: 'Tài khoản này đã bị khóa từ trước.',
	},
	[ErrorCode.ACCOUNT_NOT_LOCKED]: {
		status: HttpStatus.CONFLICT,
		message: 'Tài khoản này hiện không bị khóa.',
	},
	[ErrorCode.WARD_UNKNOWN]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Phường hoặc xã này không có trong danh mục.',
	},
	[ErrorCode.AMENITY_UNKNOWN]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Có tiện ích không nằm trong danh mục.',
	},
	[ErrorCode.CATALOG_CODE_TAKEN]: {
		status: HttpStatus.CONFLICT,
		message: 'Mã này đã có trong danh mục.',
	},
	[ErrorCode.CATALOG_IN_USE]: {
		status: HttpStatus.CONFLICT,
		message: 'Mục này đang được nhà trọ sử dụng nên chưa thể xóa.',
	},
	[ErrorCode.PROPERTY_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy nhà trọ.',
	},
	[ErrorCode.PROPERTY_HAS_LISTINGS]: {
		status: HttpStatus.CONFLICT,
		message: 'Nhà trọ còn tin đăng. Hãy xóa các tin trước khi xóa nhà trọ.',
	},
	[ErrorCode.LISTING_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy tin đăng.',
	},
	[ErrorCode.LISTING_STATE_INVALID]: {
		status: HttpStatus.CONFLICT,
		message:
			'Không thể chuyển tin sang trạng thái này từ trạng thái hiện tại.',
	},
	[ErrorCode.LISTING_HIDDEN_BY_ADMIN]: {
		status: HttpStatus.FORBIDDEN,
		message:
			'Tin này đã bị quản trị viên ẩn nên bạn không thể tự hiện lại.',
	},
	[ErrorCode.LISTING_IMAGE_LIMIT]: {
		status: HttpStatus.CONFLICT,
		message: 'Mỗi tin chỉ có tối đa 5 ảnh.',
	},
	[ErrorCode.LISTING_IMAGE_REQUIRED]: {
		status: HttpStatus.CONFLICT,
		message:
			'Tin phải còn ít nhất một ảnh. Hãy tải ảnh mới lên trước rồi mới xóa ảnh này.',
	},
	[ErrorCode.IMAGE_INVALID]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Ảnh không hợp lệ. Chỉ nhận tệp JPEG, PNG hoặc WebP.',
	},
	// Cả hai đều 403 vì nguyên nhân là quyền của tài khoản, không phải trạng thái của tin (spec 0003).
	[ErrorCode.MEMBERSHIP_REQUIRED]: {
		status: HttpStatus.FORBIDDEN,
		message:
			'Kỳ dùng thử của bạn đã hết và chưa có gói đang hiệu lực. Hãy mua gói để đăng hoặc hiện tin.',
	},
	[ErrorCode.LISTING_QUOTA_REACHED]: {
		status: HttpStatus.FORBIDDEN,
		message:
			'Bạn đã dùng hết số tin được hiện theo hạn mức hiện tại. Hãy ẩn hoặc xóa bớt một tin, hoặc nâng gói, để đăng thêm.',
	},
	[ErrorCode.PLAN_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy gói.',
	},
	[ErrorCode.PLAN_NAME_TAKEN]: {
		status: HttpStatus.CONFLICT,
		message: 'Tên gói này đã có. Hãy chọn tên khác.',
	},
	[ErrorCode.PLAN_IN_USE]: {
		status: HttpStatus.CONFLICT,
		message:
			'Gói này đã có đơn đặt nên không xóa được. Hãy tắt gói thay vì xóa.',
	},
	[ErrorCode.PLAN_INACTIVE]: {
		status: HttpStatus.CONFLICT,
		message: 'Gói này đã ngừng bán. Hãy chọn gói khác.',
	},
	[ErrorCode.ORDER_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy đơn.',
	},
	[ErrorCode.ORDER_STATE_INVALID]: {
		status: HttpStatus.CONFLICT,
		message: 'Đơn không còn ở trạng thái phù hợp cho thao tác này.',
	},
	// Id không phải chủ trọ đang hoạt động: không có, là tenant hay admin, bị khóa hoặc đã xóa mềm (spec 0005).
	[ErrorCode.LANDLORD_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy chủ trọ.',
	},
	// Người gọi theo dõi chính tài khoản của mình (spec 0005 AC-8).
	[ErrorCode.CANNOT_FOLLOW_SELF]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn không thể theo dõi chính mình.',
	},
	// Tọa độ nằm ngoài cả hai khung bao quanh Thành phố Hồ Chí Minh (spec 0012 AC-1).
	[ErrorCode.COORDINATE_OUT_OF_AREA]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Tọa độ nằm ngoài khu vực Thành phố Hồ Chí Minh.',
	},
	// Tọa độ trong khung thành phố nhưng quá xa hộp của phường đã chọn (spec 0012 AC-2).
	[ErrorCode.COORDINATE_FAR_FROM_WARD]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Tọa độ quá xa phường hoặc xã đã chọn.',
	},
	// Không có cuộc trò chuyện, hoặc người gọi không phải một trong hai bên; hai trường hợp không phân biệt được (spec 0013 AC-8).
	[ErrorCode.CONVERSATION_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy cuộc trò chuyện.',
	},
	// Chủ trọ của tin (được admin cấp `conversation:create`) mở cuộc trò chuyện với tin của chính mình (spec 0013 AC-2).
	[ErrorCode.CANNOT_CHAT_WITH_SELF]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn không thể nhắn tin cho chính mình.',
	},
	// Tài khoản bên kia bị khóa hoặc đã xóa mềm: gửi bị từ chối, đọc vẫn chạy (spec 0013 AC-5).
	[ErrorCode.CHAT_PEER_UNAVAILABLE]: {
		status: HttpStatus.CONFLICT,
		message: 'Người kia hiện không nhận được tin nhắn.',
	},
	// Chưa có đánh giá của người gọi về chủ trọ này (sửa hoặc xóa), hoặc admin ẩn hay gỡ ẩn một id không có (spec 0014).
	[ErrorCode.REVIEW_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy đánh giá.',
	},
	// Người gọi chưa nhắn với chủ trọ này, hoặc nhắn rồi mà chủ trọ chưa trả lời (spec 0014 AC-4).
	[ErrorCode.REVIEW_NOT_ELIGIBLE]: {
		status: HttpStatus.FORBIDDEN,
		message: 'Bạn chỉ đánh giá được chủ trọ đã trả lời tin nhắn của bạn.',
	},
	// Mỗi cặp (người viết, chủ trọ) chỉ có một đánh giá (spec 0014 AC-5).
	[ErrorCode.REVIEW_ALREADY_EXISTS]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn đã đánh giá chủ trọ này rồi.',
	},
	// Chủ trọ được admin cấp `review:create` đánh giá chính mình (spec 0014 AC-5).
	[ErrorCode.CANNOT_REVIEW_SELF]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn không thể đánh giá chính mình.',
	},
	// Đánh giá đang bị admin ẩn nên người viết chỉ xóa được, không sửa được (spec 0014 AC-6).
	[ErrorCode.REVIEW_HIDDEN]: {
		status: HttpStatus.CONFLICT,
		message: 'Đánh giá đang bị ẩn nên không sửa được.',
	},
	// Admin ẩn đánh giá đã ẩn, hoặc gỡ ẩn đánh giá đang hiện (spec 0014 AC-12).
	[ErrorCode.REVIEW_STATE_INVALID]: {
		status: HttpStatus.CONFLICT,
		message: 'Đánh giá không ở trạng thái phù hợp cho thao tác này.',
	},
	// Chưa có đánh giá phòng của người gọi (sửa hoặc xóa), hoặc admin ẩn hay gỡ ẩn một id không có (spec 0015).
	[ErrorCode.LISTING_REVIEW_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy đánh giá phòng.',
	},
	// Người gọi chưa nhắn về chính tin này, hoặc nhắn rồi mà chủ trọ chưa trả lời (spec 0015 AC-4).
	[ErrorCode.LISTING_REVIEW_NOT_ELIGIBLE]: {
		status: HttpStatus.FORBIDDEN,
		message:
			'Bạn chỉ đánh giá được phòng mà chủ trọ đã trả lời tin nhắn của bạn về chính tin này.',
	},
	// Mỗi cặp (người viết, tin) chỉ có một đánh giá phòng (spec 0015 AC-5).
	[ErrorCode.LISTING_REVIEW_ALREADY_EXISTS]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn đã đánh giá phòng này rồi.',
	},
	// Đánh giá phòng đang bị admin ẩn nên người viết chỉ xóa được, không sửa được (spec 0015 AC-6).
	[ErrorCode.LISTING_REVIEW_HIDDEN]: {
		status: HttpStatus.CONFLICT,
		message: 'Đánh giá phòng đang bị ẩn nên không sửa được.',
	},
	// Admin ẩn đánh giá phòng đã ẩn, hoặc gỡ ẩn đánh giá phòng đang hiện (spec 0015 AC-12).
	[ErrorCode.LISTING_REVIEW_STATE_INVALID]: {
		status: HttpStatus.CONFLICT,
		message: 'Đánh giá phòng không ở trạng thái phù hợp cho thao tác này.',
	},
	// Admin mở, đóng một báo cáo tin có id không có (spec 0019 AC-6, AC-8).
	[ErrorCode.LISTING_REPORT_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy báo cáo.',
	},
	// Người báo đã có một báo cáo còn `open` cho tin này (spec 0019 AC-3).
	[ErrorCode.LISTING_REPORT_ALREADY_OPEN]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn đã báo cáo tin này và báo cáo đang chờ xử lý.',
	},
	// Admin đóng một báo cáo đã được đóng (spec 0019 AC-8).
	[ErrorCode.LISTING_REPORT_STATE_INVALID]: {
		status: HttpStatus.CONFLICT,
		message: 'Báo cáo này đã được xử lý.',
	},
	// Chủ trọ báo cáo tin của chính mình (spec 0019 AC-2).
	[ErrorCode.CANNOT_REPORT_OWN_LISTING]: {
		status: HttpStatus.CONFLICT,
		message: 'Bạn không thể báo cáo tin của chính mình.',
	},
	// Thông báo không có, hoặc của người khác: hai trường hợp cùng 404 để không lộ sự tồn tại (spec 0021 AC-10).
	[ErrorCode.NOTIFICATION_NOT_FOUND]: {
		status: HttpStatus.NOT_FOUND,
		message: 'Không tìm thấy thông báo.',
	},
	// Loại hợp lệ nhưng không áp dụng cho loại tài khoản của người gọi, ví dụ chủ trọ gửi `order_paid` (spec 0021 AC-12).
	[ErrorCode.NOTIFICATION_TYPE_NOT_APPLICABLE]: {
		status: HttpStatus.BAD_REQUEST,
		message: 'Loại thông báo này không áp dụng cho tài khoản của bạn.',
	},
};

export interface FieldError {
	readonly field: string;
	readonly code: string;
	readonly message: string;
}
