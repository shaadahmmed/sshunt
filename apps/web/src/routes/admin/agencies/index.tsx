import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '#/components/ui/table';
import { cn } from '#/lib/utils';
import {
	type AdminAgencyStatus,
	type AgencyListParams,
	adminQueries,
} from '#/queries/admin';

export const Route = createFileRoute('/admin/agencies/')({
	validateSearch: (search): AgencyListParams => ({
		page: Number(search.page) || 1,
		limit: 20,
		status: (search.status as AdminAgencyStatus) || undefined,
	}),
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(adminQueries.agencies(deps)),
	component: AgenciesPage,
});

const STATUS_TABS = [
	{ label: 'All', value: undefined },
	{ label: 'Pending', value: 'pending' as AdminAgencyStatus },
	{ label: 'Approved', value: 'approved' as AdminAgencyStatus },
	{ label: 'Rejected', value: 'rejected' as AdminAgencyStatus },
	{ label: 'Suspended', value: 'suspended' as AdminAgencyStatus },
];

const statusBadgeVariant = (status: AdminAgencyStatus) => {
	switch (status) {
		case 'pending':
			return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
		case 'approved':
			return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
		case 'rejected':
			return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
		case 'suspended':
			return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
	}
};

function AgenciesPage() {
	const navigate = useNavigate({ from: '/admin/agencies/' });
	const params = Route.useSearch();
	const { data } = useSuspenseQuery(adminQueries.agencies(params));

	const { data: agencies, meta } = data;
	const totalPages = Math.ceil(meta.total / meta.limit);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-bold text-2xl text-white">Agencies</h1>
				<p className="mt-1 text-sm text-white/50">
					{meta.total.toLocaleString()} total
				</p>
			</div>

			{/* Status tabs */}
			<div className="flex gap-1 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1 w-fit">
				{STATUS_TABS.map((tab) => (
					<button
						key={tab.label}
						type="button"
						onClick={() =>
							navigate({ search: { page: 1, limit: 20, status: tab.value } })
						}
						className={cn(
							'rounded-md px-3 py-1.5 text-sm transition-colors',
							params.status === tab.value
								? 'bg-indigo-500/20 text-indigo-300'
								: 'text-white/50 hover:text-white/80',
						)}
					>
						{tab.label}
					</button>
				))}
			</div>

			<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
				<Table>
					<TableHeader>
						<TableRow className="border-white/[0.06] hover:bg-transparent">
							<TableHead className="text-white/50">Agency</TableHead>
							<TableHead className="text-white/50">Owner</TableHead>
							<TableHead className="text-white/50">Type</TableHead>
							<TableHead className="text-white/50">Status</TableHead>
							<TableHead className="text-white/50">Created</TableHead>
							<TableHead className="text-white/50" />
						</TableRow>
					</TableHeader>
					<TableBody>
						{agencies.length === 0 && (
							<TableRow>
								<TableCell
									colSpan={6}
									className="py-12 text-center text-white/30"
								>
									No agencies found
								</TableCell>
							</TableRow>
						)}
						{agencies.map((agency) => (
							<TableRow
								key={agency.id}
								className="border-white/[0.04] hover:bg-white/[0.02]"
							>
								<TableCell>
									<p className="font-medium text-sm text-white">
										{agency.orgName}
									</p>
									{agency.description && (
										<p className="mt-0.5 line-clamp-1 text-white/40 text-xs">
											{agency.description}
										</p>
									)}
								</TableCell>
								<TableCell>
									<p className="text-sm text-white/80">{agency.ownerName}</p>
									<p className="text-white/40 text-xs">{agency.ownerEmail}</p>
								</TableCell>
								<TableCell className="text-sm text-white/60 capitalize">
									{agency.agencyType ?? '—'}
								</TableCell>
								<TableCell>
									<span
										className={cn(
											'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
											statusBadgeVariant(agency.status),
										)}
									>
										{agency.status}
									</span>
								</TableCell>
								<TableCell className="text-white/40 text-sm">
									{new Date(agency.createdAt).toLocaleDateString()}
								</TableCell>
								<TableCell>
									<Link
										to="/admin/agencies/$id"
										params={{ id: agency.id }}
										className="text-indigo-400 text-sm hover:text-indigo-300"
									>
										View →
									</Link>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>

			{totalPages > 1 && (
				<div className="flex items-center justify-between text-sm text-white/40">
					<span>
						Page {meta.page} of {totalPages}
					</span>
					<div className="flex gap-2">
						<button
							type="button"
							disabled={meta.page <= 1}
							onClick={() =>
								navigate({
									search: { ...params, page: meta.page - 1 },
								})
							}
							className="rounded-lg border border-white/10 px-3 py-1.5 transition-colors hover:border-white/20 hover:text-white/70 disabled:opacity-40 disabled:cursor-not-allowed"
						>
							Previous
						</button>
						<button
							type="button"
							disabled={meta.page >= totalPages}
							onClick={() =>
								navigate({
									search: { ...params, page: meta.page + 1 },
								})
							}
							className="rounded-lg border border-white/10 px-3 py-1.5 transition-colors hover:border-white/20 hover:text-white/70 disabled:opacity-40 disabled:cursor-not-allowed"
						>
							Next
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
