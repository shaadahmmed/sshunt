import { Link } from "@tanstack/react-router";
import { GraduationCap } from "lucide-react";

const LINKS = {
	Platform: [
		{ label: "Scholarships", href: "#" },
		{ label: "Universities", href: "#" },
		{ label: "Agencies", href: "#agencies" },
		{ label: "Track Apps", href: "#tracker" },
	],
	Students: [
		{ label: "Register", href: "/auth/signup", internal: true },
		{ label: "Alumni Network", href: "#" },
		{ label: "Resources", href: "#" },
		{ label: "Blog", href: "#" },
	],
	Company: [
		{ label: "About", href: "#" },
		{ label: "Mission", href: "#" },
		{ label: "Privacy", href: "#" },
		{ label: "Contact", href: "#" },
	],
};

export function Footer() {
	return (
		<footer className="border-white/6 border-t bg-[#050d0e]">
			<div className="mx-auto max-w-7xl px-6 py-12">
				<div className="grid grid-cols-1 gap-10 lg:grid-cols-4">
					{/* Brand */}
					<div className="space-y-4">
						<div className="flex items-center gap-2.5">
							<div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500">
								<GraduationCap className="size-4 text-white" />
							</div>
							<span className="font-bold text-sm text-white">
								Scholarship Hunt
							</span>
						</div>
						<p className="max-w-[220px] text-sm text-white/35 leading-relaxed">
							The safest way to find, verify, and apply to scholarships
							worldwide.
						</p>
					</div>

					{/* Link columns */}
					{Object.entries(LINKS).map(([heading, items]) => (
						<div key={heading} className="space-y-4">
							<p className="font-semibold text-sm text-white/60 uppercase tracking-wider">
								{heading}
							</p>
							<ul className="space-y-2.5">
								{items.map((item) =>
									"internal" in item && item.internal ? (
										<li key={item.label}>
											<Link
												to={item.href as never}
												className="text-sm text-white/35 transition-colors hover:text-white/70"
											>
												{item.label}
											</Link>
										</li>
									) : (
										<li key={item.label}>
											<a
												href={item.href}
												className="text-sm text-white/35 transition-colors hover:text-white/70"
											>
												{item.label}
											</a>
										</li>
									),
								)}
							</ul>
						</div>
					))}
				</div>

				{/* Bottom bar */}
				<div className="mt-10 flex flex-col items-center justify-between gap-4 border-white/6 border-t pt-8 sm:flex-row">
					<p className="text-sm text-white/25">
						© {new Date().getFullYear()} Scholarship Hunt. All rights reserved.
					</p>
					<div className="flex items-center gap-4">
						{["Twitter", "LinkedIn", "GitHub"].map((s) => (
							<a
								key={s}
								href="/"
								className="text-sm text-white/25 transition-colors hover:text-white/60"
							>
								{s}
							</a>
						))}
					</div>
				</div>
			</div>
		</footer>
	);
}
