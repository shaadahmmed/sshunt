import { useSuspenseQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { MessageSquare, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "#/components/ui/avatar";
import { authClient } from "#/lib/auth-client";
import { chatSocket } from "#/lib/chat-socket";
import { type ConversationSummary, chatQueries } from "#/queries/chat";

export const Route = createFileRoute("/_protected/chat")({
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(chatQueries.conversations()),
	component: ChatLayout,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatRelativeTime(dateStr: string): string {
	const diffMs = Date.now() - new Date(dateStr).getTime();
	const diffMins = Math.floor(diffMs / 60_000);
	const diffHours = Math.floor(diffMs / 3_600_000);
	const diffDays = Math.floor(diffMs / 86_400_000);

	if (diffMins < 1) return "now";
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays === 1) return "Yesterday";
	return new Date(dateStr).toLocaleDateString("en-US", {
		day: "numeric",
		month: "short",
	});
}

// ─── Animation variants ───────────────────────────────────────────────────────

const sidebarContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.045 } },
};

const sidebarItem = {
	hidden: { opacity: 0, x: -14 },
	show: { opacity: 1, x: 0, transition: { duration: 0.28 } },
};

// ─── Layout ───────────────────────────────────────────────────────────────────

function ChatLayout() {
	const { data: conversations } = useSuspenseQuery(chatQueries.conversations());
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	const activeId = pathname.match(/^\/chat\/([^/]+)/)?.[1] ?? null;

	useEffect(() => {
		chatSocket.connect();
		return () => {
			chatSocket.disconnect();
		};
	}, []);

	return (
		<div className="flex h-full overflow-hidden">
			<ConversationSidebar conversations={conversations} activeId={activeId} />
			<AnimatePresence mode="wait">
				<motion.div
					key={activeId ?? "index"}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={{ duration: 0.18 }}
					className="flex flex-1 flex-col overflow-hidden"
				>
					<Outlet />
				</motion.div>
			</AnimatePresence>
		</div>
	);
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function ConversationSidebar({
	conversations,
	activeId,
}: {
	conversations: ConversationSummary[];
	activeId: string | null;
}) {
	const [query, setQuery] = useState("");
	const { data: session } = authClient.useSession();

	const isAlumni =
		(session?.user as { role?: string } | undefined)?.role === "alumni";
	const otherPartyRole = isAlumni ? "Student" : "Alumni";

	const filtered = conversations.filter((c) =>
		(c.otherParty.name ?? "").toLowerCase().includes(query.toLowerCase()),
	);

	return (
		<aside className="flex w-72 shrink-0 flex-col border-white/7 border-r bg-white/2">
			<div className="px-4 pt-5 pb-3">
				<p className="mb-3 font-semibold text-sm text-white">Messages</p>
				<div className="relative">
					<Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-white/30" />
					<input
						type="text"
						placeholder="Search conversations…"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						className="w-full rounded-lg bg-white/5 py-2 pr-3 pl-9 text-sm text-white outline-none placeholder:text-white/30 focus:ring-1 focus:ring-emerald-500/50"
					/>
				</div>
			</div>

			<div className="mx-4 border-white/6 border-t" />

			<div className="flex-1 overflow-y-auto">
				{conversations.length === 0 ? (
					<EmptySidebar />
				) : filtered.length === 0 ? (
					<p className="px-4 py-10 text-center text-sm text-white/30">
						No results for &ldquo;{query}&rdquo;
					</p>
				) : (
					<motion.ul
						variants={sidebarContainer}
						initial="hidden"
						animate="show"
						className="py-2"
					>
						{filtered.map((conv) => (
							<motion.li key={conv.id} variants={sidebarItem}>
								<ConversationListItem
									conversation={conv}
									isActive={conv.id === activeId}
									otherPartyRole={otherPartyRole}
								/>
							</motion.li>
						))}
					</motion.ul>
				)}
			</div>
		</aside>
	);
}

// ─── List item ────────────────────────────────────────────────────────────────

function ConversationListItem({
	conversation,
	isActive,
	otherPartyRole,
}: {
	conversation: ConversationSummary;
	isActive: boolean;
	otherPartyRole: string;
}) {
	const { otherParty, lastMessage, updatedAt } = conversation;
	const name = otherParty.name ?? "Unknown";
	const initials = name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);

	const preview = lastMessage
		? lastMessage.content
			? lastMessage.content.slice(0, 40)
			: "📎 File"
		: "No messages yet";

	return (
		<Link
			to="/chat/$conversationId"
			params={{ conversationId: conversation.id }}
			className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/4"
		>
			{isActive && (
				<motion.div
					layoutId="active-conversation"
					className="absolute inset-0 bg-emerald-500/8"
					transition={{ type: "spring", stiffness: 400, damping: 32 }}
				/>
			)}
			{isActive && (
				<div className="absolute top-1/2 left-0 h-6 w-0.5 -translate-y-1/2 rounded-r bg-emerald-400 shadow-[0_0_6px_#34d399]" />
			)}
			<div className="relative z-10 flex min-w-0 flex-1 items-center gap-3">
				<Avatar className="size-9 shrink-0">
					<AvatarImage src={otherParty.avatarUrl ?? undefined} />
					<AvatarFallback className="bg-emerald-500/20 font-semibold text-emerald-400 text-xs">
						{initials}
					</AvatarFallback>
				</Avatar>
				<div className="min-w-0 flex-1">
					<div className="flex items-center justify-between gap-2">
						<p className="truncate font-medium text-sm text-white">{name}</p>
						<span className="shrink-0 text-[10px] text-white/30">
							{formatRelativeTime(updatedAt)}
						</span>
					</div>
					<div className="mt-0.5 flex items-center gap-1.5">
						<span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 font-medium text-[10px] text-emerald-400">
							{otherPartyRole}
						</span>
						<p className="truncate text-white/40 text-xs">{preview}</p>
					</div>
				</div>
			</div>
		</Link>
	);
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptySidebar() {
	return (
		<div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
			<MessageSquare className="size-8 text-white/15" />
			<p className="font-medium text-sm text-white/50">No conversations yet.</p>
			<p className="text-white/30 text-xs">
				Browse alumni profiles to start a conversation.
			</p>
			<Link
				to={"/alumni" as never}
				className="mt-1 text-emerald-400 text-sm hover:text-emerald-300"
			>
				Browse Alumni →
			</Link>
		</div>
	);
}
