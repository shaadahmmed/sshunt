import { eq } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { user } from "@/db/schema/auth";
import { userProfiles } from "@/db/schema/user";
import { userEducation } from "@/db/schema/user-education";
import { userSocialLinks } from "@/db/schema/user-social-link";
import { userTests } from "@/db/schema/user-test";
import type {
	EducationUpdateType,
	SocialLinksUpdateType,
	TestsUpdateType,
	UserProfileUpdateType,
} from "./user.schema";

export async function getUserProfile(userId: string) {
	const [profile] = await db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image,
			username: user.username,
			role: user.role,
			avatarUrl: userProfiles.avatarUrl,
			bio: userProfiles.bio,
			dateOfBirth: userProfiles.dateOfBirth,
			gender: userProfiles.gender,
			nationality: userProfiles.nationality,
			gpa: userProfiles.gpa,
			degreeLevel: userProfiles.degreeLevel,
			fieldOfStudy: userProfiles.fieldOfStudy,
			isAlumni: userProfiles.isAlumni,
		})
		.from(user)
		.leftJoin(userProfiles, eq(userProfiles.userId, user.id))
		.where(eq(user.id, userId));

	if (!profile) throw createHttpError(404, "User not found");

	const [educations, tests, links] = await Promise.all([
		db.select().from(userEducation).where(eq(userEducation.userId, userId)),
		db.select().from(userTests).where(eq(userTests.userId, userId)),
		db.select().from(userSocialLinks).where(eq(userSocialLinks.userId, userId)),
	]);

	return { ...profile, educations, tests, socialLinks: links };
}

export async function updateUserProfile(userId: string, data: UserProfileUpdateType) {
	await db
		.insert(userProfiles)
		.values({ userId, ...data })
		.onConflictDoUpdate({
			target: userProfiles.userId,
			set: { ...data, updatedAt: new Date() },
		});

	return getUserProfile(userId);
}

export async function updateEducation(userId: string, { entries }: EducationUpdateType) {
	await db.delete(userEducation).where(eq(userEducation.userId, userId));
	if (entries.length > 0) {
		await db.insert(userEducation).values(entries.map((e) => ({ ...e, userId })));
	}
	return db.select().from(userEducation).where(eq(userEducation.userId, userId));
}

export async function updateTests(userId: string, { entries }: TestsUpdateType) {
	for (const entry of entries) {
		await db
			.insert(userTests)
			.values({ ...entry, userId })
			.onConflictDoUpdate({
				target: [userTests.userId, userTests.testName],
				set: { ...entry, updatedAt: new Date() },
			});
	}
	return db.select().from(userTests).where(eq(userTests.userId, userId));
}

export async function updateSocialLinks(userId: string, { entries }: SocialLinksUpdateType) {
	for (const entry of entries) {
		await db
			.insert(userSocialLinks)
			.values({ ...entry, userId })
			.onConflictDoUpdate({
				target: [userSocialLinks.userId, userSocialLinks.platform],
				set: { url: entry.url, updatedAt: new Date() },
			});
	}
	return db.select().from(userSocialLinks).where(eq(userSocialLinks.userId, userId));
}
