import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	BookOpen,
	Calendar,
	ChevronLeft,
	ChevronRight,
	ExternalLink,
	Pencil,
	PlusCircle,
	Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";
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
} from "#/components/ui/alert-dialog";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";
import type { Scholarship, ScholarshipStatus } from "#/queries/scholarship";
import {
	scholarshipApi,
	scholarshipKeys,
	scholarshipQueries,
} from "#/queries/scholarship";

const searchSchema = z.object({
	status: z.enum(["draft", "published", "closed"]).optional(),
	page: z.coerce.number().int().min(1).optional(),
});

type ScholarshipSearch = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/agency/scholarship/")({
	validateSearch: (search): ScholarshipSearch => {
		const parsed = searchSchema.safeParse(search);
		return parsed.success ? parsed.data : {};
	},
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(scholarshipQueries.agencyList(deps)),
	component: AgencyScholarshipsPage,
});

const STATUS_TABS: Array<{
	label: string;
	value: ScholarshipStatus | undefined;
}> = [
	{ label: "All", value: undefined },
	{ label: "Draft", value: "draft" },
	{ label: "Published", value: "published" },
	{ label: "Closed", value: "closed" },
];

const statusStyles: Record<ScholarshipStatus, string> = {
	draft: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
	published: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
	closed: "bg-zinc-500/10 text-zinc-400 border border-zinc-500/20",
};

const containerVariants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.055 } },
};

