import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

const EMPTY_PAGE = (limit = 20): PaginatedNotifications => ({
	data: [],
	meta: { total: 0, page: 1, limit, totalPages: 0, unreadCount: 0 },
});

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationType =
	| "application_accepted"
	| "application_rejected"
	| "document_requested"
	| "document_submitted"
	| "agency_approved"
	| "agency_rejected"
	| (string & Record<never, never>); // open for future types

export interface Notification {
	id: string;
	userId: string;
	type: NotificationType;
	title: string;
	body: string;
	isRead: boolean;
	metadata: Record<string, unknown> | null;
	createdAt: string;
}

export interface NotificationFilters {
	page?: number;
	limit?: number;
	isRead?: boolean;
}

export interface PaginatedNotifications {
	data: Notification[];
	meta: {
		total: number;
		page: number;
		limit: number;
		totalPages: number;
		unreadCount: number;
	};
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const notificationKeys = {
	all: ["notifications"] as const,
	list: (filters?: NotificationFilters) =>
		[...notificationKeys.all, "list", filters] as const,
	unreadCount: () => [...notificationKeys.all, "unreadCount"] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const notificationApi = {
	getAll: (filters?: NotificationFilters): Promise<PaginatedNotifications> =>
		axios
			.get(`${base}/api/notifications`, {
				params: filters,
				withCredentials: true,
			})
			.then((r) => r.data)
			.catch((err: unknown) => {
				if (axios.isAxiosError(err) && err.response?.status === 404) {
					return EMPTY_PAGE(filters?.limit);
				}
				throw err;
			}),

	markRead: (id: string): Promise<void> =>
		axios
			.patch(
				`${base}/api/notifications/${id}/read`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data),

	markAllRead: (): Promise<void> =>
		axios
			.patch(
				`${base}/api/notifications/read-all`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data),

	delete: (id: string): Promise<void> =>
		axios
			.delete(`${base}/api/notifications/${id}`, { withCredentials: true })
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const notificationQueries = {
	// Used by the bell panel — fetches recent 20 notifications on mount
	recent: () =>
		queryOptions({
			queryKey: notificationKeys.list({ limit: 20 }),
			queryFn: () => notificationApi.getAll({ limit: 20 }),
			retry: false,
			staleTime: 60_000,
		}),

	list: (filters?: NotificationFilters) =>
		queryOptions({
			queryKey: notificationKeys.list(filters),
			queryFn: () => notificationApi.getAll(filters),
		}),
};
