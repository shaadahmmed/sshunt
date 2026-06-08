import type { Namespace } from "socket.io";

export function registerNotificationHandlers(ns: Namespace): void {
	ns.on("connection", (socket) => {
		const { userId } = socket.data as { userId: string };

		// join personal room so the notification worker can target this user
		socket.join(userId);

		socket.on("disconnect", () => {
			socket.leave(userId);
		});
	});
}