const rowVariants = {
	hidden: { opacity: 0, y: 16 },
	show: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

interface RowProps {
	scholarship: Scholarship;
	onEdit: () => void;
	onPublish: () => void;
	onClose: () => void;
	onDelete: () => void;
	onViewApplications: () => void;
	isPublishing: boolean;
	isClosing: boolean;
	isDeleting: boolean;
}

function ScholarshipRow({
	scholarship: s,
	onEdit,
	onPublish,
	onClose,
	onDelete,
	onViewApplications,
	isPublishing,
	isClosing,
	isDeleting,
}: RowProps) {
	return (
		<div className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-5">
			<div className="min-w-0 flex-1">
				<div className="flex flex-wrap items-center gap-2">
					<span
						className={cn(
							"rounded-full px-2.5 py-0.5 font-medium text-xs",
							statusStyles[s.status],
						)}
					>
						{s.status.charAt(0).toUpperCase() + s.status.slice(1)}
					</span>
					<h3 className="font-semibold text-sm text-white">{s.title}</h3>
				</div>
				<div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-white/40 text-xs">
					{s.country && <span>{s.country}</span>}
					{s.fieldOfStudy && <span>{s.fieldOfStudy}</span>}
					{s.degreeLevel && <span className="capitalize">{s.degreeLevel}</span>}
					{s.deadline && (
						<span className="flex items-center gap-1">
							<Calendar className="size-3" />
							{new Date(s.deadline).toLocaleDateString("en-GB", {
								day: "numeric",
								month: "short",
								year: "numeric",
							})}
						</span>
					)}
				</div>
				<p className="mt-1 text-white/30 text-xs">
					Created{" "}
					{new Date(s.createdAt).toLocaleDateString("en-GB", {
						day: "numeric",
						month: "short",
						year: "numeric",
					})}
				</p>
			</div>

			<div className="flex shrink-0 flex-wrap items-center gap-2">
				{s.status === "draft" && (
					<>
						<Button
							variant="ghost"
							size="sm"
							onClick={onEdit}
							className="h-8 text-white/60 hover:text-white"
						>
							<Pencil className="mr-1.5 size-3.5" />
							Edit
						</Button>
						<Button
							variant="ghost"
							size="sm"
							onClick={onPublish}
							disabled={isPublishing}
							className="h-8 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300"
						>
							{isPublishing && <Spinner className="mr-1.5 size-3.5" />}
							Publish
						</Button>
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button
									variant="ghost"
									size="sm"
									disabled={isDeleting}
									className="h-8 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300"
								>
									{isDeleting ? (
										<Spinner className="mr-1.5 size-3.5" />
									) : (
										<Trash2 className="mr-1.5 size-3.5" />
									)}
									Delete
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>Delete this draft?</AlertDialogTitle>
									<AlertDialogDescription>
										"{s.title}" will be permanently deleted. This cannot be
										undone.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel>Cancel</AlertDialogCancel>
									<AlertDialogAction
										onClick={onDelete}
										className="bg-rose-600 text-white hover:bg-rose-500"
									>
										Delete
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					</>
				)}

				{s.status === "published" && (
					<>
						<Button
							variant="ghost"
							size="sm"
							onClick={onEdit}
							className="h-8 text-white/60 hover:text-white"
						>
							<Pencil className="mr-1.5 size-3.5" />
							Edit
						</Button>
						<Button
							variant="ghost"
							size="sm"
							onClick={onClose}
							disabled={isClosing}
							className="h-8 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300"
						>
							{isClosing && <Spinner className="mr-1.5 size-3.5" />}
							Close
						</Button>
						<Button
							variant="ghost"
							size="sm"
							onClick={onViewApplications}
							className="h-8 text-sky-400 hover:bg-sky-500/10 hover:text-sky-300"
						>
							<ExternalLink className="mr-1.5 size-3.5" />
							Applications
						</Button>
					</>
				)}

				{s.status === "closed" && (
					<Button
						variant="ghost"
						size="sm"
						onClick={onViewApplications}
						className="h-8 text-white/50 hover:text-white"
					>
						<ExternalLink className="mr-1.5 size-3.5" />
						Applications
					</Button>
				)}
			</div>
		</div>
	);
}

function EmptyState({
	status,
	onClear,
}: {
	status: ScholarshipStatus | undefined;
	onClear: () => void;
}) {
	return (
		<div className="flex flex-col items-center justify-center py-20 text-center">
			<div className="mb-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
				<BookOpen className="size-10 text-white/20" />
			</div>
			<p className="font-medium text-white/60">
				{status ? `No ${status} scholarships` : "No scholarships yet"}
			</p>
			<p className="mt-1 text-sm text-white/30">
				{status
					? "Try a different filter."
					: "Post your first scholarship to get started."}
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

function AgencyScholarshipsPage() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const search = Route.useSearch();

	const activeStatus = search.status;
	const currentPage = search.page ?? 1;

	const { data } = useSuspenseQuery(
		scholarshipQueries.agencyList({ status: activeStatus, page: currentPage }),
	);

	const scholarships = data.data;
	const meta = data.meta;

	const publishMutation = useMutation({
		mutationFn: (id: string) => scholarshipApi.agencyPublish(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all });
			toast.success("Scholarship published.");
		},
		onError: () => toast.error("Failed to publish"),
	});

	const closeMutation = useMutation({
		mutationFn: (id: string) => scholarshipApi.agencyClose(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all });
			toast.success("Scholarship closed.");
		},
		onError: () => toast.error("Failed to close"),
	});

	const deleteMutation = useMutation({
		mutationFn: (id: string) => scholarshipApi.agencyDelete(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all });
			toast.success("Draft deleted.");
		},
		onError: () => toast.error("Failed to delete"),
	});

	function setStatus(status: ScholarshipStatus | undefined) {
		navigate({
			to: "/agency/scholarship/",
			search: { status },
			replace: true,
		});
	}

	function setPage(page: number) {
		navigate({
			to: "/agency/scholarship/",
			search: { status: activeStatus, page },
			replace: true,
		});
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between gap-4">
				<div>
					<h1 className="font-bold text-2xl text-white">My Scholarships</h1>
					<p className="mt-1 text-sm text-white/50">
						{meta.total} scholarship{meta.total !== 1 ? "s" : ""} total
					</p>
				</div>
				<Button
					className="bg-emerald-600 text-white hover:bg-emerald-500"
					onClick={() =>
						navigate({ to: "/agency/scholarship/create" as never })
					}
				>
					<PlusCircle className="mr-2 size-4" />
					Post Scholarship
				</Button>
			</div>

			<div className="flex gap-1 rounded-lg border border-white/[0.07] bg-white/[0.02] p-1">
				{STATUS_TABS.map((tab) => {
					const isActive = activeStatus === tab.value;
					return (
						<button
							key={tab.label}
							type="button"
							onClick={() => setStatus(tab.value)}
							className={cn(
								"relative rounded-md px-3 py-1.5 text-sm transition-colors",
								isActive ? "text-white" : "text-white/50 hover:text-white/80",
							)}
						>
							{isActive && (
								<motion.div
									layoutId="scholarship-tab-pill"
									className="absolute inset-0 rounded-md bg-white/[0.08]"
									transition={{ type: "spring", stiffness: 400, damping: 30 }}
								/>
							)}
							<span className="relative z-10">{tab.label}</span>
						</button>
					);
				})}
			</div>

			{scholarships.length === 0 ? (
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
					{scholarships.map((s) => (
						<motion.div key={s.id} variants={rowVariants}>
							<ScholarshipRow
								scholarship={s}
								onEdit={() =>
									navigate({
										to: "/agency/scholarship/$id" as never,
										params: { id: s.id } as never,
									})
								}
								onPublish={() => publishMutation.mutate(s.id)}
								onClose={() => closeMutation.mutate(s.id)}
								onDelete={() => deleteMutation.mutate(s.id)}
								onViewApplications={() =>
									navigate({
										to: "/agency/scholarship/$id/applications" as never,
										params: { id: s.id } as never,
									})
								}
								isPublishing={
									publishMutation.isPending &&
									publishMutation.variables === s.id
								}
								isClosing={
									closeMutation.isPending && closeMutation.variables === s.id
								}
								isDeleting={
									deleteMutation.isPending && deleteMutation.variables === s.id
								}
							/>
						</motion.div>
					))}
				</motion.div>
			)}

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
		</div>
	);
}
