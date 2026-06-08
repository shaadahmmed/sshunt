import type { Request, Response } from "express";
import { eq } from "drizzle-orm";
import db from "@/db";
import { scraperSources } from "@/db/schema/scholarship";
import { scraperQueue } from "@/lib/queues/scraper.queue";
import { sendSuccess } from "@/helper/response";

export async function triggerScraperController(req: Request, res: Response) {
	const sources = await db
		.select()
		.from(scraperSources)
		.where(eq(scraperSources.isActive, true));

	if (sources.length === 0) {
		sendSuccess(res, [], "No active scraper sources");
		return;
	}

	const jobs = await scraperQueue.addBulk(
		sources.map((source) => ({
			name: `scrape:${source.scraperKey}`,
			data: {
				sourceId: source.id,
				scraperKey: source.scraperKey,
				baseUrl: source.baseUrl,
			},
		})),
	);

	sendSuccess(res, { queued: jobs.length }, `Queued ${jobs.length} scraper job(s)`);
}
