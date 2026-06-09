import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '#/components/ui/alert-dialog';
import { Button } from '#/components/ui/button';
import { Spinner } from '#/components/ui/spinner';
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
	adminApi,
	adminKeys,
	adminQueries,
	type ListParams,
} from '#/queries/admin';

export const Route = createFileRoute('/admin/scholarships')({
	validateSearch: (search): ListParams => ({
		page: Number(search.page) || 1,
		limit: 20,
	}),
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(adminQueries.scholarships(deps)),
	component: ScholarshipsPage,
});

const scholarshipStatusClass = (status: string, deleted: boolean) => {
	if (deleted) return 'bg-white/5 text-white/30 border-white/10';
	switch (status) {
		case 'published':
			return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
		case 'draft':
			return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
		case 'closed':
			return 'bg-white/5 text-white/50 border-white/10';
		default:
			return 'bg-white/5 text-white/40 border-white/10';
	}
};

function ScholarshipsPage() {
	const navigate = useNavigate({ from: '/admin/scholarships' });
	const params = Route.useSearch();
	const { data } = useSuspenseQuery(adminQueries.scholarships(params));
	const queryClient = useQueryClient();

	const { data: scholarships, meta } = data;
	const totalPages = Math.ceil(meta.total / meta.limit);

	const deleteMutation = useMutation({
		mutationFn: (scholarshipId: string) =>
			adminApi.forceDeleteScholarship(scholarshipId),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: adminKeys.scholarships() });
			queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
			toast.success('Scholarship deleted');
		},
		onError: () => toast.error('Failed to delete scholarship'),
	});

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-bold text-2xl text-white">Scholarships</h1>
				<p className="mt-1 text-sm text-white/50">
					{meta.total.toLocaleString()} total (includes deleted)
				</p>
			</div>

			<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
				<Table>
					<TableHeader>
						<TableRow className="border-white/[0.06] hover:bg-transparent">
							<TableHead className="text-white/50">Title</TableHead>
							<TableHead className="text-white/50">Type</TableHead>
							<TableHead className="text-white/50">Status</TableHead>
							<TableHead className="text-white/50">Deadline</TableHead>
							<TableHead className="text-white/50">Created</TableHead>
							<TableHead className="text-white/50" />
						</TableRow>
					</TableHeader>
					<TableBody>
						{scholarships.length === 0 && (
							<TableRow>
								<TableCell
									colSpan={6}
									className="py-12 text-center text-white/30"
								>
									No scholarships found
								</TableCell>
							</TableRow>
						)}
						{scholarships.map((s) => {
							const isDeleted = !!s.deletedAt;
							return (
								<TableRow
									key={s.id}
									className={cn(
										'border-white/[0.04] hover:bg-white/[0.02]',
										isDeleted && 'opacity-50',
									)}
								>
									<TableCell>
										<p
											className={cn(
												'font-medium text-sm',
												isDeleted ? 'text-white/40 line-through' : 'text-white',
											)}
										>
											{s.title}
										</p>
										<p className="text-white/30 text-xs mt-0.5">
											Agency: {s.agencyId.slice(0, 8)}…
										</p>
									</TableCell>
									<TableCell className="text-sm text-white/60 capitalize">
										{s.type ?? '—'}
									</TableCell>
									<TableCell>
										<span
											className={cn(
												'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
												scholarshipStatusClass(s.status, isDeleted),
											)}
										>
											{isDeleted ? 'deleted' : s.status}
										</span>
									</TableCell>
									<TableCell className="text-white/40 text-sm">
										{s.deadline
											? new Date(s.deadline).toLocaleDateString()
											: '—'}
									</TableCell>
									<TableCell className="text-white/40 text-sm">
										{new Date(s.createdAt).toLocaleDateString()}
									</TableCell>
									<TableCell>
										{!isDeleted && (
											<AlertDialog>
												<AlertDialogTrigger asChild>
													<Button
														size="icon"
														variant="ghost"
														className="size-8 text-white/30 hover:bg-rose-500/10 hover:text-rose-400"
													>
														<Trash2 className="size-3.5" />
													</Button>
												</AlertDialogTrigger>
												<AlertDialogContent className="border-white/10 bg-[#0d1117]">
													<AlertDialogHeader>
														<AlertDialogTitle className="text-white">
															Delete scholarship?
														</AlertDialogTitle>
														<AlertDialogDescription className="text-white/50">
															<strong className="text-white/70">
																{s.title}
															</strong>{' '}
															will be soft-deleted. Existing applications are
															preserved.
														</AlertDialogDescription>
													</AlertDialogHeader>
													<AlertDialogFooter>
														<AlertDialogCancel className="border-white/10 bg-transparent text-white/70 hover:bg-white/5">
															Cancel
														</AlertDialogCancel>
														<AlertDialogAction
															className="bg-rose-600 hover:bg-rose-700 text-white"
															onClick={() => deleteMutation.mutate(s.id)}
															disabled={deleteMutation.isPending}
														>
															{deleteMutation.isPending ? (
																<Spinner className="size-4" />
															) : (
																'Delete'
															)}
														</AlertDialogAction>
													</AlertDialogFooter>
												</AlertDialogContent>
											</AlertDialog>
										)}
									</TableCell>
								</TableRow>
							);
						})}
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
