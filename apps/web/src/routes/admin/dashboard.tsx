import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { BookOpen, Building2, Clock, FileText, Users } from 'lucide-react';
import { animate, motion, type Variants } from 'motion/react';
import { useEffect, useState } from 'react';
import { cn } from '#/lib/utils';
import { adminQueries } from '#/queries/admin';

export const Route = createFileRoute('/admin/dashboard')({
	loader: ({ context: { queryClient } }) =>
		queryClient.ensureQueryData(adminQueries.stats()),
	component: DashboardPage,
});

// ─── Animated counter ─────────────────────────────────────────────────────────

function AnimatedCount({ to }: { to: number }) {
	const [count, setCount] = useState(0);

	useEffect(() => {
		const controls = animate(0, to, {
			duration: 1.2,
			ease: 'easeOut',
			onUpdate: (v) => setCount(Math.round(v)),
		});
		return controls.stop;
	}, [to]);

	return <>{count.toLocaleString()}</>;
}

// ─── Stat card ────────────────────────────────────────────────────────────────

const colorStyles = {
	indigo: { ring: 'bg-indigo-500/10 text-indigo-400', num: 'text-indigo-400' },
	amber: { ring: 'bg-amber-500/10 text-amber-400', num: 'text-amber-400' },
	emerald: {
		ring: 'bg-emerald-500/10 text-emerald-400',
		num: 'text-emerald-400',
	},
	sky: { ring: 'bg-sky-500/10 text-sky-400', num: 'text-sky-400' },
	rose: { ring: 'bg-rose-500/10 text-rose-400', num: 'text-rose-400' },
} as const;

type StatColor = keyof typeof colorStyles;

interface StatCardProps {
	label: string;
	value: number;
	icon: React.ElementType;
	color: StatColor;
	href?: string;
}

const cardVariants: Variants = {
	hidden: { opacity: 0, y: 20 },
	show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

function StatCard({ label, value, icon: Icon, color, href }: StatCardProps) {
	const styles = colorStyles[color];
	const inner = (
		<motion.div
			variants={cardVariants}
			className={cn(
				'rounded-xl border border-white/[0.07] bg-white/[0.03] p-6 transition-colors',
				href &&
					'cursor-pointer hover:border-white/[0.12] hover:bg-white/[0.05]',
			)}
		>
			<div className={cn('mb-4 inline-flex rounded-lg p-2.5', styles.ring)}>
				<Icon className="size-5" />
			</div>
			<div className={cn('mb-1 font-bold text-3xl tabular-nums', styles.num)}>
				<AnimatedCount to={value} />
			</div>
			<p className="text-sm text-white/50">{label}</p>
		</motion.div>
	);

	if (href) {
		return (
			<Link to={href as never} className="block">
				{inner}
			</Link>
		);
	}
	return inner;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function DashboardPage() {
	const { data: stats } = useSuspenseQuery(adminQueries.stats());

	const cards: StatCardProps[] = [
		{
			label: 'Total Users',
			value: stats.users.total,
			icon: Users,
			color: 'indigo',
			href: '/admin/users',
		},
		{
			label: 'Pending Agencies',
			value: stats.agencies.pending,
			icon: Clock,
			color: 'amber',
			href: '/admin/agencies',
		},
		{
			label: 'Approved Agencies',
			value: stats.agencies.approved,
			icon: Building2,
			color: 'emerald',
			href: '/admin/agencies',
		},
		{
			label: 'Total Scholarships',
			value: stats.scholarships.total,
			icon: BookOpen,
			color: 'sky',
			href: '/admin/scholarships',
		},
		{
			label: 'Total Applications',
			value: stats.applications.total,
			icon: FileText,
			color: 'rose',
		},
	];

	return (
		<div className="space-y-8">
			<div>
				<h1 className="font-bold text-2xl text-white">Admin Dashboard</h1>
				<p className="mt-1 text-sm text-white/50">Platform overview</p>
			</div>

			<motion.div
				variants={{
					hidden: {},
					show: { transition: { staggerChildren: 0.07 } },
				}}
				initial="hidden"
				animate="show"
				className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
			>
				{cards.map((card) => (
					<StatCard key={card.label} {...card} />
				))}
			</motion.div>

			{stats.agencies.pending > 0 && (
				<motion.div
					initial={{ opacity: 0, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.4, duration: 0.4 }}
					className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-6 py-4"
				>
					<p className="text-amber-300/80 text-sm">
						<strong className="text-amber-300">{stats.agencies.pending}</strong>{' '}
						{stats.agencies.pending === 1 ? 'agency is' : 'agencies are'}{' '}
						waiting for approval.{' '}
						<Link
							to="/admin/agencies"
							className="underline hover:text-amber-200"
						>
							Review now →
						</Link>
					</p>
				</motion.div>
			)}
		</div>
	);
}
