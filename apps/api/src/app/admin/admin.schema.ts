import { z } from 'zod';

export const ListQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListQueryType = z.infer<typeof ListQuerySchema>;

export const AgencyListQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
	status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional(),
});
export type AgencyListQueryType = z.infer<typeof AgencyListQuerySchema>;

export const UserListQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
	search: z.string().optional(),
});
export type UserListQueryType = z.infer<typeof UserListQuerySchema>;

export const BanUserSchema = z.object({
	reason: z.string().min(1, 'Reason is required'),
	expiresAt: z.string().datetime().optional().nullable(),
});
export type BanUserInput = z.infer<typeof BanUserSchema>;

export const RejectAgencySchema = z.object({
	reason: z.string().min(1, 'Rejection reason is required'),
});
export type RejectAgencyInput = z.infer<typeof RejectAgencySchema>;
