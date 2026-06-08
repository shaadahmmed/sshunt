import { and, eq, isNull } from "drizzle-orm";
import type { Namespace } from "socket.io";
import db from "@/db";
import { user } from "@/db/schema/auth";
import { conversations, messages } from "@/db/schema/chat";
import { userProfiles } from "@/db/schema/user";
import { redis } from "@/lib/redis";

const PRESENCE_PREFIX = "alumni:presence:";

interface ChatMessagePayload {
	conversationId: string;
	content?: string;
	fileUrl?: string;
	fileName?: string;
	fileType?: string;
}

interface ConversationPayload {
	conversationId: string;
}

export function registerChatHandlers(ns: Namespace): void {
	ns.on("connection", async (socket) => {
		const { userId } = socket.data as { userId: string };

		await redis.set(`${PRESENCE_PREFIX}${userId}`, "1");

		socket.on("chat:join", async ({ conversationId }: ConversationPayload) => {
			const [conv] = await db
				.select()
				.from(conversations)
				.where(and(eq(conversations.id, conversationId), isNull(conversations.deletedAt)));

			if (!conv) {
				socket.emit("chat:error", { message: "Conversation not found" });
				return;
			}
			if (conv.alumniId !== userId && conv.studentId !== userId) {
				socket.emit("chat:error", { message: "Not a party in this conversation" });
				return;
			}

			socket.join(`conversation:${conversationId}`);
		});

		socket.on("chat:leave", ({ conversationId }: ConversationPayload) => {
			socket.leave(`conversation:${conversationId}`);
		});

		socket.on("chat:message", async (payload: ChatMessagePayload) => {
			const { conversationId, content, fileUrl, fileName, fileType } = payload;

			if (!content && !fileUrl) {
				socket.emit("chat:error", { message: "content or fileUrl is required" });
				return;
			}

			const [conv] = await db
				.select()
				.from(conversations)
				.where(and(eq(conversations.id, conversationId), isNull(conversations.deletedAt)));

			if (!conv) {
				socket.emit("chat:error", { message: "Conversation not found" });
				return;
			}
			if (conv.alumniId !== userId && conv.studentId !== userId) {
				socket.emit("chat:error", { message: "Not authorized" });
				return;
			}

			const msgResult = await db
				.insert(messages)
				.values({ conversationId, senderId: userId, content, fileUrl, fileName, fileType })
				.returning();
			const msg = msgResult[0];
			if (!msg) {
				socket.emit("chat:error", { message: "Failed to send message" });
				return;
			}

			const [sender] = await db
				.select({ name: user.name, avatarUrl: userProfiles.avatarUrl })
				.from(user)
				.leftJoin(userProfiles, eq(userProfiles.userId, user.id))
				.where(eq(user.id, userId));

			await db
				.update(conversations)
				.set({ updatedAt: new Date() })
				.where(eq(conversations.id, conversationId));

			ns.to(`conversation:${conversationId}`).emit("chat:message", {
				id: msg.id,
				conversationId,
				senderId: userId,
				senderName: sender?.name ?? null,
				senderAvatarUrl: sender?.avatarUrl ?? null,
				content: msg.content ?? null,
				fileUrl: msg.fileUrl ?? null,
				fileName: msg.fileName ?? null,
				fileType: msg.fileType ?? null,
				createdAt: msg.createdAt,
			});
		});

		socket.on("chat:typing", ({ conversationId }: ConversationPayload) => {
			socket.to(`conversation:${conversationId}`).emit("chat:typing", { userId, conversationId });
		});

		socket.on("chat:stop_typing", ({ conversationId }: ConversationPayload) => {
			socket
				.to(`conversation:${conversationId}`)
				.emit("chat:stop_typing", { userId, conversationId });
		});

		socket.on("disconnect", async () => {
			await redis.del(`${PRESENCE_PREFIX}${userId}`);
		});
	});
}
