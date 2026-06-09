import { type RequestHandler, Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireApprovedAgency } from "@/middleware/agency.middleware";
import { requirePermission } from "@/middleware/role.middleware";
import { validate } from "@/middleware/validate.middleware";
import {
	getAgencyApplicationController,
	listAgencyApplicationsController,
	rejectApplicationController,
	reviewApplicationStepController,
} from "./agency-applications.controller";
import {
	approveAgencyHandler,
	getAgencyHandler,
	getAgencyProfileHandler,
	listPendingAgenciesHandler,
	rejectAgencyHandler,
	updateAgencyProfileHandler,
} from "./agency.controller";
import { RejectAgencySchema, UpdateAgencyProfileSchema } from "./agency.schema";

const agencyRouter: Router = Router();

agencyRouter.use(requireAuth);

// ─── Agency-facing application review (registered before /:id to avoid shadowing) ─

agencyRouter.get(
	"/applications",
	requirePermission({ scholarshipApplication: ["read"] }),
	requireApprovedAgency as RequestHandler,
	listAgencyApplicationsController as unknown as RequestHandler,
);

agencyRouter.get(
	"/applications/:id",
	requirePermission({ scholarshipApplication: ["read"] }),
	requireApprovedAgency as RequestHandler,
	getAgencyApplicationController as unknown as RequestHandler,
);

agencyRouter.patch(
	"/applications/:id/steps/:stepId/review",
	requirePermission({ scholarshipApplication: ["update"] }),
	requireApprovedAgency as RequestHandler,
	reviewApplicationStepController as unknown as RequestHandler,
);

agencyRouter.patch(
	"/applications/:id/reject",
	requirePermission({ scholarshipApplication: ["update"] }),
	requireApprovedAgency as RequestHandler,
	rejectApplicationController as unknown as RequestHandler,
);

// ─── Self-service profile (registered before /:id to avoid shadowing) ────────

agencyRouter.get(
	"/profile",
	getAgencyProfileHandler as unknown as RequestHandler,
);

agencyRouter.patch(
	"/profile",
	validate(UpdateAgencyProfileSchema),
	updateAgencyProfileHandler as unknown as RequestHandler,
);

// ─── Admin / moderator — agency verification ──────────────────────────────────

agencyRouter.get(
	"/pending",
	requirePermission({ agency: ["verify"] }),
	listPendingAgenciesHandler as unknown as RequestHandler,
);

agencyRouter.get(
	"/:id",
	requirePermission({ agency: ["read"] }),
	getAgencyHandler as unknown as RequestHandler,
);

agencyRouter.post(
	"/:id/approve",
	requirePermission({ agency: ["verify"] }),
	approveAgencyHandler as unknown as RequestHandler,
);

agencyRouter.post(
	"/:id/reject",
	requirePermission({ agency: ["verify"] }),
	validate(RejectAgencySchema),
	rejectAgencyHandler as unknown as RequestHandler,
);

export default agencyRouter;
