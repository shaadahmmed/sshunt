import { queryOptions } from '@tanstack/react-query';
import axios from 'axios';
import { env } from '#/env';

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminStats {
	users: { total: number };
	agencies: {
		pending: number;
		approved: number;
		rejected: number;
		suspended: number;
	};
	scholarships: {
		total: number;
		draft: number;
		published: number;
		closed: number;
	};
	applications: { total: number };
}

export type AdminAgencyStatus =
	| 'pending'
	| 'approved'
	| 'rejected'
	| 'suspended';

export interface AdminAgency {
	id: string;
	orgId: string;
	orgName: string;
	description: string | null;
	agencyType: string | null;
	status: AdminAgencyStatus;
	createdAt: string;
	ownerId: string;
	ownerName: string;
	ownerEmail: string;
}

export interface AdminAgencyDetail {
	id: string;
	orgId: string;
	orgName: string;
	orgSlug: string;
	description: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
	phone: string | null;
	address: string | null;
	registrationNumber: string | null;
	contactPersonName: string | null;
	contactPersonPosition: string | null;
	agencyType: string | null;
	foundedYear: number | null;
	bio: string | null;
	licenseNumber: string | null;
	status: AdminAgencyStatus;
	rejectionReason: string | null;
	approvedAt: string | null;
	createdAt: string;
	ownerId: string;
	ownerName: string;
	ownerEmail: string;
}

export interface AdminUser {
	id: string;
	name: string;
	email: string;
	username: string | null;
	role: string;
	banned: boolean | null;
	banReason: string | null;
	banExpires: string | null;
	onboardingCompleted: boolean | null;
	createdAt: string;
}

export interface AdminScholarship {
	id: string;
	title: string;
	type: string | null;
	status: string;
	agencyId: string;
	deadline: string | null;
	createdAt: string;
	deletedAt: string | null;
}

export interface AdminAuditLog {
	id: string;
	adminId: string;
	adminName: string;
	adminEmail: string;
	action: string;
	targetType: string;
	targetId: string;
	metadata: unknown;
	createdAt: string;
}

export interface AdminListMeta {
	total: number;
	page: number;
	limit: number;
}

export interface AdminListResponse<T> {
	data: T[];
	meta: AdminListMeta;
	message: string;
}

export interface AgencyListParams {
	page?: number;
	limit?: number;
	status?: AdminAgencyStatus;
}

export interface UserListParams {
	page?: number;
	limit?: number;
	search?: string;
}

export interface ListParams {
	page?: number;
	limit?: number;
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const adminKeys = {
	all: ['admin'] as const,
	stats: () => [...adminKeys.all, 'stats'] as const,
	agencies: (params?: AgencyListParams) =>
		[...adminKeys.all, 'agencies', params] as const,
	agency: (id: string) => [...adminKeys.all, 'agency', id] as const,
	users: (params?: UserListParams) =>
		[...adminKeys.all, 'users', params] as const,
	user: (id: string) => [...adminKeys.all, 'user', id] as const,
	scholarships: (params?: ListParams) =>
		[...adminKeys.all, 'scholarships', params] as const,
	auditLogs: (params?: ListParams) =>
		[...adminKeys.all, 'audit-logs', params] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const adminApi = {
	getStats: (): Promise<AdminStats> =>
		axios
			.get(`${base}/api/admin/stats`, { withCredentials: true })
			.then((r) => r.data.data),

	listAgencies: (
		params?: AgencyListParams,
	): Promise<AdminListResponse<AdminAgency>> =>
		axios
			.get(`${base}/api/admin/agencies`, { params, withCredentials: true })
			.then((r) => r.data),

	getAgency: (id: string): Promise<AdminAgencyDetail> =>
		axios
			.get(`${base}/api/admin/agencies/${id}`, { withCredentials: true })
			.then((r) => r.data.data),

	approveAgency: (id: string): Promise<AdminAgencyDetail> =>
		axios
			.post(
				`${base}/api/admin/agencies/${id}/approve`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data.data),

	rejectAgency: (id: string, reason: string): Promise<AdminAgencyDetail> =>
		axios
			.post(
				`${base}/api/admin/agencies/${id}/reject`,
				{ reason },
				{ withCredentials: true },
			)
			.then((r) => r.data.data),

	suspendAgency: (id: string): Promise<AdminAgencyDetail> =>
		axios
			.post(
				`${base}/api/admin/agencies/${id}/suspend`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data.data),

	listUsers: (params?: UserListParams): Promise<AdminListResponse<AdminUser>> =>
		axios
			.get(`${base}/api/admin/users`, { params, withCredentials: true })
			.then((r) => r.data),

	getUser: (id: string): Promise<AdminUser> =>
		axios
			.get(`${base}/api/admin/users/${id}`, { withCredentials: true })
			.then((r) => r.data.data),

	banUser: (
		id: string,
		reason: string,
		expiresAt?: string | null,
	): Promise<AdminUser> =>
		axios
			.post(
				`${base}/api/admin/users/${id}/ban`,
				{ reason, expiresAt: expiresAt ?? null },
				{ withCredentials: true },
			)
			.then((r) => r.data.data),

	unbanUser: (id: string): Promise<AdminUser> =>
		axios
			.post(
				`${base}/api/admin/users/${id}/unban`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data.data),

	listScholarships: (
		params?: ListParams,
	): Promise<AdminListResponse<AdminScholarship>> =>
		axios
			.get(`${base}/api/admin/scholarships`, { params, withCredentials: true })
			.then((r) => r.data),

	forceDeleteScholarship: (id: string): Promise<void> =>
		axios
			.delete(`${base}/api/admin/scholarships/${id}`, { withCredentials: true })
			.then((r) => r.data),

	listAuditLogs: (
		params?: ListParams,
	): Promise<AdminListResponse<AdminAuditLog>> =>
		axios
			.get(`${base}/api/admin/audit-logs`, { params, withCredentials: true })
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const adminQueries = {
	stats: () =>
		queryOptions({
			queryKey: adminKeys.stats(),
			queryFn: () => adminApi.getStats(),
			staleTime: 30_000,
		}),

	agencies: (params?: AgencyListParams) =>
		queryOptions({
			queryKey: adminKeys.agencies(params),
			queryFn: () => adminApi.listAgencies(params),
		}),

	agency: (id: string) =>
		queryOptions({
			queryKey: adminKeys.agency(id),
			queryFn: () => adminApi.getAgency(id),
		}),

	users: (params?: UserListParams) =>
		queryOptions({
			queryKey: adminKeys.users(params),
			queryFn: () => adminApi.listUsers(params),
		}),

	user: (id: string) =>
		queryOptions({
			queryKey: adminKeys.user(id),
			queryFn: () => adminApi.getUser(id),
		}),

	scholarships: (params?: ListParams) =>
		queryOptions({
			queryKey: adminKeys.scholarships(params),
			queryFn: () => adminApi.listScholarships(params),
		}),

	auditLogs: (params?: ListParams) =>
		queryOptions({
			queryKey: adminKeys.auditLogs(params),
			queryFn: () => adminApi.listAuditLogs(params),
		}),
};
