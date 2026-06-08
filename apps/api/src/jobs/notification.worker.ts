import type { ConnectionOptions } from "bullmq";
import { Worker } from "bullmq";
import db from "@/db";
import { notifications } from "@/db/schema/notification";
import type { NotificationJobData } from "@/lib/queues/notification.queue";
import { redis } from "@/lib/redis";
import { getIO } from "@/sockets";

export const notificationWorker = new Worker<NotificationJobData>(
	"notification",
	async (job) => {
		const { userId, type, title, body, metadata } = job.data;

		const [notification] = await db
			.insert(notifications)
			.values({ userId, type, title, body, metadata })
			.returning();

		const io = getIO();
		if (io) {
			io.of("/notifications").to(userId).emit("notification", notification);
		}
	},
	{
		connection: redis as unknown as ConnectionOptions,
		concurrency: 10,
	},
);

notificationWorker.on("failed", (job, err) => {
	console.error(
		`[notification-worker] job ${job?.id} (${job?.data.type}) failed:`,
		err.message,
	);
});
