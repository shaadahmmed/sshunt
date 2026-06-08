import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";
import type { DegreeLevel } from "#/queries/user";

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AlumniListItem {
	id: string;
	name: string;
	avatarUrl: string | null;
	bio: string | null;
	degreeLevel: DegreeLevel | null;
	fieldOfStudy: string | null;
	nationality: string | null;
	acceptedScholarship: string | null;
	isOnline: boolean;
}

export interface AlumniProfile extends AlumniListItem {
	isAlumni: boolean;
}

export interface AlumniFilters {
	page?: number;
	limit?: number;
	fieldOfStudy?: string;
	degreeLevel?: DegreeLevel;
	onlineOnly?: boolean;
}

export interface PaginatedAlumni {
	data: AlumniListItem[];
	meta: { total: number; page: number; limit: number; totalPages: number };
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const alumniKeys = {
	all: ["alumni"] as const,
	list: (filters?: AlumniFilters) =>
		[...alumniKeys.all, "list", filters] as const,
	detail: (id: string) => [...alumniKeys.all, "detail", id] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const alumniApi = {
	getAll: (filters?: AlumniFilters): Promise<PaginatedAlumni> =>
		axios
			.get(`${base}/api/alumni`, { params: filters, withCredentials: true })
			.then((r) => r.data),

	getById: (id: string): Promise<AlumniProfile> =>
		axios
			.get(`${base}/api/alumni/${id}`, { withCredentials: true })
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const alumniQueries = {
	list: (filters?: AlumniFilters) =>
		queryOptions({
			queryKey: alumniKeys.list(filters),
			queryFn: () => alumniApi.getAll(filters),
			refetchInterval: 30_000,
		}),
	detail: (id: string) =>
		queryOptions({
			queryKey: alumniKeys.detail(id),
			queryFn: () => alumniApi.getById(id),
		}),
};
