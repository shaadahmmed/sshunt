import {
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeft,
	BookOpen,
	Calendar,
	ChevronLeft,
	ChevronRight,
	ExternalLink,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { Spinner } from "#/components/ui/spinner";
import { Textarea } from "#/components/ui/textarea";
import { cn } from "#/lib/utils";
import type {
	AgencyApplication,
	AgencyApplicationStatus,
	AgencyApplicationStep,
	ReviewStepAction,
} from "#/queries/scholarship";
import {
	scholarshipApi,
	scholarshipKeys,
	scholarshipQueries,
} from "#/queries/scholarship";

// ─── Route ────────────────────────────────────────────────────────────────────

const searchSchema = z.object({
	status: z
		.enum(["pending", "in_review", "accepted", "rejected"])
		.optional(),
	page: z.coerce.number().int().min(1).optional(),
});

type AppSearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/agency/scholarship/$id_/applications")({
	validateSearch: (search): AppSearch => {
		const parsed = searchSchema.safeParse(search);
		return parsed.success ? parsed.data : {};
	},
	loaderDeps: ({ search }) => search,
	loader: ({ context: { queryClient }, params, deps }) =>
		Promise.all([
			queryClient.ensureQueryData(scholarshipQueries.agencyDetail(params.id)),
			queryClient.ensureQueryData(
				scholarshipQueries.agencyApplications(params.id, deps),
			),
		]),
	component: ScholarshipApplicationsPage,
});

// ─── Constants ────────────────────────────────────────────────────────────────

const APP_STATUS_TABS: Array<{
	label: string;
	value: AgencyApplicationStatus | undefined;
}> = [
	{ label: "All", value: undefined },
	{ label: "Pending", value: "pending" },
	{ label: "In Review", value: "in_review" },
	{ label: "Accepted", value: "accepted" },
	{ label: "Rejected", value: "rejected" },
];

const appStatusStyles: Record<AgencyApplicationStatus, string> = {
	pending: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
	in_review: "bg-sky-500/10 text-sky-400 border border-sky-500/20",
	accepted: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
	rejected: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
};

const stepStatusConfig: Record<
	AgencyApplicationStep["status"],
	{ label: string; className: string }
> = {
	pending: { label: "Pending", className: "text-white/40" },
	in_review: { label: "In Review", className: "text-sky-400" },
	awaiting_document: {
		label: "Awaiting Document",
		className: "text-amber-400",
	},
	approved: { label: "Approved", className: "text-emerald-500" },
	rejected: { label: "Rejected", className: "text-rose-400" },
};

const containerVariants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.055 } },
};

