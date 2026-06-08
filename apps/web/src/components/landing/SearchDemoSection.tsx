import { Reveal } from "#/components/landing/Reveal";

const RESULTS = [
	{ flag: "🇬🇧", name: "Chevening Scholarship", match: 94 },
	{ flag: "🇯🇵", name: "MEXT Scholarship", match: 88 },
	{ flag: "🇪🇺", name: "Erasmus Mundus 2026", match: 82 },
];

const BENEFITS = [
	{
		title: "Scam Detection",
		description: "Every listing verified before publishing",
	},
	{
		title: "Real Deadlines",
		description: "Updated weekly, never stale",
	},
	{
		title: "Direct Links",
		description: "No middlemen — straight to the source",
	},
];

export function SearchDemoSection() {
	return (
		<section id="search" className="mx-auto max-w-7xl px-6 py-20">
			<div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
				{/* Left — copy */}
				<Reveal>
					<div className="space-y-6">
						<span className="inline-block rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 font-medium text-blue-400 text-sm">
							Smart Search
						</span>
						<h2 className="font-bold font-heading text-3xl text-white lg:text-4xl">
							Find exactly what you're looking for
						</h2>
						<p className="text-white/40 leading-relaxed">
							Powerful filters let you narrow 12,000+ scholarships to the
							handful that actually fit your profile.
						</p>

						<ul className="space-y-4">
							{BENEFITS.map((b) => (
								<li key={b.title} className="flex items-start gap-3">
									<span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 font-bold text-emerald-400 text-xs">
										✦
									</span>
									<div>
										<p className="font-medium text-sm text-white">{b.title}</p>
										<p className="text-sm text-white/40">{b.description}</p>
									</div>
								</li>
							))}
						</ul>

						<button
							type="button"
							className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-white/60 transition-colors hover:border-white/20 hover:text-white"
						>
							Browse All Scholarships →
						</button>
					</div>
				</Reveal>

				{/* Right — mock search UI */}
				<Reveal delay={0.12}>
					<div className="rounded-2xl border border-white/8 bg-white/3 p-5">
						{/* Filter pills */}
						<div className="mb-4 flex flex-wrap gap-2">
							{["All", "Fully Funded", "Partial", "Government"].map((f, i) => (
								<button
									key={f}
									type="button"
									className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
										i === 0
											? "bg-emerald-500/20 text-emerald-400"
											: "border border-white/8 text-white/40 hover:border-white/15 hover:text-white/70"
									}`}
								>
									{f}
								</button>
							))}
						</div>

						{/* Dropdowns */}
						<div className="mb-4 grid grid-cols-2 gap-3">
							{["Country", "Degree"].map((label) => (
								<div
									key={label}
									className="flex items-center justify-between rounded-xl border border-white/8 bg-white/3 px-3 py-2.5 text-sm text-white/30"
								>
									{label}
									<svg
										aria-hidden="true"
										className="size-4"
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										strokeWidth={2}
									>
										<path d="M6 9l6 6 6-6" />
									</svg>
								</div>
							))}
						</div>

						{/* Results */}
						<div className="space-y-2">
							{RESULTS.map((r) => (
								<div
									key={r.name}
									className="flex items-center justify-between rounded-xl border border-white/6 bg-white/3 px-4 py-3"
								>
									<div className="flex items-center gap-3">
										<span className="text-lg">{r.flag}</span>
										<p className="text-sm text-white/80">{r.name}</p>
									</div>
									<span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-400 text-xs">
										{r.match}% match
									</span>
								</div>
							))}
						</div>

						<p className="mt-4 text-center text-white/20 text-xs">
							View all 12,000+ scholarships →
						</p>
					</div>
				</Reveal>
			</div>
		</section>
	);
}
