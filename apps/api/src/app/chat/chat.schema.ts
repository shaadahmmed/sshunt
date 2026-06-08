import { z } from "zod";

export const StartConversationSchema = z.object({
	alumniId: z.string().min(1, "alumniId is required"),
});
export type StartConversationBody = z.infer<typeof StartConversationSchema>;

export const GetMessagesQuerySchema = z.object({
	before: z.string().datetime({ offset: true }).optional(),
	limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type GetMessagesQueryType = z.infer<typeof GetMessagesQuerySchema>;
