import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { useAppForm } from "#/hooks/form/form-hook";
import { cn } from "#/lib/utils";
import type {
	DegreeLevel,
	Gender,
	UpdateScholarshipInput,
} from "#/queries/scholarship";
import {
	scholarshipApi,
	scholarshipKeys,
	scholarshipQueries,
} from "#/queries/scholarship";

export const Route = createFileRoute("/agency/scholarship/$id")({
	loader: ({ context: { queryClient }, params }) =>
		queryClient.ensureQueryData(scholarshipQueries.agencyDetail(params.id)),
	component: EditScholarshipPage,
});

const editSchema = z.object({
	title: z.string().min(1, "Title is required"),
	description: z.string().min(1, "Description is required"),
	fieldOfStudy: z.string(),
	degreeLevel: z.string(),
	deadline: z.string(),
	amount: z.number().positive("Amount must be positive").nullable(),
	currency: z.string(),
	maxApplicants: z
		.number()
		.int()
		.positive("Must be a positive integer")
		.nullable(),
	nationality: z.string(),
	gender: z.string(),
	financialNeed: z.boolean(),
	minGpa: z
		.number()
		.min(0, "GPA must be 0–4")
		.max(4, "GPA must be 0–4")
		.nullable(),
	maxGpa: z
		.number()
		.min(0, "GPA must be 0–4")
		.max(4, "GPA must be 0–4")
		.nullable(),
	minAge: z.number().int().positive("Must be a positive integer").nullable(),
	maxAge: z.number().int().positive("Must be a positive integer").nullable(),
});

const DEGREE_LEVEL_OPTIONS = [
	{ label: "Diploma", value: "diploma" },
	{ label: "Bachelor", value: "bachelor" },
	{ label: "Master", value: "master" },
	{ label: "PhD", value: "phd" },
	{ label: "Other", value: "other" },
];

const GENDER_OPTIONS = [
	{ label: "Any gender", value: "any" },
	{ label: "Male only", value: "male" },
	{ label: "Female only", value: "female" },
];

const CURRENCY_OPTIONS = [
	{ label: "USD ($)", value: "USD" },
	{ label: "EUR (€)", value: "EUR" },
	{ label: "BDT (৳)", value: "BDT" },
	{ label: "GBP (£)", value: "GBP" },
	{ label: "AUD (A$)", value: "AUD" },
];

const containerVariants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.06 } },
};

const sectionVariants = {
	hidden: { opacity: 0, y: 16 },
	show: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
	},
};

