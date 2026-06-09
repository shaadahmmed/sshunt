import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
	BookOpen,
	FileText,
	Home,
	LogOut,
	MessageSquare,
	Settings,
	Users,
} from "lucide-react";
import { motion } from "motion/react";
import { NotificationBell } from "#/components/layout/notification-bell";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "#/components/ui/avatar";
import { authClient } from "#/lib/auth-client";
import { cn } from "#/lib/utils";
import { authKeys } from "#/queries/auth";

const NAV = [
	{
		label: "Home",
		to: "/home",
		icon: Home,
		isActive: (p: string) => p === "/home",
	},
	{
		label: "Browse Scholarships",
		to: "/scholarships",
		icon: BookOpen,
		isActive: (p: string) =>
			p === "/scholarships" || p.startsWith("/scholarships/"),
	},
	{
		label: "My Applications",
		to: "/applications",
		icon: FileText,
		isActive: (p: string) =>
			p === "/applications" || p.startsWith("/applications/"),
	},
	{
		label: "Chat",
		to: "/chat",
		icon: MessageSquare,
		isActive: (p: string) => p === "/chat" || p.startsWith("/chat/"),
	},
	{
		label: "Alumni",
		to: "/alumni",
		icon: Users,
		isActive: (p: string) => p === "/alumni" || p.startsWith("/alumni/"),
	},
	{
		label: "Profile",
		to: "/profile",
		icon: Settings,
		isActive: (p: string) => p.startsWith("/profile"),
	},
] as const;

export function StudentSidebar() {
	const router = useRouter();
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const { data: session } = authClient.useSession();

	const name = session?.user.name ?? "";
	const initials =
		name
			.split(" ")
			.map((n) => n[0])
			.join("")
			.toUpperCase()
			.slice(0, 2) || "S";

	async function handleSignOut() {
		await authClient.signOut();
		router.options.context.queryClient.removeQueries({ queryKey: authKeys.session });
		router.navigate({ to: "/" });
	}

	return (
		<motion.aside
			initial={{ x: -256, opacity: 0 }}
			animate={{ x: 0, opacity: 1 }}
			transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
			className="fixed top-0 left-0 z-20 flex h-full w-64 flex-col border-white/6 border-r bg-[#060e0f]"
		>
			{/* User identity */}
			<div className="relative flex flex-col items-center gap-3 px-6 py-8">
				<div className="absolute top-3 right-3">
					<NotificationBell />
				</div>
				<Avatar className="size-16 shadow-[0_0_20px_rgba(52,211,153,0.3)]">
					<AvatarImage
						src={session?.user.image ?? undefined}
						alt={name}
					/>
					<AvatarFallback className="bg-linear-to-br from-emerald-500 to-emerald-700 font-bold text-lg text-white">
						{initials}
					</AvatarFallback>
				</Avatar>
				<div className="w-full text-center">
					<p className="truncate font-semibold text-sm text-white">{name}</p>
					{session?.user.email && (
						<p className="truncate text-white/40 text-xs">
							{session.user.email}
						</p>
					)}
				</div>
			</div>

			<div className="mx-4 border-white/6 border-t" />

			{/* Navigation */}
			<nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
				{NAV.map((item) => {
					const active = item.isActive(pathname);
					return (
						<Link
							key={item.label}
							to={item.to as never}
							className={cn(
								"relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
								active
									? "bg-emerald-500/10 text-emerald-400"
									: "text-white/50 hover:bg-white/5 hover:text-white/80",
							)}
						>
							{active && (
								<motion.div
									layoutId="student-sidebar-active-bar"
									className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-r bg-emerald-400 shadow-[0_0_8px_#34d399]"
									transition={{ type: "spring", stiffness: 380, damping: 30 }}
								/>
							)}
							<item.icon className="size-4 shrink-0" />
							{item.label}
						</Link>
					);
				})}
			</nav>

			{/* Sign out */}
			<div className="mx-4 border-white/10 border-t pt-3 pb-4">
				<button
					type="button"
					onClick={handleSignOut}
					className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/50 transition-colors hover:bg-white/5 hover:text-white/80"
				>
					<LogOut className="size-4 shrink-0" />
					Sign out
				</button>
			</div>
		</motion.aside>
	);
}
