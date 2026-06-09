import { z } from "zod";

export const UpdateAgencyProfileSchema = z.object({
	agencyName: z.string().min(1).optional(),
	agencyDescription: z.string().optional().nullable(),
	agencyPhone: z.string().optional().nullable(),
	agencyAddress: z.string().optional().nullable(),
	agencyWebsite: z.string().url().optional().nullable(),
	contactPersonName: z.string().optional().nullable(),
	contactPersonPosition: z.string().optional().nullable(),
	agencyRegistrationNumber: z.string().optional().nullable(),
	bio: z.string().optional().nullable(),
	foundedYear: z.coerce
		.number()
		.int()
		.min(1800)
		.max(new Date().getFullYear())
		.optional()
		.nullable(),
	licenseNumber: z.string().optional().nullable(),
	agencyType: z.string().optional().nullable(),
});
export type UpdateAgencyProfileType = z.infer<typeof UpdateAgencyProfileSchema>;

export const RejectAgencySchema = z.object({
	reason: z.string().min(1, "Rejection reason is required"),
});
export type RejectAgencyInput = z.infer<typeof RejectAgencySchema>;

export const ListQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListQueryInput = z.infer<typeof ListQuerySchema>;

// ─── Agency application review ────────────────────────────────────────────────

export const ListAgencyApplicationsQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
	status: z.enum(["pending", "in_review", "accepted", "rejected"]).optional(),
	scholarshipId: z.string().optional(),
});
export type ListAgencyApplicationsQueryType = z.infer<typeof ListAgencyApplicationsQuerySchema>;

export const ReviewStepSchema = z
	.object({
		action: z.enum(["start_review", "approve", "request_document", "reject"]),
		reviewerNote: z.string().min(1).optional(),
	})
	.refine(
		(v) =>
			v.action !== "request_document" && v.action !== "reject"
				? true
				: !!v.reviewerNote,
		{ message: "reviewerNote is required for request_document and reject", path: ["reviewerNote"] },
	);
export type ReviewStepInput = z.infer<typeof ReviewStepSchema>;

export const RejectApplicationSchema = z.object({
	reason: z.string().min(1, "Rejection reason is required"),
});
export type RejectApplicationInput = z.infer<typeof RejectApplicationSchema>;
