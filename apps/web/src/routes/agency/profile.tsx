import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { useAppForm } from "#/hooks/form/form-hook";
import { agencyApi, agencyKeys, agencyQueries } from "#/queries/agency";

export const Route = createFileRoute("/agency/profile")({
	loader: ({ context: { queryClient } }) =>
		queryClient.ensureQueryData(agencyQueries.profile()),
	component: ProfilePage,
});

const profileSchema = z.object({
	agencyName: z.string().min(2, "Agency name must be at least 2 characters"),
	agencyPhone: z.string().optional(),
	agencyAddress: z.string().optional(),
	agencyWebsite: z.string().optional(),
	agencyRegistrationNumber: z.string().optional(),
	agencyType: z.string().optional(),
	foundedYear: z
		.number()
		.int()
		.min(1800, "Year must be 1800 or later")
		.max(new Date().getFullYear(), "Year cannot be in the future")
		.nullable(),
	licenseNumber: z.string().optional(),
	contactPersonName: z.string().optional(),
	contactPersonPosition: z.string().optional(),
	agencyDescription: z.string().optional(),
	bio: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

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

function ProfilePage() {
	const queryClient = useQueryClient();
	const { data: profile } = useSuspenseQuery(agencyQueries.profile());

	const mutation = useMutation({
		mutationFn: (values: ProfileFormValues) =>
			agencyApi.updateProfile({
				agencyName: values.agencyName,
				agencyPhone: values.agencyPhone || null,
				agencyAddress: values.agencyAddress || null,
				agencyWebsite: values.agencyWebsite || null,
				agencyRegistrationNumber: values.agencyRegistrationNumber || null,
				agencyType: values.agencyType || null,
				foundedYear: values.foundedYear ?? null,
				licenseNumber: values.licenseNumber || null,
				contactPersonName: values.contactPersonName || null,
				contactPersonPosition: values.contactPersonPosition || null,
				agencyDescription: values.agencyDescription || null,
				bio: values.bio || null,
			}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: agencyKeys.all });
			toast.success("Profile updated");
		},
		onError: () => {
			toast.error("Failed to update profile");
		},
	});

	const form = useAppForm({
		defaultValues: {
			agencyName: profile.agencyName ?? "",
			agencyPhone: profile.agencyPhone ?? "",
			agencyAddress: profile.agencyAddress ?? "",
			agencyWebsite: profile.agencyWebsite ?? "",
			agencyRegistrationNumber: profile.agencyRegistrationNumber ?? "",
			agencyType: profile.agencyType ?? "",
			foundedYear: profile.foundedYear,
			licenseNumber: profile.licenseNumber ?? "",
			contactPersonName: profile.contactPersonName ?? "",
			contactPersonPosition: profile.contactPersonPosition ?? "",
			agencyDescription: profile.agencyDescription ?? "",
			bio: profile.bio ?? "",
		},
		validators: { onChange: profileSchema },
		onSubmit: async ({ value }) => {
			await mutation.mutateAsync(value);
		},
	});

	return (
		<div className="mx-auto max-w-3xl space-y-8">
			{/* Header */}
			<div className="flex items-start justify-between gap-4">
				<div>
					<h1 className="font-bold text-2xl text-white">Agency Profile</h1>
					<p className="mt-1 text-sm text-white/50">
						Manage your agency's public information
					</p>
				</div>
				<form.Subscribe
					selector={(s) => [s.canSubmit, s.isSubmitting] as const}
				>
					{([canSubmit, isSubmitting]) => (
						<Button
							type="button"
							onClick={() => form.handleSubmit()}
							disabled={!canSubmit || isSubmitting}
							className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-500"
						>
							{isSubmitting ? (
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
			</div>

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
						{/* ── Section 1: Agency Information ── */}
						<motion.section
							variants={sectionVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<h2 className="mb-6 font-semibold text-base text-white">
								Agency Information
							</h2>
							<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
								<div className="sm:col-span-2">
									<form.AppField name="agencyName">
										{(field) => (
											<field.TextInput
												label="Agency name"
												placeholder="Acme Foundation"
											/>
										)}
									</form.AppField>
								</div>
								<form.AppField name="agencyType">
									{(field) => (
										<field.TextInput
											label="Agency type"
											placeholder="Government, NGO, Private…"
										/>
									)}
								</form.AppField>
								<form.AppField name="foundedYear">
									{(field) => (
										<field.NumberInput
											label="Founded year"
											placeholder="2010"
										/>
									)}
								</form.AppField>
								<form.AppField name="agencyRegistrationNumber">
									{(field) => (
										<field.TextInput
											label="Registration number"
											placeholder="REG-12345"
										/>
									)}
								</form.AppField>
								<form.AppField name="licenseNumber">
									{(field) => (
										<field.TextInput
											label="License number"
											placeholder="LIC-67890"
										/>
									)}
								</form.AppField>
								<form.AppField name="agencyPhone">
									{(field) => (
										<field.TextInput
											label="Phone"
											placeholder="+880 1700 000000"
										/>
									)}
								</form.AppField>
								<form.AppField name="agencyWebsite">
									{(field) => (
										<field.TextInput
											label="Website"
											placeholder="https://example.org"
										/>
									)}
								</form.AppField>
								<div className="sm:col-span-2">
									<form.AppField name="agencyAddress">
										{(field) => (
											<field.TextareaInput
												label="Address"
												placeholder="123 Main Street, Dhaka"
											/>
										)}
									</form.AppField>
								</div>
							</div>
						</motion.section>

						{/* ── Section 2: Contact Person ── */}
						<motion.section
							variants={sectionVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<h2 className="mb-6 font-semibold text-base text-white">
								Contact Person
							</h2>
							<div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
								<form.AppField name="contactPersonName">
									{(field) => (
										<field.TextInput label="Full name" placeholder="Jane Doe" />
									)}
								</form.AppField>
								<form.AppField name="contactPersonPosition">
									{(field) => (
										<field.TextInput
											label="Position / title"
											placeholder="Scholarship Coordinator"
										/>
									)}
								</form.AppField>
							</div>
						</motion.section>

						{/* ── Section 3: About ── */}
						<motion.section
							variants={sectionVariants}
							className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6"
						>
							<h2 className="mb-6 font-semibold text-base text-white">About</h2>
							<div className="space-y-5">
								<form.AppField name="agencyDescription">
									{(field) => (
										<field.TextareaInput
											label="Public description"
											placeholder="What your agency does and what scholarships you offer…"
										/>
									)}
								</form.AppField>
								<form.AppField name="bio">
									{(field) => (
										<field.TextareaInput
											label="Internal bio"
											placeholder="Additional notes visible to your team…"
										/>
									)}
								</form.AppField>
							</div>
						</motion.section>
					</motion.div>
				</form.AppForm>
			</form>
		</div>
	);
}
