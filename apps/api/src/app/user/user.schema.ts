import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { userProfiles } from "@/db/schema/user";
import { userEducation } from "@/db/schema/user-education";
import { userSocialLinks } from "@/db/schema/user-social-link";
import { userTests } from "@/db/schema/user-test";

export const UserProfileUpdateSchema = createInsertSchema(userProfiles).omit({
	id: true,
	userId: true,
	isAlumni: true,
	onboardingCompleted: true,
	createdAt: true,
	updatedAt: true,
});
export type UserProfileUpdateType = z.infer<typeof UserProfileUpdateSchema>;

const EducationEntrySchema = createInsertSchema(userEducation).omit({
	id: true,
	userId: true,
	createdAt: true,
	updatedAt: true,
});
export const EducationUpdateSchema = z.object({
	entries: z.array(EducationEntrySchema),
});
export type EducationUpdateType = z.infer<typeof EducationUpdateSchema>;

const TestEntrySchema = createInsertSchema(userTests)
	.omit({ id: true, userId: true, createdAt: true, updatedAt: true })
	.extend({ testName: z.string().min(1) });
export const TestsUpdateSchema = z.object({
	entries: z.array(TestEntrySchema),
});
export type TestsUpdateType = z.infer<typeof TestsUpdateSchema>;

const SocialLinkEntrySchema = createInsertSchema(userSocialLinks).omit({
	id: true,
	userId: true,
	createdAt: true,
	updatedAt: true,
});
export const SocialLinksUpdateSchema = z.object({
	entries: z.array(SocialLinkEntrySchema),
});
export type SocialLinksUpdateType = z.infer<typeof SocialLinksUpdateSchema>;
