import { z } from "zod";

export const ListAlumniQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(50).default(20),
	fieldOfStudy: z.string().optional(),
	degreeLevel: z.enum(["diploma", "bachelor", "master", "phd", "other"]).optional(),
	onlineOnly: z
		.string()
		.optional()
		.transform((v) => v === "true"),
});
export type ListAlumniQueryType = z.infer<typeof ListAlumniQuerySchema>;
