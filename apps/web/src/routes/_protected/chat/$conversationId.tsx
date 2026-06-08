import { useForm } from "@tanstack/react-form";
import type { InfiniteData } from "@tanstack/react-query";
import {
	useQueryClient,
	useSuspenseInfiniteQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeft,
	Download,
	FileText,
	Loader2,
	Paperclip,
	Send,
	X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "#/components/ui/avatar";
import { authClient } from "#/lib/auth-client";
import { chatSocket } from "#/lib/chat-socket";
import { cn } from "#/lib/utils";
import {
	type ConversationSummary,
	chatApi,
	chatKeys,
	chatQueries,
	type Message,
	type PaginatedMessages,
} from "#/queries/chat";

export const Route = createFileRoute("/_protected/chat/$conversationId")({
	loader: ({ context, params }) =>
		context.queryClient.prefetchInfiniteQuery(
			chatQueries.messages(params.conversationId),
		),
	component: ConversationPage,
});

// ─── Types ─────────────────────────────────────────────────────────────────────

type DateSeparator = {
	type: "separator";
	dateLabel: string;
	key: string;
};

type ThreadItem = Message | DateSeparator;

function isSeparator(item: ThreadItem): item is DateSeparator {
	return "type" in item && (item as DateSeparator).type === "separator";
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatTime(dateStr: string): string {
	return new Date(dateStr).toLocaleTimeString("en-US", {
		hour: "numeric",
		minute: "2-digit",
	});
}

function formatDateLabel(dateStr: string): string {
	return new Date(dateStr).toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
	});
}

function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes}B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

// ─── Conversation page ────────────────────────────────────────────────────────

