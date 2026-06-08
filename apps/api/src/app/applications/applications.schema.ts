import z from "zod";

const PaginationSchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const ApplySchema = z.object({
	scholarshipId: z.string().min(1),
});
export type ApplyType = z.infer<typeof ApplySchema>;

export const ListMyApplicationsQuerySchema = PaginationSchema.extend({
	status: z.enum(["pending", "in_review", "accepted", "rejected"]).optional(),
});
export type ListMyApplicationsQueryType = z.infer<typeof ListMyApplicationsQuerySchema>;

export const UploadDocumentBodySchema = z.object({
	documentLabel: z.string().min(1, "documentLabel is required"),
});
export type UploadDocumentBodyType = z.infer<typeof UploadDocumentBodySchema>;
