interface ModuleDefinition {
	readonly actions: readonly string[];
	/** Quyền read, update, delete chỉ áp cho tài nguyên của chính người gọi (spec 0003 AC-5). */
	readonly ownerScoped: boolean;
	/** Hành động chỉ admin được giữ; liệt kê đủ mọi hành động nghĩa là cả module chỉ dành cho admin. */
	readonly adminActions: readonly string[];
}

/**
 * Danh mục quyền của MVP (spec 0003, cập nhật 2026-10-11). Nằm trong code vì mỗi quyền phải có đoạn
 * code kiểm tra nó. Mỗi tính năng sau thêm khóa của mình ở đây, kèm migration thêm khóa mặc định cho
 * landlord và tenant. Các module đã hoãn khỏi MVP (liên hệ, xác thực, đẩy tin, kiểm tra
 * tại chỗ, quảng cáo, thu chi, dashboard) không có ở đây; thêm lại cùng tính năng của chúng.
 */
export const PERMISSION_CATALOG = {
	profile: {
		actions: ['read', 'update'],
		ownerScoped: true,
		adminActions: [],
	},
	user: {
		actions: ['read', 'lock', 'revoke'],
		ownerScoped: false,
		adminActions: ['read', 'lock', 'revoke'],
	},
	account_type: {
		actions: ['read', 'update'],
		ownerScoped: false,
		adminActions: ['read', 'update'],
	},
	catalog: {
		actions: ['read', 'create', 'update', 'delete'],
		ownerScoped: false,
		adminActions: ['read', 'create', 'update', 'delete'],
	},
	setting: {
		actions: ['read', 'update'],
		ownerScoped: false,
		adminActions: ['read', 'update'],
	},
	property: {
		actions: ['read', 'create', 'update', 'delete'],
		ownerScoped: true,
		adminActions: [],
	},
	listing: {
		actions: ['read', 'create', 'update', 'delete', 'moderate'],
		ownerScoped: true,
		adminActions: ['moderate'],
	},
	favorite: {
		actions: ['read', 'create', 'delete'],
		ownerScoped: true,
		adminActions: [],
	},
	follow: {
		actions: ['create', 'delete'],
		ownerScoped: true,
		adminActions: [],
	},
	plan: {
		actions: ['read', 'create', 'update', 'delete'],
		ownerScoped: false,
		adminActions: ['read', 'create', 'update', 'delete'],
	},
	order: {
		actions: ['create', 'read', 'cancel', 'report'],
		ownerScoped: true,
		adminActions: ['report'],
	},
	subscription: {
		actions: ['read'],
		ownerScoped: true,
		adminActions: [],
	},
	// Chat giữa người tìm trọ và chủ trọ (spec 0013). Admin giữ `manage` như mọi module nhưng Service chặn cả bảy route.
	conversation: {
		actions: ['read', 'create', 'update'],
		ownerScoped: true,
		adminActions: [],
	},
	message: {
		actions: ['create'],
		ownerScoped: true,
		adminActions: [],
	},
	// Đánh giá chủ trọ (spec 0014). `review:read` chỉ canh route "đánh giá của tôi" (đọc công khai không cần quyền);
	// `review:moderate` chỉ admin giữ. Admin giữ `manage` nên qua được guard bốn quyền đầu, Service chặn bốn route của người viết.
	review: {
		actions: ['read', 'create', 'update', 'delete', 'moderate'],
		ownerScoped: true,
		adminActions: ['moderate'],
	},
	// Thống kê. `read` là của chủ trọ (spec 0017): Admin giữ `manage` mọi module nên qua được guard, Service từ chối mọi
	// tài khoản không phải `landlord` (AC-15). `report` chỉ admin giữ (spec 0018, cùng mẫu `order:report`): chủ trọ chỉ có
	// khóa lẻ `statistic:read` nên token mới của họ không còn gộp thành `statistic:manage`; token cũ vẫn mang
	// `statistic:manage`, mà `manage` giờ bung ra cả `report`, nên route `GET /statistics/overview` bắt buộc `@FreshAuth()`.
	statistic: {
		actions: ['read', 'report'],
		ownerScoped: true,
		adminActions: ['report'],
	},
	// Báo cáo tin có nội dung không phù hợp (spec 0019). `create` canh `POST /listings/:id/reports`, `read` canh
	// `GET /me/reports`; cả hai mặc định cho `tenant` và `landlord` bằng migration. `moderate` chỉ admin giữ và canh bốn
	// route admin. Không loại nào giữ cả ba hành động nên token của họ không gộp thành `report:manage`. Admin giữ `manage`
	// nên qua guard `create` và `read`: Service chặn admin ở hai route của người báo. Không có hành động nào thêm vào
	// module đã có, nên không gặp bẫy "manage bung ra hành động mới" của `order:report` và `statistic:report`.
	report: {
		actions: ['read', 'create', 'moderate'],
		ownerScoped: true,
		adminActions: ['moderate'],
	},
	// Thông báo trong app (spec 0021). `read` canh ba route `GET`, `update` canh ba route ghi (đánh dấu đã đọc, đọc hết,
	// đổi công tắc). Mỗi người chỉ chạm thông báo của chính mình, kể cả admin. Mặc định cấp cho `landlord` bằng migration,
	// `tenant` không được cấp nên người tìm trọ nhận 403 ở cả sáu route. Module không có hành động chỉ admin, và không có
	// hành động nào thêm vào module đã có, nên không gặp bẫy "manage bung ra hành động mới".
	notification: {
		actions: ['read', 'update'],
		ownerScoped: true,
		adminActions: [],
	},
} as const satisfies Record<string, ModuleDefinition>;

