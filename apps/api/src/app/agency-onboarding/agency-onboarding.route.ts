import { type RequestHandler, Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { validate } from "@/middleware/validate.middleware";
import {
	finishOnboarding,
	getStatus,
	submitDetails,
	submitInfo,
} from "./agency-onboarding.controller";
import { AgencyDetailsSchema, AgencyInfoSchema } from "./agency-onboarding.schema";

const agencyOnboardingRouter: Router = Router();

agencyOnboardingRouter.use(requireAuth);

agencyOnboardingRouter.get("/status", getStatus as RequestHandler);
agencyOnboardingRouter.post(
	"/info",
	validate(AgencyInfoSchema),
	submitInfo as RequestHandler,
);
agencyOnboardingRouter.post(
	"/details",
	validate(AgencyDetailsSchema),
	submitDetails as RequestHandler,
);
agencyOnboardingRouter.post("/complete", finishOnboarding as RequestHandler);

export default agencyOnboardingRouter;
