import { type ConnectionOptions, Queue } from 'bullmq';
import { redis } from '@/lib/redis';

export type NotificationJobData = {
	userId: string;
	type: string;
	title: string;
	body: string;
	metadata?: Record<string, unknown>;
};

export const notificationQueue = new Queue<NotificationJobData>(
	'notification',
	{
		connection: redis as unknown as ConnectionOptions,
		defaultJobOptions: {
			attempts: 3,
			backoff: { type: 'exponential', delay: 2000 },
			removeOnComplete: 100,
			removeOnFail: 200,
		},
	},
);
