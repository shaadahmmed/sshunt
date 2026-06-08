import { type RequestHandler, Router } from "express";
import { requireApprovedAgency } from "@/middleware/agency.middleware";
import { requireAuth } from "@/middleware/auth.middleware";
import { requirePermission } from "@/middleware/role.middleware";
import { validate } from "@/middleware/validate.middleware";
import {
	closeScholarshipController,
	createScholarshipController,
	deleteScholarshipController,
	getAgencyScholarshipController,
	getPublishedScholarshipController,
	listAgencyScholarshipsController,
	listPublishedScholarshipsController,
	publishScholarshipController,
	updateScholarshipController,
} from "./scholarship.controller";
import { CreateScholarshipSchema, UpdateScholarshipSchema } from "./scholarship.schema";

const scholarshipRouter: Router = Router();

// ─── Agency routes (require auth + approved agency) ───────────────────────────

scholarshipRouter.post(
	"/",
	requireAuth,
	requirePermission({ scholarship: ["create"] }),
	requireApprovedAgency as RequestHandler,
	validate(CreateScholarshipSchema),
	createScholarshipController as unknown as RequestHandler,
);

// /agency must be registered before /:id to prevent "agency" matching as an id
scholarshipRouter.get(
	"/agency",
	requireAuth,
	requirePermission({ scholarship: ["read"] }),
	requireApprovedAgency as RequestHandler,
	listAgencyScholarshipsController as unknown as RequestHandler,
);

scholarshipRouter.get(
	"/agency/:id",
	requireAuth,
	requirePermission({ scholarship: ["read"] }),
	requireApprovedAgency as RequestHandler,
	getAgencyScholarshipController as unknown as RequestHandler,
);

scholarshipRouter.put(
	"/:id",
	requireAuth,
	requirePermission({ scholarship: ["update"] }),
	requireApprovedAgency as RequestHandler,
	validate(UpdateScholarshipSchema),
	updateScholarshipController as unknown as RequestHandler,
);

scholarshipRouter.post(
	"/:id/publish",
	requireAuth,
	requirePermission({ scholarship: ["publish"] }),
	requireApprovedAgency as RequestHandler,
	publishScholarshipController as unknown as RequestHandler,
);

scholarshipRouter.post(
	"/:id/close",
	requireAuth,
	requirePermission({ scholarship: ["close"] }),
	requireApprovedAgency as RequestHandler,
	closeScholarshipController as unknown as RequestHandler,
);

scholarshipRouter.delete(
	"/:id",
	requireAuth,
	requirePermission({ scholarship: ["delete"] }),
	requireApprovedAgency as RequestHandler,
	deleteScholarshipController as unknown as RequestHandler,
);

// ─── Student browse routes (require auth only) ────────────────────────────────

scholarshipRouter.get(
	"/",
	requireAuth,
	listPublishedScholarshipsController as unknown as RequestHandler,
);

scholarshipRouter.get(
	"/:id",
	requireAuth,
	getPublishedScholarshipController as unknown as RequestHandler,
);

export default scholarshipRouter;
