import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
	BadgeCheck,
	Bell,
	BellOff,
	Clock,
	FileCheck,
	FileX,
	Inbox,
	ShieldX,
	X,
} from "lucide-react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "#/components/ui/popover";
import { notifSocket } from "#/lib/notif-socket";
import { cn } from "#/lib/utils";
import {
	type Notification,
	type NotificationType,
	notificationApi,
	notificationKeys,
	notificationQueries,
	type PaginatedNotifications,
} from "#/queries/notification";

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

function getNotificationHref(notification: Notification): string | null {
	const meta = notification.metadata as Record<string, string> | null;
	switch (notification.type) {
		case "application_accepted":
		case "application_rejected":
		case "document_requested":
			return meta?.applicationId
				? `/applications/${meta.applicationId}`
				: "/applications";
		case "document_submitted":
			return meta?.applicationId
				? `/agency/applications/${meta.applicationId}`
				: "/agency/applications";
		case "agency_approved":
		case "agency_rejected":
			return "/agency/dashboard";
		default:
			return null;
	}
}

// ─── Animation variants ───────────────────────────────────────────────────────

const listContainer = {
	hidden: {},
	show: { transition: { staggerChildren: 0.04 } },
};

const listItem = {
	hidden: { opacity: 0, x: 10 },
	show: { opacity: 1, x: 0, transition: { duration: 0.22 } },
};

// ─── Bell ─────────────────────────────────────────────────────────────────────

export function NotificationBell() {
	const [open, setOpen] = useState(false);
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const controls = useAnimationControls();
	const prevCountRef = useRef<number | undefined>(undefined);

	const { data } = useQuery(notificationQueries.recent());
	const notifications = data?.data ?? [];
	const unreadCount = data?.meta.unreadCount ?? 0;

	// Bell wiggle when unread count increases
	useEffect(() => {
		if (
			prevCountRef.current !== undefined &&
			unreadCount > prevCountRef.current
		) {
			void controls.start({
				rotate: [0, -15, 14, -10, 8, -5, 0],
				transition: { duration: 0.5 },
			});
		}
		prevCountRef.current = unreadCount;
	}, [unreadCount, controls]);

	// Socket: connect, receive push, disconnect
	useEffect(() => {
		notifSocket.connect();

		const handleNotification = (incoming: Notification) => {
			queryClient.setQueryData(
				notificationKeys.list({ limit: 20 }),
				(old: PaginatedNotifications | undefined) => {
					if (!old) return old;
					return {
						...old,
						data: [incoming, ...old.data.slice(0, 19)],
						meta: { ...old.meta, unreadCount: old.meta.unreadCount + 1 },
					};
				},
			);

			const href = getNotificationHref(incoming);
			toast(incoming.title, {
				description: incoming.body,
				...(href
					? {
							action: {
								label: "View",
								onClick: () => void navigate({ to: href as never }),
							},
						}
					: {}),
			});
		};

		notifSocket.on("notification", handleNotification);

		return () => {
			notifSocket.off("notification", handleNotification);
			notifSocket.disconnect();
		};
	}, [queryClient, navigate]);

	const markAllMutation = useMutation({
		mutationFn: () => notificationApi.markAllRead(),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
	});

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="relative size-8 text-white/50 hover:bg-white/5 hover:text-white/80"
				>
					<motion.div animate={controls}>
						<Bell className="size-4" />
					</motion.div>
					<AnimatePresence>
						{unreadCount > 0 && (
							<motion.span
								key="badge"
								initial={{ scale: 0 }}
								animate={{ scale: 1 }}
								exit={{ scale: 0 }}
								transition={{ type: "spring", stiffness: 500, damping: 22 }}
								className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-emerald-500 font-bold text-[10px] text-white"
							>
								{unreadCount > 99 ? "99+" : unreadCount}
							</motion.span>
						)}
					</AnimatePresence>
				</Button>
			</PopoverTrigger>

			<PopoverContent
				side="right"
				align="start"
				sideOffset={8}
				className="w-80 p-0"
			>
				<NotificationPanel
					notifications={notifications}
					unreadCount={unreadCount}
					onMarkAllRead={() => markAllMutation.mutate()}
					isMarkingAll={markAllMutation.isPending}
					onClose={() => setOpen(false)}
				/>
			</PopoverContent>
		</Popover>
	);
}

