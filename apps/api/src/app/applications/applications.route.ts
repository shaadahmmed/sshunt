import { type RequestHandler, Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireOnboarding } from "@/middleware/onboarding.middleware";
import { uploadApplicationDocument } from "@/lib/multer";
import {
	applyToScholarshipController,
	getMyApplicationController,
	getMyApplicationsController,
	uploadStepDocumentController,
	withdrawApplicationController,
} from "./applications.controller";

const applicationsRouter: Router = Router();

applicationsRouter.use(requireAuth as RequestHandler);

applicationsRouter.post(
	"/",
	requireOnboarding as RequestHandler,
	applyToScholarshipController as unknown as RequestHandler,
);

applicationsRouter.get("/", getMyApplicationsController as unknown as RequestHandler);

applicationsRouter.get("/:id", getMyApplicationController as unknown as RequestHandler);

applicationsRouter.delete("/:id", withdrawApplicationController as unknown as RequestHandler);

applicationsRouter.post(
	"/:id/steps/:stepId/document",
	uploadApplicationDocument.single("document"),
	uploadStepDocumentController as unknown as RequestHandler,
);

export default applicationsRouter;
