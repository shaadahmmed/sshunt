import { useForm } from "@tanstack/react-form";
import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { Spinner } from "#/components/ui/spinner";
import { Textarea } from "#/components/ui/textarea";
import { onboardingApi } from "#/queries/onboarding";
import type { StepProps } from "#/routes/_protected/onboarding";

const agencyInfoSchema = z.object({
	agencyName: z.string().min(2, "Agency name is required"),
	agencyDescription: z
		.string()
		.min(10, "Description must be at least 10 characters"),
	agencyPhone: z.string().min(7, "Enter a valid phone number"),
	agencyAddress: z.string().min(5, "Address is required"),
	agencyRegistrationNumber: z
		.string()
		.min(1, "Registration number is required"),
	contactPersonName: z.string().min(2, "Contact person name is required"),
	contactPersonPosition: z.string().min(2, "Position is required"),
	agencyWebsite: z
		.string()
		.url("Enter a valid URL")
		.optional()
		.or(z.literal("")),
	agencyType: z.string().optional(),
	foundedYear: z
		.number()
		.int()
		.min(1800)
		.max(new Date().getFullYear())
		.nullable()
		.optional(),
});

const AGENCY_TYPES = [
	{ value: "government", label: "Government" },
	{ value: "ngo", label: "NGO" },
	{ value: "private", label: "Private" },
	{ value: "university", label: "University" },
	{ value: "foundation", label: "Foundation" },
	{ value: "other", label: "Other" },
];

function FieldError({ errors }: { errors: unknown[] }) {
	if (!errors[0]) return null;
	const msg = (errors[0] as { message?: string }).message ?? String(errors[0]);
	return <p className="text-destructive text-xs">{msg}</p>;
}

