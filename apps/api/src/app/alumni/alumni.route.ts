import { type RequestHandler, Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireOnboarding } from "@/middleware/onboarding.middleware";
import {
	getAlumniByIdController,
	getMyAlumniProfileController,
	listAlumniController,
} from "./alumni.controller";

const alumniRouter: Router = Router();

alumniRouter.use(requireAuth as RequestHandler);

// /me must be registered before /:id to avoid "me" matching as an id
alumniRouter.get(
	"/me",
	getMyAlumniProfileController as unknown as RequestHandler,
);

alumniRouter.get(
	"/",
	requireOnboarding as RequestHandler,
	listAlumniController as unknown as RequestHandler,
);

alumniRouter.get(
	"/:id",
	getAlumniByIdController as unknown as RequestHandler,
);

export default alumniRouter;
