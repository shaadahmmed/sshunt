import { GraduationCap, Landmark, Rocket, Shield } from "lucide-react";
import type { ComponentType } from "react";
import { Reveal } from "#/components/landing/Reveal";

const STATS: {
	icon: ComponentType<{ className?: string }>;
	number: string;
	title: string;
	description: string;
	delay: number;
}[] = [
	{
		icon: GraduationCap,
		number: "12K+",
		title: "Verified Scholarships",
		description:
			"Every listing is manually vetted. No fake agencies, no expired deadlines.",
		delay: 0,
	},
	{
		icon: Landmark,
		number: "3,400+",
		title: "Trusted Universities",
		description:
			"Partner institutions across 80+ countries spanning all degree levels.",
		delay: 0.08,
	},
	{
		icon: Shield,
		number: "98%",
		title: "Scam-Free Rate",
		description:
			"Our fraud detection removes bad actors before they reach students.",
		delay: 0.16,
	},
	{
		icon: Rocket,
		number: "50K+",
		title: "Students Helped",
		description:
			"Scholars who found, applied to, and secured funding through our platform.",
		delay: 0.24,
	},
];

export function StatsSection() {
	return (
		<section className="mx-auto max-w-7xl px-6 py-20">
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
				{STATS.map((stat, i) => (
					<Reveal key={stat.title} delay={stat.delay}>
						{/* 3D flip card outer — group + perspective */}
						<div
							className="landing-stat-float group h-50"
							style={{
								perspective: "1000px",
								animationDelay: `${i * 0.8}s`,
							}}
						>
							{/* Flip container */}
							<div className="transform-3d group-hover:transform-[rotateY(180deg)] relative h-full w-full transition-transform duration-500">
								{/* Front face */}
								<div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/7 bg-white/3 p-6 text-center">
									<div className="flex size-12 items-center justify-center rounded-xl bg-emerald-500/10">
										<stat.icon className="size-5 text-emerald-400" />
									</div>
									<div>
										<p className="bg-linear-to-r from-emerald-400 to-teal-300 bg-clip-text font-extrabold text-3xl text-transparent">
											{stat.number}
										</p>
										<p className="mt-0.5 text-sm text-white/50">{stat.title}</p>
									</div>
								</div>

								{/* Back face */}
								<div className="backface-hidden transform-[rotateY(180deg)] absolute inset-0 flex items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-6 text-center">
									<p className="text-sm text-white/60 leading-relaxed">
										{stat.description}
									</p>
								</div>
							</div>
						</div>
					</Reveal>
				))}
			</div>
		</section>
	);
}
