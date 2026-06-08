import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Search, User } from "lucide-react";
import { motion } from "motion/react";
import type { ComponentType } from "react";
import { authClient } from "#/lib/auth-client";
import { cn } from "#/lib/utils";
import {
	type ApplicationStatus,
	applicationQueries,
} from "#/queries/application";
import { authQueries } from "#/queries/auth";
import {
	type RecommendedScholarship,
	recommendationQueries,
} from "#/queries/recommendation";

export const Route = createFileRoute("/_protected/home")({
	ssr: false,
	loader: async ({ context: { queryClient } }) => {
		const sessionResult = await queryClient.ensureQueryData(
			authQueries.session(),
		);
		const onboardingPending = !!sessionResult?.data?.user.onboarding;
		return Promise.all([
			queryClient.ensureQueryData(applicationQueries.mine({ limit: 3 })),
			onboardingPending
				? null
				: queryClient
						.ensureQueryData(recommendationQueries.list({ limit: 3 }))
						.catch(() => null),
		]);
	},
	component: HomePage,
});

// ─── Constants ────────────────────────────────────────────────────────────────

const APP_STATUS_MAP: Record<
	ApplicationStatus,
	{ label: string; className: string }
> = {
	pending: { label: "Pending", className: "bg-amber-500/10 text-amber-400" },
	in_review: {
		label: "In Review",
		className: "bg-blue-500/10 text-blue-400",
	},
	accepted: {
		label: "Accepted",
		className: "bg-emerald-500/10 text-emerald-400",
	},
	rejected: { label: "Rejected", className: "bg-red-500/10 text-red-400" },
};

const QUICK_ACTIONS: {
	label: string;
	description: string;
	icon: ComponentType<{ className?: string }>;
	to: string;
}[] = [
	{
		label: "Browse Scholarships",
		description: "Discover new opportunities",
		icon: Search,
		to: "/scholarships",
	},
	{
		label: "My Applications",
		description: "Track your submissions",
		icon: BookOpen,
		to: "/applications",
	},
	{
		label: "My Profile",
		description: "Update your information",
		icon: User,
		to: "/profile",
	},
];

const stagger = {
	hidden: {},
	show: { transition: { staggerChildren: 0.07 } },
};

const staggerDelayed = {
	hidden: {},
	show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } },
};

