import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, useEffect, useRef, useState } from "react";

// ─── Data ─────────────────────────────────────────────────────────────────────

const SCHOLARSHIPS = [
	{
		name: "DAAD Scholarship 2025",
		country: "Germany",
		flag: "🇩🇪",
		tag: "Popular",
		tagClass: "bg-emerald-500/20 text-emerald-400",
		amount: "€850/month",
		deadline: "Nov 15, 2025",
		glow: "rgb(52 211 153 / 0.4)",
	},
	{
		name: "Chevening Scholarship",
		country: "United Kingdom",
		flag: "🇬🇧",
		tag: "Closing Soon",
		tagClass: "bg-amber-500/20 text-amber-400",
		amount: "Full Funding",
		deadline: "Nov 2, 2025",
		glow: "rgb(96 165 250 / 0.4)",
	},
	{
		name: "Erasmus Mundus 2026",
		country: "Europe",
		flag: "🇪🇺",
		tag: "New",
		tagClass: "bg-blue-500/20 text-blue-400",
		amount: "€1,000/month",
		deadline: "Jan 10, 2026",
		glow: "rgb(139 92 246 / 0.4)",
	},
	{
		name: "MEXT Scholarship",
		country: "Japan",
		flag: "🇯🇵",
		tag: "Government",
		tagClass: "bg-rose-500/20 text-rose-400",
		amount: "¥143,000/month",
		deadline: "Dec 8, 2025",
		glow: "rgb(244 114 182 / 0.4)",
	},
	{
		name: "Vanier Canada Graduate",
		country: "Canada",
		flag: "🇨🇦",
		tag: "PhD Only",
		tagClass: "bg-orange-500/20 text-orange-400",
		amount: "CAD $50,000/yr",
		deadline: "Oct 31, 2025",
		glow: "rgb(251 146 60 / 0.4)",
	},
];

const COUNTRIES = [
	{ flag: "🇺🇸", label: "USA" },
	{ flag: "🇬🇧", label: "UK" },
	{ flag: "🇩🇪", label: "Germany" },
	{ flag: "🇨🇦", label: "Canada" },
	{ flag: "🇯🇵", label: "Japan" },
];

// ─── Animation variants ────────────────────────────────────────────────────────

const cardVariants = {
	enter: (d: "up" | "down") => ({
		opacity: 0,
		y: d === "up" ? 38 : -38,
		scale: 0.96,
	}),
	center: { opacity: 1, y: 0, scale: 1 },
	exit: (d: "up" | "down") => ({
		opacity: 0,
		y: d === "up" ? -24 : 24,
		scale: 0.98,
	}),
};

// ─── Component ────────────────────────────────────────────────────────────────