export type PermissionModule = keyof typeof PERMISSION_CATALOG;
type ActionOf<M extends PermissionModule> =
	(typeof PERMISSION_CATALOG)[M]['actions'][number];

/** `module:action`, hoặc `module:manage` là toàn quyền module đó. */
export type PermissionKey = {
	[M in PermissionModule]: `${M}:${ActionOf<M>}` | `${M}:manage`;
}[PermissionModule];

export const MANAGE = 'manage';

const DEFINITIONS: ReadonlyMap<string, ModuleDefinition> = new Map(
	Object.entries(PERMISSION_CATALOG),
);

function splitKey(key: string): { module: string; action: string } | null {
	const separator = key.indexOf(':');
	if (separator <= 0 || separator === key.length - 1) return null;
	return {
		module: key.slice(0, separator),
		action: key.slice(separator + 1),
	};
}

export function isPermissionKey(value: string): value is PermissionKey {
	const parts = splitKey(value);
	if (parts === null) return false;
	const definition = DEFINITIONS.get(parts.module);
	return (
		definition !== undefined &&
		(parts.action === MANAGE || definition.actions.includes(parts.action))
	);
}

/** Mở `module:manage` thành từng hành động; khóa lẻ giữ nguyên. Kết quả không trùng. */
export function expandPermissions(
	keys: readonly PermissionKey[],
): PermissionKey[] {
	const result = new Set<PermissionKey>();
	for (const key of keys) {
		const parts = splitKey(key);
		const definition =
			parts === null ? undefined : DEFINITIONS.get(parts.module);
		if (parts === null || definition === undefined) continue;
		if (parts.action !== MANAGE) {
			result.add(key);
			continue;
		}
		for (const action of definition.actions) {
			const candidate = `${parts.module}:${action}`;
			if (isPermissionKey(candidate)) result.add(candidate);
		}
	}
	return [...result];
}

/** Ngược lại với mở rộng: module nào có đủ mọi hành động thì chỉ ghi `module:manage`, để token ngắn. */
export function compressPermissions(
	keys: readonly PermissionKey[],
): PermissionKey[] {
	const held = new Set<string>(expandPermissions(keys));
	const result: PermissionKey[] = [];
	for (const [module, definition] of DEFINITIONS) {
		const mine = definition.actions.filter((action) =>
			held.has(`${module}:${action}`),
		);
		if (mine.length === 0) continue;
		if (mine.length === definition.actions.length) {
			const manage = `${module}:${MANAGE}`;
			if (isPermissionKey(manage)) result.push(manage);
			continue;
		}
		for (const action of mine) {
			const single = `${module}:${action}`;
			if (isPermissionKey(single)) result.push(single);
		}
	}
	return result;
}

/** Quyền của admin: `manage` mọi module, mở rộng thành từng hành động. Tính trong code, không lưu DB. */
export const ADMIN_PERMISSIONS: readonly PermissionKey[] = expandPermissions(
	[...DEFINITIONS.keys()].flatMap((module) => {
		const manage = `${module}:${MANAGE}`;
		return isPermissionKey(manage) ? [manage] : [];
	}),
);

/** Người giữ `held` có đủ mọi quyền `required` không (hiểu cả `module:manage` ở hai phía). */
export function hasPermissions(
	held: readonly PermissionKey[],
	required: readonly PermissionKey[],
): boolean {
	const heldSet = new Set<string>(expandPermissions(held));
	return expandPermissions(required).every((key) => heldSet.has(key));
}

/**
 * Khóa này chỉ admin được giữ không? `module:manage` luôn tính là có, nếu module có hành động
 * chỉ admin, vì `manage` bao hàm cả hành động đó (spec 0003 AC-6).
 */
export function isAdminOnly(key: PermissionKey): boolean {
	const parts = splitKey(key);
	const definition =
		parts === null ? undefined : DEFINITIONS.get(parts.module);
	if (parts === null || definition === undefined) return false;
	if (parts.action === MANAGE) return definition.adminActions.length > 0;
	return definition.adminActions.includes(parts.action);
}

export function isManageKey(key: PermissionKey): boolean {
	return splitKey(key)?.action === MANAGE;
}

export interface CatalogEntry {
	readonly module: string;
	readonly actions: readonly string[];
	readonly ownerScoped: boolean;
	readonly adminActions: readonly string[];
}

/** Danh mục cho màn hình chọn quyền của admin (`GET /permissions`). */
export function describeCatalog(): CatalogEntry[] {
	return [...DEFINITIONS].map(([module, definition]) => ({
		module,
		actions: definition.actions,
		ownerScoped: definition.ownerScoped,
		adminActions: definition.adminActions,
	}));
}
