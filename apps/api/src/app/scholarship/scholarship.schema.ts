import z from "zod";

const PaginationSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const StepInputSchema = z.object({
	stepOrder: z.number().int().min(1),
	title: z.string().min(1),
	description: z.string().optional(),
	requiresDocument: z.boolean().default(false),
});
export type StepInputType = z.infer<typeof StepInputSchema>;

export const CreateScholarshipSchema = z.object({
	title: z.string().min(1),
	description: z.string().optional(),
	coverImageUrl: z.string().url().optional(),
	amount: z.coerce.number().positive().optional(),
	currency: z.string().length(3).optional(),
	deadline: z.coerce.date().optional(),
	minGpa: z.coerce.number().min(0).max(4).optional(),
	maxGpa: z.coerce.number().min(0).max(4).optional(),
	minAge: z.coerce.number().int().positive().optional(),
	maxAge: z.coerce.number().int().positive().optional(),
	degreeLevel: z.enum(["diploma", "bachelor", "master", "phd", "other"]).optional(),
	fieldOfStudy: z.string().optional(),
	nationality: z.string().optional(),
	gender: z.enum(["male", "female", "any"]).optional(),
	financialNeed: z.coerce.boolean().optional(),
	// Accepts a JSON string (multipart/form-data) or a parsed array
	steps: z.preprocess(
		(v) => (typeof v === "string" ? JSON.parse(v) : v),
		z.array(StepInputSchema).optional(),
	),
});
export type CreateScholarshipType = z.infer<typeof CreateScholarshipSchema>;

export const UpdateScholarshipSchema = CreateScholarshipSchema.partial();
export type UpdateScholarshipType = z.infer<typeof UpdateScholarshipSchema>;

export const ListAgencyScholarshipsQuerySchema = PaginationSchema.extend({
	status: z.enum(["draft", "published", "closed"]).optional(),
});
export type ListAgencyScholarshipsQueryType = z.infer<typeof ListAgencyScholarshipsQuerySchema>;

export const BrowseScholarshipsQuerySchema = PaginationSchema.extend({
	type: z.enum(["internal", "external"]).optional(),
	degreeLevel: z.string().optional(),
	fieldOfStudy: z.string().optional(),
	nationality: z.string().optional(),
	deadline: z.coerce.date().optional(),
	minAmount: z.coerce.number().positive().optional(),
	search: z.string().optional(),
	sortBy: z.enum(["deadline", "amount", "createdAt"]).default("createdAt"),
	sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type BrowseScholarshipsQueryType = z.infer<typeof BrowseScholarshipsQuerySchema>;