const rowVariants = {
	hidden: { opacity: 0, y: 16 },
	show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

// ─── StepRow ──────────────────────────────────────────────────────────────────

interface StepRowProps {
	step: AgencyApplicationStep;
	isRejectingThis: boolean;
	rejectNote: string;
	onStartReject: () => void;
	onNoteChange: (note: string) => void;
	onCancelReject: () => void;
	onAction: (action: ReviewStepAction, reviewerNote?: string) => void;
	isMutating: boolean;
}

function StepRow({
	step,
	isRejectingThis,
	rejectNote,
	onStartReject,
	onNoteChange,
	onCancelReject,
	onAction,
	isMutating,
}: StepRowProps) {
	const isLocked = step.status === "approved" || step.status === "rejected";

	return (
		<div className="space-y-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-4">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0 flex-1">
					<div className="flex flex-wrap items-center gap-2">
						<span className="shrink-0 text-white/40 text-xs">
							Step {step.stepOrder}
						</span>
						<span
							className={cn(
								"font-medium text-xs",
								stepStatusConfig[step.status].className,
							)}
						>
							{stepStatusConfig[step.status].label}
						</span>
					</div>
					<p className="mt-0.5 font-medium text-sm text-white">{step.title}</p>
					{step.reviewerNote && (
						<p className="mt-1 text-white/40 text-xs">
							"{step.reviewerNote}"
						</p>
					)}
				</div>

				{!isLocked && !isRejectingThis && (
					<div className="flex shrink-0 gap-2">
						{step.status === "pending" && (
							<Button
								size="sm"
								variant="ghost"
								onClick={() => onAction("start_review")}
								disabled={isMutating}
								className="h-7 text-sky-400 hover:bg-sky-500/10 hover:text-sky-300"
							>
								{isMutating ? (
									<Spinner className="size-3" />
								) : (
									"Start Review"
								)}
							</Button>
						)}
						{(step.status === "in_review" ||
							step.status === "awaiting_document") && (
							<>
								<Button
									size="sm"
									variant="ghost"
									onClick={() => onAction("approve")}
									disabled={isMutating}
									className="h-7 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300"
								>
									{isMutating ? (
										<Spinner className="size-3" />
									) : (
										"Approve"
									)}
								</Button>
								{step.status === "in_review" && step.requiresDocument && (
									<Button
										size="sm"
										variant="ghost"
										onClick={() => onAction("request_document")}
										disabled={isMutating}
										className="h-7 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300"
									>
										Request Doc
									</Button>
								)}
								<Button
									size="sm"
									variant="ghost"
									onClick={onStartReject}
									disabled={isMutating}
									className="h-7 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
								>
									Reject
								</Button>
							</>
						)}
					</div>
				)}
			</div>

			{isRejectingThis && (
				<div className="space-y-2">
					<Textarea
						placeholder="Reviewer note (optional)…"
						value={rejectNote}
						onChange={(e) => onNoteChange(e.target.value)}
						rows={2}
						className="text-sm"
					/>
					<div className="flex justify-end gap-2">
						<Button
							size="sm"
							variant="ghost"
							onClick={onCancelReject}
							className="h-7 text-white/60"
						>
							Cancel
						</Button>
						<Button
							size="sm"
							onClick={() => onAction("reject", rejectNote || undefined)}
							disabled={isMutating}
							className="h-7 bg-rose-600 text-white hover:bg-rose-500"
						>
							{isMutating && <Spinner className="mr-1.5 size-3" />}
							Confirm Reject
						</Button>
					</div>
				</div>
			)}

			{step.documents.length > 0 && (
				<div className="space-y-1 border-white/[0.05] border-t pt-2">
					{step.documents.map((doc) => (
						<a
							key={doc.id}
							href={doc.cloudinaryUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="flex items-center gap-1.5 text-sky-400 text-xs hover:text-sky-300"
						>
							<ExternalLink className="size-3" />
							{doc.documentLabel}
						</a>
					))}
				</div>
			)}
		</div>
	);
}

// ─── ReviewDialog ─────────────────────────────────────────────────────────────

function ReviewDialog({
	appId,
	scholarshipId,
	open,
	onClose,
}: {
	appId: string;
	scholarshipId: string;
	open: boolean;
	onClose: () => void;
}) {
	const queryClient = useQueryClient();
	const [rejectingStep, setRejectingStep] = useState<{
		stepId: string;
		note: string;
	} | null>(null);

	const { data: detail, isLoading } = useQuery({
		...scholarshipQueries.agencyApplicationDetail(scholarshipId, appId),
		enabled: open && !!appId,
	});

	const reviewStepMutation = useMutation({
		mutationFn: ({
			stepId,
			action,
			reviewerNote,
		}: {
			stepId: string;
			action: ReviewStepAction;
			reviewerNote?: string;
		}) => scholarshipApi.reviewStep(appId, stepId, { action, reviewerNote }),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: scholarshipKeys.agency.application(scholarshipId, appId),
			});
			queryClient.invalidateQueries({
				queryKey: scholarshipKeys.agency.applications(scholarshipId),
			});
			setRejectingStep(null);
			toast.success("Step updated.");
		},
		onError: () => toast.error("Failed to update step"),
	});

	return (
		<Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Review Application</DialogTitle>
					{detail && (
						<DialogDescription>
							{detail.student.name} · {detail.student.email}
						</DialogDescription>
					)}
				</DialogHeader>

				<div className="max-h-[60vh] space-y-3 overflow-y-auto py-1">
					{isLoading ? (
						<div className="flex justify-center py-10">
							<Spinner className="size-6 text-white/30" />
						</div>
					) : detail ? (
						detail.steps.length > 0 ? (
							detail.steps.map((step) => (
								<StepRow
									key={step.stepId}
									step={step}
									isRejectingThis={rejectingStep?.stepId === step.stepId}
									rejectNote={
										rejectingStep?.stepId === step.stepId
											? rejectingStep.note
											: ""
									}
									onStartReject={() =>
										setRejectingStep({ stepId: step.stepId, note: "" })
									}
									onNoteChange={(note) =>
										setRejectingStep((prev) =>
											prev ? { ...prev, note } : null,
										)
									}
									onCancelReject={() => setRejectingStep(null)}
									onAction={(action, reviewerNote) =>
										reviewStepMutation.mutate({
											stepId: step.stepId,
											action,
											reviewerNote,
										})
									}
									isMutating={
										reviewStepMutation.isPending &&
										reviewStepMutation.variables?.stepId === step.stepId
									}
								/>
							))
						) : (
							<p className="py-6 text-center text-sm text-white/40">
								No review steps defined for this scholarship.
							</p>
						)
					) : null}
				</div>

				<DialogFooter>
					<Button
						variant="ghost"
						onClick={onClose}
						className="text-white/60 hover:text-white"
					>
						Close
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ─── RejectDialog ─────────────────────────────────────────────────────────────

function RejectDialog({
	appId,
	scholarshipId,
	open,
	onClose,
}: {
	appId: string;
	scholarshipId: string;
	open: boolean;
	onClose: () => void;
}) {
	const queryClient = useQueryClient();
	const [reason, setReason] = useState("");

	const rejectMutation = useMutation({
		mutationFn: () => scholarshipApi.rejectApplication(appId, reason),
		onSuccess: () => {
			queryClient.invalidateQueries({
				queryKey: scholarshipKeys.agency.applications(scholarshipId),
			});
			toast.success("Application rejected.");
			setReason("");
			onClose();
		},
		onError: () => toast.error("Failed to reject application"),
	});

	return (
		<Dialog
			open={open}
			onOpenChange={(o) => {
				if (!o) {
					setReason("");
					onClose();
				}
			}}
		>
			<DialogContent className="max-w-md">
				<DialogHeader>
					<DialogTitle>Reject this application?</DialogTitle>
					<DialogDescription>
						Provide a reason so the applicant understands why their application
						was not accepted.
					</DialogDescription>
				</DialogHeader>
				<Textarea
					placeholder="Rejection reason…"
					value={reason}
					onChange={(e) => setReason(e.target.value)}
					rows={3}
					className="mt-2"
				/>
				<DialogFooter>
					<Button
						variant="ghost"
						onClick={() => {
							setReason("");
							onClose();
						}}
						className="text-white/60 hover:text-white"
					>
						Cancel
					</Button>
					<Button
						onClick={() => rejectMutation.mutate()}
						disabled={!reason.trim() || rejectMutation.isPending}
						className="bg-rose-600 text-white hover:bg-rose-500"
					>
						{rejectMutation.isPending ? (
							<span className="flex items-center gap-2">
								<Spinner className="size-4" />
								Rejecting…
							</span>
						) : (
							"Reject Application"
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// ─── ApplicationRow ───────────────────────────────────────────────────────────

function ApplicationRow({
	app,
	onReview,
	onReject,
}: {
	app: AgencyApplication;
	onReview: () => void;
	onReject: () => void;
}) {
	const isTerminal =
		app.status === "accepted" || app.status === "rejected";
	const statusLabel =
		app.status === "in_review"
			? "In Review"
			: app.status.charAt(0).toUpperCase() + app.status.slice(1);

	return (
		<div className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-5">
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-2">
					<span
						className={cn(
							"rounded-full px-2.5 py-0.5 font-medium text-xs",
							appStatusStyles[app.status],
						)}
					>
						{statusLabel}
					</span>
					<span className="font-semibold text-sm text-white">
						{app.student.name}
					</span>
				</div>
				<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-white/40 text-xs">
					<span>{app.student.email}</span>
					<span className="flex items-center gap-1">
						<Calendar className="size-3" />
						{new Date(app.createdAt).toLocaleDateString("en-GB", {
							day: "numeric",
							month: "short",
							year: "numeric",
						})}
					</span>
					{app.currentStepOrder > 0 && (
						<span>Step {app.currentStepOrder}</span>
					)}
				</div>
			</div>

			{!isTerminal && (
				<div className="flex shrink-0 items-center gap-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={onReview}
						className="h-8 text-sky-400 hover:bg-sky-500/10 hover:text-sky-300"
					>
						Review
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={onReject}
						className="h-8 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
					>
						Reject
					</Button>
				</div>
			)}
		</div>
	);
}

// ─── EmptyState ───────────────────────────────────────────────────────────────

function EmptyState({
	status,
	onClear,
}: {
	status: AgencyApplicationStatus | undefined;
	onClear: () => void;
}) {
	return (
		<div className="flex flex-col items-center justify-center py-20 text-center">
			<div className="mb-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
				<BookOpen className="size-10 text-white/20" />
			</div>
			<p className="font-medium text-white/60">
				{status
					? `No ${status.replace("_", " ")} applications`
					: "No applications yet"}
			</p>
			<p className="mt-1 text-sm text-white/30">
				{status
					? "Try a different filter."
					: "Applications will appear here once students apply."}
			</p>
			{status && (
				<Button
					variant="ghost"
					size="sm"
					onClick={onClear}
					className="mt-4 text-white/50 hover:text-white"
				>
					Clear filter
				</Button>
			)}
		</div>
	);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function ScholarshipApplicationsPage() {
	const { id } = Route.useParams();
	const navigate = useNavigate();
	const search = Route.useSearch();

	const activeStatus = search.status;
	const currentPage = search.page ?? 1;

	const { data: scholarship } = useSuspenseQuery(
		scholarshipQueries.agencyDetail(id),
	);
	const { data: appsData } = useSuspenseQuery(
		scholarshipQueries.agencyApplications(id, {
			status: activeStatus,
			page: currentPage,
		}),
	);

	const applications = appsData.data;
	const meta = appsData.meta;

	const [dialog, setDialog] = useState<
		| { type: "review"; appId: string }
		| { type: "reject"; appId: string }
		| null
	>(null);

	function setStatus(status: AgencyApplicationStatus | undefined) {
		navigate({
			to: "/agency/scholarship/$id/applications" as never,
			params: { id } as never,
			search: { status },
			replace: true,
		});
	}

	function setPage(page: number) {
		navigate({
			to: "/agency/scholarship/$id/applications" as never,
			params: { id } as never,
			search: { status: activeStatus, page },
			replace: true,
		});
	}

	return (
		<div className="space-y-6">
			<div>
				<button
					type="button"
					onClick={() =>
						navigate({
							to: "/agency/scholarship/$id" as never,
							params: { id } as never,
						})
					}
					className="mb-3 flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white/70"
				>
					<ArrowLeft className="size-3.5" />
					{scholarship.title}
				</button>
				<h1 className="font-bold text-2xl text-white">Applications</h1>
				<p className="mt-1 text-sm text-white/50">
					{meta.total} application{meta.total !== 1 ? "s" : ""} total
				</p>
			</div>

			{/* Status filter tabs */}
			<div className="flex gap-1 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1">
				{APP_STATUS_TABS.map((tab) => {
					const isActive = activeStatus === tab.value;
					return (
						<button
							key={tab.label}
							type="button"
							onClick={() => setStatus(tab.value)}
							className={cn(
								"relative rounded-md px-3 py-1.5 text-sm transition-colors",
								isActive
									? "text-white"
									: "text-white/50 hover:text-white/80",
							)}
						>
							{isActive && (
								<motion.div
									layoutId="applications-tab-pill"
									className="absolute inset-0 rounded-md bg-white/[0.08]"
									transition={{
										type: "spring",
										stiffness: 400,
										damping: 30,
									}}
								/>
							)}
							<span className="relative z-10">{tab.label}</span>
						</button>
					);
				})}
			</div>

			{/* Application list */}
			{applications.length === 0 ? (
				<EmptyState
					status={activeStatus}
					onClear={() => setStatus(undefined)}
				/>
			) : (
				<motion.div
					variants={containerVariants}
					initial="hidden"
					animate="show"
					className="space-y-3"
				>
					{applications.map((app) => (
						<motion.div key={app.id} variants={rowVariants}>
							<ApplicationRow
								app={app}
								onReview={() => setDialog({ type: "review", appId: app.id })}
								onReject={() => setDialog({ type: "reject", appId: app.id })}
							/>
						</motion.div>
					))}
				</motion.div>
			)}

			{/* Pagination */}
			{meta.totalPages > 1 && (
				<div className="flex items-center justify-between border-white/[0.07] border-t pt-4">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setPage(currentPage - 1)}
						disabled={currentPage <= 1}
						className="text-white/60 hover:text-white"
					>
						<ChevronLeft className="mr-1 size-4" />
						Previous
					</Button>
					<span className="text-sm text-white/40">
						Page {currentPage} of {meta.totalPages}
					</span>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setPage(currentPage + 1)}
						disabled={currentPage >= meta.totalPages}
						className="text-white/60 hover:text-white"
					>
						Next
						<ChevronRight className="ml-1 size-4" />
					</Button>
				</div>
			)}

			{/* Dialogs */}
			<ReviewDialog
				appId={dialog?.type === "review" ? dialog.appId : ""}
				scholarshipId={id}
				open={dialog?.type === "review" ?? false}
				onClose={() => setDialog(null)}
			/>
			<RejectDialog
				appId={dialog?.type === "reject" ? dialog.appId : ""}
				scholarshipId={id}
				open={dialog?.type === "reject" ?? false}
				onClose={() => setDialog(null)}
			/>
		</div>
	);
}
