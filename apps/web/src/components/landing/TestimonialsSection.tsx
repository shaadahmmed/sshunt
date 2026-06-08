import { motion } from "motion/react";
import { Reveal } from "#/components/landing/Reveal";

const TESTIMONIALS = [
	{
		name: "Fatima Rahman",
		route: "Bangladesh → Germany",
		quote:
			"I found the DAAD scholarship through this platform and got accepted on my first try. The agency verification saved me from a scammer I almost paid.",
		color: "from-violet-500 to-purple-600",
		initials: "FR",
	},
	{
		name: "Arjun Sharma",
		route: "India → UK",
		quote:
			"The alumni consultation feature is incredible. I chatted with a Chevening scholar before my interview and walked in completely prepared.",
		color: "from-blue-500 to-cyan-600",
		initials: "AS",
	},
	{
		name: "Mei Lin",
		route: "Vietnam → Canada",
		quote:
			"The application tracker kept me on top of six applications at once. I never missed a deadline and ended up with two offers.",
		color: "from-emerald-500 to-teal-600",
		initials: "ML",
	},
];

const container = {
	hidden: {},
	show: { transition: { staggerChildren: 0.1 } },
};

const item = {
	hidden: { opacity: 0, y: 28 },
	show: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] },
	},
};

export function TestimonialsSection() {
	return (
		<section id="alumni" className="mx-auto max-w-7xl px-6 py-20">
			{/* Header */}
			<Reveal className="mb-12 text-center">
				<p className="mb-3 font-medium text-emerald-400 text-sm uppercase tracking-wider">
					Success Stories
				</p>
				<h2 className="font-bold font-heading text-3xl text-white lg:text-4xl">
					Students who made it
				</h2>
				<p className="mx-auto mt-4 max-w-xl text-white/40">
					Real scholars, real outcomes — no paid reviews.
				</p>
			</Reveal>

			{/* Cards */}
			<motion.div
				className="grid grid-cols-1 gap-6 lg:grid-cols-3"
				variants={container}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, margin: "-60px" }}
			>
				{TESTIMONIALS.map((t) => (
					<motion.div
						key={t.name}
						variants={item}
						className="relative rounded-2xl border border-white/7 bg-white/3 p-6"
					>
						{/* Opening quote */}
						<p className="absolute top-4 right-5 select-none font-serif text-6xl text-emerald-400/15 leading-none">
							"
						</p>

						<p className="relative mb-6 text-sm text-white/60 leading-relaxed">
							{t.quote}
						</p>

						<div className="flex items-center gap-3">
							<div
								className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br ${t.color} font-bold text-sm text-white`}
							>
								{t.initials}
							</div>
							<div>
								<p className="font-semibold text-sm text-white">{t.name}</p>
								<p className="text-white/35 text-xs">{t.route}</p>
							</div>
						</div>
					</motion.div>
				))}
			</motion.div>
		</section>
	);
}
