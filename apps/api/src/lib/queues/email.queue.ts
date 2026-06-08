import { type ConnectionOptions, Queue } from 'bullmq';
import { redis } from '@/lib/redis';

export type EmailJobData = {
	to: string;
	template: string;
	data: Record<string, unknown>;
};

export const emailQueue = new Queue<EmailJobData>('email', {
	connection: redis as unknown as ConnectionOptions,
	defaultJobOptions: {
		attempts: 3,
		backoff: { type: 'exponential', delay: 5000 },
		removeOnComplete: 100,
		removeOnFail: 200,
	},
});
