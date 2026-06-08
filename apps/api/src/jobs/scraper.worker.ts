import type { ConnectionOptions } from "bullmq";
import { Worker } from "bullmq";
import { eq } from "drizzle-orm";
import db from "@/db";
import { scholarships, scraperSources } from "@/db/schema/scholarship";
import type { ScraperJobData } from "@/lib/queues/scraper.queue";
import { redis } from "@/lib/redis";
import { scraperRegistry } from "@/scrapers/registry";

export const scraperWorker = new Worker<ScraperJobData>(
	"scraper",
	async (job) => {
		const { sourceId, scraperKey, baseUrl } = job.data;

		const scraper = scraperRegistry[scraperKey];
		if (!scraper) throw new Error(`No scraper registered for key: "${scraperKey}"`);

		const items = await scraper(baseUrl);

		for (const item of items) {
			await db
				.insert(scholarships)
				.values({
					scraperSourceId: sourceId,
					type: "external",
					status: "published",
					title: item.title,
					description: item.description,
					sourceUrl: item.sourceUrl,
					externalId: item.externalId,
					coverImageUrl: item.coverImageUrl,
					amount: item.amount,
					currency: item.currency,
					deadline: item.deadline,
					degreeLevel: item.degreeLevel,
					fieldOfStudy: item.fieldOfStudy,
					nationality: item.nationality,
					scrapedAt: new Date(),
				})
				.onConflictDoUpdate({
					target: [scholarships.scraperSourceId, scholarships.externalId],
					set: {
						title: item.title,
						description: item.description,
						sourceUrl: item.sourceUrl,
						coverImageUrl: item.coverImageUrl,
						amount: item.amount,
						currency: item.currency,
						deadline: item.deadline,
						degreeLevel: item.degreeLevel,
						fieldOfStudy: item.fieldOfStudy,
						nationality: item.nationality,
						scrapedAt: new Date(),
						updatedAt: new Date(),
					},
				});
		}

		await db
			.update(scraperSources)
			.set({ lastScrapedAt: new Date() })
			.where(eq(scraperSources.id, sourceId));

		console.log(`[scraper-worker] ${scraperKey}: upserted ${items.length} scholarships`);
	},
	{
		connection: redis as unknown as ConnectionOptions,
		concurrency: 2,
	},
);

scraperWorker.on("failed", (job, err) => {
	console.error(`[scraper-worker] job ${job?.id} (${job?.data.scraperKey}) failed:`, err.message);
});
