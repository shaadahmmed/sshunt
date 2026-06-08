import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import axios from "axios";
import {
	ArrowLeft,
	BookOpen,
	Calendar,
	CheckCircle2,
	DollarSign,
	FileText,
	GraduationCap,
	MapPin,
	Users,
} from "lucide-react";
import { type ComponentType, type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
import { cn } from "#/lib/utils";
import { applicationApi, applicationKeys } from "#/queries/application";
import {
	type ScholarshipStep,
	scholarshipQueries,
} from "#/queries/scholarship";

export const Route = createFileRoute("/_protected/scholarships/$id")({
	loader: ({ context, params }) =>
		context.queryClient.ensureQueryData(
			scholarshipQueries.studentDetail(params.id),
		),
	component: ScholarshipDetailPage,
});

const DEGREE_LABELS: Record<string, string> = {
	diploma: "Diploma",
	bachelor: "Bachelor's",
	master: "Master's",
	phd: "PhD",
	other: "Other",
};

const GENDER_LABELS: Record<string, string> = {
	male: "Male only",
	female: "Female only",
	any: "Any gender",
};

function amountLabel(amount: string | null, currency: string | null) {
	if (!amount || Number(amount) === 0) return "Full-ride";
	return `${Number(amount).toLocaleString()} ${currency ?? ""}`.trim();
}

function formatDeadline(deadline: string) {
	return new Date(deadline).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

function daysLeft(deadline: string) {
	return Math.ceil((new Date(deadline).getTime() - Date.now()) / 86_400_000);
}

function ScholarshipDetailPage() {
	const { id } = Route.useParams();
	const queryClient = useQueryClient();
	const { data: scholarship } = useSuspenseQuery(
		scholarshipQueries.studentDetail(id),
	);
	const [dialogOpen, setDialogOpen] = useState(false);
	const [hasApplied, setHasApplied] = useState(false);

	const applyMutation = useMutation({
		mutationFn: () => applicationApi.apply(id),
		onSuccess: () => {
			setHasApplied(true);
			setDialogOpen(false);
			queryClient.invalidateQueries({ queryKey: applicationKeys.all });
			toast.success("Application submitted successfully!");
		},
		onError: (err) => {
			setDialogOpen(false);
			if (axios.isAxiosError(err)) {
				const status = err.response?.status;
				if (status === 409) {
					toast.error("You have already applied to this scholarship.");
					setHasApplied(true);
				} else if (status === 400) {
					toast.error("This scholarship is not accepting applications.");
				} else {
					toast.error("Something went wrong. Please try again.");
				}
			}
		},
	});

	const deadlinePassed = !!(
		scholarship.deadline && new Date(scholarship.deadline) < new Date()
	);

	const dl =
		scholarship.deadline && !deadlinePassed
			? daysLeft(scholarship.deadline)
			: null;

	let applyState: "apply" | "closed" | "not-published" | "applied";
	if (hasApplied) {
		applyState = "applied";
	} else if (scholarship.status !== "published") {
		applyState = "not-published";
	} else if (deadlinePassed) {
		applyState = "closed";
	} else {
		applyState = "apply";
	}

	return (
		<>
			<div className="mx-auto max-w-5xl space-y-6">
				{/* Back */}
				<Link
					to="/scholarships"
					className="inline-flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white/70"
				>
					<ArrowLeft className="size-4" />
					Browse Scholarships
				</Link>

				{/* Cover */}
				{scholarship.coverImageUrl ? (
					<div
						className="h-52 w-full rounded-2xl bg-center bg-cover"
						style={{
							backgroundImage: `url(${scholarship.coverImageUrl})`,
						}}
					/>
				) : (
					<div className="h-52 w-full rounded-2xl bg-linear-to-br from-emerald-900/50 via-emerald-800/20 to-transparent" />
				)}

				{/* Two-column body */}
				<div className="grid gap-8 lg:grid-cols-3">
					{/* ── Main content ── */}
					<div className="space-y-8 lg:col-span-2">
						{/* Title + status */}
						<div>
							<div className="flex flex-wrap items-start justify-between gap-3">
								<h1 className="font-bold text-2xl text-white leading-tight">
									{scholarship.title}
								</h1>
								<StatusBadge status={scholarship.status} />
							</div>
							<div className="mt-2 flex flex-wrap gap-1.5">
								{scholarship.fieldOfStudy && (
									<Chip icon={BookOpen}>{scholarship.fieldOfStudy}</Chip>
								)}
								{scholarship.degreeLevel && (
									<Chip icon={GraduationCap}>
										{DEGREE_LABELS[scholarship.degreeLevel] ??
											scholarship.degreeLevel}
									</Chip>
								)}
								{scholarship.country && (
									<Chip icon={MapPin}>{scholarship.country}</Chip>
								)}
							</div>
						</div>

						{/* Description */}
						{scholarship.description && (
							<section className="space-y-2">
								<SectionHeading>About</SectionHeading>
								<p className="text-sm text-white/60 leading-relaxed">
									{scholarship.description}
								</p>
							</section>
						)}

						{/* Eligibility */}
						<section className="space-y-4">
							<SectionHeading>Eligibility & Details</SectionHeading>
							<div className="grid gap-4 sm:grid-cols-2">
								<InfoRow icon={DollarSign} label="Award amount">
									{amountLabel(scholarship.amount, scholarship.currency)}
								</InfoRow>
								{scholarship.deadline && (
									<InfoRow icon={Calendar} label="Application deadline">
										<span
											className={cn(
												deadlinePassed
													? "text-red-400"
													: dl !== null && dl <= 7
														? "text-amber-400"
														: undefined,
											)}
										>
											{formatDeadline(scholarship.deadline)}
											{!deadlinePassed && dl !== null && (
												<span className="ml-1.5 text-xs opacity-70">
													({dl}d left)
												</span>
											)}
											{deadlinePassed && (
												<span className="ml-1.5 text-xs">(closed)</span>
											)}
										</span>
									</InfoRow>
								)}
								{scholarship.nationality && (
									<InfoRow icon={MapPin} label="Nationality">
										{scholarship.nationality}
									</InfoRow>
								)}
								{scholarship.gender !== "any" && (
									<InfoRow icon={Users} label="Gender">
										{GENDER_LABELS[scholarship.gender] ?? scholarship.gender}
									</InfoRow>
								)}
								{(scholarship.minGpa || scholarship.maxGpa) && (
									<InfoRow icon={FileText} label="GPA requirement">
										{scholarship.minGpa && scholarship.maxGpa
											? `${scholarship.minGpa} – ${scholarship.maxGpa}`
											: scholarship.minGpa
												? `Min ${scholarship.minGpa}`
												: `Max ${scholarship.maxGpa}`}
									</InfoRow>
								)}
								{(scholarship.minAge || scholarship.maxAge) && (
									<InfoRow icon={Users} label="Age range">
										{scholarship.minAge && scholarship.maxAge
											? `${scholarship.minAge} – ${scholarship.maxAge} years`
											: scholarship.minAge
												? `${scholarship.minAge}+ years`
												: `Up to ${scholarship.maxAge} years`}
									</InfoRow>
								)}
								{scholarship.maxApplicants != null && (
									<InfoRow icon={Users} label="Max applicants">
										{scholarship.maxApplicants}
									</InfoRow>
								)}
								{scholarship.financialNeed && (
									<InfoRow icon={FileText} label="Financial need">
										Required
									</InfoRow>
								)}
							</div>
						</section>

						{/* Review steps */}
						{scholarship.steps && scholarship.steps.length > 0 && (
							<section className="space-y-4">
								<SectionHeading>Review Process</SectionHeading>
								<ol className="space-y-3">
									{scholarship.steps.map((step) => (
										<StepItem key={step.id} step={step} />
									))}
								</ol>
							</section>
						)}
					</div>

					{/* ── Sidebar ── */}
					<div>
						<div className="sticky top-8 space-y-5 rounded-2xl border border-white/8 bg-white/3 p-6">
							<div>
								<p className="text-white/40 text-xs">Award</p>
								<p className="mt-0.5 font-bold text-emerald-400 text-xl">
									{amountLabel(scholarship.amount, scholarship.currency)}
								</p>
							</div>

							{scholarship.deadline && (
								<div>
									<p className="text-white/40 text-xs">Deadline</p>
									<p
										className={cn(
											"mt-0.5 font-medium text-sm",
											deadlinePassed
												? "text-red-400"
												: dl !== null && dl <= 7
													? "text-amber-400"
													: "text-white/70",
										)}
									>
										{deadlinePassed
											? "Closed"
											: `${dl} day${dl !== 1 ? "s" : ""} left`}
									</p>
									<p className="text-white/30 text-xs">
										{formatDeadline(scholarship.deadline)}
									</p>
								</div>
							)}

							{scholarship.maxApplicants != null && (
								<div>
									<p className="text-white/40 text-xs">Spots</p>
									<p className="mt-0.5 text-sm text-white/70">
										{scholarship.maxApplicants} max
									</p>
								</div>
							)}

							<div className="border-white/6 border-t" />

							{applyState === "apply" && (
								<Button
									className="w-full bg-emerald-500 text-white hover:bg-emerald-400"
									onClick={() => setDialogOpen(true)}
								>
									Apply Now
								</Button>
							)}
							{applyState === "applied" && (
								<div className="space-y-2">
									<div className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500/10 py-2 text-emerald-400 text-sm">
										<CheckCircle2 className="size-4" />
										Applied
									</div>
									<Link
										to="/applications"
										className="block text-center text-sm text-white/40 hover:text-white/70"
									>
										View my applications →
									</Link>
								</div>
							)}
							{applyState === "closed" && (
								<Button
									disabled
									variant="outline"
									className="w-full border-white/10 text-white/30"
								>
									Applications Closed
								</Button>
							)}
							{applyState === "not-published" && (
								<Button
									disabled
									variant="outline"
									className="w-full border-white/10 text-white/30"
								>
									Not Accepting Applications
								</Button>
							)}
						</div>
					</div>
				</div>
			</div>

			{/* Apply confirmation dialog */}
			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogContent className="border-white/10 bg-[#0a1516] sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="text-white">
							Apply to {scholarship.title}
						</DialogTitle>
						<DialogDescription className="text-white/50">
							{scholarship.steps && scholarship.steps.length > 0
								? `Your application will go through ${scholarship.steps.length} review step${scholarship.steps.length !== 1 ? "s" : ""}.`
								: "Confirm your application for this scholarship."}
						</DialogDescription>
					</DialogHeader>

					{scholarship.steps && scholarship.steps.length > 0 && (
						<ol className="space-y-2">
							{scholarship.steps.map((step) => (
								<li
									key={step.id}
									className="flex items-center gap-2.5 text-sm text-white/60"
								>
									<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/5 text-white/30 text-xs">
										{step.stepOrder}
									</span>
									{step.title}
									{step.requiresDocument && (
										<span className="ml-auto rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-400 text-xs">
											Doc
										</span>
									)}
								</li>
							))}
						</ol>
					)}

					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setDialogOpen(false)}
							className="border-white/10 text-white/60 hover:bg-white/5 hover:text-white"
						>
							Cancel
						</Button>
						<Button
							onClick={() => applyMutation.mutate()}
							disabled={applyMutation.isPending}
							className="bg-emerald-500 text-white hover:bg-emerald-400"
						>
							{applyMutation.isPending ? "Submitting…" : "Submit Application"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

function StatusBadge({ status }: { status: string }) {
	const map: Record<string, { label: string; className: string }> = {
		published: {
			label: "Accepting",
			className: "bg-emerald-500/10 text-emerald-400",
		},
		draft: { label: "Draft", className: "bg-white/5 text-white/40" },
		closed: { label: "Closed", className: "bg-red-500/10 text-red-400" },
	};
	const s = map[status] ?? map.draft;
	if (!s) return null;
	return (
		<span
			className={cn(
				"rounded-full px-2.5 py-1 font-medium text-xs",
				s.className,
			)}
		>
			{s.label}
		</span>
	);
}

function SectionHeading({ children }: { children: ReactNode }) {
	return (
		<h2 className="font-semibold text-sm text-white/50 uppercase tracking-wider">
			{children}
		</h2>
	);
}

function InfoRow({
	icon: Icon,
	label,
	children,
}: {
	icon: ComponentType<{ className?: string }>;
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="flex items-start gap-3">
			<Icon className="mt-0.5 size-4 shrink-0 text-white/20" />
			<div>
				<p className="text-white/40 text-xs">{label}</p>
				<p className="mt-0.5 text-sm text-white/70">{children}</p>
			</div>
		</div>
	);
}

function Chip({
	icon: Icon,
	children,
}: {
	icon: ComponentType<{ className?: string }>;
	children: ReactNode;
}) {
	return (
		<span className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-white/50 text-xs">
			<Icon className="size-3 shrink-0" />
			{children}
		</span>
	);
}

function StepItem({ step }: { step: ScholarshipStep }) {
	return (
		<li className="flex items-start gap-3 rounded-xl border border-white/6 bg-white/[0.02] p-4">
			<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 font-medium text-emerald-400 text-xs">
				{step.stepOrder}
			</span>
			<div className="flex-1 space-y-0.5">
				<p className="font-medium text-sm text-white/80">{step.title}</p>
				{step.description && (
					<p className="text-white/40 text-xs">{step.description}</p>
				)}
			</div>
			{step.requiresDocument && (
				<span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-400 text-xs">
					Document
				</span>
			)}
		</li>
	);
}