function ConversationPage() {
	const { conversationId } = Route.useParams();
	const queryClient = useQueryClient();
	const { data: session } = authClient.useSession();
	const myId = session?.user.id;

	// Resolve conversation metadata from the layout's cache (no single-conv endpoint)
	const conversations =
		queryClient.getQueryData<ConversationSummary[]>(chatKeys.conversations()) ??
		[];
	const conversation =
		conversations.find((c) => c.id === conversationId) ?? null;
	const otherParty = conversation?.otherParty ?? null;

	// Messages — infinite (cursor-based, newest first per page; reversed for display)
	const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
		useSuspenseInfiniteQuery(chatQueries.messages(conversationId));

	const allMessages = data.pages.flatMap((p) => p.data).reverse();

	// IDs present at mount — used to distinguish socket "new" messages from initial load
	const initialIdsRef = useRef<Set<string> | null>(null);
	if (!initialIdsRef.current) {
		initialIdsRef.current = new Set(allMessages.map((m) => m.id));
	}

	// When fetchNextPage adds an older page, mark those IDs as non-new (no slide-in anim)
	const prevPagesLengthRef = useRef(data.pages.length);
	if (data.pages.length !== prevPagesLengthRef.current) {
		for (const page of data.pages.slice(1)) {
			for (const msg of page.data) {
				initialIdsRef.current.add(msg.id);
			}
		}
		prevPagesLengthRef.current = data.pages.length;
	}

	// Scroll
	const scrollRef = useRef<HTMLDivElement>(null);
	const prevScrollHeightRef = useRef(0);
	const prevCountRef = useRef(allMessages.length);

	// Typing
	const [isTyping, setIsTyping] = useState(false);
	const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	// Delete dialog
	const [deleteId, setDeleteId] = useState<string | null>(null);

	// File attachment
	const [pendingFile, setPendingFile] = useState<File | null>(null);
	const [uploadProgress, setUploadProgress] = useState<number | null>(null);

	// ── Socket events ──────────────────────────────────────────────────────────

	useEffect(() => {
		chatSocket.emit("chat:join", { conversationId });

		const handleMessage = (msg: Message) => {
			queryClient.setQueryData(
				chatKeys.messages(msg.conversationId),
				(old: InfiniteData<PaginatedMessages> | undefined) => {
					if (!old) return old;
					const [first, ...rest] = old.pages;
					return {
						...old,
						pages: [{ ...first, data: [msg, ...first.data] }, ...rest],
					};
				},
			);
			void queryClient.invalidateQueries({
				queryKey: chatKeys.conversations(),
			});
		};

		const handleTypingStart = () => setIsTyping(true);
		const handleTypingStop = () => setIsTyping(false);
		const handleError = ({ message }: { message: string }) =>
			toast.error(message);

		chatSocket.on("chat:message", handleMessage);
		chatSocket.on("chat:typing", handleTypingStart);
		chatSocket.on("chat:stop_typing", handleTypingStop);
		chatSocket.on("chat:error", handleError);

		return () => {
			chatSocket.emit("chat:leave", { conversationId });
			chatSocket.off("chat:message", handleMessage);
			chatSocket.off("chat:typing", handleTypingStart);
			chatSocket.off("chat:stop_typing", handleTypingStop);
			chatSocket.off("chat:error", handleError);
			if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
		};
	}, [conversationId, queryClient]);

	// ── Scroll — initial (scroll to bottom once on mount) ──────────────────────

	useEffect(() => {
		if (scrollRef.current) {
			scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []); // intentionally runs once

	// ── Scroll — auto-scroll when near bottom on new message ──────────────────

	useEffect(() => {
		const prev = prevCountRef.current;
		prevCountRef.current = allMessages.length;
		if (allMessages.length > prev && scrollRef.current) {
			const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
			if (scrollHeight - scrollTop - clientHeight < 100) {
				scrollRef.current.scrollTop = scrollHeight;
			}
		}
	}, [allMessages.length]);

	// ── Scroll — restore position after loading older pages ───────────────────

	// biome-ignore lint/correctness/useExhaustiveDependencies: data.pages.length triggers the effect; refs inside are intentionally not deps
	useEffect(() => {
		if (prevScrollHeightRef.current > 0 && scrollRef.current) {
			scrollRef.current.scrollTop =
				scrollRef.current.scrollHeight - prevScrollHeightRef.current;
			prevScrollHeightRef.current = 0;
		}
	}, [data.pages.length]);

	// ── Handlers ──────────────────────────────────────────────────────────────

	const handleLoadMore = () => {
		if (scrollRef.current) {
			prevScrollHeightRef.current = scrollRef.current.scrollHeight;
		}
		void fetchNextPage();
	};

	const handleSend = async (content: string) => {
		if (!content.trim() && !pendingFile) return;

		let filePayload: {
			fileUrl: string;
			fileName: string;
			fileType: string;
		} | null = null;

		if (pendingFile) {
			setUploadProgress(0);
			try {
				filePayload = await chatApi.uploadFile(
					conversationId,
					pendingFile,
					(progress) => setUploadProgress(progress),
				);
				setPendingFile(null);
			} catch {
				toast.error("File upload failed.");
				setUploadProgress(null);
				return;
			}
			setUploadProgress(null);
		}

		chatSocket.emit("chat:message", {
			conversationId,
			...(content.trim() ? { content: content.trim() } : {}),
			...(filePayload ?? {}),
		});

		if (typingTimeoutRef.current) {
			clearTimeout(typingTimeoutRef.current);
			typingTimeoutRef.current = null;
			chatSocket.emit("chat:stop_typing", { conversationId });
		}
	};

	const emitTyping = () => {
		chatSocket.emit("chat:typing", { conversationId });
		if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
		typingTimeoutRef.current = setTimeout(() => {
			chatSocket.emit("chat:stop_typing", { conversationId });
			typingTimeoutRef.current = null;
		}, 1500);
	};

	// ── Thread items (messages + date separators) ─────────────────────────────

	const threadItems: ThreadItem[] = [];
	let lastDateLabel = "";
	for (const msg of allMessages) {
		const label = formatDateLabel(msg.createdAt);
		if (label !== lastDateLabel) {
			threadItems.push({
				type: "separator",
				dateLabel: label,
				key: `sep-${label}`,
			});
			lastDateLabel = label;
		}
		threadItems.push(msg);
	}

	// ── Render ────────────────────────────────────────────────────────────────

	return (
		<div className="flex h-full flex-col overflow-hidden">
			<ConversationHeader otherParty={otherParty} />

			<div
				ref={scrollRef}
				className="flex-1 space-y-1 overflow-y-auto px-4 py-4"
			>
				{/* Load earlier */}
				{hasNextPage && (
					<div className="flex justify-center pb-4">
						<button
							type="button"
							disabled={isFetchingNextPage}
							onClick={handleLoadMore}
							className="flex items-center gap-1.5 text-white/40 text-xs hover:text-white/60 disabled:cursor-wait"
						>
							{isFetchingNextPage ? (
								<Loader2 className="size-3 animate-spin" />
							) : (
								<span>↑</span>
							)}
							{isFetchingNextPage ? "Loading…" : "Load earlier messages"}
						</button>
					</div>
				)}

				{/* Messages — AnimatePresence initial={false} prevents mount animations;
				    only new socket-delivered messages animate in */}
				<AnimatePresence initial={false}>
					{threadItems.map((item) => {
						if (isSeparator(item)) {
							return (
								<div key={item.key} className="flex items-center gap-3 py-3">
									<div className="flex-1 border-white/6 border-t" />
									<span className="shrink-0 text-[10px] text-white/30">
										{item.dateLabel}
									</span>
									<div className="flex-1 border-white/6 border-t" />
								</div>
							);
						}
						const msg = item as Message;
						const isOwn = msg.senderId === myId;
						const isNew = !initialIdsRef.current?.has(msg.id);
						return (
							<motion.div
								key={msg.id}
								initial={isNew ? { opacity: 0, y: 12 } : false}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.22, ease: "easeOut" }}
							>
								<MessageBubble
									message={msg}
									isOwn={isOwn}
									onDeleteRequest={
										isOwn ? () => setDeleteId(msg.id) : undefined
									}
								/>
							</motion.div>
						);
					})}
				</AnimatePresence>

				{/* Typing indicator */}
				<AnimatePresence>
					{isTyping && otherParty && (
						<motion.div
							key="typing"
							initial={{ opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: 8 }}
							transition={{ duration: 0.18 }}
						>
							<TypingIndicator name={otherParty.name ?? "…"} />
						</motion.div>
					)}
				</AnimatePresence>
			</div>

			<CompositionBar
				onSend={handleSend}
				onTyping={emitTyping}
				pendingFile={pendingFile}
				uploadProgress={uploadProgress}
				onFileSelect={(file) => setPendingFile(file)}
				onFileClear={() => setPendingFile(null)}
			/>

			{/* Delete confirm */}
			<AlertDialog
				open={deleteId !== null}
				onOpenChange={(open) => {
					if (!open) setDeleteId(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete message?</AlertDialogTitle>
						<AlertDialogDescription>
							This will permanently delete the message and cannot be undone.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							className="bg-red-600 hover:bg-red-700"
							onClick={() => {
								toast.error("Message deletion is not yet available.");
								setDeleteId(null);
							}}
						>
							Delete
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

// ─── Header ────────────────────────────────────────────────────────────────────

function ConversationHeader({
	otherParty,
}: {
	otherParty: ConversationSummary["otherParty"] | null;
}) {
	const name = otherParty?.name ?? "Conversation";
	const initials = name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);

	return (
		<div className="flex items-center gap-3 border-white/7 border-b px-4 py-3">
			<Link
				to="/chat"
				className="flex items-center text-white/50 hover:text-white md:hidden"
			>
				<ArrowLeft className="size-5" />
			</Link>

			<Avatar className="size-9 shrink-0">
				<AvatarImage src={otherParty?.avatarUrl ?? undefined} />
				<AvatarFallback className="bg-emerald-500/20 font-semibold text-emerald-400 text-xs">
					{initials}
				</AvatarFallback>
			</Avatar>

			<div className="min-w-0 flex-1">
				<div className="flex items-center gap-2">
					<p className="truncate font-semibold text-sm text-white">{name}</p>
					{otherParty?.isOnline && (
						<span className="size-1.5 shrink-0 rounded-full bg-emerald-400" />
					)}
				</div>
				<p className="text-[10px] text-white/30">
					{otherParty?.isOnline ? "Online" : "Offline"}
				</p>
			</div>
		</div>
	);
}

// ─── File attachment ──────────────────────────────────────────────────────────

function FileAttachment({
	fileUrl,
	fileName,
	fileType,
}: {
	fileUrl: string;
	fileName: string | null;
	fileType: string | null;
}) {
	const name = fileName ?? "File";

	if (fileType?.startsWith("image/")) {
		return (
			<a
				href={fileUrl}
				target="_blank"
				rel="noopener noreferrer"
				className="mt-1 block"
			>
				<img
					src={fileUrl}
					alt={name}
					className="max-h-48 max-w-full rounded-lg object-contain"
				/>
			</a>
		);
	}

	return (
		<a
			href={fileUrl}
			target="_blank"
			rel="noopener noreferrer"
			className="mt-1 flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs transition-colors hover:bg-white/15"
		>
			{fileType === "application/pdf" ? (
				<FileText className="size-3.5 shrink-0 text-red-400" />
			) : (
				<Paperclip className="size-3.5 shrink-0 text-white/50" />
			)}
			<span className="min-w-0 flex-1 truncate">{name}</span>
			<Download className="size-3 shrink-0 opacity-50" />
		</a>
	);
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function MessageBubble({
	message,
	isOwn,
	onDeleteRequest,
}: {
	message: Message;
	isOwn: boolean;
	onDeleteRequest?: () => void;
}) {
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: message bubble right-click context menu
		<div
			className={cn(
				"flex items-end gap-2",
				isOwn ? "flex-row-reverse" : "flex-row",
			)}
			onContextMenu={(e) => {
				if (isOwn && onDeleteRequest) {
					e.preventDefault();
					onDeleteRequest();
				}
			}}
		>
			{!isOwn && (
				<Avatar className="size-7 shrink-0">
					<AvatarImage src={message.senderAvatarUrl ?? undefined} />
					<AvatarFallback className="bg-emerald-500/20 font-semibold text-[10px] text-emerald-400">
						{(message.senderName ?? "?")[0]?.toUpperCase()}
					</AvatarFallback>
				</Avatar>
			)}

			<div
				className={cn(
					"max-w-[70%] rounded-2xl px-3.5 py-2 text-sm",
					isOwn
						? "rounded-br-sm bg-emerald-600 text-white"
						: "rounded-bl-sm bg-white/8 text-white/90",
				)}
			>
				{message.deletedAt ? (
					<span className="italic opacity-60">Message deleted</span>
				) : (
					<>
						{message.content && (
							<p className="wrap-break-word whitespace-pre-wrap">
								{message.content}
							</p>
						)}
						{message.fileUrl && (
							<FileAttachment
								fileUrl={message.fileUrl}
								fileName={message.fileName}
								fileType={message.fileType}
							/>
						)}
					</>
				)}
			</div>

			<span className="shrink-0 text-[10px] text-white/30">
				{formatTime(message.createdAt)}
			</span>
		</div>
	);
}

// ─── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator({ name }: { name: string }) {
	return (
		<div className="flex items-center gap-2 px-2 py-1">
			<div className="flex gap-1">
				{[0, 1, 2].map((i) => (
					<motion.div
						key={i}
						className="size-1.5 rounded-full bg-white/40"
						animate={{ y: [0, -4, 0] }}
						transition={{
							duration: 0.6,
							repeat: Number.POSITIVE_INFINITY,
							delay: i * 0.15,
						}}
					/>
				))}
			</div>
			<span className="text-white/40 text-xs">{name} is typing…</span>
		</div>
	);
}

// ─── Composition bar ──────────────────────────────────────────────────────────

const messageSchema = z.object({ content: z.string().max(4000) });

function CompositionBar({
	onSend,
	onTyping,
	pendingFile,
	uploadProgress,
	onFileSelect,
	onFileClear,
}: {
	onSend: (content: string) => Promise<void>;
	onTyping: () => void;
	pendingFile: File | null;
	uploadProgress: number | null;
	onFileSelect: (file: File) => void;
	onFileClear: () => void;
}) {
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const form = useForm({
		defaultValues: { content: "" },
		validators: { onSubmit: messageSchema },
		onSubmit: async ({ value }) => {
			await onSend(value.content);
		},
	});

	const isEmpty = form.useStore((s) => !s.values.content.trim());
	const canSend = !isEmpty || pendingFile !== null;
	const isUploading = uploadProgress !== null;

	const resize = () => {
		const el = textareaRef.current;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
	};

	const submit = async () => {
		if (!canSend || isUploading) return;
		await form.handleSubmit();
		form.reset();
		if (textareaRef.current) {
			textareaRef.current.style.height = "auto";
		}
	};

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				void submit();
			}}
			className="border-white/7 border-t px-4 py-3"
		>
			{/* Pending file chip */}
			<AnimatePresence>
				{pendingFile && (
					<motion.div
						initial={{ opacity: 0, height: 0, marginBottom: 0 }}
						animate={{ opacity: 1, height: "auto", marginBottom: 8 }}
						exit={{ opacity: 0, height: 0, marginBottom: 0 }}
						transition={{ duration: 0.18 }}
						className="overflow-hidden"
					>
						<div className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
							<Paperclip className="size-3.5 shrink-0 text-white/40" />
							<span className="min-w-0 flex-1 truncate text-white/70 text-xs">
								{pendingFile.name}
							</span>
							<span className="shrink-0 text-[10px] text-white/30">
								{formatFileSize(pendingFile.size)}
							</span>
							{isUploading ? (
								<div className="flex items-center gap-1.5">
									<div className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
										<motion.div
											className="h-full rounded-full bg-emerald-500"
											animate={{ width: `${uploadProgress ?? 0}%` }}
											transition={{ duration: 0.1, ease: "linear" }}
										/>
									</div>
									<span className="w-6 shrink-0 text-right text-[10px] text-white/40">
										{uploadProgress}%
									</span>
								</div>
							) : (
								<button
									type="button"
									onClick={onFileClear}
									className="shrink-0 text-white/40 hover:text-white/70"
								>
									<X className="size-3.5" />
								</button>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Input row */}
			<div className="flex items-end gap-2">
				{/* Hidden file input */}
				<input
					ref={fileInputRef}
					type="file"
					className="hidden"
					onChange={(e) => {
						const file = e.target.files?.[0];
						if (file) onFileSelect(file);
						e.target.value = "";
					}}
				/>

				{/* Attachment button */}
				<button
					type="button"
					disabled={isUploading}
					onClick={() => fileInputRef.current?.click()}
					className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white/40 transition-colors hover:bg-white/5 hover:text-white/70 disabled:cursor-not-allowed disabled:opacity-40"
				>
					<Paperclip className="size-4" />
				</button>

				<form.Field name="content">
					{(field) => (
						<textarea
							ref={textareaRef}
							value={field.state.value}
							rows={1}
							placeholder="Type a message…"
							className="max-h-30 flex-1 resize-none rounded-xl bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:ring-1 focus:ring-emerald-500/50"
							onChange={(e) => {
								field.handleChange(e.target.value);
								resize();
								if (e.target.value.trim()) onTyping();
							}}
							onKeyDown={(e) => {
								if (e.key === "Enter" && !e.shiftKey) {
									e.preventDefault();
									void submit();
								}
							}}
						/>
					)}
				</form.Field>

				<button
					type="submit"
					disabled={!canSend || isUploading}
					className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
				>
					{isUploading ? (
						<Loader2 className="size-4 animate-spin" />
					) : (
						<Send className="size-4" />
					)}
				</button>
			</div>
		</form>
	);
}