function EditScholarshipPage() {
	const { id } = Route.useParams();
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	const { data: scholarship } = useSuspenseQuery(
		scholarshipQueries.agencyDetail(id),
	);
	const isLocked = scholarship.status === "closed";

	const updateMutation = useMutation({
		mutationFn: (data: UpdateScholarshipInput) =>
			scholarshipApi.agencyUpdate(id, data),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: scholarshipKeys.agency.all });
			toast.success("Scholarship updated.");
			navigate({ to: "/agency/scholarship/" });
		},
		onError: () => toast.error("Failed to update scholarship"),
	});

	const form = useAppForm({
		defaultValues: {
			title: scholarship.title,
			description: scholarship.description ?? "",
			fieldOfStudy: scholarship.fieldOfStudy ?? "",
			degreeLevel: scholarship.degreeLevel ?? "",
			deadline: scholarship.deadline
				? scholarship.deadline.split("T")[0]
				: "",
			amount: (scholarship.amount
				? Number(scholarship.amount)
				: null) as number | null,
			currency: scholarship.currency ?? "USD",
			maxApplicants: scholarship.maxApplicants,
			nationality: scholarship.nationality ?? "",
			gender: scholarship.gender,
			financialNeed: scholarship.financialNeed,
			minGpa: (scholarship.minGpa
				? Number(scholarship.minGpa)
				: null) as number | null,
			maxGpa: (scholarship.maxGpa
				? Number(scholarship.maxGpa)
				: null) as number | null,
			minAge: scholarship.minAge,
			maxAge: scholarship.maxAge,
		},
		validators: { onChange: editSchema },
		onSubmit: async ({ value }) => {
			await updateMutation.mutateAsync({
				title: value.title,
				description: value.description,
				fieldOfStudy: value.fieldOfStudy || null,
				degreeLevel: value.degreeLevel
					? (value.degreeLevel as DegreeLevel)
					: null,
				deadline: value.deadline || null,
				amount: value.amount,
				currency: value.currency || null,
				maxApplicants: value.maxApplicants,
				nationality: value.nationality || null,
				gender: value.gender as Gender,
				financialNeed: value.financialNeed,
				minGpa: value.minGpa,
				maxGpa: value.maxGpa,
				minAge: value.minAge,
				maxAge: value.maxAge,
			});
		},
	});

	return (
		<div className="mx-auto max-w-3xl space-y-8">
			<div>
				<h1 className="font-bold text-2xl text-white">Edit Scholarship</h1>
				<p className="mt-1 text-sm text-white/50">
					Update the details below.
				</p>
			</div>

			{isLocked && (
				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-amber-400 text-sm">
					This scholarship is closed and can no longer be edited.
				</div>
			)}

			<form
				onSubmit={(e) => {
					e.preventDefault();
					form.handleSubmit();
				}}
			>
				<form.AppForm>
					<motion.div
						variants={containerVariants}
						initial="hidden"
						animate="show"
						className="space-y-6"
					>
						{/* ── Section 1: Basic Information ── */}
						<motion.section
							variants={sectionVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<h2 className="mb-6 font-semibold text-base text-white">
								Basic Information
							</h2>
							<div className="space-y-5">
								<form.AppField name="title">
									{(field) => (
										<field.TextInput
											label="Title"
											placeholder="Full-Stack Development Scholarship 2025"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="description">
									{(field) => (
										<field.TextareaInput
											label="Description"
											placeholder="Describe the scholarship, its goals, and what candidates can expect…"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
							</div>
						</motion.section>

						{/* ── Section 2: Details ── */}
						<motion.section
							variants={sectionVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<h2 className="mb-6 font-semibold text-base text-white">
								Details
							</h2>
							<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
								<form.AppField name="fieldOfStudy">
									{(field) => (
										<field.TextInput
											label="Field of study"
											placeholder="Computer Science, Engineering…"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="degreeLevel">
									{(field) => (
										<field.SelectInput
											label="Degree level"
											placeholder="Any level"
											options={DEGREE_LEVEL_OPTIONS}
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="deadline">
									{(field) => (
										<field.TextInput
											label="Application deadline"
											type="date"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="currency">
									{(field) => (
										<field.SelectInput
											label="Currency"
											options={CURRENCY_OPTIONS}
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="amount">
									{(field) => (
										<field.NumberInput
											label="Amount"
											placeholder="5000"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="maxApplicants">
									{(field) => (
										<field.NumberInput
											label="Max applicants"
											placeholder="100"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<div className="sm:col-span-2">
									<form.AppField name="nationality">
										{(field) => (
											<field.TextInput
												label="Nationality"
												placeholder="Bangladeshi, Any…"
												disabled={isLocked}
											/>
										)}
									</form.AppField>
								</div>
							</div>
						</motion.section>

						{/* ── Section 3: Eligibility ── */}
						<motion.section
							variants={sectionVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<h2 className="mb-6 font-semibold text-base text-white">
								Eligibility
							</h2>
							<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
								<form.AppField name="gender">
									{(field) => (
										<field.SelectInput
											label="Gender"
											options={GENDER_OPTIONS}
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<div className="flex items-center pt-6">
									<form.AppField name="financialNeed">
										{(field) => (
											<label
												className={cn(
													"flex cursor-pointer items-center gap-3",
													isLocked && "cursor-not-allowed opacity-50",
												)}
											>
												<input
													type="checkbox"
													id={field.name}
													checked={field.state.value as boolean}
													disabled={isLocked}
													onChange={(e) =>
														field.handleChange(e.target.checked)
													}
													onBlur={field.handleBlur}
													className="size-4 accent-emerald-500"
												/>
												<span className="text-sm text-white/70">
													Financial need required
												</span>
											</label>
										)}
									</form.AppField>
								</div>
								<form.AppField name="minGpa">
									{(field) => (
										<field.NumberInput
											label="Min GPA"
											placeholder="0.0"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="maxGpa">
									{(field) => (
										<field.NumberInput
											label="Max GPA"
											placeholder="4.0"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="minAge">
									{(field) => (
										<field.NumberInput
											label="Min age"
											placeholder="18"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
								<form.AppField name="maxAge">
									{(field) => (
										<field.NumberInput
											label="Max age"
											placeholder="35"
											disabled={isLocked}
										/>
									)}
								</form.AppField>
							</div>
						</motion.section>

						{/* ── Footer ── */}
						<motion.div
							variants={sectionVariants}
							className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] p-4"
						>
							<Button
								type="button"
								variant="ghost"
								onClick={() => navigate({ to: "/agency/scholarship/" })}
								className="text-white/60 hover:text-white"
							>
								{isLocked ? "Back" : "Cancel"}
							</Button>
							{!isLocked && (
								<form.Subscribe
									selector={(s) => [s.canSubmit, s.isSubmitting] as const}
								>
									{([canSubmit, isSubmitting]) => (
										<Button
											type="submit"
											disabled={
												!canSubmit ||
												isSubmitting ||
												updateMutation.isPending
											}
											className="bg-emerald-600 text-white hover:bg-emerald-500"
										>
											{isSubmitting || updateMutation.isPending ? (
												<span className="flex items-center gap-2">
													<Spinner className="size-4" />
													Saving…
												</span>
											) : (
												"Save changes"
											)}
										</Button>
									)}
								</form.Subscribe>
							)}
						</motion.div>
					</motion.div>
				</form.AppForm>
			</form>
		</div>
	);
}
