import type { Response } from "express";
import { sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import type { InviteMemberInput } from "./team.schema";
import {
	inviteMember,
	listInvitations,
	listMembers,
	removeMember,
	revokeInvitation,
} from "./team.service";

export async function inviteMemberHandler(
	req: AuthenticatedRequest<Record<string, never>, unknown, InviteMemberInput>,
	res: Response,
) {
	const inv = await inviteMember(req.user!.id, req.body);
	sendSuccess(res, inv, "Invitation sent", 201);
}

export async function listInvitationsHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const invitations = await listInvitations(req.user!.id);
	sendSuccess(res, invitations, "Invitations retrieved");
}

export async function revokeInvitationHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	await revokeInvitation(req.user!.id, req.params.id);
	sendSuccess(res, null, "Invitation revoked");
}

export async function listMembersHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const members = await listMembers(req.user!.id);
	sendSuccess(res, members, "Members retrieved");
}

export async function removeMemberHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	await removeMember(req.user!.id, req.params.id);
	sendSuccess(res, null, "Member removed");
}
