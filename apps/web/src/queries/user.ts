import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export type Gender = "male" | "female" | "other" | "prefer_not_to_say";
export type DegreeLevel = "diploma" | "bachelor" | "master" | "phd" | "other";

export interface EducationEntry {
	id: string;
	currentLevel: string | null;
	institution: string;
	subject: string | null;
	gpa: string | null;
	passingYear: number | null;
	isCurrentlyStudying: boolean;
}

export interface TestEntry {
	id: string;
	testName: string;
	score: string | null;
	maxScore: string | null;
}

export interface SocialLinkEntry {
	id: string;
	platform: string;
	url: string;
}

export interface UserProfile {
	// from auth.user
	id: string;
	name: string;
	email: string;
	image: string | null;
	username: string | null;
	role: string;

	// from userProfiles (null if onboarding not completed)
	avatarUrl: string | null;
	bio: string | null;
	dateOfBirth: string | null;
	gender: Gender | null;
	nationality: string | null;
	gpa: string | null;
	degreeLevel: DegreeLevel | null;
	fieldOfStudy: string | null;
	isAlumni: boolean;

	// joined sub-tables
	educations: EducationEntry[];
	tests: TestEntry[];
	socialLinks: SocialLinkEntry[];
}

export interface ProfileUpdateInput {
	avatarUrl?: string;
	bio?: string;
	dateOfBirth?: string;
	gender?: Gender;
	nationality?: string;
	gpa?: string;
	degreeLevel?: DegreeLevel;
	fieldOfStudy?: string;
}

export interface EducationUpdateInput {
	entries: Omit<EducationEntry, "id">[];
}

export interface TestsUpdateInput {
	entries: Omit<TestEntry, "id">[];
}

export interface SocialLinksUpdateInput {
	entries: Omit<SocialLinkEntry, "id">[];
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const userKeys = {
	all: ["user"] as const,
	profile: () => [...userKeys.all, "profile"] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const userApi = {
	getProfile: (): Promise<UserProfile> =>
		axios
			.get(`${base}/api/user/profile`, { withCredentials: true })
			.then((r) => r.data),

	updateProfile: (data: ProfileUpdateInput): Promise<UserProfile> =>
		axios
			.patch(`${base}/api/user/profile`, data, { withCredentials: true })
			.then((r) => r.data),

	updateEducation: (data: EducationUpdateInput): Promise<EducationEntry[]> =>
		axios
			.patch(`${base}/api/user/education`, data, { withCredentials: true })
			.then((r) => r.data),

	updateTests: (data: TestsUpdateInput): Promise<TestEntry[]> =>
		axios
			.patch(`${base}/api/user/tests`, data, { withCredentials: true })
			.then((r) => r.data),

	updateSocialLinks: (
		data: SocialLinksUpdateInput,
	): Promise<SocialLinkEntry[]> =>
		axios
			.patch(`${base}/api/user/social-links`, data, { withCredentials: true })
			.then((r) => r.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const userQueries = {
	profile: () =>
		queryOptions({
			queryKey: userKeys.profile(),
			queryFn: userApi.getProfile,
		}),
};
