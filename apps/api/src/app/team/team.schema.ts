import { z } from "zod";

export const InviteMemberSchema = z.object({
	email: z.string().email("Valid email required"),
	role: z.literal("agency-moderator"),
});
export type InviteMemberInput = z.infer<typeof InviteMemberSchema>;