export function AgencyInfoStep({ goForward, goBack, isFirst }: StepProps) {
	const form = useForm({
		defaultValues: {
			agencyName: "",
			agencyDescription: "",
			agencyPhone: "",
			agencyAddress: "",
			agencyRegistrationNumber: "",
			contactPersonName: "",
			contactPersonPosition: "",
			agencyWebsite: "",
			agencyType: "",
			foundedYear: null as number | null,
		},
		validators: { onSubmit: agencyInfoSchema },
		onSubmit: async ({ value }) => {
			try {
				await onboardingApi.submitAgencyInfo({
					agencyName: value.agencyName,
					agencyDescription: value.agencyDescription,
					agencyPhone: value.agencyPhone,
					agencyAddress: value.agencyAddress,
					agencyRegistrationNumber: value.agencyRegistrationNumber,
					contactPersonName: value.contactPersonName,
					contactPersonPosition: value.contactPersonPosition,
					agencyWebsite: value.agencyWebsite || null,
					agencyType: value.agencyType || null,
					foundedYear: value.foundedYear,
				});
				goForward();
			} catch (err) {
				toast.error(
					err instanceof Error ? err.message : "Something went wrong.",
				);
			}
		},
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				form.handleSubmit();
			}}
			className="space-y-4"
		>
			{/* Agency Name */}
			<form.Field name="agencyName">
				{(field) => (
					<div className="space-y-1.5">
						<Label>
							Agency Name <span className="text-destructive">*</span>
						</Label>
						<Input
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							placeholder="e.g. Bangladesh Education Foundation"
						/>
						<FieldError errors={field.state.meta.errors} />
					</div>
				)}
			</form.Field>

			{/* Description */}
			<form.Field name="agencyDescription">
				{(field) => (
					<div className="space-y-1.5">
						<Label>
							Description <span className="text-destructive">*</span>
						</Label>
						<Textarea
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							placeholder="What does your agency do?"
							className="min-h-20 resize-none"
						/>
						<FieldError errors={field.state.meta.errors} />
					</div>
				)}
			</form.Field>

			{/* Phone + Website */}
			<div className="grid grid-cols-2 gap-4">
				<form.Field name="agencyPhone">
					{(field) => (
						<div className="space-y-1.5">
							<Label>
								Phone <span className="text-destructive">*</span>
							</Label>
							<Input
								type="tel"
								value={field.state.value}
								onChange={(e) => field.handleChange(e.target.value)}
								onBlur={field.handleBlur}
								placeholder="+880 1700 000000"
							/>
							<FieldError errors={field.state.meta.errors} />
						</div>
					)}
				</form.Field>

				<form.Field name="agencyWebsite">
					{(field) => (
						<div className="space-y-1.5">
							<Label>Website</Label>
							<Input
								type="url"
								value={field.state.value}
								onChange={(e) => field.handleChange(e.target.value)}
								onBlur={field.handleBlur}
								placeholder="https://yourwebsite.org"
							/>
							<FieldError errors={field.state.meta.errors} />
						</div>
					)}
				</form.Field>
			</div>

			{/* Address */}
			<form.Field name="agencyAddress">
				{(field) => (
					<div className="space-y-1.5">
						<Label>
							Address <span className="text-destructive">*</span>
						</Label>
						<Input
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							placeholder="123 Main Street, Dhaka"
						/>
						<FieldError errors={field.state.meta.errors} />
					</div>
				)}
			</form.Field>

			{/* Registration Number */}
			<form.Field name="agencyRegistrationNumber">
				{(field) => (
					<div className="space-y-1.5">
						<Label>
							Registration Number <span className="text-destructive">*</span>
						</Label>
						<Input
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							placeholder="e.g. NGO-12345"
						/>
						<FieldError errors={field.state.meta.errors} />
					</div>
				)}
			</form.Field>

			{/* Contact Person + Position */}
			<div className="grid grid-cols-2 gap-4">
				<form.Field name="contactPersonName">
					{(field) => (
						<div className="space-y-1.5">
							<Label>
								Contact Person <span className="text-destructive">*</span>
							</Label>
							<Input
								value={field.state.value}
								onChange={(e) => field.handleChange(e.target.value)}
								onBlur={field.handleBlur}
								placeholder="Full name"
							/>
							<FieldError errors={field.state.meta.errors} />
						</div>
					)}
				</form.Field>

				<form.Field name="contactPersonPosition">
					{(field) => (
						<div className="space-y-1.5">
							<Label>
								Position <span className="text-destructive">*</span>
							</Label>
							<Input
								value={field.state.value}
								onChange={(e) => field.handleChange(e.target.value)}
								onBlur={field.handleBlur}
								placeholder="e.g. Director"
							/>
							<FieldError errors={field.state.meta.errors} />
						</div>
					)}
				</form.Field>
			</div>

			{/* Agency Type + Founded Year */}
			<div className="grid grid-cols-2 gap-4">
				<form.Field name="agencyType">
					{(field) => (
						<div className="space-y-1.5">
							<Label>Agency Type</Label>
							<Select
								value={field.state.value || undefined}
								onValueChange={(v) => field.handleChange(v)}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Select type" />
								</SelectTrigger>
								<SelectContent>
									{AGENCY_TYPES.map((t) => (
										<SelectItem key={t.value} value={t.value}>
											{t.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					)}
				</form.Field>

				<form.Field name="foundedYear">
					{(field) => (
						<div className="space-y-1.5">
							<Label>Founded Year</Label>
							<Input
								type="number"
								value={field.state.value ?? ""}
								onChange={(e) => {
									const v = e.target.value;
									field.handleChange(v === "" ? null : Number(v));
								}}
								onBlur={field.handleBlur}
								placeholder={String(new Date().getFullYear() - 10)}
								min={1800}
								max={new Date().getFullYear()}
							/>
							<FieldError errors={field.state.meta.errors} />
						</div>
					)}
				</form.Field>
			</div>

			{/* Navigation */}
			<div className="flex items-center justify-between pt-2">
				<button
					type="button"
					onClick={goBack}
					disabled={isFirst}
					className="text-muted-foreground text-sm underline-offset-4 hover:underline disabled:pointer-events-none disabled:opacity-40"
				>
					Back
				</button>
				<form.Subscribe selector={(s) => s.isSubmitting}>
					{(isSubmitting) => (
						<Button type="submit" disabled={isSubmitting} className="gap-2">
							<AnimatePresence mode="wait" initial={false}>
								{isSubmitting ? (
									<motion.span
										key="loading"
										className="flex items-center gap-2"
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										exit={{ opacity: 0 }}
									>
										<Spinner className="size-4" />
										Saving…
									</motion.span>
								) : (
									<motion.span
										key="idle"
										className="flex items-center gap-2"
										initial={{ opacity: 0 }}
										animate={{ opacity: 1 }}
										exit={{ opacity: 0 }}
									>
										Next
										<ArrowRight className="size-4" />
									</motion.span>
								)}
							</AnimatePresence>
						</Button>
					)}
				</form.Subscribe>
			</div>
		</form>
	);
}
