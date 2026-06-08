import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export type ScholarshipStatus = "draft" | "published" | "closed";
export type DegreeLevel = "diploma" | "bachelor" | "master" | "phd" | "other";
export type Gender = "male" | "female" | "any";

export interface ScholarshipStep {
	id: string;
	scholarshipId: string;
	stepOrder: number;
	title: string;
	description: string | null;
	requiresDocument: boolean;
}

export interface Scholarship {
	id: string;
	agencyId: string;
	title: string;
	description: string | null;
	type: "internal" | "external";
	status: ScholarshipStatus;
	coverImageUrl: string | null;
	amount: string | null;
	currency: string | null;
	deadline: string | null;
	country: string | null;
	fieldOfStudy: string | null;
	degreeLevel: DegreeLevel | null;
	gender: Gender;
	minGpa: string | null;
	maxGpa: string | null;
	minAge: number | null;
	maxAge: number | null;
	nationality: string | null;
	financialNeed: boolean;
	maxApplicants: number | null;
	deletedAt: string | null;
	createdAt: string;
	updatedAt: string;
	steps?: ScholarshipStep[];
}

export interface ScholarshipStats {
	total: number;
	draft: number;
	published: number;
	closed: number;
	totalApplications: number;
}

// Agency application types — shaped from GET /api/agency/applications

export type AgencyApplicationStatus =
	| "pending"
	| "in_review"
	| "accepted"
	| "rejected";
export type ReviewStepAction =
	| "start_review"
	| "approve"
	| "request_document"
	| "reject";

export interface AgencyApplicationDocument {
	id: string;
	stepId: string;
	documentLabel: string;
	cloudinaryUrl: string;
	submittedAt: string;
}

export interface AgencyApplicationStep {
	stepId: string;
	stepOrder: number;
	title: string;
	requiresDocument: boolean;
	status:
		| "pending"
		| "in_review"
		| "awaiting_document"
		| "approved"
		| "rejected";
	reviewerNote: string | null;
	reviewedAt: string | null;
	documents: AgencyApplicationDocument[];
}

export interface AgencyApplication {
	id: string;
	status: AgencyApplicationStatus;
	currentStepOrder: number;
	createdAt: string;
	scholarship: { id: string; title: string };
	student: { id: string; name: string; email: string };
}

export interface AgencyApplicationDetail extends AgencyApplication {
	updatedAt: string;
	rejectionReason: string | null;
	rejectedAtStep: number | null;
	steps: AgencyApplicationStep[];
}

// Filters

export interface AgencyScholarshipFilters {
	page?: number;
	limit?: number;
	status?: ScholarshipStatus;
	search?: string;
}

export interface StudentScholarshipFilters {
	page?: number;
	limit?: number;
	degreeLevel?: string;
	fieldOfStudy?: string;
	nationality?: string;
	search?: string;
	sortBy?: "deadline" | "amount" | "createdAt";
	sortOrder?: "asc" | "desc";
}

export interface AgencyApplicationFilters {
	page?: number;
	limit?: number;
	status?: AgencyApplicationStatus;
	scholarshipId?: string;
}

// Inputs

export interface StepInput {
	stepOrder: number;
	title: string;
	description?: string;
	requiresDocument?: boolean;
}

export interface CreateScholarshipInput {
	title: string;
	description?: string;
	coverImageUrl?: string | null;
	amount?: number | null;
	currency?: string | null;
	deadline?: string | null;
	minGpa?: number | null;
	maxGpa?: number | null;
	minAge?: number | null;
	maxAge?: number | null;
	degreeLevel?: DegreeLevel | null;
	fieldOfStudy?: string | null;
	nationality?: string | null;
	gender?: Gender;
	financialNeed?: boolean;
	maxApplicants?: number | null;
	steps?: StepInput[];
}

export type UpdateScholarshipInput = Partial<CreateScholarshipInput>;

export interface ReviewStepInput {
	action: ReviewStepAction;
	reviewerNote?: string;
}

