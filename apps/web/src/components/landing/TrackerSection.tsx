import { Reveal } from "#/components/landing/Reveal";

const STEPS = [
	{ label: "Applied", state: "done" as const },
	{ label: "Under Review", state: "done" as const },
	{ label: "Interview", state: "current" as const },
	{ label: "Accepted", state: "pending" as const },
	{ label: "Decision", state: "pending" as const },
];

const DETAILS = [
	{ label: "Scholarship", value: "DAAD 2025" },
	{ label: "Interview Date", value: "Oct 28, 2025" },
	{ label: "Resources Ready", value: "3 prepared" },
];

export function TrackerSection() {
	return (
		<section id="tracker" className="mx-auto max-w-7xl px-6 py-20">
			{/* Header */}
			<Reveal className="mb-12 text-center">
				<p className="mb-3 font-medium text-emerald-400 text-sm uppercase tracking-wider">
					Application Tracker
				</p>
				<h2 className="font-bold font-heading text-3xl text-white lg:text-4xl">
					Never lose track of an application
				</h2>
				<p className="mx-auto mt-4 max-w-xl text-white/40">
					Visual pipeline keeps every stage visible — from first click to final
					decision.
				</p>
			</Reveal>

			{/* Tracker card */}
			<Reveal delay={0.1}>
				<div className="mx-auto max-w-3xl rounded-2xl border border-white/8 bg-white/3 p-8">
					{/* Pipeline stepper */}
					<div className="mb-8 flex items-center justify-between">
						{STEPS.map((step, i) => (
							<div key={step.label} className="flex items-center">
								<div className="flex flex-col items-center gap-2">
									{/* Circle */}
									<div
										className={`flex size-10 items-center justify-center rounded-full font-medium text-sm transition-all ${
											step.state === "done"
												? "bg-emerald-400/10 text-emerald-400"
												: step.state === "current"
													? "bg-blue-400/10 text-blue-400 shadow-[0_0_25px_rgba(96,165,250,0.3)]"
													: "bg-white/5 text-white/20"
										}`}
									>
										{step.state === "done"
											? "✓"
											: step.state === "current"
												? "→"
												: i + 1}
									</div>
									<p
										className={`text-center text-xs ${
											step.state === "done"
												? "text-emerald-400"
												: step.state === "current"
													? "font-medium text-blue-400"
													: "text-white/25"
										}`}
									>
										{step.label}
									</p>
								</div>

								{/* Connector line */}
								{i < STEPS.length - 1 && (
									<div
										className={`mx-2 mb-5 h-px w-8 flex-shrink-0 ${
											i < 2
												? "bg-linear-to-r from-emerald-400/60 to-blue-400/40"
												: i === 2
													? "bg-linear-to-r from-blue-400/40 to-white/8"
													: "bg-white/8"
										}`}
									/>
								)}
							</div>
						))}
					</div>

					{/* Detail panel */}
					<div className="rounded-xl border border-blue-400/15 bg-blue-400/5 p-5">
						<div className="mb-4 flex items-center justify-between">
							<p className="font-semibold text-white">Interview Stage</p>
							<span className="rounded-full bg-amber-500/15 px-2.5 py-1 font-medium text-amber-400 text-xs">
								Action Required
							</span>
						</div>
						<div className="grid grid-cols-3 gap-3">
							{DETAILS.map((d) => (
								<div
									key={d.label}
									className="rounded-lg border border-white/6 bg-white/3 p-3"
								>
									<p className="text-white/30 text-xs">{d.label}</p>
									<p className="mt-0.5 font-medium text-sm text-white">
										{d.value}
									</p>
								</div>
							))}
						</div>
					</div>
				</div>
			</Reveal>
		</section>
	);
}
