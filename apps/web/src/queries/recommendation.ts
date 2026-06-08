import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RecommendedScholarship {
	id: string;
	title: string;
	coverImageUrl: string | null;
	country: string | null;
	fieldOfStudy: string | null;
	degreeLevel: string | null;
	amount: number | null;
	currency: string | null;
	deadline: string | null;
	matchScore: number;
}

export interface ScoreField {
	points: number;
	max: number;
	matched: boolean;
}

export interface ScoreBreakdown {
	degreeLevel: ScoreField;
	fieldOfStudy: ScoreField;
	nationality: ScoreField;
	gpa: ScoreField;
	gender: ScoreField;
	age: ScoreField;
}

export interface ScholarshipScore {
	scholarshipId: string;
	matchScore: number;
	breakdown: ScoreBreakdown;
}

export interface RecommendationFilters {
	page?: number;
	limit?: number;
	minScore?: number;
}

export interface PaginatedRecommendations {
	data: RecommendedScholarship[];
	meta: { total: number; page: number; limit: number; totalPages: number };
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const recommendationKeys = {
	all: ["recommendations"] as const,
	list: (filters?: RecommendationFilters) =>
		[...recommendationKeys.all, "list", filters] as const,
	score: (scholarshipId: string) =>
		[...recommendationKeys.all, "score", scholarshipId] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const recommendationApi = {
	getAll: (
		filters?: RecommendationFilters,
	): Promise<PaginatedRecommendations> =>
		axios
			.get(`${base}/api/recommendations`, {
				params: filters,
				withCredentials: true,
			})
			.then((r) => r.data),

	getScore: (scholarshipId: string): Promise<ScholarshipScore> =>
		axios
			.get(`${base}/api/recommendations/${scholarshipId}/score`, {
				withCredentials: true,
			})
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const recommendationQueries = {
	list: (filters?: RecommendationFilters) =>
		queryOptions({
			queryKey: recommendationKeys.list(filters),
			queryFn: () => recommendationApi.getAll(filters),
		}),
	score: (scholarshipId: string) =>
		queryOptions({
			queryKey: recommendationKeys.score(scholarshipId),
			queryFn: () => recommendationApi.getScore(scholarshipId),
		}),
};