export interface PaginationMeta {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const scholarshipKeys = {
	all: ["scholarships"] as const,
	agency: {
		all: ["scholarships", "agency"] as const,
		stats: () => [...scholarshipKeys.agency.all, "stats"] as const,
		list: (filters?: AgencyScholarshipFilters) =>
			[...scholarshipKeys.agency.all, "list", filters] as const,
		detail: (id: string) =>
			[...scholarshipKeys.agency.all, "detail", id] as const,
		applications: (scholarshipId: string, filters?: AgencyApplicationFilters) =>
			[
				...scholarshipKeys.agency.all,
				"applications",
				scholarshipId,
				filters,
			] as const,
		application: (scholarshipId: string, appId: string) =>
			[
				...scholarshipKeys.agency.all,
				"application",
				scholarshipId,
				appId,
			] as const,
	},
	student: {
		all: ["scholarships", "student"] as const,
		list: (filters?: StudentScholarshipFilters) =>
			[...scholarshipKeys.student.all, "list", filters] as const,
		detail: (id: string) =>
			[...scholarshipKeys.student.all, "detail", id] as const,
	},
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const scholarshipApi = {
	// ── Agency CRUD ──────────────────────────────────────────────────────────

	agencyCreate: (data: CreateScholarshipInput): Promise<Scholarship> =>
		axios
			.post(`${base}/api/scholarships`, data, { withCredentials: true })
			.then((r) => r.data),

	agencyList: (
		filters?: AgencyScholarshipFilters,
	): Promise<{ data: Scholarship[]; meta: PaginationMeta }> =>
		axios
			.get(`${base}/api/scholarships/agency`, {
				params: filters,
				withCredentials: true,
			})
			.then((r) => r.data),

	agencyGet: (
		id: string,
	): Promise<Scholarship & { steps: ScholarshipStep[] }> =>
		axios
			.get(`${base}/api/scholarships/agency/${id}`, { withCredentials: true })
			.then((r) => r.data),

	agencyUpdate: (
		id: string,
		data: UpdateScholarshipInput,
	): Promise<Scholarship> =>
		axios
			.put(`${base}/api/scholarships/${id}`, data, { withCredentials: true })
			.then((r) => r.data),

	agencyPublish: (id: string): Promise<Scholarship> =>
		axios
			.post(
				`${base}/api/scholarships/${id}/publish`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data),

	agencyClose: (id: string): Promise<Scholarship> =>
		axios
			.post(
				`${base}/api/scholarships/${id}/close`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data),

	agencyDelete: (id: string): Promise<void> =>
		axios
			.delete(`${base}/api/scholarships/${id}`, { withCredentials: true })
			.then((r) => r.data),

	// ── Agency application review ─────────────────────────────────────────────

	listApplications: (
		filters?: AgencyApplicationFilters,
	): Promise<{ data: AgencyApplication[]; meta: PaginationMeta }> =>
		axios
			.get(`${base}/api/agency/applications`, {
				params: filters,
				withCredentials: true,
			})
			.then((r) => r.data),

	getApplication: (appId: string): Promise<AgencyApplicationDetail> =>
		axios
			.get(`${base}/api/agency/applications/${appId}`, {
				withCredentials: true,
			})
			.then((r) => r.data),

	reviewStep: (
		appId: string,
		stepId: string,
		data: ReviewStepInput,
	): Promise<{
		stepId: string;
		stepStatus: string;
		applicationStatus: string;
		currentStepOrder: number;
	}> =>
		axios
			.patch(
				`${base}/api/agency/applications/${appId}/steps/${stepId}/review`,
				data,
				{ withCredentials: true },
			)
			.then((r) => r.data),

	rejectApplication: (
		appId: string,
		reason: string,
	): Promise<{
		id: string;
		status: string;
		rejectionReason: string;
		rejectedAtStep: number;
	}> =>
		axios
			.patch(
				`${base}/api/agency/applications/${appId}/reject`,
				{ reason },
				{ withCredentials: true },
			)
			.then((r) => r.data),

	agencyStats: (): Promise<ScholarshipStats> =>
		Promise.all([
			axios
				.get<{ meta: PaginationMeta }>(`${base}/api/scholarships/agency`, {
					params: { limit: 1 },
					withCredentials: true,
				})
				.then((r) => r.data),
			axios
				.get<{ meta: PaginationMeta }>(`${base}/api/scholarships/agency`, {
					params: { limit: 1, status: "draft" },
					withCredentials: true,
				})
				.then((r) => r.data),
			axios
				.get<{ meta: PaginationMeta }>(`${base}/api/scholarships/agency`, {
					params: { limit: 1, status: "published" },
					withCredentials: true,
				})
				.then((r) => r.data),
			axios
				.get<{ meta: PaginationMeta }>(`${base}/api/scholarships/agency`, {
					params: { limit: 1, status: "closed" },
					withCredentials: true,
				})
				.then((r) => r.data),
			axios
				.get<{ meta: PaginationMeta }>(`${base}/api/agency/applications`, {
					params: { limit: 1 },
					withCredentials: true,
				})
				.then((r) => r.data),
		]).then(([all, draft, published, closed, apps]) => ({
			total: all.meta.total,
			draft: draft.meta.total,
			published: published.meta.total,
			closed: closed.meta.total,
			totalApplications: apps.meta.total,
		})),

	// ── Student browse ────────────────────────────────────────────────────────

	studentList: (
		filters?: StudentScholarshipFilters,
	): Promise<{ data: Scholarship[]; meta: PaginationMeta }> =>
		axios
			.get(`${base}/api/scholarships`, {
				params: filters,
				withCredentials: true,
			})
			.then((r) => r.data),

	studentGet: (id: string): Promise<Scholarship> =>
		axios
			.get(`${base}/api/scholarships/${id}`, { withCredentials: true })
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const scholarshipQueries = {
	agencyStats: () =>
		queryOptions({
			queryKey: scholarshipKeys.agency.stats(),
			queryFn: () => scholarshipApi.agencyStats(),
			staleTime: 60_000,
		}),

	agencyList: (filters?: AgencyScholarshipFilters) =>
		queryOptions({
			queryKey: scholarshipKeys.agency.list(filters),
			queryFn: () => scholarshipApi.agencyList(filters),
		}),

	agencyDetail: (id: string) =>
		queryOptions({
			queryKey: scholarshipKeys.agency.detail(id),
			queryFn: () => scholarshipApi.agencyGet(id),
		}),

	agencyApplications: (
		scholarshipId: string,
		filters?: AgencyApplicationFilters,
	) =>
		queryOptions({
			queryKey: scholarshipKeys.agency.applications(scholarshipId, filters),
			queryFn: () =>
				scholarshipApi.listApplications({ ...filters, scholarshipId }),
		}),

	agencyApplicationDetail: (scholarshipId: string, appId: string) =>
		queryOptions({
			queryKey: scholarshipKeys.agency.application(scholarshipId, appId),
			queryFn: () => scholarshipApi.getApplication(appId),
		}),

	studentList: (filters?: StudentScholarshipFilters) =>
		queryOptions({
			queryKey: scholarshipKeys.student.list(filters),
			queryFn: () => scholarshipApi.studentList(filters),
		}),

	studentDetail: (id: string) =>
		queryOptions({
			queryKey: scholarshipKeys.student.detail(id),
			queryFn: () => scholarshipApi.studentGet(id),
		}),
};
