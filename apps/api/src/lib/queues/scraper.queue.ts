import { type ConnectionOptions, Queue } from 'bullmq';
import { redis } from '@/lib/redis';

export type ScraperJobData = {
	sourceId: string;
	scraperKey: string;
	baseUrl: string;
};

export const scraperQueue = new Queue<ScraperJobData>('scraper', {
	connection: redis as unknown as ConnectionOptions,
	defaultJobOptions: {
		attempts: 2,
		backoff: { type: 'exponential', delay: 10000 },
		removeOnComplete: 50,
		removeOnFail: 100,
	},
});
