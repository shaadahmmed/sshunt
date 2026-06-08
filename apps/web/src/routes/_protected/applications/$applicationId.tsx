import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Clock, FileText, Upload, X } from "lucide-react";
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
import { cn } from "#/lib/utils";
import {
	type ApplicationStatus,
	type ApplicationStep,
	applicationApi,
	applicationKeys,
	applicationQueries,
	type StepStatus,
} from "#/queries/application";

export const Route = createFileRoute("/_protected/applications/$applicationId")(
	{
		loader: ({ context, params }) =>
			context.queryClient.ensureQueryData(
				applicationQueries.detail(params.applicationId),
			),
		component: ApplicationDetailPage,
	},
);

// ─── Status configs ───────────────────────────────────────────────────────────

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

const STEP_STATUS_MAP: Record<
	StepStatus,
	{ label: string; badge: string; ring: string }
> = {
	pending: {
		label: "Pending",
		badge: "bg-white/5 text-white/30",
		ring: "border-white/10 bg-white/5",
	},
	in_review: {
		label: "In Review",
		badge: "bg-blue-500/10 text-blue-400",
		ring: "border-blue-500/30 bg-blue-500/10",
	},
	awaiting_document: {
		label: "Awaiting Doc",
		badge: "bg-amber-500/10 text-amber-400",
		ring: "border-amber-500/30 bg-amber-500/10",
	},
	approved: {
		label: "Approved",
		badge: "bg-emerald-500/10 text-emerald-400",
		ring: "border-emerald-500/30 bg-emerald-500/10",
	},
	rejected: {
		label: "Rejected",
		badge: "bg-red-500/10 text-red-400",
		ring: "border-red-500/30 bg-red-500/10",
	},
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(dateStr: string) {
	return new Date(dateStr).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function ApplicationDetailPage() {
	const { applicationId } = Route.useParams();
	const navigate = useNavigate({ from: "/applications/$applicationId" });
	const queryClient = useQueryClient();
	const { data: application } = useSuspenseQuery(
		applicationQueries.detail(applicationId),
	);
	const [withdrawOpen, setWithdrawOpen] = useState(false);

	const withdrawMutation = useMutation({
		mutationFn: () => applicationApi.withdraw(applicationId),
		onSuccess: () => {
			setWithdrawOpen(false);
			queryClient.invalidateQueries({ queryKey: applicationKeys.all });
			toast.success("Application withdrawn.");
			navigate({ to: "/applications" });
		},
		onError: () => {
			setWithdrawOpen(false);
			toast.error("Failed to withdraw application. Please try again.");
		},
	});

	const canWithdraw =
		application.status === "pending" || application.status === "in_review";

	const appStatus = APP_STATUS_MAP[application.status];

	return (
		<>
			<div className="mx-auto max-w-2xl space-y-6">
				{/* Back */}
				<Link
					to="/applications"
					className="inline-flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white/70"
				>
					<ArrowLeft className="size-4" />
					My Applications
				</Link>

				{/* Header card */}
				<div className="overflow-hidden rounded-2xl border border-white/7 bg-white/3">
					{application.scholarship.coverImageUrl ? (
						<div
							className="h-28 w-full bg-center bg-cover"
							style={{
								backgroundImage: `url(${application.scholarship.coverImageUrl})`,
							}}
						/>
					) : (
						<div className="h-28 w-full bg-linear-to-br from-slate-800/60 via-slate-700/20 to-transparent" />
					)}

					<div className="p-6">
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<p className="text-white/40 text-xs">Scholarship</p>
								<Link
									to="/scholarships/$id"
									params={{ id: application.scholarship.id }}
									className="font-semibold text-lg text-white leading-tight hover:text-white/80"
								>
									{application.scholarship.title}
								</Link>
							</div>
							<span
								className={cn(
									"shrink-0 rounded-full px-2.5 py-1 font-medium text-xs",
									appStatus.className,
								)}
							>
								{appStatus.label}
							</span>
						</div>

						<div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-white/30 text-xs">
							<span>Applied {formatDate(application.createdAt)}</span>
							{application.steps.length > 0 && (
								<span>
									Step {application.currentStepOrder} of{" "}
									{application.steps.length}
								</span>
							)}
						</div>

						{canWithdraw && (
							<button
								type="button"
								onClick={() => setWithdrawOpen(true)}
								className="mt-4 text-sm text-white/30 transition-colors hover:text-red-400"
							>
								Withdraw application
							</button>
						)}
					</div>
				</div>

				{/* Accepted banner */}
				{application.status === "accepted" && (
					<div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
						<p className="font-semibold text-emerald-400 text-sm">
							Application accepted
						</p>
						<p className="mt-1 text-sm text-white/60">
							Congratulations! Your application has been accepted.
						</p>
					</div>
				)}

				{/* Rejection banner */}
				{application.rejectionReason && (
					<div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
						<p className="font-semibold text-red-400 text-sm">
							Application rejected
						</p>
						<p className="mt-1 text-sm text-white/60">
							{application.rejectionReason}
						</p>
						{application.rejectedAtStep != null && (
							<p className="mt-1.5 text-white/30 text-xs">
								Rejected at step {application.rejectedAtStep}
							</p>
						)}
					</div>
				)}

				{/* Steps timeline */}
				{application.steps.length > 0 ? (
					<div>
						<h2 className="mb-4 font-semibold text-sm text-white/50 uppercase tracking-wider">
							Review Process
						</h2>
						<ol>
							{application.steps.map((step, i) => (
								<StepItem
									key={step.stepId}
									step={step}
									isLast={i === application.steps.length - 1}
								/>
							))}
						</ol>
					</div>
				) : (
					<div className="rounded-xl border border-white/6 bg-white/[0.02] p-4 text-center text-sm text-white/30">
						This scholarship has no review steps.
					</div>
				)}
			</div>

			{/* Withdraw dialog */}
			<AlertDialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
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
							onClick={() => withdrawMutation.mutate()}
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

// ─── Step timeline item ───────────────────────────────────────────────────────

function StepItem({
	step,
	isLast,
}: {
	step: ApplicationStep;
	isLast: boolean;
}) {
	const config = STEP_STATUS_MAP[step.status];

	return (
		<li className="flex gap-4">
			{/* Left: indicator + connector */}
			<div className="flex flex-col items-center">
				<div
					className={cn(
						"flex size-8 shrink-0 items-center justify-center rounded-full border",
						config.ring,
					)}
				>
					<StepIcon status={step.status} stepOrder={step.stepOrder} />
				</div>
				{!isLast && <div className="my-1 w-px flex-1 bg-white/6" />}
			</div>

			{/* Right: content */}
			<div className={cn("min-w-0 flex-1", !isLast && "pb-6")}>
				<div className="flex items-start justify-between gap-2">
					<p className="font-medium text-sm text-white">{step.title}</p>
					<span
						className={cn(
							"shrink-0 rounded-full px-2 py-0.5 font-medium text-xs",
							config.badge,
						)}
					>
						{config.label}
					</span>
				</div>

				{step.reviewerNote && (
					<div className="mt-2 rounded-lg border border-white/6 bg-white/3 px-3 py-2">
						<p className="text-white/50 text-xs">{step.reviewerNote}</p>
					</div>
				)}

				{step.documents.length > 0 && (
					<div className="mt-2 space-y-1.5">
						{step.documents.map((doc) => (
							<a
								key={doc.id}
								href={doc.cloudinaryUrl}
								target="_blank"
								rel="noreferrer"
								className="flex items-center gap-2 rounded-lg border border-white/6 bg-white/3 px-3 py-2 text-sm text-white/60 transition-colors hover:text-white/80"
							>
								<FileText className="size-3.5 shrink-0 text-white/30" />
								<span className="flex-1 truncate">{doc.documentLabel}</span>
								<span className="text-white/20 text-xs">
									{formatDate(doc.submittedAt)}
								</span>
							</a>
						))}
					</div>
				)}

				{step.reviewedAt && (
					<p className="mt-1.5 text-white/25 text-xs">
						Reviewed {formatDate(step.reviewedAt)}
					</p>
				)}
			</div>
		</li>
	);
}

function StepIcon({
	status,
	stepOrder,
}: {
	status: StepStatus;
	stepOrder: number;
}) {
	if (status === "approved")
		return <Check className="size-3.5 text-emerald-400" />;
	if (status === "rejected") return <X className="size-3.5 text-red-400" />;
	if (status === "in_review")
		return <Clock className="size-3.5 text-blue-400" />;
	if (status === "awaiting_document")
		return <Upload className="size-3.5 text-amber-400" />;
	return <span className="font-medium text-white/20 text-xs">{stepOrder}</span>;
}
