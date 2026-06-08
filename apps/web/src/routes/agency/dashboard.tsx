import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { BookOpen, CheckCircle, Clock, FileText, PenLine } from "lucide-react";
import { animate, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "#/lib/utils";
import type { ScholarshipStats } from "#/queries/scholarship";
import { scholarshipQueries } from "#/queries/scholarship";

export const Route = createFileRoute("/agency/dashboard")({
	loader: ({ context: { queryClient } }) =>
		queryClient.ensureQueryData(scholarshipQueries.agencyStats()),
	component: DashboardPage,
});

function AnimatedCount({ to }: { to: number }) {
	const [count, setCount] = useState(0);

	useEffect(() => {
		const controls = animate(0, to, {
			duration: 1.2,
			ease: "easeOut",
			onUpdate: (v) => setCount(Math.round(v)),
		});
		return controls.stop;
	}, [to]);

	return <>{count.toLocaleString()}</>;
}

const colorStyles = {
	emerald: {
		ring: "bg-emerald-500/10 text-emerald-400",
		num: "text-emerald-400",
	},
	sky: { ring: "bg-sky-500/10 text-sky-400", num: "text-sky-400" },
	amber: { ring: "bg-amber-500/10 text-amber-400", num: "text-amber-400" },
	rose: { ring: "bg-rose-500/10 text-rose-400", num: "text-rose-400" },
	teal: { ring: "bg-teal-500/10 text-teal-400", num: "text-teal-400" },
} as const;

type StatColor = keyof typeof colorStyles;

interface StatCardDef {
	key: keyof ScholarshipStats;
	label: string;
	icon: LucideIcon;
	color: StatColor;
}

const STAT_CARDS: StatCardDef[] = [
	{
		key: "total",
		label: "Total Scholarships",
		icon: BookOpen,
		color: "emerald",
	},
	{ key: "published", label: "Published", icon: CheckCircle, color: "sky" },
	{ key: "draft", label: "Drafts", icon: PenLine, color: "amber" },
	{ key: "closed", label: "Closed", icon: Clock, color: "rose" },
	{
		key: "totalApplications",
		label: "Applications",
		icon: FileText,
		color: "teal",
	},
];

const containerVariants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.07 } },
};

const cardVariants = {
	hidden: { opacity: 0, y: 20 },
	show: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
	},
};

function DashboardPage() {
	const { data: stats } = useSuspenseQuery(scholarshipQueries.agencyStats());

	return (
		<div className="space-y-8">
			<div>
				<h1 className="font-bold text-2xl text-white">Dashboard</h1>
				<p className="mt-1 text-sm text-white/50">
					Overview of your scholarship activity
				</p>
			</div>

			<motion.div
				variants={containerVariants}
				initial="hidden"
				animate="show"
				className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
			>
				{STAT_CARDS.map((card) => {
					const styles = colorStyles[card.color];
					const Icon = card.icon;
					return (
						<motion.div
							key={card.key}
							variants={cardVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<div
								className={cn("mb-4 inline-flex rounded-lg p-2.5", styles.ring)}
							>
								<Icon className="size-5" />
							</div>
							<div
								className={cn(
									"mb-1 font-bold text-3xl tabular-nums",
									styles.num,
								)}
							>
								<AnimatedCount to={stats[card.key]} />
							</div>
							<p className="text-sm text-white/50">{card.label}</p>
						</motion.div>
					);
				})}
			</motion.div>
		</div>
	);
}
