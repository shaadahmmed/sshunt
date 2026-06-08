import type { NextFunction, Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import { RecommendationsQuerySchema } from "./recommendations.schema";
import { getRecommendations, getScholarshipScore } from "./recommendations.service";

export async function getRecommendationsController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = RecommendationsQuerySchema.parse(req.query);
		const { data, meta } = await getRecommendations(req.user.id, query);
		sendList(res, data, meta, "Recommendations fetched");
	} catch (err) {
		next(err);
	}
}

export async function getScholarshipScoreController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const result = await getScholarshipScore(req.user.id, req.params.id);
		sendSuccess(res, result, "Match score calculated");
	} catch (err) {
		next(err);
	}
}
