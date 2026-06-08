import { Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";
import { authClient } from "#/lib/auth-client";

const NAV_LINKS = [
	{ label: "Features", href: "#features" },
	{ label: "Universities", href: "#" },
	{ label: "Agencies", href: "#agencies" },
	{ label: "Track Apps", href: "#tracker" },
	{ label: "Alumni", href: "#alumni" },
];

export function Navbar() {
	const { data: session, isPending } = authClient.useSession();

	return (
		<header className="sticky top-0 z-50 bg-[#050d0e]/70 backdrop-blur-xl">
			<div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
				{/* Logo */}
				<Link to="/" className="flex items-center gap-2.5">
					<div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500">
						<GraduationCap className="size-4 text-white" />
					</div>
					<span className="font-bold text-sm text-white">Scholarship Hunt</span>
				</Link>

				{/* Center nav links */}
				<nav className="hidden items-center gap-1 lg:flex">
					{NAV_LINKS.map((link) => (
						<a
							key={link.label}
							href={link.href}
							className="rounded-lg px-3.5 py-2 text-sm text-white/50 transition-colors hover:bg-white/5 hover:text-white/80"
						>
							{link.label}
						</a>
					))}
				</nav>

				{/* Right auth area */}
				<div className="flex items-center gap-3">
					{isPending ? (
						<div className="h-8 w-20 animate-pulse rounded-lg bg-white/10" />
					) : session?.user ? (
						<>
							<span className="hidden text-sm text-white/40 sm:block">
								{session.user.name?.split(" ")[0]}
							</span>
							<Link
								to="/home"
								className="rounded-lg bg-emerald-500 px-4 py-2 font-medium text-sm text-white transition-colors hover:bg-emerald-400"
							>
								Dashboard
							</Link>
						</>
					) : (
						<>
							<Link
								to="/auth/login"
								className="rounded-lg px-4 py-2 text-sm text-white/60 transition-colors hover:text-white"
							>
								Sign in
							</Link>
							<Link
								to="/auth/signup"
								className="rounded-lg bg-emerald-500 px-4 py-2 font-medium text-sm text-white transition-colors hover:bg-emerald-400"
							>
								Get started
							</Link>
						</>
					)}
				</div>
			</div>
		</header>
	);
}
