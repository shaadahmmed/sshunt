import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import {
	BookOpen,
	CheckCircle,
	Clock,
	FileText,
	PenLine,
	ShieldAlert,
	XCircle,
} from "lucide-react";
import { animate, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cn } from "#/lib/utils";
import { agencyQueries } from "#/queries/agency";
import type { ScholarshipStats } from "#/queries/scholarship";
import { scholarshipQueries } from "#/queries/scholarship";

export const Route = createFileRoute("/agency/dashboard")({
	loader: ({ context: { queryClient } }) =>
		queryClient.ensureQueryData(agencyQueries.profile()),
	component: DashboardPage,
});

// ─── Animated counter ─────────────────────────────────────────────────────────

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

// ─── Status screens ───────────────────────────────────────────────────────────

function UnderReviewScreen() {
	return (
		<div className="flex h-full items-center justify-center">
			<motion.div
				initial={{ opacity: 0, y: 24 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
				className="max-w-md space-y-6 text-center"
			>
				<div className="mx-auto flex size-20 items-center justify-center rounded-2xl bg-amber-500/10">
					<motion.div
						animate={{ opacity: [1, 0.4, 1] }}
						transition={{ repeat: Number.POSITIVE_INFINITY, duration: 2.4, ease: "easeInOut" }}
					>
						<ShieldAlert className="size-10 text-amber-400" />
					</motion.div>
				</div>
				<div className="space-y-2">
					<h1 className="font-bold text-2xl text-white">Under Review</h1>
					<p className="text-sm text-white/50">
						Your agency registration is being reviewed by our team. This
						typically takes 1–3 business days. You'll receive an email once a
						decision has been made.
					</p>
				</div>
				<div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-6 py-4">
					<p className="text-amber-300/80 text-sm">
						You won't be able to post scholarships or manage applications until
						your agency is approved.
					</p>
				</div>
			</motion.div>
		</div>
	);
}

function RejectedScreen() {
	return (
		<div className="flex h-full items-center justify-center">
			<motion.div
				initial={{ opacity: 0, y: 24 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
				className="max-w-md space-y-6 text-center"
			>
				<div className="mx-auto flex size-20 items-center justify-center rounded-2xl bg-rose-500/10">
					<XCircle className="size-10 text-rose-400" />
				</div>
				<div className="space-y-2">
					<h1 className="font-bold text-2xl text-white">Application Rejected</h1>
					<p className="text-sm text-white/50">
						Your agency application was not approved. Please contact support for
						more information or to appeal the decision.
					</p>
				</div>
				<div className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-6 py-4">
					<p className="text-rose-300/80 text-sm">
						If you believe this was a mistake, reach out to support with your
						agency registration details.
					</p>
				</div>
			</motion.div>
		</div>
	);
}

// ─── Stats dashboard ──────────────────────────────────────────────────────────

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

function StatsDashboard() {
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

// ─── Page ─────────────────────────────────────────────────────────────────────

function DashboardPage() {
	const { data: profile } = useSuspenseQuery(agencyQueries.profile());

	if (profile.status === "pending") return <UnderReviewScreen />;
	if (profile.status === "rejected") return <RejectedScreen />;

	return <StatsDashboard />;
}
