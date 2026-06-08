import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Reveal } from "#/components/landing/Reveal";

const HEADLINE_WORDS = ["Your", "scholarship", "is", "waiting", "for", "you."];

export function CtaSection() {
	return (
		<section className="relative mx-auto max-w-7xl px-6 py-28 text-center">
			{/* Background glow */}
			<div
				className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10"
				style={{ width: 600, height: 400, filter: "blur(100px)" }}
			/>

			<div className="relative space-y-8">
				{/* Label */}
				<Reveal>
					<span className="inline-block rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5 font-medium text-emerald-400 text-sm">
						Your Scholarship Awaits
					</span>
				</Reveal>

				{/* Headline — word stagger */}
				<motion.h2
					className="mx-auto max-w-2xl font-extrabold font-heading text-4xl text-white leading-tight lg:text-5xl"
					initial="hidden"
					whileInView="show"
					viewport={{ once: true }}
				>
					{HEADLINE_WORDS.map((word, i) => (
						<motion.span
							key={word}
							variants={{
								hidden: { opacity: 0, y: 24 },
								show: {
									opacity: 1,
									y: 0,
									transition: {
										delay: i * 0.07,
										duration: 0.4,
										ease: [0.25, 0.46, 0.45, 0.94],
									},
								},
							}}
							className={`mr-[0.25em] inline-block ${i >= 3 ? "bg-linear-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent" : ""}`}
						>
							{word}
						</motion.span>
					))}
				</motion.h2>

				{/* Subtext */}
				<Reveal delay={0.1}>
					<p className="mx-auto max-w-md text-lg text-white/40">
						Join 50,000+ students who found funding, avoided scams, and secured
						their futures.
					</p>
				</Reveal>

				{/* Buttons */}
				<Reveal delay={0.18}>
					<div className="flex flex-wrap items-center justify-center gap-4">
						<Link
							to="/auth/signup"
							className="rounded-xl bg-emerald-500 px-8 py-3.5 font-semibold text-white shadow-[0_0_28px_rgba(52,211,153,0.35)] transition-all hover:bg-emerald-400 hover:shadow-[0_0_40px_rgba(52,211,153,0.5)]"
						>
							Start for Free →
						</Link>
						<button
							type="button"
							className="rounded-xl border border-white/10 px-8 py-3.5 font-semibold text-white/60 transition-colors hover:border-white/20 hover:text-white"
						>
							Watch Demo
						</button>
					</div>
				</Reveal>

				{/* Trust line */}
				<Reveal delay={0.24}>
					<p className="text-sm text-white/25">
						Free forever · No credit card required · 12,000+ verified
						scholarships
					</p>
				</Reveal>
			</div>
		</section>
	);
}