// ─── Panel ────────────────────────────────────────────────────────────────────

function NotificationPanel({
	notifications,
	unreadCount,
	onMarkAllRead,
	isMarkingAll,
	onClose,
}: {
	notifications: Notification[];
	unreadCount: number;
	onMarkAllRead: () => void;
	isMarkingAll: boolean;
	onClose: () => void;
}) {
	return (
		<div className="flex flex-col">
			<div className="flex items-center justify-between border-white/7 border-b px-4 py-3">
				<p className="font-semibold text-sm text-white">Notifications</p>
				{unreadCount > 0 && (
					<button
						type="button"
						disabled={isMarkingAll}
						onClick={onMarkAllRead}
						className="text-emerald-400 text-xs transition-colors hover:text-emerald-300 disabled:opacity-50"
					>
						Mark all read
					</button>
				)}
			</div>

			<div className="max-h-100 overflow-y-auto">
				{notifications.length === 0 ? (
					<div className="flex flex-col items-center gap-2 py-12 text-center">
						<BellOff className="size-8 text-white/15" />
						<p className="text-sm text-white/40">You&apos;re all caught up.</p>
					</div>
				) : (
					<motion.div variants={listContainer} initial="hidden" animate="show">
						{notifications.map((n) => (
							<motion.div key={n.id} variants={listItem}>
								<NotificationItem notification={n} onClose={onClose} />
							</motion.div>
						))}
					</motion.div>
				)}
			</div>
		</div>
	);
}

// ─── Notification item ────────────────────────────────────────────────────────

function NotificationItem({
	notification,
	onClose,
}: {
	notification: Notification;
	onClose: () => void;
}) {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	const markReadMutation = useMutation({
		mutationFn: () => notificationApi.markRead(notification.id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
	});

	const deleteMutation = useMutation({
		mutationFn: () => notificationApi.delete(notification.id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
	});

	const href = getNotificationHref(notification);

	function handleClick() {
		if (!notification.isRead) markReadMutation.mutate();
		if (href) {
			void navigate({ to: href as never });
			onClose();
		}
	}

	return (
		<div className="group relative">
			<button
				type="button"
				onClick={handleClick}
				className={cn(
					"flex w-full gap-3 border-l-2 px-4 py-3 text-left transition-colors duration-250 hover:bg-white/4",
					notification.isRead
						? "border-transparent"
						: "border-emerald-500 bg-emerald-500/5",
				)}
			>
				<div className="mt-0.5 shrink-0">
					<NotificationIcon type={notification.type} />
				</div>
				<div className="min-w-0 flex-1">
					<p
						className={cn(
							"text-sm text-white",
							!notification.isRead && "font-medium",
						)}
					>
						{notification.title}
					</p>
					<p className="mt-0.5 line-clamp-2 text-white/50 text-xs">
						{notification.body}
					</p>
					<p className="mt-1 text-[11px] text-white/30">
						{formatRelativeTime(notification.createdAt)}
					</p>
				</div>
			</button>

			{/* Delete — visible on group hover */}
			<button
				type="button"
				onClick={(e) => {
					e.stopPropagation();
					deleteMutation.mutate();
				}}
				className="absolute top-2 right-2 hidden rounded p-0.5 text-white/30 transition-colors hover:text-white/70 group-hover:block"
			>
				<X className="size-3" />
			</button>
		</div>
	);
}

// ─── Notification icon ────────────────────────────────────────────────────────

function NotificationIcon({ type }: { type: NotificationType }) {
	switch (type) {
		case "application_accepted":
			return <FileCheck className="size-4 text-emerald-500" />;
		case "application_rejected":
			return <FileX className="size-4 text-red-500" />;
		case "document_requested":
			return <Clock className="size-4 text-amber-500" />;
		case "document_submitted":
			return <Inbox className="size-4 text-violet-500" />;
		case "agency_approved":
			return <BadgeCheck className="size-4 text-emerald-500" />;
		case "agency_rejected":
			return <ShieldX className="size-4 text-red-500" />;
		default:
			return <Bell className="size-4 text-white/40" />;
	}
}
