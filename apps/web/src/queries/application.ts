import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export type ApplicationStatus =
	| "pending"
	| "in_review"
	| "accepted"
	| "rejected";
export type StepStatus =
	| "pending"
	| "in_review"
	| "awaiting_document"
	| "approved"
	| "rejected";

export interface ApplicationDocument {
	id: string;
	stepId: string;
	documentLabel: string;
	cloudinaryUrl: string;
	submittedAt: string;
}

export interface ApplicationStep {
	stepId: string;
	stepOrder: number;
	title: string;
	requiresDocument: boolean;
	status: StepStatus;
	reviewerNote: string | null;
	reviewedAt: string | null;
	documents: ApplicationDocument[];
}

export interface MyApplicationScholarship {
	id: string;
	title: string;
	coverImageUrl: string | null;
	deadline: string | null;
}

export interface MyApplication {
	id: string;
	status: ApplicationStatus;
	currentStepOrder: number;
	createdAt: string;
	scholarship: MyApplicationScholarship;
}

export interface MyApplicationDetail extends MyApplication {
	updatedAt: string;
	rejectionReason: string | null;
	rejectedAtStep: number | null;
	steps: ApplicationStep[];
}

export interface ApplicationFilters {
	page?: number;
	limit?: number;
	status?: ApplicationStatus;
}

export interface PaginatedApplications {
	data: MyApplication[];
	meta: { total: number; page: number; limit: number; totalPages: number };
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const applicationKeys = {
	all: ["applications"] as const,
	mine: (filters?: ApplicationFilters) =>
		[...applicationKeys.all, "mine", filters] as const,
	detail: (id: string) => [...applicationKeys.all, "detail", id] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const applicationApi = {
	getMine: (filters?: ApplicationFilters): Promise<PaginatedApplications> =>
		axios
			.get(`${base}/api/applications`, {
				params: filters,
				withCredentials: true,
			})
			.then((r) => r.data),

	getById: (id: string): Promise<MyApplicationDetail> =>
		axios
			.get(`${base}/api/applications/${id}`, { withCredentials: true })
			.then((r) => r.data),

	withdraw: (id: string): Promise<void> =>
		axios
			.delete(`${base}/api/applications/${id}`, { withCredentials: true })
			.then((r) => r.data),

	apply: (scholarshipId: string): Promise<{ id: string }> =>
		axios
			.post(
				`${base}/api/applications`,
				{ scholarshipId },
				{ withCredentials: true },
			)
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const applicationQueries = {
	mine: (filters?: ApplicationFilters) =>
		queryOptions({
			queryKey: applicationKeys.mine(filters),
			queryFn: () => applicationApi.getMine(filters),
		}),
	detail: (id: string) =>
		queryOptions({
			queryKey: applicationKeys.detail(id),
			queryFn: () => applicationApi.getById(id),
		}),
};
