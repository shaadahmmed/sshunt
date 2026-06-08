import z from "zod";

export const ProfileStepSchema = z.object({
	bio: z.string().max(500).nullish(),
	dateOfBirth: z.string().nullish(),
	gender: z
		.enum(["male", "female", "other", "prefer_not_to_say"])
		.nullish(),
	nationality: z.string().max(100).nullish(),
});
export type ProfileStepType = z.infer<typeof ProfileStepSchema>;

const EducationEntrySchema = z.object({
	currentLevel: z
		.enum([
			"ssc",
			"hsc",
			"o-level",
			"a-level",
			"undergraduate",
			"postgraduate",
			"phd",
		])
		.nullish(),
	institution: z.string().min(1, "Institution name is required"),
	subject: z.string().nullish(),
	gpa: z
		.string()
		.regex(/^\d+(\.\d{1,2})?$/, "Enter a valid GPA")
		.nullish()
		.or(z.literal("")),
	passingYear: z.number().int().min(1950).max(2040).nullish(),
	isCurrentlyStudying: z.boolean().default(false),
});
export const EducationStepSchema = z.object({
	entries: z.array(EducationEntrySchema).min(1, "Add at least one education entry"),
});
export type EducationStepType = z.infer<typeof EducationStepSchema>;

const TestEntrySchema = z.object({
	testName: z.string().min(1, "Test name is required"),
	score: z.string().nullish().or(z.literal("")),
	maxScore: z.string().nullish().or(z.literal("")),
});
export const TestStepSchema = z.object({
	entries: z.array(TestEntrySchema),
});
export type TestStepType = z.infer<typeof TestStepSchema>;

const SocialLinkEntrySchema = z.object({
	platform: z.enum([
		"linkedin",
		"github",
		"twitter",
		"portfolio",
		"facebook",
		"other",
	]),
	url: z.string().url("Enter a valid URL"),
});
export const SocialLinksStepSchema = z.object({
	entries: z.array(SocialLinkEntrySchema),
});
export type SocialLinksStepType = z.infer<typeof SocialLinksStepSchema>;
