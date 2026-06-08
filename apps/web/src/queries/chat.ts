import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

const base = env.VITE_APP_BASE_URL;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ChatParticipant {
	id: string;
	name: string | null;
	avatarUrl: string | null;
	isOnline: boolean;
}

export interface LastMessage {
	content: string | null;
	senderId: string;
	createdAt: string;
}

export interface ConversationSummary {
	id: string;
	otherParty: ChatParticipant;
	lastMessage: LastMessage | null;
	createdAt: string;
	updatedAt: string;
}

export interface ConversationDetail {
	id: string;
	alumniId: string;
	studentId: string;
	alumni: { id: string; name: string; avatarUrl: string | null };
	createdAt: string;
}

export interface Message {
	id: string;
	conversationId: string;
	senderId: string;
	senderName: string | null;
	senderAvatarUrl: string | null;
	content: string | null;
	fileUrl: string | null;
	fileName: string | null;
	fileType: string | null;
	deletedAt: string | null;
	createdAt: string;
}

export interface SendMessagePayload {
	conversationId: string;
	content?: string;
	fileUrl?: string;
	fileName?: string;
	fileType?: string;
}

export interface PaginatedMessages {
	data: Message[];
	meta: { nextCursor: string | null; hasMore: boolean };
}

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const chatKeys = {
	all: ["chat"] as const,
	conversations: () => [...chatKeys.all, "conversations"] as const,
	messages: (conversationId: string) =>
		[...chatKeys.all, "messages", conversationId] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const chatApi = {
	getConversations: (): Promise<ConversationSummary[]> =>
		axios
			.get(`${base}/api/chat/conversations`, { withCredentials: true })
			.then((r) => r.data.data),

	// Idempotent — returns existing conversation if one already exists (200) or creates a new one (201)
	getOrCreate: (alumniId: string): Promise<ConversationDetail> =>
		axios
			.post(
				`${base}/api/chat/conversations`,
				{ alumniId },
				{ withCredentials: true },
			)
			.then((r) => r.data.data),

	getMessages: (
		conversationId: string,
		params?: { before?: string; limit?: number },
	): Promise<PaginatedMessages> =>
		axios
			.get(`${base}/api/chat/conversations/${conversationId}/messages`, {
				params,
				withCredentials: true,
			})
			.then((r) => r.data),

	uploadFile: (
		conversationId: string,
		file: File,
		onProgress?: (percent: number) => void,
	): Promise<{ fileUrl: string; fileName: string; fileType: string }> => {
		const form = new FormData();
		form.append("file", file);
		return axios
			.post(`${base}/api/chat/conversations/${conversationId}/files`, form, {
				withCredentials: true,
				headers: { "Content-Type": "multipart/form-data" },
				onUploadProgress: (event) => {
					if (onProgress && event.total) {
						onProgress(Math.round((event.loaded / event.total) * 100));
					}
				},
			})
			.then((r) => r.data);
	},
};

// ─── Query options ────────────────────────────────────────────────────────────

export const chatQueries = {
	conversations: () =>
		queryOptions({
			queryKey: chatKeys.conversations(),
			queryFn: () => chatApi.getConversations(),
			staleTime: 10_000,
		}),

	messages: (conversationId: string) =>
		infiniteQueryOptions({
			queryKey: chatKeys.messages(conversationId),
			queryFn: ({ pageParam }) =>
				chatApi.getMessages(conversationId, {
					before: pageParam as string | undefined,
					limit: 30,
				}),
			initialPageParam: undefined as string | undefined,
			getNextPageParam: (lastPage) => lastPage.meta.nextCursor ?? undefined,
		}),
};
