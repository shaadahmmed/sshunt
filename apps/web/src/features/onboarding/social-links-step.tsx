import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, PlusCircle, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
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
import type { SocialPlatform } from "#/lib/types";
import { cn } from "#/lib/utils";
import { authKeys } from "#/queries/auth";
import { onboardingApi, onboardingKeys } from "#/queries/onboarding";
import type { StepProps } from "#/routes/_protected/onboarding";

const PLATFORMS: { value: SocialPlatform; label: string }[] = [
	{ value: "linkedin", label: "LinkedIn" },
	{ value: "github", label: "GitHub" },
	{ value: "twitter", label: "Twitter / X" },
	{ value: "portfolio", label: "Portfolio" },
	{ value: "facebook", label: "Facebook" },
	{ value: "other", label: "Other" },
];

interface EntryLocal {
	_uid: string;
	platform: SocialPlatform | "";
	url: string;
}

const blank = (): EntryLocal => ({
	_uid: crypto.randomUUID(),
	platform: "",
	url: "",
});

interface SocialLinksStepProps extends StepProps {
	onComplete: () => void;
}

export function SocialLinksStep({ goBack, onComplete }: SocialLinksStepProps) {
	const queryClient = useQueryClient();
	const [entries, setEntries] = useState<EntryLocal[]>([blank()]);
	const [submitting, setSubmitting] = useState(false);
	const [attempted, setAttempted] = useState(false);

	const update = (uid: string, patch: Partial<EntryLocal>) => {
		setEntries((prev) =>
			prev.map((e) => (e._uid === uid ? { ...e, ...patch } : e)),
		);
	};

	const complete = async (toSubmit: EntryLocal[]) => {
		setSubmitting(true);
		try {
			const cleaned = toSubmit.filter((e) => e.platform && e.url.trim());
			await onboardingApi.submitSocialLinks({
				entries: cleaned.map(({ _uid: _, platform, url }) => ({
					platform: platform as SocialPlatform,
					url,
				})),
			});
			await onboardingApi.completeStudent();
			queryClient.invalidateQueries({ queryKey: authKeys.session });
			queryClient.invalidateQueries({ queryKey: onboardingKeys.all });
			onComplete();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Something went wrong.");
			setSubmitting(false);
		}
	};

	const handleSubmit = () => {
		setAttempted(true);
		const hasInvalid = entries.some(
			(e) => (e.platform && !e.url.trim()) || (!e.platform && e.url.trim()),
		);
		if (hasInvalid) {
			toast.error("Each link needs both a platform and a URL.");
			return;
		}
		complete(entries);
	};

	const handleSkip = () => complete([]);

	return (
		<div className="space-y-4">
			<AnimatePresence initial={false}>
				{entries.map((entry) => (
					<motion.div
						key={entry._uid}
						layout
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -8, scale: 0.97 }}
						transition={{ duration: 0.22 }}
						className="flex items-start gap-2"
					>
						{/* Platform — 40% */}
						<div className="w-[40%] space-y-1.5">
							{entries.indexOf(entry) === 0 && <Label>Platform</Label>}
							<Select
								value={entry.platform || undefined}
								onValueChange={(v) =>
									update(entry._uid, { platform: v as SocialPlatform })
								}
							>
								<SelectTrigger
									className={cn(
										"w-full",
										attempted &&
											!entry.platform &&
											entry.url.trim() &&
											"border-destructive",
									)}
								>
									<SelectValue placeholder="Select" />
								</SelectTrigger>
								<SelectContent>
									{PLATFORMS.map((p) => (
										<SelectItem key={p.value} value={p.value}>
											{p.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* URL — flex-1 */}
						<div className="flex-1 space-y-1.5">
							{entries.indexOf(entry) === 0 && <Label>URL</Label>}
							<Input
								type="url"
								value={entry.url}
								onChange={(e) => update(entry._uid, { url: e.target.value })}
								placeholder="https://"
								className={cn(
									attempted &&
										entry.platform &&
										!entry.url.trim() &&
										"border-destructive focus-visible:ring-destructive/20",
								)}
							/>
						</div>

						{/* Remove */}
						<div className={entries.indexOf(entry) === 0 ? "mt-7" : ""}>
							<button
								type="button"
								onClick={() =>
									setEntries((prev) =>
										prev.filter((e) => e._uid !== entry._uid),
									)
								}
								className="flex size-9 items-center justify-center text-muted-foreground hover:text-destructive"
								aria-label="Remove link"
							>
								<Trash2 className="size-4" />
							</button>
						</div>
					</motion.div>
				))}
			</AnimatePresence>

			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={() => setEntries((prev) => [...prev, blank()])}
				className="w-full gap-2"
			>
				<PlusCircle className="size-4" />
				Add another
			</Button>

			{/* Navigation */}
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
