import { type RequestHandler, Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireOnboarding } from "@/middleware/onboarding.middleware";
import {
	getRecommendationsController,
	getScholarshipScoreController,
} from "./recommendations.controller";

const recommendationsRouter: Router = Router();

recommendationsRouter.use(requireAuth, requireOnboarding as RequestHandler);

recommendationsRouter.get("/", getRecommendationsController as unknown as RequestHandler);
recommendationsRouter.get("/:id/score", getScholarshipScoreController as unknown as RequestHandler);

export default recommendationsRouter;
