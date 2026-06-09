import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '#/components/ui/table';
import type { ListParams } from '#/queries/admin';
import { adminQueries } from '#/queries/admin';

export const Route = createFileRoute('/admin/audit-logs')({
	validateSearch: (search): ListParams => ({
		page: Number(search.page) || 1,
		limit: 20,
	}),
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(adminQueries.auditLogs(deps)),
	component: AuditLogsPage,
});

function AuditLogsPage() {
	const navigate = useNavigate({ from: '/admin/audit-logs' });
	const params = Route.useSearch();
	const { data } = useSuspenseQuery(adminQueries.auditLogs(params));

	const { data: logs, meta } = data;
	const totalPages = Math.ceil(meta.total / meta.limit);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-bold text-2xl text-white">Audit Logs</h1>
				<p className="mt-1 text-sm text-white/50">
					{meta.total.toLocaleString()} total entries
				</p>
			</div>

			<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
				<Table>
					<TableHeader>
						<TableRow className="border-white/[0.06] hover:bg-transparent">
							<TableHead className="text-white/50">Admin</TableHead>
							<TableHead className="text-white/50">Action</TableHead>
							<TableHead className="text-white/50">Target</TableHead>
							<TableHead className="text-white/50">Target ID</TableHead>
							<TableHead className="text-white/50">Date</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{logs.length === 0 && (
							<TableRow>
								<TableCell
									colSpan={5}
									className="py-12 text-center text-white/30"
								>
									No audit logs yet
								</TableCell>
							</TableRow>
						)}
						{logs.map((log) => (
							<TableRow
								key={log.id}
								className="border-white/[0.04] hover:bg-white/[0.02]"
							>
								<TableCell>
									<div className="text-sm text-white">{log.adminName}</div>
									<div className="text-white/40 text-xs">{log.adminEmail}</div>
								</TableCell>
								<TableCell>
									<span className="font-mono text-indigo-300 text-sm">
										{log.action}
									</span>
								</TableCell>
								<TableCell className="text-sm text-white/70 capitalize">
									{log.targetType}
								</TableCell>
								<TableCell>
									<span className="font-mono text-white/40 text-xs">
										{log.targetId.slice(0, 12)}…
									</span>
								</TableCell>
								<TableCell className="text-white/50 text-sm">
									{new Date(log.createdAt).toLocaleString()}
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
								navigate({ search: { page: meta.page - 1, limit: meta.limit } })
							}
							className="rounded-lg border border-white/10 px-3 py-1.5 transition-colors hover:border-white/20 hover:text-white/70 disabled:opacity-40 disabled:cursor-not-allowed"
						>
							Previous
						</button>
						<button
							type="button"
							disabled={meta.page >= totalPages}
							onClick={() =>
								navigate({ search: { page: meta.page + 1, limit: meta.limit } })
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