export function HeroSection() {
	const [current, setCurrent] = useState(0);
	const [direction, setDirection] = useState<"up" | "down">("up");
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
	const paused = useRef(false);

	useEffect(() => {
		intervalRef.current = setInterval(() => {
			if (!paused.current) {
				setDirection("up");
				setCurrent((c) => (c + 1) % SCHOLARSHIPS.length);
			}
		}, 3800);
		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
		};
	}, []);

	function go(dir: "up" | "down") {
		setDirection(dir);
		setCurrent((c) =>
			dir === "up"
				? (c + 1) % SCHOLARSHIPS.length
				: (c - 1 + SCHOLARSHIPS.length) % SCHOLARSHIPS.length,
		);
	}

	const scholarship = SCHOLARSHIPS[current];
	const upNext = [
		SCHOLARSHIPS[(current + 1) % SCHOLARSHIPS.length],
		SCHOLARSHIPS[(current + 2) % SCHOLARSHIPS.length],
	];

	return (
		<section className="mx-auto max-w-7xl px-6 py-24 lg:py-32">
			<div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
				{/* Left panel */}
				<motion.div
					initial={{ opacity: 0, x: -32 }}
					animate={{ opacity: 1, x: 0 }}
					transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
					className="space-y-8"
				>
					{/* Badge */}
					<motion.div
						initial={{ opacity: 0, scale: 0.9 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ duration: 0.4, delay: 0.1 }}
						className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5"
					>
						<span className="live-dot" />
						<span className="font-medium text-emerald-400 text-sm">
							The Future of Scholarship Search
						</span>
					</motion.div>

					{/* Headline */}
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.2, duration: 0.5 }}
					>
						<h1 className="font-extrabold font-heading text-4xl text-white leading-tight tracking-tight lg:text-5xl xl:text-6xl">
							Find Your Dream
							<br />
							Scholarships{" "}
							<span className="bg-linear-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
								Without the Scams.
							</span>
						</h1>
						<p className="mt-4 text-lg text-white/50 leading-relaxed">
							Discover verified scholarships worldwide, track your applications,
							and connect with alumni who've been there.
						</p>
					</motion.div>

					{/* Decorative search bar */}
					<motion.div
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.3, duration: 0.5 }}
						className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
					>
						<Search className="size-4 shrink-0 text-white/30" />
						<span className="flex-1 text-sm text-white/25">
							Search scholarships, countries, or degree levels...
						</span>
						<button
							type="button"
							className="rounded-xl bg-emerald-500 px-4 py-1.5 font-medium text-sm text-white transition-colors hover:bg-emerald-400"
						>
							Search
						</button>
					</motion.div>

					{/* Country pills */}
					<div className="flex flex-wrap gap-2">
						{COUNTRIES.map((c, i) => (
							<motion.button
								key={c.label}
								type="button"
								initial={{ opacity: 0, scale: 0.85 }}
								animate={{ opacity: 1, scale: 1 }}
								transition={{ delay: 0.4 + i * 0.06, duration: 0.3 }}
								className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm text-white/60 transition-colors hover:border-white/20 hover:bg-white/10 hover:text-white"
							>
								<span>{c.flag}</span>
								{c.label}
							</motion.button>
						))}
					</div>

					{/* CTA buttons */}
					<motion.div
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.55, duration: 0.4 }}
						className="flex items-center gap-4"
					>
						<Link
							to="/auth/signup"
							className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-sm text-white shadow-[0_0_24px_rgba(52,211,153,0.3)] transition-all hover:bg-emerald-400 hover:shadow-[0_0_32px_rgba(52,211,153,0.45)]"
						>
							Find Scholarship →
						</Link>
						<button
							type="button"
							className="rounded-xl border border-white/10 px-6 py-3 font-semibold text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
						>
							How it Works
						</button>
					</motion.div>
				</motion.div>

				{/* Right panel — carousel */}
				<motion.div
					initial={{ opacity: 0, x: 40 }}
					animate={{ opacity: 1, x: 0 }}
					transition={{
						duration: 0.6,
						delay: 0.15,
						ease: [0.25, 0.46, 0.45, 0.94],
					}}
					className="landing-float-slow"
					onMouseEnter={() => {
						paused.current = true;
					}}
					onMouseLeave={() => {
						paused.current = false;
					}}
				>
					{/* Card */}
					<div className="relative">
						<AnimatePresence mode="wait" custom={direction}>
							<motion.div
								key={scholarship.name}
								custom={direction}
								variants={cardVariants}
								initial="enter"
								animate="center"
								exit="exit"
								transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
								className="hero-scholarship-card"
								style={{ "--card-glow": scholarship.glow } as CSSProperties}
							>
								{/* Header */}
								<div className="mb-4 flex items-start justify-between">
									<div className="flex items-center gap-3">
										<span className="text-3xl">{scholarship.flag}</span>
										<div>
											<p className="font-semibold text-white">
												{scholarship.name}
											</p>
											<p className="text-sm text-white/40">
												{scholarship.country}
											</p>
										</div>
									</div>
									<span
										className={`rounded-full px-2.5 py-1 font-medium text-xs ${scholarship.tagClass}`}
									>
										{scholarship.tag}
									</span>
								</div>

								{/* Amount + deadline */}
								<div className="mb-4 flex items-center gap-6">
									<div>
										<p className="text-white/30 text-xs">Amount</p>
										<p className="font-semibold text-emerald-400 text-sm">
											{scholarship.amount}
										</p>
									</div>
									<div>
										<p className="text-white/30 text-xs">Deadline</p>
										<p className="font-semibold text-sm text-white">
											{scholarship.deadline}
										</p>
									</div>
								</div>

								{/* Progress bar */}
								<div className="h-1 overflow-hidden rounded-full bg-white/5">
									<div className="landing-progress-fill h-full rounded-full bg-emerald-500" />
								</div>
								<p className="mt-1 text-white/20 text-xs">Days remaining</p>
							</motion.div>
						</AnimatePresence>

						{/* Nav controls */}
						<div className="mt-4 flex items-center justify-between">
							<div className="flex gap-2">
								<button
									type="button"
									onClick={() => go("down")}
									className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
								>
									<ChevronLeft className="size-4" />
								</button>
								<button
									type="button"
									onClick={() => go("up")}
									className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
								>
									<ChevronRight className="size-4" />
								</button>
							</div>

							{/* Dot indicators */}
							<div className="flex items-center gap-1.5">
								{SCHOLARSHIPS.map((s, i) => (
									<button
										key={s.name}
										type="button"
										onClick={() => {
											setDirection(i > current ? "up" : "down");
											setCurrent(i);
										}}
										className={`h-1.5 rounded-full transition-all ${
											i === current
												? "w-6 bg-emerald-400"
												: "w-1.5 bg-white/20 hover:bg-white/40"
										}`}
									/>
								))}
							</div>
						</div>
					</div>

					{/* Up next */}
					<div className="mt-4 space-y-2">
						<p className="text-white/25 text-xs uppercase tracking-wider">
							Up next
						</p>
						{upNext.map((s) => (
							<div
								key={s.name}
								className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/3 px-3 py-2"
							>
								<span className="text-lg">{s.flag}</span>
								<div className="min-w-0">
									<p className="truncate text-sm text-white/60">{s.name}</p>
									<p className="text-white/25 text-xs">{s.country}</p>
								</div>
							</div>
						))}
					</div>
				</motion.div>
			</div>
		</section>
	);
}
