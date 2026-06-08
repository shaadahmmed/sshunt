import { type RequestHandler, Router } from "express";
import { env } from "@/env";
import { triggerScraperController } from "./scraper.controller";

const scraperRouter: Router = Router();

// Validates the Bearer token sent by the GitHub Actions workflow.
const requireScraperSecret: RequestHandler = (req, res, next) => {
	const auth = req.headers.authorization ?? "";
	const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
	if (!token || token !== env.SCRAPER_SECRET) {
		res.status(401).json({ error: "Unauthorized" });
		return;
	}
	next();
};

scraperRouter.post(
	"/run",
	requireScraperSecret,
	triggerScraperController as unknown as RequestHandler,
);

export default scraperRouter;
