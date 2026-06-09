import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ShieldBan, ShieldCheck } from 'lucide-react';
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
import { Input } from '#/components/ui/input';
import { Spinner } from '#/components/ui/spinner';
import { Textarea } from '#/components/ui/textarea';
import { adminApi, adminKeys, adminQueries } from '#/queries/admin';

export const Route = createFileRoute('/admin/users/$id')({
	loader: ({ context: { queryClient }, params }) =>
		queryClient.ensureQueryData(adminQueries.user(params.id)),
	component: UserDetailPage,
});

function InfoRow({
	label,
	value,
}: {
	label: string;
	value: string | boolean | null | undefined;
}) {
	const display =
		typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (value ?? '—');
	return (
		<div className="flex justify-between gap-4 border-b border-white/[0.05] py-2.5 last:border-0">
			<span className="shrink-0 text-sm text-white/40">{label}</span>
			<span className="text-right text-sm text-white/80">{display}</span>
		</div>
	);
}

function UserDetailPage() {
	const { id } = Route.useParams();
	const { data: user } = useSuspenseQuery(adminQueries.user(id));
	const queryClient = useQueryClient();

	const [banOpen, setBanOpen] = useState(false);
	const [banReason, setBanReason] = useState('');
	const [banExpiry, setBanExpiry] = useState('');

	function invalidate() {
		queryClient.invalidateQueries({ queryKey: adminKeys.user(id) });
		queryClient.invalidateQueries({ queryKey: adminKeys.users() });
	}

	const banMutation = useMutation({
		mutationFn: () => adminApi.banUser(id, banReason.trim(), banExpiry || null),
		onSuccess: () => {
			invalidate();
			setBanOpen(false);
			setBanReason('');
			setBanExpiry('');
			toast.success('User banned');
		},
		onError: () => toast.error('Failed to ban user'),
	});

	const unbanMutation = useMutation({
		mutationFn: () => adminApi.unbanUser(id),
		onSuccess: () => {
			invalidate();
			toast.success('User unbanned');
		},
		onError: () => toast.error('Failed to unban user'),
	});

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-start justify-between gap-4">
				<div>
					<Link
						to="/admin/users"
						className="mb-3 inline-flex items-center gap-1.5 text-sm text-white/40 hover:text-white/70"
					>
						<ArrowLeft className="size-3.5" />
						Back to users
					</Link>
					<div className="flex items-center gap-3">
						<h1 className="font-bold text-2xl text-white">{user.name}</h1>
						{user.banned ? (
							<span className="inline-flex rounded-full border border-rose-500/20 bg-rose-500/10 px-2.5 py-0.5 font-medium text-rose-400 text-xs">
								Banned
							</span>
						) : (
							<span className="inline-flex rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-medium text-white/50 text-xs">
								Active
							</span>
						)}
					</div>
				</div>

				{/* Ban / Unban action */}
				{user.banned ? (
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button
								size="sm"
								className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
								disabled={unbanMutation.isPending}
							>
								{unbanMutation.isPending ? (
									<Spinner className="size-3.5" />
								) : (
									<ShieldCheck className="size-3.5" />
								)}
								Unban user
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent className="border-white/10 bg-[#0d1117]">
							<AlertDialogHeader>
								<AlertDialogTitle className="text-white">
									Unban {user.name}?
								</AlertDialogTitle>
								<AlertDialogDescription className="text-white/50">
									This will restore the user's access to the platform.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel className="border-white/10 bg-transparent text-white/70 hover:bg-white/5">
									Cancel
								</AlertDialogCancel>
								<AlertDialogAction
									className="bg-emerald-600 text-white hover:bg-emerald-700"
									onClick={() => unbanMutation.mutate()}
								>
									Unban
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				) : (
					<Button
						size="sm"
						variant="outline"
						className="gap-1.5 border-rose-500/30 bg-rose-500/5 text-rose-400 hover:bg-rose-500/10"
						onClick={() => setBanOpen(true)}
					>
						<ShieldBan className="size-3.5" />
						Ban user
					</Button>
				)}
			</div>

			{/* Ban details */}
			{user.banned && (
				<div className="space-y-1 rounded-xl border border-rose-500/20 bg-rose-500/5 px-5 py-4">
					<p className="font-medium text-rose-400 text-sm">Banned</p>
					{user.banReason && (
						<p className="text-rose-300/70 text-sm">
							<span className="text-rose-300/50">Reason: </span>
							{user.banReason}
						</p>
					)}
					{user.banExpires && (
						<p className="text-rose-300/50 text-xs">
							Expires: {new Date(user.banExpires).toLocaleString()}
						</p>
					)}
				</div>
			)}

			{/* Info cards */}
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
					<h2 className="mb-3 font-semibold text-sm text-white/60 uppercase tracking-wider">
						User Info
					</h2>
					<InfoRow label="Name" value={user.name} />
					<InfoRow label="Email" value={user.email} />
					<InfoRow
						label="Username"
						value={user.username ? `@${user.username}` : null}
					/>
					<InfoRow label="Role" value={user.role} />
					<InfoRow label="Onboarding" value={user.onboardingCompleted} />
					<InfoRow
						label="Joined"
						value={new Date(user.createdAt).toLocaleDateString()}
					/>
				</div>

				<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5">
					<h2 className="mb-3 font-semibold text-sm text-white/60 uppercase tracking-wider">
						Account Status
					</h2>
					<InfoRow label="Banned" value={user.banned ?? false} />
					<InfoRow label="Ban reason" value={user.banReason} />
					<InfoRow
						label="Ban expires"
						value={
							user.banExpires
								? new Date(user.banExpires).toLocaleString()
								: null
						}
					/>
				</div>
			</div>

			{/* Ban dialog */}
			<Dialog open={banOpen} onOpenChange={setBanOpen}>
				<DialogContent className="border-white/10 bg-[#0d1117]">
					<DialogHeader>
						<DialogTitle className="text-white">Ban {user.name}</DialogTitle>
					</DialogHeader>
					<div className="space-y-4 py-2">
						<div className="space-y-2">
							<label htmlFor="ban-reason" className="text-sm text-white/60">
								Reason <span className="text-rose-400">*</span>
							</label>
							<Textarea
								id="ban-reason"
								value={banReason}
								onChange={(e) => setBanReason(e.target.value)}
								placeholder="Explain why this user is being banned"
								className="min-h-[80px] border-white/10 bg-white/[0.03] text-white placeholder:text-white/30 focus:border-white/20"
							/>
						</div>
						<div className="space-y-2">
							<label htmlFor="ban-expiry" className="text-sm text-white/60">
								Expires at{' '}
								<span className="text-white/30 text-xs">
									(optional, leave blank for permanent)
								</span>
							</label>
							<Input
								id="ban-expiry"
								type="datetime-local"
								value={banExpiry}
								onChange={(e) => setBanExpiry(e.target.value)}
								className="border-white/10 bg-white/[0.03] text-white focus:border-white/20"
							/>
						</div>
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							className="border-white/10 bg-transparent text-white/70"
							onClick={() => setBanOpen(false)}
						>
							Cancel
						</Button>
						<Button
							className="bg-rose-600 text-white hover:bg-rose-700"
							disabled={!banReason.trim() || banMutation.isPending}
							onClick={() => banMutation.mutate()}
						>
							{banMutation.isPending ? (
								<Spinner className="size-4" />
							) : (
								'Ban user'
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
