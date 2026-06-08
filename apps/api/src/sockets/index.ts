import type { IncomingMessage } from "node:http";
import type { Server as HttpServer } from "node:http";
import { fromNodeHeaders } from "better-auth/node";
import { createAdapter } from "@socket.io/redis-adapter";
import { Server } from "socket.io";
import { env } from "@/env";
import { auth } from "@/lib/auth";
import { redis } from "@/lib/redis";
import { registerChatHandlers } from "./chat";
import { registerNotificationHandlers } from "./notifications";

let _io: Server | null = null;

export function getIO(): Server | null {
	return _io;
}

async function socketAuthMiddleware(
	socket: { request: IncomingMessage; data: Record<string, unknown> },
	next: (err?: Error) => void,
): Promise<void> {
	const session = await auth.api.getSession({
		headers: fromNodeHeaders(socket.request.headers),
	});
	if (!session) return next(new Error("Unauthorized"));
	socket.data.userId = session.user.id;
	next();
}

export function initSocketIO(httpServer: HttpServer): Server {
	_io = new Server(httpServer, {
		cors: {
			origin: env.ORIGIN,
			credentials: true,
		},
	});

	const pubClient = redis;
	const subClient = redis.duplicate();
	_io.adapter(createAdapter(pubClient, subClient));

	const notificationsNS = _io.of("/notifications");
	notificationsNS.use(socketAuthMiddleware);
	registerNotificationHandlers(notificationsNS);

	const chatNS = _io.of("/chat");
	chatNS.use(socketAuthMiddleware);
	registerChatHandlers(chatNS);

	return _io;
}
