import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Spinner } from "#/components/ui/spinner";
import { Textarea } from "#/components/ui/textarea";
import { authKeys } from "#/queries/auth";
import { onboardingApi, onboardingKeys } from "#/queries/onboarding";
import type { StepProps } from "#/routes/_protected/onboarding";

interface AgencyDetailsStepProps extends StepProps {
	onComplete: () => void;
}

export function AgencyDetailsStep({
	goBack,
	onComplete,
}: AgencyDetailsStepProps) {
	const queryClient = useQueryClient();
	const [bio, setBio] = useState("");
	const [licenseNumber, setLicenseNumber] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const finish = async (payload: {
		bio: string | null;
		licenseNumber: string | null;
	}) => {
		setSubmitting(true);
		try {
			await onboardingApi.submitAgencyDetails(payload);
			await onboardingApi.completeAgency();
			queryClient.invalidateQueries({ queryKey: authKeys.session });
			queryClient.invalidateQueries({ queryKey: onboardingKeys.all });
			onComplete();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Something went wrong.");
			setSubmitting(false);
		}
	};

	const handleSubmit = () =>
		finish({ bio: bio || null, licenseNumber: licenseNumber || null });
	const handleSkip = () => finish({ bio: null, licenseNumber: null });

	return (
		<div className="space-y-4">
			<div className="space-y-1.5">
				<Label>Bio</Label>
				<Textarea
					value={bio}
					onChange={(e) => setBio(e.target.value)}
					placeholder="Agency mission, history, and values…"
					className="min-h-24 resize-none"
					maxLength={1000}
				/>
				<p className="text-muted-foreground text-xs">{bio.length}/1000</p>
			</div>

			<div className="space-y-1.5">
				<Label>License Number</Label>
				<Input
					value={licenseNumber}
					onChange={(e) => setLicenseNumber(e.target.value)}
					placeholder="Operating license (if applicable)"
				/>
			</div>

			<div className="flex items-center justify-between pt-2">
				<div className="flex items-center gap-4">
					<button
						type="button"
						onClick={goBack}
						disabled={submitting}
						className="text-muted-foreground text-sm underline-offset-4 hover:underline disabled:pointer-events-none disabled:opacity-40"
					>
						Back
					</button>
					<button
						type="button"
						onClick={handleSkip}
						disabled={submitting}
						className="text-muted-foreground text-sm underline-offset-4 hover:underline disabled:pointer-events-none disabled:opacity-40"
					>
						Skip
					</button>
				</div>
				<Button
					type="button"
					onClick={handleSubmit}
					disabled={submitting}
					className="gap-2"
				>
					<AnimatePresence mode="wait" initial={false}>
						{submitting ? (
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
								Complete
								<CheckCircle2 className="size-4" />
							</motion.span>
						)}
					</AnimatePresence>
				</Button>
			</div>
		</div>
	);
}
