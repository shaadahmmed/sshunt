import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { GraduationCap, Users } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { cn } from "#/lib/utils";
import {
	type AlumniFilters,
	type AlumniListItem,
	alumniQueries,
} from "#/queries/alumni";

// ─── Route ────────────────────────────────────────────────────────────────────

const filtersSchema = z.object({
	fieldOfStudy: z.string().optional(),
	degreeLevel: z
		.enum(["diploma", "bachelor", "master", "phd", "other"])
		.optional(),
	onlineOnly: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	page: z.coerce.number().int().min(1).optional(),
});

export const Route = createFileRoute("/_protected/alumni/")({
	validateSearch: (search): AlumniFilters => {
		const parsed = filtersSchema.safeParse(search);
		return parsed.success ? parsed.data : {};
	},
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(alumniQueries.list(deps)),
	component: AlumniDirectoryPage,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DEGREE_OPTIONS = [
	{ label: "Any level", value: "__all__" },
	{ label: "Diploma", value: "diploma" },
	{ label: "Bachelor's", value: "bachelor" },
	{ label: "Master's", value: "master" },
	{ label: "PhD", value: "phd" },
	{ label: "Other", value: "other" },
] as const;

function formatDegreeLevel(level: string): string {
	switch (level) {
		case "diploma":
			return "Diploma";
		case "bachelor":
			return "Bachelor's";
		case "master":
			return "Master's";
		case "phd":
			return "PhD";
		case "other":
			return "Other";
		default:
			return level;
	}
}

function getInitials(name: string): string {
	return name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

// ─── Animation variants ───────────────────────────────────────────────────────

const container = {
	hidden: {},
	show: { transition: { staggerChildren: 0.045 } },
};

const item = {
	hidden: { opacity: 0, y: 14 },
	show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
};

// ─── Page ─────────────────────────────────────────────────────────────────────

function AlumniDirectoryPage() {
	const navigate = useNavigate({ from: "/alumni/" });
	const filters = Route.useSearch();
	const { data } = useSuspenseQuery(alumniQueries.list(filters));

	const [fieldInput, setFieldInput] = useState(filters.fieldOfStudy ?? "");

	function setFilter(patch: Partial<AlumniFilters>) {
		navigate({
			search: (prev) => ({ ...prev, ...patch, page: undefined }),
			replace: true,
		});
	}

	// Debounced field-of-study input
	useEffect(() => {
		const current = filters.fieldOfStudy ?? "";
		if (fieldInput === current) return;
		const t = setTimeout(() => {
			navigate({
				search: (prev) => ({
					...prev,
					fieldOfStudy: fieldInput || undefined,
					page: undefined,
				}),
				replace: true,
			});
		}, 300);
		return () => clearTimeout(t);
	}, [fieldInput, filters.fieldOfStudy, navigate]);

	function clearFilters() {
		setFieldInput("");
		navigate({ search: () => ({}), replace: true });
	}

	const hasFilters = !!(
		filters.fieldOfStudy ||
		filters.degreeLevel ||
		filters.onlineOnly
	);

	const { data: alumni, meta } = data;
	const currentPage = filters.page ?? 1;

	return (
		<div className="space-y-6">
			{/* Header */}
			<div>
				<h1 className="font-bold text-2xl text-white">Alumni Directory</h1>
				<p className="mt-1 text-sm text-white/40">
					Connect with graduates who can guide your scholarship journey.
				</p>
			</div>

			{/* Filters */}
			<div className="flex flex-wrap items-center gap-3">
				<Input
					placeholder="Field of study..."
					value={fieldInput}
					onChange={(e) => setFieldInput(e.target.value)}
					className="min-w-48 flex-1 border-white/10 bg-white/4 text-white placeholder:text-white/30 focus-visible:border-emerald-500/50 focus-visible:ring-0"
				/>

				<Select
					value={filters.degreeLevel ?? "__all__"}
					onValueChange={(v) =>
						setFilter({
							degreeLevel:
								v === "__all__"
									? undefined
									: (v as AlumniFilters["degreeLevel"]),
						})
					}
				>
					<SelectTrigger className="w-40 border-white/10 bg-white/4 text-white/70">
						<SelectValue placeholder="Degree level" />
					</SelectTrigger>
					<SelectContent>
						{DEGREE_OPTIONS.map((d) => (
							<SelectItem key={d.value} value={d.value}>
								{d.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				<div className="flex items-center gap-2">
					<Checkbox
						id="online-only"
						checked={filters.onlineOnly ?? false}
						onCheckedChange={(checked) =>
							setFilter({ onlineOnly: checked === true ? true : undefined })
						}
						className="border-white/30 data-[state=checked]:border-emerald-500 data-[state=checked]:bg-emerald-500"
					/>
					<Label
						htmlFor="online-only"
						className="cursor-pointer text-sm text-white/60 hover:text-white/80"
					>
						Online only
					</Label>
				</div>

				{hasFilters && (
					<button
						type="button"
						onClick={clearFilters}
						className="text-sm text-white/40 transition-colors hover:text-white/70"
					>
						Clear filters
					</button>
				)}
			</div>

			{/* Count note */}
			{filters.onlineOnly ? (
				<p className="text-sm text-white/40">
					Showing {alumni.length} online alumni
				</p>
			) : (
				<p className="text-sm text-white/40">
					{meta.total} alumni
					{hasFilters ? " match your filters" : " listed"}
				</p>
			)}

			{/* Grid or empty state */}
			{alumni.length === 0 ? (
				<AlumniEmptyState hasFilters={hasFilters} onClear={clearFilters} />
			) : (
				<>
					<motion.div
						key={JSON.stringify(filters)}
						variants={container}
						initial="hidden"
						animate="show"
						className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
					>
						{alumni.map((a) => (
							<motion.div key={a.id} variants={item}>
								<AlumniCard alumni={a} />
							</motion.div>
						))}
					</motion.div>

					{!filters.onlineOnly && meta.totalPages > 1 && (
						<AlumniPagination
							page={currentPage}
							totalPages={meta.totalPages}
							onPageChange={(p) =>
								navigate({
									search: (prev) => ({ ...prev, page: p }),
									replace: true,
								})
							}
						/>
					)}
				</>
			)}
		</div>
	);
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function AlumniCard({ alumni }: { alumni: AlumniListItem }) {
	const initials = getInitials(alumni.name);

	return (
		<Link
			to="/alumni/$alumniId"
			params={{ alumniId: alumni.id }}
			className="group flex flex-col gap-3 rounded-xl border border-white/6 bg-white/3 p-4 transition-colors hover:border-white/12 hover:bg-white/5"
		>
			{/* Avatar + presence */}
			<div className="relative self-start">
				{alumni.avatarUrl ? (
					<img
						src={alumni.avatarUrl}
						alt={alumni.name}
						className="size-12 rounded-full object-cover"
					/>
				) : (
					<div className="flex size-12 items-center justify-center rounded-full bg-linear-to-br from-emerald-500 to-emerald-700 font-semibold text-sm text-white">
						{initials}
					</div>
				)}
				<span
					className={cn(
						"absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-[#060e0f]",
						alumni.isOnline ? "bg-emerald-400" : "bg-white/20",
					)}
				/>
			</div>

			{/* Name + meta */}
			<div className="min-w-0 flex-1">
				<p className="truncate font-semibold text-sm text-white transition-colors group-hover:text-emerald-400">
					{alumni.name}
				</p>
				{alumni.fieldOfStudy && (
					<p className="mt-0.5 truncate text-white/50 text-xs">
						{alumni.fieldOfStudy}
					</p>
				)}
				{alumni.degreeLevel && (
					<p className="truncate text-white/30 text-xs">
						{formatDegreeLevel(alumni.degreeLevel)}
					</p>
				)}
			</div>

			{/* Accepted scholarship chip */}
			{alumni.acceptedScholarship && (
				<div className="flex items-center gap-1.5 rounded-md bg-emerald-500/8 px-2 py-1">
					<GraduationCap className="size-3 shrink-0 text-emerald-400" />
					<span className="truncate text-emerald-300 text-xs">
						{alumni.acceptedScholarship}
					</span>
				</div>
			)}
		</Link>
	);
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function AlumniEmptyState({
	hasFilters,
	onClear,
}: {
	hasFilters: boolean;
	onClear: () => void;
}) {
	return (
		<div className="flex flex-col items-center gap-4 py-24 text-center">
			<div className="flex size-16 items-center justify-center rounded-full bg-white/4">
				<Users className="size-7 text-white/20" />
			</div>
			{hasFilters ? (
				<div>
					<p className="font-medium text-white/60">
						No alumni match your filters.
					</p>
					<button
						type="button"
						onClick={onClear}
						className="mt-2 text-emerald-400 text-sm hover:text-emerald-300"
					>
						Clear filters
					</button>
				</div>
			) : (
				<p className="font-medium text-white/60">
					No alumni are listed yet. Check back soon.
				</p>
			)}
		</div>
	);
}

// ─── Pagination ───────────────────────────────────────────────────────────────

type PageItem = number | { ellipsis: true; key: "start" | "end" };

function buildPageList(current: number, total: number): PageItem[] {
	if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
	const pages: PageItem[] = [1];
	if (current > 3) pages.push({ ellipsis: true, key: "start" });
	for (
		let i = Math.max(2, current - 1);
		i <= Math.min(total - 1, current + 1);
		i++
	) {
		pages.push(i);
	}
	if (current < total - 2) pages.push({ ellipsis: true, key: "end" });
	pages.push(total);
	return pages;
}

function AlumniPagination({
	page,
	totalPages,
	onPageChange,
}: {
	page: number;
	totalPages: number;
	onPageChange: (p: number) => void;
}) {
	const pages = buildPageList(page, totalPages);

	return (
		<div className="flex items-center justify-center gap-1.5 pt-2">
			<Button
				variant="outline"
				size="sm"
				onClick={() => onPageChange(page - 1)}
				disabled={page <= 1}
				className="border-white/10 bg-white/4 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30"
			>
				Previous
			</Button>
			{pages.map((p) => {
				if (typeof p === "object") {
					return (
						<span key={`ellipsis-${p.key}`} className="px-1 text-white/30">
							…
						</span>
					);
				}
				return (
					<Button
						key={p}
						variant="outline"
						size="sm"
						onClick={() => onPageChange(p)}
						className={cn(
							"border-white/10 bg-white/4 text-white/60 hover:bg-white/10 hover:text-white",
							p === page &&
								"border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
						)}
					>
						{p}
					</Button>
				);
			})}
			<Button
				variant="outline"
				size="sm"
				onClick={() => onPageChange(page + 1)}
				disabled={page >= totalPages}
				className="border-white/10 bg-white/4 text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30"
			>
				Next
			</Button>
		</div>
	);
}
