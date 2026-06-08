import { useForm } from "@tanstack/react-form";
import { format } from "date-fns";
import { ArrowRight, CalendarIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Calendar } from "#/components/ui/calendar";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "#/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select";
import { Spinner } from "#/components/ui/spinner";
import { Textarea } from "#/components/ui/textarea";
import { cn } from "#/lib/utils";
import { onboardingApi } from "#/queries/onboarding";
import type { StepProps } from "#/routes/_protected/onboarding";

const profileSchema = z.object({
	bio: z.string().max(500, "Bio must be under 500 characters").optional(),
	dateOfBirth: z.string().optional(),
	gender: z.enum(["male", "female", "other", "prefer_not_to_say"]).optional(),
	nationality: z.string().max(100).optional(),
});

export function ProfileStep({ goForward, goBack, isFirst }: StepProps) {
	const [dateOpen, setDateOpen] = useState(false);

	const form = useForm({
		defaultValues: {
			bio: "",
			dateOfBirth: "",
			gender: "" as "male" | "female" | "other" | "prefer_not_to_say" | "",
			nationality: "",
		},
		validators: { onSubmit: profileSchema },
		onSubmit: async ({ value }) => {
			try {
				await onboardingApi.submitProfile({
					bio: value.bio || null,
					dateOfBirth: value.dateOfBirth || null,
					gender: value.gender || null,
					nationality: value.nationality || null,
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
			{/* Bio */}
			<form.Field name="bio">
				{(field) => (
					<div className="space-y-1.5">
						<div className="flex items-center justify-between">
							<Label>Bio</Label>
							<span className="text-muted-foreground text-xs">
								{field.state.value.length}/500
							</span>
						</div>
						<Textarea
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							placeholder="Tell us about yourself…"
							className="min-h-20 resize-none"
							maxLength={500}
						/>
						{field.state.meta.errors[0] && (
							<p className="text-destructive text-xs">
								{field.state.meta.errors[0]?.message ??
									String(field.state.meta.errors[0])}
							</p>
						)}
					</div>
				)}
			</form.Field>

			{/* Date of birth */}
			<form.Field name="dateOfBirth">
				{(field) => (
					<div className="space-y-1.5">
						<Label>Date of birth</Label>
						<Popover open={dateOpen} onOpenChange={setDateOpen}>
							<PopoverTrigger asChild>
								<Button
									type="button"
									variant="outline"
									className={cn(
										"w-full justify-start font-normal",
										!field.state.value && "text-muted-foreground",
									)}
								>
									<CalendarIcon className="mr-2 size-4" />
									{field.state.value
										? format(new Date(field.state.value), "PPP")
										: "Pick a date"}
								</Button>
							</PopoverTrigger>
							<PopoverContent className="w-auto p-0" align="start">
								<Calendar
									mode="single"
									captionLayout="dropdown"
									fromYear={1950}
									toYear={new Date().getFullYear() - 5}
									selected={
										field.state.value ? new Date(field.state.value) : undefined
									}
									onSelect={(date) => {
										field.handleChange(
											date ? date.toISOString().split("T")[0] : "",
										);
										setDateOpen(false);
									}}
								/>
							</PopoverContent>
						</Popover>
					</div>
				)}
			</form.Field>

			{/* Gender */}
			<form.Field name="gender">
				{(field) => (
					<div className="space-y-1.5">
						<Label>Gender</Label>
						<Select
							value={field.state.value || undefined}
							onValueChange={(v) =>
								field.handleChange(
									v as "male" | "female" | "other" | "prefer_not_to_say",
								)
							}
						>
							<SelectTrigger className="w-full">
								<SelectValue placeholder="Select gender" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="male">Male</SelectItem>
								<SelectItem value="female">Female</SelectItem>
								<SelectItem value="other">Other</SelectItem>
								<SelectItem value="prefer_not_to_say">
									Prefer not to say
								</SelectItem>
							</SelectContent>
						</Select>
					</div>
				)}
			</form.Field>

			{/* Nationality */}
			<form.Field name="nationality">
				{(field) => (
					<div className="space-y-1.5">
						<Label>Nationality</Label>
						<Input
							value={field.state.value}
							onChange={(e) => field.handleChange(e.target.value)}
							onBlur={field.handleBlur}
							placeholder="e.g. Bangladeshi"
						/>
					</div>
				)}
			</form.Field>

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