const fadeUp = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(dateStr: string) {
	return new Date(dateStr).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

function amountLabel(amount: number | null, currency: string | null) {
	if (!amount || amount === 0) return "Full-ride";
	return `${amount.toLocaleString()} ${currency ?? ""}`.trim();
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function HomePage() {
	const { data: session } = authClient.useSession();
	const onboardingPending = !!session?.user.onboarding;
	const { data: appsData } = useSuspenseQuery(
		applicationQueries.mine({ limit: 3 }),
	);
	const { data: recsData } = useQuery({
		...recommendationQueries.list({ limit: 3 }),
		enabled: !onboardingPending,
	});

	const firstName = session?.user.name?.split(" ")[0] ?? "there";
	const applications = appsData.data;
	const recommendations = recsData?.data ?? [];

	return (
		<div className="mx-auto max-w-5xl space-y-10">
			{/* Welcome */}
			<motion.div
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
			>
				<h1 className="font-bold text-2xl text-white">
					Welcome back, {firstName}!
				</h1>
				<p className="mt-1 text-sm text-white/40">
					Find scholarships that match your profile.
				</p>
			</motion.div>

			{/* Quick actions */}
			<motion.div
				variants={stagger}
				initial="hidden"
				animate="show"
				className="grid grid-cols-1 gap-4 sm:grid-cols-3"
			>
				{QUICK_ACTIONS.map((action) => (
					<motion.div key={action.to} variants={fadeUp}>
						<Link
							to={action.to as never}
							className="flex items-center gap-4 rounded-2xl border border-white/7 bg-white/3 p-5 transition-colors hover:border-white/10 hover:bg-white/5"
						>
							<div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
								<action.icon className="size-5 text-emerald-400" />
							</div>
							<div>
								<p className="font-semibold text-sm text-white">
									{action.label}
								</p>
								<p className="text-white/40 text-xs">{action.description}</p>
							</div>
						</Link>
					</motion.div>
				))}
			</motion.div>

			{/* Recent applications */}
			<section className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="font-semibold text-sm text-white/50 uppercase tracking-wider">
						Recent Applications
					</h2>
					<Link
						to="/applications"
						search={{ page: 1 }}
						className="flex items-center gap-1 text-emerald-400 text-sm hover:text-emerald-300"
					>
						View all
						<ArrowRight className="size-3.5" />
					</Link>
				</div>

				{applications.length === 0 ? (
					<EmptyState
						icon={BookOpen}
						title="No applications yet"
						description="Browse scholarships and start applying."
						action={{ label: "Browse scholarships →", to: "/scholarships" }}
					/>
				) : (
					<div className="overflow-hidden rounded-2xl border border-white/7 bg-white/3">
						{applications.map((app, i) => {
							const s = APP_STATUS_MAP[app.status];
							return (
								<Link
									key={app.id}
									to="/applications/$applicationId"
									params={{ applicationId: app.id }}
									className={cn(
										"flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/4",
										i > 0 && "border-white/6 border-t",
									)}
								>
									<div className="min-w-0">
										<p className="truncate font-medium text-sm text-white">
											{app.scholarship.title}
										</p>
										<p className="mt-0.5 text-white/30 text-xs">
											Applied {formatDate(app.createdAt)}
											{app.currentStepOrder > 0 &&
												` · Step ${app.currentStepOrder}`}
										</p>
									</div>
									<span
										className={cn(
											"shrink-0 rounded-full px-2.5 py-1 font-medium text-xs",
											s.className,
										)}
									>
										{s.label}
									</span>
								</Link>
							);
						})}
					</div>
				)}
			</section>

			{/* Top recommendations */}
			<section className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="font-semibold text-sm text-white/50 uppercase tracking-wider">
						Top Recommendations
					</h2>
					<Link
						to="/scholarships"
						className="flex items-center gap-1 text-emerald-400 text-sm hover:text-emerald-300"
					>
						Browse all
						<ArrowRight className="size-3.5" />
					</Link>
				</div>

				{onboardingPending ? (
					<EmptyState
						icon={User}
						title="Finish setting up your profile"
						description="Complete onboarding to unlock personalized scholarship recommendations."
						action={{ label: "Complete onboarding →", to: "/onboarding" }}
					/>
				) : recommendations.length === 0 ? (
					<EmptyState
						icon={Search}
						title="No recommendations yet"
						description="Complete your profile to get personalized matches."
						action={{ label: "Complete profile →", to: "/profile" }}
					/>
				) : (
					<motion.div
						variants={staggerDelayed}
						initial="hidden"
						animate="show"
						className="grid grid-cols-1 gap-4 sm:grid-cols-3"
					>
						{recommendations.map((rec) => (
							<motion.div key={rec.id} variants={fadeUp}>
								<RecommendationCard rec={rec} />
							</motion.div>
						))}
					</motion.div>
				)}
			</section>
		</div>
	);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function EmptyState({
	icon: Icon,
	title,
	description,
	action,
}: {
	icon: ComponentType<{ className?: string }>;
	title: string;
	description: string;
	action: { label: string; to: string };
}) {
	return (
		<div className="rounded-2xl border border-white/6 bg-white/2 py-12 text-center">
			<Icon className="mx-auto size-8 text-white/15" />
			<p className="mt-3 font-medium text-sm text-white/50">{title}</p>
			<p className="mt-1 text-sm text-white/30">{description}</p>
			<Link
				to={action.to as never}
				className="mt-4 inline-block text-emerald-400 text-sm hover:text-emerald-300"
			>
				{action.label}
			</Link>
		</div>
	);
}

function RecommendationCard({ rec }: { rec: RecommendedScholarship }) {
	return (
		<Link
			to="/scholarships/$id"
			params={{ id: rec.id }}
			className="block overflow-hidden rounded-2xl border border-white/7 bg-white/3 transition-colors hover:border-emerald-500/20 hover:bg-white/5"
		>
			{rec.coverImageUrl ? (
				<div
					className="h-28 w-full bg-center bg-cover"
					style={{ backgroundImage: `url(${rec.coverImageUrl})` }}
				/>
			) : (
				<div className="h-28 w-full bg-linear-to-br from-emerald-900/50 via-emerald-800/20 to-transparent" />
			)}
			<div className="p-4">
				<p className="line-clamp-2 font-semibold text-sm text-white">
					{rec.title}
				</p>
				<p className="mt-0.5 text-white/40 text-xs">
					{rec.country ?? "International"}
				</p>
				{rec.amount !== null && (
					<p className="mt-0.5 text-emerald-400 text-xs">
						{amountLabel(rec.amount, rec.currency)}
					</p>
				)}
				{rec.deadline && (
					<p className="mt-0.5 text-white/30 text-xs">
						Deadline {formatDate(rec.deadline)}
					</p>
				)}
				<MatchScoreBadge score={rec.matchScore} />
			</div>
		</Link>
	);
}

function MatchScoreBadge({ score }: { score: number }) {
	const cls =
		score >= 80
			? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
			: score >= 50
				? "border-blue-500/20 bg-blue-500/10 text-blue-400"
				: "border-amber-500/20 bg-amber-500/10 text-amber-400";
	return (
		<span
			className={cn(
				"mt-2 inline-flex items-center rounded-full border px-2 py-0.5 font-medium text-xs",
				cls,
			)}
		>
			{score}% match
		</span>
	);
}
