import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";
import type {
	AgencyDetailsPayload,
	AgencyInfoPayload,
	EducationEntry,
	OnboardingStatus,
	ProfileStepPayload,
	SocialLinkEntry,
	TestEntry,
} from "#/lib/types";

const base = env.VITE_APP_BASE_URL;

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const onboardingKeys = {
	all: ["onboarding"] as const,
	studentStatus: () => [...onboardingKeys.all, "student-status"] as const,
	agencyStatus: () => [...onboardingKeys.all, "agency-status"] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const onboardingApi = {
	// Student
	getStudentStatus: (): Promise<OnboardingStatus> =>
		axios
			.get(`${base}/api/onboarding/status`, { withCredentials: true })
			.then((r) => r.data.data),

	uploadAvatar: (
		formData: FormData,
	): Promise<{ data: { avatarUrl: string }; message: string }> =>
		axios
			.post(`${base}/api/onboarding/avatar`, formData, {
				withCredentials: true,
				headers: { "Content-Type": "multipart/form-data" },
			})
			.then((r) => r.data),

	submitProfile: (
		data: ProfileStepPayload,
	): Promise<{ message: string; currentStep: number }> =>
		axios
			.post(`${base}/api/onboarding/profile`, data, { withCredentials: true })
			.then((r) => r.data),

	submitEducation: (data: {
		entries: EducationEntry[];
	}): Promise<{ message: string; currentStep: number }> =>
		axios
			.post(`${base}/api/onboarding/education`, data, { withCredentials: true })
			.then((r) => r.data),

	submitTest: (data: {
		entries: TestEntry[];
	}): Promise<{ message: string; currentStep: number }> =>
		axios
			.post(`${base}/api/onboarding/test`, data, { withCredentials: true })
			.then((r) => r.data),

	submitSocialLinks: (data: {
		entries: SocialLinkEntry[];
	}): Promise<{ message: string; currentStep: number }> =>
		axios
			.post(`${base}/api/onboarding/social-links`, data, {
				withCredentials: true,
			})
			.then((r) => r.data),

	completeStudent: (): Promise<{ message: string; onboardingCompleted: true }> =>
		axios
			.post(`${base}/api/onboarding/complete`, {}, { withCredentials: true })
			.then((r) => r.data),

	// Agency
	getAgencyStatus: (): Promise<OnboardingStatus> =>
		axios
			.get(`${base}/api/agency-onboarding/status`, { withCredentials: true })
			.then((r) => r.data.data),

	submitAgencyInfo: (
		data: AgencyInfoPayload,
	): Promise<{ message: string; currentStep: number }> =>
		axios
			.post(`${base}/api/agency-onboarding/info`, data, {
				withCredentials: true,
			})
			.then((r) => r.data),

	submitAgencyDetails: (
		data: AgencyDetailsPayload,
	): Promise<{ message: string; currentStep: number }> =>
		axios
			.post(`${base}/api/agency-onboarding/details`, data, {
				withCredentials: true,
			})
			.then((r) => r.data),

	completeAgency: (): Promise<{ message: string; onboardingCompleted: true }> =>
		axios
			.post(
				`${base}/api/agency-onboarding/complete`,
				{},
				{ withCredentials: true },
			)
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const onboardingQueries = {
	studentStatus: () =>
		queryOptions({
			queryKey: onboardingKeys.studentStatus(),
			queryFn: () => onboardingApi.getStudentStatus(),
			staleTime: 0,
		}),

	agencyStatus: () =>
		queryOptions({
			queryKey: onboardingKeys.agencyStatus(),
			queryFn: () => onboardingApi.getAgencyStatus(),
			staleTime: 0,
		}),
};
