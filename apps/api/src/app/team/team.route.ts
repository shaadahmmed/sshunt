import { type RequestHandler, Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requirePermission } from "@/middleware/role.middleware";
import { validate } from "@/middleware/validate.middleware";
import {
	inviteMemberHandler,
	listInvitationsHandler,
	listMembersHandler,
	removeMemberHandler,
	revokeInvitationHandler,
} from "./team.controller";
import { InviteMemberSchema } from "./team.schema";

const teamRouter: Router = Router();

teamRouter.use(requireAuth);

teamRouter.post(
	"/invite",
	requirePermission({ team: ["invite"] }),
	validate(InviteMemberSchema),
	inviteMemberHandler as unknown as RequestHandler,
);

teamRouter.get(
	"/invitations",
	requirePermission({ team: ["invite"] }),
	listInvitationsHandler as unknown as RequestHandler,
);

teamRouter.delete(
	"/invitations/:id",
	requirePermission({ team: ["invite"] }),
	revokeInvitationHandler as unknown as RequestHandler,
);

teamRouter.get(
	"/members",
	requirePermission({ team: ["invite"] }),
	listMembersHandler as unknown as RequestHandler,
);

teamRouter.delete(
	"/members/:id",
	requirePermission({ team: ["remove"] }),
	removeMemberHandler as unknown as RequestHandler,
);

export default teamRouter;
