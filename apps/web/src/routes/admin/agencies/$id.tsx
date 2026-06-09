import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, CheckCircle, ShieldOff, XCircle } from 'lucide-react';
import { useState } from 'react';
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
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '#/components/ui/dialog';
import { Spinner } from '#/components/ui/spinner';
import { Textarea } from '#/components/ui/textarea';
import { cn } from '#/lib/utils';
import {
	type AdminAgencyStatus,
	adminApi,
	adminKeys,
	adminQueries,
} from '#/queries/admin';

export const Route = createFileRoute('/admin/agencies/$id')({
	loader: ({ context: { queryClient }, params }) =>
		queryClient.ensureQueryData(adminQueries.agency(params.id)),
	component: AgencyDetailPage,
});

const statusBadgeClass = (status: AdminAgencyStatus) => {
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

function InfoRow({
	label,
	value,
}: {
	label: string;
	value: string | number | null | undefined;
}) {
	return (
		<div className="flex justify-between gap-4 py-2.5 border-b border-white/[0.05] last:border-0">
			<span className="text-sm text-white/40 shrink-0">{label}</span>
			<span className="text-sm text-white/80 text-right">{value ?? '—'}</span>
		</div>
	);
}

function AgencyDetailPage() {
	const { id } = Route.useParams();
	const { data: agency } = useSuspenseQuery(adminQueries.agency(id));
	const queryClient = useQueryClient();

	const [rejectOpen, setRejectOpen] = useState(false);
	const [rejectReason, setRejectReason] = useState('');

	function invalidate() {
		queryClient.invalidateQueries({ queryKey: adminKeys.agency(id) });
		queryClient.invalidateQueries({ queryKey: adminKeys.agencies() });
		queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
	}

	const approveMutation = useMutation({
		mutationFn: () => adminApi.approveAgency(id),
		onSuccess: () => {
			invalidate();
			toast.success('Agency approved');
		},
		onError: () => toast.error('Failed to approve agency'),
	});

	const rejectMutation = useMutation({
		mutationFn: (reason: string) => adminApi.rejectAgency(id, reason),
		onSuccess: () => {
			invalidate();
			setRejectOpen(false);
			setRejectReason('');
			toast.success('Agency rejected');
		},
		onError: () => toast.error('Failed to reject agency'),
	});

	const suspendMutation = useMutation({
		mutationFn: () => adminApi.suspendAgency(id),
		onSuccess: () => {
			invalidate();
			toast.success('Agency suspended');
		},
		onError: () => toast.error('Failed to suspend agency'),
	});

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-start justify-between gap-4">
				<div>
					<Link
						to="/admin/agencies"
						className="mb-3 inline-flex items-center gap-1.5 text-sm text-white/40 hover:text-white/70"
					>
						<ArrowLeft className="size-3.5" />
						Back to agencies
					</Link>
					<div className="flex items-center gap-3">
						<h1 className="font-bold text-2xl text-white">{agency.orgName}</h1>
						<span
							className={cn(
								'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
								statusBadgeClass(agency.status),
							)}
						>
							{agency.status}
						</span>
					</div>
				</div>

				{/* Actions */}
				<div className="flex shrink-0 gap-2">
					{agency.status !== 'approved' && (
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button
									size="sm"
									className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
									disabled={approveMutation.isPending}
								>
									{approveMutation.isPending ? (
										<Spinner className="size-3.5" />
									) : (
										<CheckCircle className="size-3.5" />
									)}
									Approve
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent className="border-white/10 bg-[#0d1117]">
								<AlertDialogHeader>
									<AlertDialogTitle className="text-white">
										Approve agency?
									</AlertDialogTitle>
									<AlertDialogDescription className="text-white/50">
										This will allow{' '}
										<strong className="text-white/70">{agency.orgName}</strong>{' '}
										to post scholarships and manage applications.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel className="border-white/10 bg-transparent text-white/70 hover:bg-white/5">
										Cancel
									</AlertDialogCancel>
									<AlertDialogAction
										className="bg-emerald-600 hover:bg-emerald-700 text-white"
										onClick={() => approveMutation.mutate()}
									>
										Approve
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					)}

					{agency.status === 'pending' && (
						<Button
							size="sm"
							variant="outline"
							className="gap-1.5 border-rose-500/30 bg-rose-500/5 text-rose-400 hover:bg-rose-500/10"
							onClick={() => setRejectOpen(true)}
						>
							<XCircle className="size-3.5" />
							Reject
						</Button>
					)}

					{agency.status === 'approved' && (
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button
									size="sm"
									variant="outline"
									className="gap-1.5 border-orange-500/30 bg-orange-500/5 text-orange-400 hover:bg-orange-500/10"
									disabled={suspendMutation.isPending}
								>
									{suspendMutation.isPending ? (
										<Spinner className="size-3.5" />
									) : (
										<ShieldOff className="size-3.5" />
									)}
									Suspend
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent className="border-white/10 bg-[#0d1117]">
								<AlertDialogHeader>
									<AlertDialogTitle className="text-white">
										Suspend agency?
									</AlertDialogTitle>
									<AlertDialogDescription className="text-white/50">
										<strong className="text-white/70">{agency.orgName}</strong>{' '}
										will lose access to post scholarships and manage
										applications.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel className="border-white/10 bg-transparent text-white/70 hover:bg-white/5">
										Cancel
									</AlertDialogCancel>
									<AlertDialogAction
										className="bg-orange-600 hover:bg-orange-700 text-white"
										onClick={() => suspendMutation.mutate()}
									>
										Suspend
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					)}
				</div>
			</div>

			{/* Rejection reason (if rejected) */}
			{agency.status === 'rejected' && agency.rejectionReason && (
				<div className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-5 py-4">
					<p className="mb-1 font-medium text-rose-400 text-sm">
						Rejection reason
					</p>
					<p className="text-rose-300/70 text-sm">{agency.rejectionReason}</p>
				</div>
			)}

			{/* Cards grid */}
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				{/* Agency info */}
				<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
					<h2 className="mb-3 font-semibold text-sm text-white/60 uppercase tracking-wider">
						Agency Info
					</h2>
					<InfoRow label="Type" value={agency.agencyType} />
					<InfoRow label="Website" value={agency.websiteUrl} />
					<InfoRow label="Phone" value={agency.phone} />
					<InfoRow label="Address" value={agency.address} />
					<InfoRow label="Founded" value={agency.foundedYear} />
					{agency.description && (
						<div className="pt-2.5">
							<p className="mb-1 text-sm text-white/40">Description</p>
							<p className="text-sm text-white/70">{agency.description}</p>
						</div>
					)}
				</div>

				{/* Registration + owner */}
				<div className="space-y-4">
					<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
						<h2 className="mb-3 font-semibold text-sm text-white/60 uppercase tracking-wider">
							Registration
						</h2>
						<InfoRow label="Reg. Number" value={agency.registrationNumber} />
						<InfoRow label="License" value={agency.licenseNumber} />
						<InfoRow label="Contact Person" value={agency.contactPersonName} />
						<InfoRow label="Position" value={agency.contactPersonPosition} />
					</div>

					<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
						<h2 className="mb-3 font-semibold text-sm text-white/60 uppercase tracking-wider">
							Owner
						</h2>
						<InfoRow label="Name" value={agency.ownerName} />
						<InfoRow label="Email" value={agency.ownerEmail} />
						<InfoRow
							label="Joined"
							value={new Date(agency.createdAt).toLocaleDateString()}
						/>
					</div>
				</div>
			</div>

			{/* Reject dialog */}
			<Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
				<DialogContent className="border-white/10 bg-[#0d1117]">
					<DialogHeader>
						<DialogTitle className="text-white">Reject agency</DialogTitle>
					</DialogHeader>
					<div className="space-y-2 py-2">
						<label htmlFor="reject-reason" className="text-sm text-white/60">
							Reason <span className="text-rose-400">*</span>
						</label>
						<Textarea
							id="reject-reason"
							value={rejectReason}
							onChange={(e) => setRejectReason(e.target.value)}
							placeholder="Explain why this agency is being rejected…"
							className="min-h-[100px] border-white/10 bg-white/[0.03] text-white placeholder:text-white/30 focus:border-white/20"
						/>
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							className="border-white/10 bg-transparent text-white/70"
							onClick={() => setRejectOpen(false)}
						>
							Cancel
						</Button>
						<Button
							className="bg-rose-600 hover:bg-rose-700 text-white"
							disabled={!rejectReason.trim() || rejectMutation.isPending}
							onClick={() => rejectMutation.mutate(rejectReason.trim())}
						>
							{rejectMutation.isPending ? (
								<Spinner className="size-4" />
							) : (
								'Reject'
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
