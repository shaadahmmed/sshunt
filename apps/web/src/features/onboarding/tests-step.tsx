import { ArrowRight, PlusCircle, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Input } from "#/components/ui/input";
import { Label } from "#/components/ui/label";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";
import { onboardingApi } from "#/queries/onboarding";
import type { StepProps } from "#/routes/_protected/onboarding";

interface EntryLocal {
	_uid: string;
	testName: string;
	score: string;
	maxScore: string;
}

const blank = (): EntryLocal => ({
	_uid: crypto.randomUUID(),
	testName: "",
	score: "",
	maxScore: "",
});

export function TestsStep({ goForward, goBack }: StepProps) {
	const [entries, setEntries] = useState<EntryLocal[]>([blank()]);
	const [submitting, setSubmitting] = useState(false);
	const [attempted, setAttempted] = useState(false);

	const update = (uid: string, patch: Partial<EntryLocal>) => {
		setEntries((prev) =>
			prev.map((e) => (e._uid === uid ? { ...e, ...patch } : e)),
		);
	};

	const submit = async (toSubmit: EntryLocal[]) => {
		setSubmitting(true);
		try {
			const cleaned = toSubmit.filter((e) => e.testName.trim());
			await onboardingApi.submitTest({
				entries: cleaned.map(({ _uid: _, ...rest }) => ({
					testName: rest.testName,
					score: rest.score || null,
					maxScore: rest.maxScore || null,
				})),
			});
			goForward();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Something went wrong.");
		} finally {
			setSubmitting(false);
		}
	};

	const handleSubmit = () => {
		setAttempted(true);
		submit(entries);
	};

	const handleSkip = () => submit([]);

	return (
		<div className="space-y-4">
			<AnimatePresence initial={false}>
				{entries.map((entry, i) => (
					<motion.div
						key={entry._uid}
						layout
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -8, scale: 0.97 }}
						transition={{ duration: 0.22 }}
						className="space-y-3 rounded-lg border p-4"
					>
						<div className="flex items-center justify-between">
							<span className="font-medium text-sm">Test {i + 1}</span>
							<button
								type="button"
								onClick={() =>
									setEntries((prev) =>
										prev.filter((e) => e._uid !== entry._uid),
									)
								}
								className="text-muted-foreground hover:text-destructive"
								aria-label="Remove entry"
							>
								<Trash2 className="size-4" />
							</button>
						</div>

						<div className="space-y-1.5">
							<Label>
								Test name <span className="text-destructive">*</span>
							</Label>
							<Input
								value={entry.testName}
								onChange={(e) =>
									update(entry._uid, { testName: e.target.value })
								}
								placeholder="e.g. IELTS, SAT, GRE"
								className={cn(
									attempted &&
										!entry.testName.trim() &&
										"border-destructive focus-visible:ring-destructive/20",
								)}
							/>
							{attempted && !entry.testName.trim() && (
								<p className="text-destructive text-xs">Required</p>
							)}
						</div>

						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1.5">
								<Label>Score</Label>
								<Input
									type="number"
									step="0.01"
									value={entry.score}
									onChange={(e) =>
										update(entry._uid, { score: e.target.value })
									}
									placeholder="e.g. 7.5"
								/>
							</div>
							<div className="space-y-1.5">
								<Label>Max score</Label>
								<Input
									type="number"
									step="0.01"
									value={entry.maxScore}
									onChange={(e) =>
										update(entry._uid, { maxScore: e.target.value })
									}
									placeholder="e.g. 9.0"
								/>
							</div>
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
						className="text-muted-foreground text-sm underline-offset-4 hover:underline"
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
								Next
								<ArrowRight className="size-4" />
							</motion.span>
						)}
					</AnimatePresence>
				</Button>
			</div>
		</div>
	);
}
