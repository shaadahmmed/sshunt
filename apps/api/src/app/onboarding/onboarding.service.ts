import { eq, sql } from "drizzle-orm";
import db from "@/db";
import { user } from "@/db/schema/auth";
import { userProfiles } from "@/db/schema/user";
import { userEducation } from "@/db/schema/user-education";
import { userSocialLinks } from "@/db/schema/user-social-link";
import { userTests } from "@/db/schema/user-test";
import type {
	EducationStepType,
	ProfileStepType,
	SocialLinksStepType,
	TestStepType,
} from "./onboarding.schema";

export async function getOnboardingStatus(userId: string) {
	const [row] = await db
		.select({ onboarding: user.onboarding, currentStep: user.currentStep })
		.from(user)
		.where(eq(user.id, userId));
	return row;
}

export async function saveProfile(userId: string, data: ProfileStepType) {
	await db
		.insert(userProfiles)
		.values({
			userId,
			bio: data.bio ?? null,
			dateOfBirth: data.dateOfBirth ?? null,
			gender: (data.gender as "male" | "female" | "other" | "prefer_not_to_say") ?? null,
			nationality: data.nationality ?? null,
		})
		.onConflictDoUpdate({
			target: userProfiles.userId,
			set: {
				bio: data.bio ?? null,
				dateOfBirth: data.dateOfBirth ?? null,
				gender: (data.gender as "male" | "female" | "other" | "prefer_not_to_say") ?? null,
				nationality: data.nationality ?? null,
				updatedAt: new Date(),
			},
		});
	await advanceStep(userId, 1);
}

export async function saveEducation(userId: string, { entries }: EducationStepType) {
	await db.delete(userEducation).where(eq(userEducation.userId, userId));
	if (entries.length > 0) {
		await db.insert(userEducation).values(
			entries.map((e) => ({
				userId,
				currentLevel: e.currentLevel ?? null,
				institution: e.institution,
				subject: e.subject ?? null,
				gpa: e.gpa && e.gpa !== "" ? e.gpa : null,
				passingYear: e.passingYear ?? null,
				isCurrentlyStudying: e.isCurrentlyStudying,
			})),
		);
	}
	await advanceStep(userId, 2);
}

export async function saveTests(userId: string, { entries }: TestStepType) {
	await db.delete(userTests).where(eq(userTests.userId, userId));
	if (entries.length > 0) {
		await db.insert(userTests).values(
			entries
				.filter((e) => e.testName)
				.map((e) => ({
					userId,
					testName: e.testName,
					score: e.score && e.score !== "" ? e.score : null,
					maxScore: e.maxScore && e.maxScore !== "" ? e.maxScore : null,
				})),
		);
	}
	await advanceStep(userId, 3);
}

export async function saveSocialLinks(
	userId: string,
	{ entries }: SocialLinksStepType,
) {
	await db.delete(userSocialLinks).where(eq(userSocialLinks.userId, userId));
	if (entries.length > 0) {
		await db.insert(userSocialLinks).values(
			entries.map((e) => ({
				userId,
				platform: e.platform,
				url: e.url,
			})),
		);
	}
	await advanceStep(userId, 4);
}

export async function completeOnboarding(userId: string) {
	await db
		.update(user)
		.set({ onboarding: false })
		.where(eq(user.id, userId));
}

async function advanceStep(userId: string, toStep: number) {
	await db
		.update(user)
		.set({ currentStep: sql`GREATEST(${user.currentStep}, ${toStep})` })
		.where(eq(user.id, userId));
}
