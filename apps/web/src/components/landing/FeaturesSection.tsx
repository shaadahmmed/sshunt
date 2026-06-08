import {
	BookOpen,
	CheckCircle,
	GraduationCap,
	Search,
	Shield,
	Target,
} from "lucide-react";
import { motion } from "motion/react";
import type { ComponentType } from "react";
import { Reveal } from "#/components/landing/Reveal";

const FEATURES: {
	icon: ComponentType<{ className?: string }>;
	title: string;
	description: string;
}[] = [
	{
		icon: Search,
		title: "Scholarship Search",
		description:
			"Filter 12,000+ verified scholarships by country, degree, funding type, and deadline.",
	},
	{
		icon: BookOpen,
		title: "University Catalog",
		description:
			"Browse partner universities worldwide with admission requirements and program details.",
	},
	{
		icon: Shield,
		title: "Agency Verification",
		description:
			"Every consultant agency is vetted and rated. Fraud reports are surfaced instantly.",
	},
	{
		icon: Target,
		title: "Smart Recommendations",
		description:
			"Our engine matches scholarships to your profile, GPA, field of study, and location.",
	},
	{
		icon: CheckCircle,
		title: "Application Tracker",
		description:
			"Follow every application through each stage — from submitted to accepted.",
	},
	{
		icon: GraduationCap,
		title: "Alumni Consultation",
		description:
			"Chat with alumni who've won the same scholarships you're targeting.",
	},
];

const container = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

const item = {
	hidden: { opacity: 0, y: 32 },
	show: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.45, ease: [0.25, 0.46, 0.45, 0.94] },
	},
};

export function FeaturesSection() {
	return (
		<section id="features" className="mx-auto max-w-7xl px-6 py-20">
			{/* Header */}
			<Reveal className="mb-12 text-center">
				<p className="mb-3 font-medium text-emerald-400 text-sm uppercase tracking-wider">
					Everything you need
				</p>
				<h2 className="font-bold font-heading text-3xl text-white lg:text-4xl">
					Built for serious scholarship hunters
				</h2>
				<p className="mx-auto mt-4 max-w-xl text-white/40">
					From discovery to acceptance — every tool you need in one place.
				</p>
			</Reveal>

			{/* Card grid */}
			<motion.div
				className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
				variants={container}
				initial="hidden"
				whileInView="show"
				viewport={{ once: true, margin: "-60px" }}
			>
				{FEATURES.map((feature) => (
					<motion.div
						key={feature.title}
						variants={item}
						className="group relative overflow-hidden rounded-2xl border border-white/7 bg-white/3 p-6 transition-colors duration-500 hover:-translate-y-2 hover:border-emerald-400/30"
					>
						{/* Hover glow */}
						<div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-500 group-hover:opacity-100">
							<div
								className="rounded-full bg-emerald-500/8"
								style={{ width: 200, height: 200, filter: "blur(60px)" }}
							/>
						</div>

						<div className="relative">
							<div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 transition-transform duration-300 group-hover:scale-110">
								<feature.icon className="size-5 text-emerald-400" />
							</div>
							<h3 className="mb-2 font-semibold text-white">{feature.title}</h3>
							<p className="text-sm text-white/40 leading-relaxed">
								{feature.description}
							</p>
						</div>
					</motion.div>
				))}
			</motion.div>
		</section>
	);
}
