import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import {
	Building2,
	GraduationCap,
	LayoutDashboard,
	LogOut,
	ScrollText,
	ShieldCheck,
	Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { authClient } from '#/lib/auth-client';
import { cn } from '#/lib/utils';
import { authKeys } from '#/queries/auth';

interface AdminSidebarProps {
	name: string;
	email: string;
}

const NAV = [
	{
		label: 'Dashboard',
		to: '/admin/dashboard',
		icon: LayoutDashboard,
		isActive: (p: string) => p === '/admin/dashboard',
	},
	{
		label: 'Agencies',
		to: '/admin/agencies',
		icon: Building2,
		isActive: (p: string) => p.startsWith('/admin/agencies'),
	},
	{
		label: 'Users',
		to: '/admin/users',
		icon: Users,
		isActive: (p: string) => p.startsWith('/admin/users'),
	},
	{
		label: 'Scholarships',
		to: '/admin/scholarships',
		icon: GraduationCap,
		isActive: (p: string) => p.startsWith('/admin/scholarships'),
	},
	{
		label: 'Audit Logs',
		to: '/admin/audit-logs',
		icon: ScrollText,
		isActive: (p: string) => p.startsWith('/admin/audit-logs'),
	},
] as const;

export function AdminSidebar({ name, email }: AdminSidebarProps) {
	const router = useRouter();
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	async function handleSignOut() {
		await authClient.signOut();
		router.options.context.queryClient.removeQueries({
			queryKey: authKeys.session,
		});
		router.navigate({ to: '/' });
	}

	return (
		<motion.aside
			initial={{ x: -256, opacity: 0 }}
			animate={{ x: 0, opacity: 1 }}
			transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
			className="fixed top-0 left-0 z-20 flex h-full w-64 flex-col border-r border-white/[0.06] bg-[#060e0f]"
		>
			{/* Admin identity */}
			<div className="flex flex-col items-center gap-2 px-6 py-8">
				<div className="flex size-16 items-center justify-center rounded-2xl bg-indigo-500/10 shadow-[0_0_20px_rgba(99,102,241,0.25)]">
					<ShieldCheck className="size-8 text-indigo-400" />
				</div>
				<div className="mt-1 text-center">
					<p className="font-semibold text-sm text-white">{name}</p>
					<p className="text-white/40 text-xs">{email}</p>
				</div>
				<span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 font-medium text-indigo-400 text-xs">
					Admin
				</span>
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
								'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
								active
									? 'bg-indigo-500/10 text-indigo-400'
									: 'text-white/50 hover:bg-white/5 hover:text-white/80',
							)}
						>
							{active && (
								<motion.div
									layoutId="admin-sidebar-active-bar"
									className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-r bg-indigo-400 shadow-[0_0_8px_#818cf8]"
									transition={{ type: 'spring', stiffness: 380, damping: 30 }}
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
