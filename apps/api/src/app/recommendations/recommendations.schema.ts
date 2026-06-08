import z from "zod";

export const RecommendationsQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
	minScore: z.coerce.number().int().min(0).max(100).default(0),
});

export type RecommendationsQueryType = z.infer<typeof RecommendationsQuerySchema>;
