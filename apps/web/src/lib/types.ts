import type { LucideIcon } from "lucide-react";

export type ApplicationStatus =
	| "applied"
	| "under_review"
	| "accepted"
	| "rejected";
export type ScholarshipStatus = "draft" | "active" | "closed";
export type DegreeLevel =
	| "High School"
	| "Bachelor"
	| "Master"
	| "PhD"
	| "Postdoc"
	| "Any";
export type Currency =
	| "USD"
	| "EUR"
	| "GBP"
	| "AUD"
	| "CAD"
	| "BDT"
	| "INR"
	| "Other";

export interface Agency {
	id: string;
	name: string;
	email: string;
	country?: string;
	phone?: string;
	website?: string;
	description?: string;
	logoUrl?: string;
	createdAt: string;
}

export interface Scholarship {
	id: string;
	title: string;
	description: string;
	country: string;
	university?: string;
	fieldOfStudy: string;
	degreeLevel: DegreeLevel;
	amount: number;
	currency: Currency;
	deadline: string; // ISO date string
	applicant_count: number;
	max_applicant: number;
	status: ScholarshipStatus;
	created_at: string;
}

export type ScholarshipCreatePayload = Omit<
	Scholarship,
	"id" | "applicant_count" | "created_at"
>;

export interface Student {
	id: string;
	firstName: string;
	lastName: string;
	email: string;
	country: string;
	educationLevel: string;
	avatarUrl?: string;
}

export interface Application {
	id: string;
	studentId: string;
	studentName: string; // denormalized for easy table display
	scholarshipId: string;
	scholarshipTitle: string; // denormalized for easy table display
	status: ApplicationStatus;
	date: string; // ISO date string of application
	hasDocuments: boolean;
	coverLetter?: string;
	resumeUrl?: string;
}

export interface DashboardStats {
	label: string;
	value: number;
	icon: LucideIcon;
	trend?: string;
}

export interface Message {
	id: string;
	senderId: string;
	senderName: string;
	receiverId: string;
	content: string;
	timestamp: string;
	isRead: boolean;
}

// Keeping these for backwards compatibility with the existing mock data/components until they are fully migrated
export interface StatData {
	label: string;
	value: number;
	icon: LucideIcon;
	trend?: string;
}

export interface ActiveScholarshipData {
	title: string;
	deadline: string;
	applicants: number;
}

// ─── Onboarding ───────────────────────────────────────────────────────────────

export type GenderValue = "male" | "female" | "other" | "prefer_not_to_say";
export type EducationLevel =
	| "ssc"
	| "hsc"
	| "o-level"
	| "a-level"
	| "undergraduate"
	| "postgraduate"
	| "phd";
export type SocialPlatform =
	| "linkedin"
	| "github"
	| "twitter"
	| "portfolio"
	| "facebook"
	| "other";

export interface ProfileStepPayload {
	username?: string | null;
	bio?: string | null;
	dateOfBirth?: string | null;
	gender?: GenderValue | null;
	nationality?: string | null;
}

export interface EducationEntry {
	currentLevel?: EducationLevel | null;
	institution?: string | null;
	subject?: string | null;
	gpa?: string | null;
	gpaOutOf?: 3 | 4 | 5 | 10 | null;
	passingYear?: number | null;
	isCurrentlyStudying: boolean;
}

export interface TestEntry {
	testName: string;
	score?: string | null;
	maxScore?: string | null;
}

export interface SocialLinkEntry {
	platform: SocialPlatform;
	url: string;
}

export interface AgencyInfoPayload {
	agencyName: string;
	agencyDescription: string;
	agencyPhone: string;
	agencyAddress: string;
	agencyRegistrationNumber: string;
	contactPersonName: string;
	contactPersonPosition: string;
	agencyWebsite?: string | null;
	agencyType?: string | null;
	foundedYear?: number | null;
}

export interface AgencyDetailsPayload {
	bio?: string | null;
	licenseNumber?: string | null;
}

export interface OnboardingStatus {
	onboardingCompleted: boolean;
	currentStep: number;
	bio?: string | null;
	dateOfBirth?: string | null;
	gender?: GenderValue | null;
	nationality?: string | null;
}

// ─── Agency ───────────────────────────────────────────────────────────────────

export type AgencyStatus = "pending" | "approved" | "rejected" | "suspended";

export interface AgencyProfile {
	id: string;
	name: string;
	email: string;
	image: string | null;
	agencyName: string | null;
	agencyDescription: string | null;
	agencyPhone: string | null;
	agencyAddress: string | null;
	agencyWebsite: string | null;
	contactPersonName: string | null;
	contactPersonPosition: string | null;
	agencyRegistrationNumber: string | null;
	bio: string | null;
	foundedYear: number | null;
	licenseNumber: string | null;
	agencyType: string | null;
	status: AgencyStatus;
}

export type AgencyProfileUpdate = Partial<
	Omit<AgencyProfile, "id" | "name" | "email" | "image">
>;
