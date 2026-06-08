import { CheckCircle, XCircle } from "lucide-react";
import { Reveal } from "#/components/landing/Reveal";

const BULLETS = [
	"Licensed and regulated consultant agencies only",
	"Real student reviews, not paid testimonials",
	"Live complaint tracking with public records",
	"Instant fraud alerts when a new report is filed",
];

export function AgencySection() {
	return (
		<section id="agencies" className="mx-auto max-w-7xl px-6 py-20">
			<div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2">
				{/* Left — verification demo */}
				<Reveal>
					<div className="space-y-4">
						{/* Search input */}
						<div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/3 px-4 py-3">
							<input
								readOnly
								value="EduPath Consultancy"
								className="flex-1 bg-transparent text-sm text-white/60 outline-none"
							/>
							<button
								type="button"
								className="rounded-lg bg-emerald-500 px-3.5 py-1.5 font-medium text-sm text-white transition-colors hover:bg-emerald-400"
							>
								Verify →
							</button>
						</div>

						{/* Verified agency */}
						<div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
							<div className="mb-3 flex items-center gap-2">
								<CheckCircle className="size-5 text-emerald-400" />
								<div>
									<p className="font-semibold text-sm text-white">
										EduPath Consultancy
									</p>
									<span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-400 text-xs uppercase tracking-wider">
										Verified
									</span>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-2">
								{[
									["Licensed Since", "2019"],
									["Students Served", "2,340+"],
									["Complaint Rate", "0.2%"],
									["Rating", "4.8 / 5"],
								].map(([label, value]) => (
									<div
										key={label}
										className="rounded-lg border border-emerald-500/10 bg-emerald-500/5 p-2.5"
									>
										<p className="text-emerald-400/60 text-xs">{label}</p>
										<p className="font-medium text-sm text-white">{value}</p>
									</div>
								))}
							</div>
						</div>

						{/* Unverified agency */}
						<div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
							<div className="flex items-center gap-2">
								<XCircle className="size-5 text-red-400" />
								<div>
									<p className="font-semibold text-sm text-white">
										GlobalVisa Pro
									</p>
									<span className="rounded-full bg-red-500/15 px-2 py-0.5 font-bold text-red-400 text-xs uppercase tracking-wider">
										Not Verified
									</span>
								</div>
							</div>
							<p className="mt-3 text-red-400/70 text-sm">
								3 fraud reports filed. Avoid this agency.
							</p>
						</div>
					</div>
				</Reveal>

				{/* Right — copy */}
				<Reveal delay={0.1}>
					<div className="space-y-6">
						<span className="inline-block rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 font-medium text-emerald-400 text-sm">
							Agency Verification
						</span>
						<h2 className="font-bold font-heading text-3xl text-white lg:text-4xl">
							Know who you're trusting with your future
						</h2>
						<p className="text-white/40 leading-relaxed">
							The consulting industry is full of bad actors. Our verification
							system exposes them before they waste your time or money.
						</p>

						<ul className="space-y-3">
							{BULLETS.map((b) => (
								<li key={b} className="flex items-start gap-3">
									<span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 font-bold text-emerald-400 text-xs">
										✦
									</span>
									<p className="text-sm text-white/60">{b}</p>
								</li>
							))}
						</ul>
					</div>
				</Reveal>
			</div>
		</section>
	);
}
