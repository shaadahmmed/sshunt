import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils";
import {
	type ApplicationStatus,
	applicationApi,
	applicationKeys,
	applicationQueries,
	type MyApplication,
} from "#/queries/application";

type TrackerSearch = { status?: ApplicationStatus; page: number };

const VALID_STATUSES: ApplicationStatus[] = [
	"pending",
	"in_review",
	"accepted",
	"rejected",
];

const TABS: { label: string; value?: ApplicationStatus }[] = [
	{ label: "All" },
	{ label: "Pending", value: "pending" },
	{ label: "In Review", value: "in_review" },
	{ label: "Accepted", value: "accepted" },
	{ label: "Rejected", value: "rejected" },
];

const STATUS_MAP: Record<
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

export const Route = createFileRoute("/_protected/applications/")({
	validateSearch: (search): TrackerSearch => ({
		status: VALID_STATUSES.includes(search.status as ApplicationStatus)
			? (search.status as ApplicationStatus)
			: undefined,
		page: Number(search.page) || 1,
	}),
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(
			applicationQueries.mine({ ...deps, limit: 20 }),
		),
	component: ApplicationsPage,
});

function formatDate(dateStr: string) {
	return new Date(dateStr).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

function ApplicationsPage() {
	const navigate = useNavigate({ from: "/applications" });
	const filters = Route.useSearch();
	const queryClient = useQueryClient();

	const { data } = useSuspenseQuery(
		applicationQueries.mine({ ...filters, limit: 20 }),
	);
	const { data: applications, meta } = data;

	const [withdrawTargetId, setWithdrawTargetId] = useState<string | null>(null);

	const withdrawMutation = useMutation({
		mutationFn: (id: string) => applicationApi.withdraw(id),
		onSuccess: () => {
			setWithdrawTargetId(null);
			queryClient.invalidateQueries({ queryKey: applicationKeys.all });
			toast.success("Application withdrawn.");
		},
		onError: () => {
			setWithdrawTargetId(null);
			toast.error("Failed to withdraw application. Please try again.");
		},
	});

	function goToPage(page: number) {
		navigate({ search: (prev) => ({ ...prev, page }), replace: true });
	}

	function goToTab(value: ApplicationStatus | undefined) {
		navigate({
			search: () => ({ status: value, page: 1 }),
			replace: true,
		});
	}

	return (
		<>
			<div className="space-y-6">
				<div>
					<h1 className="font-bold text-2xl text-white">My Applications</h1>
					<p className="mt-1 text-sm text-white/40">
						{meta.total} application{meta.total !== 1 ? "s" : ""} total
					</p>
				</div>

				{/* Status tabs */}
				<div className="flex gap-0 border-white/6 border-b">
					{TABS.map((tab) => {
						const active = filters.status === tab.value;
						return (
							<button
								key={tab.label}
								type="button"
								onClick={() => goToTab(tab.value)}
								className={cn(
									"-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors",
									active
										? "border-emerald-400 text-emerald-400"
										: "border-transparent text-white/40 hover:text-white/70",
								)}
							>
								{tab.label}
							</button>
						);
					})}
				</div>

				{/* Card grid */}
				{applications.length === 0 ? (
					<EmptyState
						status={filters.status}
						onClearFilter={() => goToTab(undefined)}
					/>
				) : (
					<>
						<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
							{applications.map((app) => (
								<ApplicationCard
									key={app.id}
									application={app}
									onWithdraw={() => setWithdrawTargetId(app.id)}
								/>
							))}
						</div>

						{meta.totalPages > 1 && (
							<div className="flex items-center justify-center gap-2 pt-2">
								<Button
									variant="outline"
									size="sm"
									disabled={filters.page <= 1}
									onClick={() => goToPage(filters.page - 1)}
									className="border-white/10 bg-white/4 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30"
								>
									Previous
								</Button>
								<span className="text-sm text-white/40">
									{filters.page} / {meta.totalPages}
								</span>
								<Button
									variant="outline"
									size="sm"
									disabled={filters.page >= meta.totalPages}
									onClick={() => goToPage(filters.page + 1)}
									className="border-white/10 bg-white/4 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30"
								>
									Next
								</Button>
							</div>
						)}
					</>
				)}
			</div>

			{/* Withdraw confirmation */}
			<AlertDialog
				open={withdrawTargetId !== null}
				onOpenChange={(open) => {
					if (!open) setWithdrawTargetId(null);
				}}
			>
				<AlertDialogContent className="border-white/10 bg-[#0a1516]">
					<AlertDialogHeader>
						<AlertDialogTitle className="text-white">
							Withdraw application?
						</AlertDialogTitle>
						<AlertDialogDescription className="text-white/50">
							This action cannot be undone. Your application will be permanently
							withdrawn.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel className="border-white/10 bg-transparent text-white/60 hover:bg-white/5 hover:text-white">
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							onClick={() =>
								withdrawTargetId && withdrawMutation.mutate(withdrawTargetId)
							}
							disabled={withdrawMutation.isPending}
							className="bg-red-500 text-white hover:bg-red-400"
						>
							{withdrawMutation.isPending ? "Withdrawing…" : "Yes, withdraw"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}

function ApplicationCard({
	application,
	onWithdraw,
}: {
	application: MyApplication;
	onWithdraw: () => void;
}) {
	const canWithdraw =
		application.status === "pending" || application.status === "in_review";

	return (
		<div className="overflow-hidden rounded-2xl border border-white/7 bg-white/3">
			<Link
				to="/applications/$applicationId"
				params={{ applicationId: application.id }}
				className="block"
			>
				{application.scholarship.coverImageUrl ? (
					<div
						className="h-24 w-full bg-center bg-cover"
						style={{
							backgroundImage: `url(${application.scholarship.coverImageUrl})`,
						}}
					/>
				) : (
					<div className="h-24 w-full bg-linear-to-br from-slate-800/60 via-slate-700/20 to-transparent" />
				)}

				<div className="p-4">
					<div className="flex items-start gap-2">
						<p className="line-clamp-2 flex-1 font-semibold text-sm text-white">
							{application.scholarship.title}
						</p>
						<StatusBadge status={application.status} />
					</div>
					<p className="mt-2 text-white/30 text-xs">
						Applied {formatDate(application.createdAt)}
					</p>
					{application.currentStepOrder > 0 && (
						<p className="mt-0.5 text-white/20 text-xs">
							Step {application.currentStepOrder}
						</p>
					)}
				</div>
			</Link>

			{canWithdraw && (
				<div className="border-white/6 border-t px-4 pt-2.5 pb-3">
					<button
						type="button"
						onClick={onWithdraw}
						className="text-sm text-white/30 transition-colors hover:text-red-400"
					>
						Withdraw application
					</button>
				</div>
			)}
		</div>
	);
}

function StatusBadge({ status }: { status: ApplicationStatus }) {
	const s = STATUS_MAP[status];
	return (
		<span
			className={cn(
				"shrink-0 rounded-full px-2 py-0.5 font-medium text-xs",
				s.className,
			)}
		>
			{s.label}
		</span>
	);
}

function EmptyState({
	status,
	onClearFilter,
}: {
	status?: ApplicationStatus;
	onClearFilter: () => void;
}) {
	return (
		<div className="flex flex-col items-center gap-4 py-24 text-center">
			<div className="flex size-16 items-center justify-center rounded-full bg-white/4">
				<FileText className="size-7 text-white/20" />
			</div>
			<div>
				<p className="font-medium text-white/60">
					{status
						? `No ${STATUS_MAP[status].label.toLowerCase()} applications`
						: "No applications yet"}
				</p>
				<p className="mt-1 text-sm text-white/30">
					{status
						? "Try a different status filter"
						: "Browse scholarships to get started"}
				</p>
			</div>
			{status ? (
				<button
					type="button"
					onClick={onClearFilter}
					className="mt-1 text-emerald-400 text-sm hover:text-emerald-300"
				>
					Show all applications
				</button>
			) : (
				<Link
					to="/scholarships"
					className="mt-1 text-emerald-400 text-sm hover:text-emerald-300"
				>
					Browse Scholarships →
				</Link>
			)}
		</div>
	);
}
