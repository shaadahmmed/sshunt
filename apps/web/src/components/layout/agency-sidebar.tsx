import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
	BookOpen,
	BookText,
	FileText,
	LayoutDashboard,
	LogOut,
	MessageSquare,
	PlusCircle,
	Settings,
} from "lucide-react";
import { motion } from "motion/react";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "#/components/ui/avatar";
import { authClient } from "#/lib/auth-client";
import type { AgencyProfile } from "#/lib/types";
import { cn } from "#/lib/utils";
import { authKeys } from "#/queries/auth";

interface AgencySidebarProps {
	profile: AgencyProfile;
}

const NAV = [
	{
		label: "Dashboard",
		to: "/agency/dashboard",
		icon: LayoutDashboard,
		isActive: (p: string) => p === "/agency/dashboard",
	},
	{
		label: "Post Scholarship",
		to: "/agency/scholarship/create",
		icon: PlusCircle,
		isActive: (p: string) => p.startsWith("/agency/scholarship/create"),
	},
	{
		label: "My Scholarships",
		to: "/agency/scholarship",
		icon: BookOpen,
		isActive: (p: string) =>
			p === "/agency/scholarship" ||
			(p.startsWith("/agency/scholarship") && !p.includes("/applications")),
	},
	{
		label: "Applications",
		to: "/agency/scholarship",
		icon: FileText,
		isActive: (p: string) => p.includes("/applications"),
	},
	{
		label: "Blogs",
		to: "/agency/blogs",
		icon: BookText,
		isActive: (p: string) => p.startsWith("/agency/blogs"),
	},
	{
		label: "Messages",
		to: "/agency/messages",
		icon: MessageSquare,
		isActive: (p: string) => p.startsWith("/agency/messages"),
	},
	{
		label: "Profile",
		to: "/agency/profile",
		icon: Settings,
		isActive: (p: string) => p.startsWith("/agency/profile"),
	},
] as const;

export function AgencySidebar({ profile }: AgencySidebarProps) {
	const router = useRouter();
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	const displayName = profile.agencyName ?? profile.name;
	const initials = displayName
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);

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
			className="fixed top-0 left-0 z-20 flex h-full w-64 flex-col border-r border-white/[0.06] bg-[#060e0f]"
		>
			{/* Agency identity */}
			<div className="flex flex-col items-center gap-3 px-6 py-8">
				<Avatar className="size-16 shadow-[0_0_20px_rgba(52,211,153,0.3)]">
					<AvatarImage
						src={profile.image ?? undefined}
						alt={displayName}
					/>
					<AvatarFallback className="bg-linear-to-br from-emerald-500 to-emerald-700 font-bold text-lg text-white">
						{initials}
					</AvatarFallback>
				</Avatar>
				<p className="max-w-full truncate font-semibold text-sm text-white">
					{displayName}
				</p>
			</div>

			<div className="mx-4 border-t border-white/[0.06]" />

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
									layoutId="sidebar-active-bar"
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
			<div className="mx-4 border-t border-white/10 pt-3 pb-4">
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
