import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { ScholarshipCard } from "#/components/scholarship/scholarship-card";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { cn } from "#/lib/utils";
import {
	type StudentScholarshipFilters,
	scholarshipQueries,
} from "#/queries/scholarship";

const DEGREE_LEVELS = [
	{ label: "Any level", value: "__all__" },
	{ label: "Diploma", value: "diploma" },
	{ label: "Bachelor's", value: "bachelor" },
	{ label: "Master's", value: "master" },
	{ label: "PhD", value: "phd" },
	{ label: "Other", value: "other" },
];

export const Route = createFileRoute("/_protected/scholarships/")({
	validateSearch: (search): StudentScholarshipFilters => ({
		page: Number(search.page) || 1,
		limit: 20,
		degreeLevel: String(search.degreeLevel ?? ""),
		fieldOfStudy: String(search.fieldOfStudy ?? ""),
		search: String(search.search ?? ""),
	}),
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(scholarshipQueries.studentList(deps)),
	component: ScholarshipsPage,
});

const containerVariants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.055 } },
};

const itemVariants = {
	hidden: { opacity: 0, y: 20, scale: 0.98 },
	show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.32 } },
};

// Stable entries for buildPageList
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

function ScholarshipsPage() {
	const navigate = useNavigate({ from: "/scholarships" });
	const filters = Route.useSearch();
	const { data } = useSuspenseQuery(scholarshipQueries.studentList(filters));

	const [searchInput, setSearchInput] = useState(filters.search ?? "");

	function setFilter(patch: Partial<StudentScholarshipFilters>) {
		navigate({
			search: (prev) => ({ ...prev, ...patch, page: 1 }),
			replace: true,
		});
	}

	useEffect(() => {
		const currentSearch = filters.search ?? "";
		if (searchInput === currentSearch) return;
		const t = setTimeout(() => {
			navigate({
				search: (prev) => ({ ...prev, search: searchInput, page: 1 }),
				replace: true,
			});
		}, 300);
		return () => clearTimeout(t);
	}, [searchInput, filters.search, navigate]);

	function clearFilters() {
		setSearchInput("");
		navigate({ search: () => ({ page: 1, limit: 20 }), replace: true });
	}

	const hasFilters = !!(
		filters.search ||
		filters.degreeLevel ||
		filters.fieldOfStudy
	);

	const { data: scholarships, meta } = data;

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-bold text-2xl text-white">Browse Scholarships</h1>
				<p className="mt-1 text-sm text-white/40">
					{meta.total} scholarship{meta.total !== 1 ? "s" : ""} available
				</p>
			</div>

			<div className="flex flex-wrap items-center gap-3">
				<div className="relative min-w-52 flex-1">
					<Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/30" />
					<Input
						placeholder="Search scholarships..."
						value={searchInput}
						onChange={(e) => setSearchInput(e.target.value)}
						className="border-white/10 bg-white/4 pl-9 text-white placeholder:text-white/30 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>

				<Select
					value={filters.degreeLevel || "__all__"}
					onValueChange={(v) =>
						setFilter({ degreeLevel: v === "__all__" ? "" : v })
					}
				>
					<SelectTrigger className="w-44 border-white/10 bg-white/4 text-white/70">
						<SelectValue placeholder="Degree level" />
					</SelectTrigger>
					<SelectContent>
						{DEGREE_LEVELS.map((d) => (
							<SelectItem key={d.value} value={d.value}>
								{d.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>

				{hasFilters && (
					<button
						type="button"
						onClick={clearFilters}
						className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/50 transition-colors hover:text-white/80"
					>
						<X className="size-3.5" />
						Clear
					</button>
				)}
			</div>

			{scholarships.length === 0 ? (
				<EmptyState onClear={hasFilters ? clearFilters : undefined} />
			) : (
				<>
					<motion.div
						key={JSON.stringify(filters)}
						variants={containerVariants}
						initial="hidden"
						animate="show"
						className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
					>
						{scholarships.map((s) => (
							<motion.div key={s.id} variants={itemVariants} layout>
								<ScholarshipCard scholarship={s} />
							</motion.div>
						))}
					</motion.div>

					{meta.totalPages > 1 && (
						<BrowsePagination
							page={filters.page ?? 1}
							totalPages={meta.totalPages}
							onPageChange={(p) => setFilter({ page: p })}
						/>
					)}
				</>
			)}
		</div>
	);
}

function EmptyState({ onClear }: { onClear?: () => void }) {
	return (
		<div className="flex flex-col items-center gap-4 py-24 text-center">
			<div className="flex size-16 items-center justify-center rounded-full bg-white/4">
				<Search className="size-7 text-white/20" />
			</div>
			<div>
				<p className="font-medium text-white/60">No scholarships found</p>
				<p className="mt-1 text-sm text-white/30">
					Try adjusting your search or filters
				</p>
			</div>
			{onClear && (
				<button
					type="button"
					onClick={onClear}
					className="mt-1 text-emerald-400 text-sm hover:text-emerald-300"
				>
					Clear filters
				</button>
			)}
		</div>
	);
}

function BrowsePagination({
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
