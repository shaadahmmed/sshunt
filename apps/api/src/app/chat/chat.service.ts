import { and, desc, eq, inArray, isNull, lt, or } from "drizzle-orm";
import createHttpError from "http-errors";
import db from "@/db";
import { user } from "@/db/schema/auth";
import { conversations, messages } from "@/db/schema/chat";
import { userProfiles } from "@/db/schema/user";
import { redis } from "@/lib/redis";
import type { GetMessagesQueryType } from "./chat.schema";

const PRESENCE_PREFIX = "alumni:presence:";

async function getPresence(userIds: string[]): Promise<Record<string, boolean>> {
	if (userIds.length === 0) return {};
	const keys = userIds.map((id) => `${PRESENCE_PREFIX}${id}`);
	const values = await redis.mget(...keys);
	return Object.fromEntries(userIds.map((id, i) => [id, values[i] === "1"]));
}

export async function startConversation(studentId: string, alumniId: string) {
	if (studentId === alumniId) {
		throw createHttpError(400, "Cannot start a conversation with yourself");
	}

	const [profile] = await db
		.select({ isAlumni: userProfiles.isAlumni, name: user.name, avatarUrl: userProfiles.avatarUrl })
		.from(userProfiles)
		.innerJoin(user, eq(user.id, userProfiles.userId))
		.where(eq(userProfiles.userId, alumniId));

	if (!profile) throw createHttpError(404, "User not found");
	if (!profile.isAlumni) throw createHttpError(404, "User is not an alumni");

	const [existing] = await db
		.select()
		.from(conversations)
		.where(
			and(
				eq(conversations.alumniId, alumniId),
				eq(conversations.studentId, studentId),
				isNull(conversations.deletedAt),
			),
		);

	if (existing) {
		return {
			conversation: {
				id: existing.id,
				alumniId,
				studentId,
				alumni: { id: alumniId, name: profile.name, avatarUrl: profile.avatarUrl },
				createdAt: existing.createdAt,
			},
			isNew: false,
		};
	}

	const result = await db.insert(conversations).values({ alumniId, studentId }).returning();
	const created = result[0];
	if (!created) throw createHttpError(500, "Failed to create conversation");

	return {
		conversation: {
			id: created.id,
			alumniId,
			studentId,
			alumni: { id: alumniId, name: profile.name, avatarUrl: profile.avatarUrl },
			createdAt: created.createdAt,
		},
		isNew: true,
	};
}

export async function listConversations(userId: string) {
	const rows = await db
		.select()
		.from(conversations)
		.where(
			and(
				or(eq(conversations.alumniId, userId), eq(conversations.studentId, userId)),
				isNull(conversations.deletedAt),
			),
		)
		.orderBy(desc(conversations.updatedAt));

	if (rows.length === 0) return [];

	const otherPartyIds = rows.map((r) => (r.alumniId === userId ? r.studentId : r.alumniId));
	const uniqueIds = [...new Set(otherPartyIds)];

	const partyRows = await db
		.select({ id: user.id, name: user.name, avatarUrl: userProfiles.avatarUrl })
		.from(user)
		.leftJoin(userProfiles, eq(userProfiles.userId, user.id))
		.where(inArray(user.id, uniqueIds));

	const partyMap = Object.fromEntries(partyRows.map((r) => [r.id, r]));

	const convIds = rows.map((r) => r.id);
	const recentMessages = await db
		.select()
		.from(messages)
		.where(and(inArray(messages.conversationId, convIds), isNull(messages.deletedAt)))
		.orderBy(desc(messages.createdAt));

	const lastMessageMap: Record<string, (typeof recentMessages)[0]> = {};
	for (const msg of recentMessages) {
		if (!lastMessageMap[msg.conversationId]) {
			lastMessageMap[msg.conversationId] = msg;
		}
	}

	const presence = await getPresence(uniqueIds);

	return rows.map((r) => {
		const otherPartyId = r.alumniId === userId ? r.studentId : r.alumniId;
		const party = partyMap[otherPartyId];
		const lastMsg = lastMessageMap[r.id];
		return {
			id: r.id,
			otherParty: {
				id: otherPartyId,
				name: party?.name ?? null,
				avatarUrl: party?.avatarUrl ?? null,
				isOnline: presence[otherPartyId] ?? false,
			},
			lastMessage: lastMsg
				? { content: lastMsg.content, createdAt: lastMsg.createdAt, senderId: lastMsg.senderId }
				: null,
			createdAt: r.createdAt,
			updatedAt: r.updatedAt,
		};
	});
}

export async function getMessages(userId: string, conversationId: string, query: GetMessagesQueryType) {
	const { before, limit } = query;

	const [conv] = await db
		.select()
		.from(conversations)
		.where(and(eq(conversations.id, conversationId), isNull(conversations.deletedAt)));

	if (!conv) throw createHttpError(404, "Conversation not found");
	if (conv.alumniId !== userId && conv.studentId !== userId) {
		throw createHttpError(403, "Not a party in this conversation");
	}

	const conditions = and(
		eq(messages.conversationId, conversationId),
		isNull(messages.deletedAt),
		before ? lt(messages.createdAt, new Date(before)) : undefined,
	);

	const rows = await db
		.select({
			id: messages.id,
			senderId: messages.senderId,
			content: messages.content,
			fileUrl: messages.fileUrl,
			fileName: messages.fileName,
			fileType: messages.fileType,
			createdAt: messages.createdAt,
		})
		.from(messages)
		.where(conditions)
		.orderBy(desc(messages.createdAt))
		.limit(limit + 1);

	const hasMore = rows.length > limit;
	const batch = hasMore ? rows.slice(0, limit) : rows;

	const senderIds = [...new Set(batch.map((r) => r.senderId))];
	const senders =
		senderIds.length > 0
			? await db
					.select({ id: user.id, name: user.name, avatarUrl: userProfiles.avatarUrl })
					.from(user)
					.leftJoin(userProfiles, eq(userProfiles.userId, user.id))
					.where(inArray(user.id, senderIds))
			: [];

	const senderMap = Object.fromEntries(senders.map((s) => [s.id, s]));

	const data = batch.map((r) => ({
		...r,
		senderName: senderMap[r.senderId]?.name ?? null,
		senderAvatarUrl: senderMap[r.senderId]?.avatarUrl ?? null,
	}));

	const lastItem = batch[batch.length - 1];
	const nextCursor = hasMore && lastItem ? lastItem.createdAt.toISOString() : null;

	return { data, meta: { hasMore, nextCursor } };
}

export async function verifyChatParty(userId: string, conversationId: string) {
	const [conv] = await db
		.select()
		.from(conversations)
		.where(and(eq(conversations.id, conversationId), isNull(conversations.deletedAt)));

	if (!conv) throw createHttpError(404, "Conversation not found");
	if (conv.alumniId !== userId && conv.studentId !== userId) {
		throw createHttpError(403, "Not a party in this conversation");
	}

	return conv;
}

export async function uploadChatFileService(
	userId: string,
	conversationId: string,
	cloudinaryUrl: string,
	fileName: string,
	fileType: string,
) {
	await verifyChatParty(userId, conversationId);
	return { fileUrl: cloudinaryUrl, fileName, fileType };
}
