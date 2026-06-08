import { eq } from "drizzle-orm";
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
		.select({
			onboardingCompleted: user.onboardingCompleted,
			currentStep: user.onboardingStep,
			bio: userProfiles.bio,
			dateOfBirth: userProfiles.dateOfBirth,
			gender: userProfiles.gender,
			nationality: userProfiles.nationality,
		})
		.from(user)
		.leftJoin(userProfiles, eq(userProfiles.userId, user.id))
		.where(eq(user.id, userId));
	return row;
}

export async function saveProfile(userId: string, data: ProfileStepType) {
	const username = data.username && data.username !== "" ? data.username : undefined;
	const userUpdate = username
		? { onboardingStep: 1, username, displayUsername: username }
		: { onboardingStep: 1 };

	await Promise.all([
		db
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
			}),
		db.update(user).set(userUpdate).where(eq(user.id, userId)),
	]);
}

export async function saveProfileAvatar(userId: string, imageUrl: string) {
	await db.update(user).set({ image: imageUrl }).where(eq(user.id, userId));
}

export async function saveEducation(userId: string, { entries }: EducationStepType) {
	await db.delete(userEducation).where(eq(userEducation.userId, userId));
	await Promise.all([
		entries.length > 0
			? db.insert(userEducation).values(
				entries.map((e) => ({
					userId,
					currentLevel: e.currentLevel ?? null,
					institution: e.institution,
					subject: e.subject ?? null,
					gpa: e.gpa && e.gpa !== "" ? e.gpa : null,
					gpaOutOf: e.gpaOutOf ?? null,
					passingYear: e.passingYear ?? null,
					isCurrentlyStudying: e.isCurrentlyStudying,
				})),
			)
			: Promise.resolve(),
		db.update(user).set({ onboardingStep: 2 }).where(eq(user.id, userId)),
	]);
}

export async function saveTests(userId: string, { entries }: TestStepType) {
	await db.delete(userTests).where(eq(userTests.userId, userId));
	await Promise.all([
		entries.length > 0
			? db.insert(userTests).values(
				entries
					.filter((e) => e.testName)
					.map((e) => ({
						userId,
						testName: e.testName,
						score: e.score && e.score !== "" ? e.score : null,
						maxScore: e.maxScore && e.maxScore !== "" ? e.maxScore : null,
					})),
			)
			: Promise.resolve(),
		db.update(user).set({ onboardingStep: 3 }).where(eq(user.id, userId)),
	]);
}

export async function saveSocialLinks(
	userId: string,
	{ entries }: SocialLinksStepType,
) {
	await db.delete(userSocialLinks).where(eq(userSocialLinks.userId, userId));
	await Promise.all([
		entries.length > 0
			? db.insert(userSocialLinks).values(
				entries.map((e) => ({
					userId,
					platform: e.platform,
					url: e.url,
				})),
			)
			: Promise.resolve(),
		db.update(user).set({ onboardingStep: 4 }).where(eq(user.id, userId)),
	]);
}

export async function completeOnboarding(userId: string) {
	await db
		.update(user)
		.set({ onboardingCompleted: true })
		.where(eq(user.id, userId));
}
