import { useQuery } from "@tanstack/react-query";
import { ArrowRight, PlusCircle, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Checkbox } from "#/components/ui/checkbox";
import {
	Combobox,
	ComboboxCollection,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "#/components/ui/combobox";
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
import type { EducationLevel } from "#/lib/types";
import { cn } from "#/lib/utils";
import { onboardingApi } from "#/queries/onboarding";
import { universitiesQueries } from "#/queries/universities";
import type { StepProps } from "#/routes/_protected/onboarding";

const EDUCATION_LEVELS: { value: EducationLevel; label: string }[] = [
	{ value: "ssc", label: "SSC" },
	{ value: "hsc", label: "HSC" },
	{ value: "o-level", label: "O-Level" },
	{ value: "a-level", label: "A-Level" },
	{ value: "undergraduate", label: "Undergraduate" },
	{ value: "postgraduate", label: "Postgraduate" },
	{ value: "phd", label: "PhD" },
];

interface EntryLocal {
	_uid: string;
	currentLevel: EducationLevel | "";
	institution: string;
	subject: string;
	gpa: string;
	gpaOutOf: 3 | 4 | 5 | 10 | null;
	passingYear: string;
	isCurrentlyStudying: boolean;
}

const blank = (): EntryLocal => ({
	_uid: crypto.randomUUID(),
	currentLevel: "",
	institution: "",
	subject: "",
	gpa: "",
	gpaOutOf: null,
	passingYear: "",
	isCurrentlyStudying: false,
});

// ─── Institution combobox with live Hipolabs search ──────────────────────────

interface InstitutionComboboxProps {
	value: string;
	onChange: (value: string) => void;
	hasError?: boolean;
}

function InstitutionCombobox({ value, onChange, hasError }: InstitutionComboboxProps) {
	const [inputSearch, setInputSearch] = useState(value);
	const [debouncedSearch, setDebouncedSearch] = useState(value);

	useEffect(() => {
		const t = setTimeout(() => setDebouncedSearch(inputSearch), 400);
		return () => clearTimeout(t);
	}, [inputSearch]);

	const { data: results = [], isFetching } = useQuery(
		universitiesQueries.search(debouncedSearch),
	);

	const names = results.map((u) => u.name);
	const metaByName = new Map(
		results.map((u) => [u.name, { country: u.country, state: u["state-province"] }]),
	);

	return (
		<Combobox
			value={value || null}
			onValueChange={(v) => onChange(v ?? "")}
			onInputValueChange={(inputVal) => {
				setInputSearch(inputVal);
				onChange(inputVal);
			}}
			items={names}
			autoHighlight
		>
			<ComboboxInput
				placeholder="Search or type institution…"
				showTrigger={false}
				showClear
				autoComplete="off"
				className={cn(
					"w-full",
					hasError && "border-destructive focus-visible:ring-destructive/20",
				)}
			/>
			<ComboboxContent>
				<ComboboxList>
					{isFetching && (
						<div className="flex items-center gap-2 px-3 py-2 text-muted-foreground text-xs">
							<Spinner className="size-3" />
							<span>Searching…</span>
						</div>
					)}
					<ComboboxEmpty>
						{debouncedSearch.trim().length < 2
							? "Type 2+ characters to search"
							: "No universities found"}
					</ComboboxEmpty>
					<ComboboxCollection>
						{(name: string) => {
							const meta = metaByName.get(name);
							const location = [meta?.state, meta?.country]
								.filter(Boolean)
								.join(", ");
							return (
								<ComboboxItem key={name} value={name}>
									<div className="flex flex-col gap-0.5">
										<span>{name}</span>
										{location && (
											<span className="text-muted-foreground text-xs leading-none">
												{location}
											</span>
										)}
									</div>
								</ComboboxItem>
							);
						}}
					</ComboboxCollection>
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}

// ─── Step ─────────────────────────────────────────────────────────────────────

export function EducationStep({ goForward, goBack }: StepProps) {
	const [entries, setEntries] = useState<EntryLocal[]>([blank()]);
	const [submitting, setSubmitting] = useState(false);
	const [attempted, setAttempted] = useState(false);

	const update = (uid: string, patch: Partial<EntryLocal>) => {
		setEntries((prev) =>
			prev.map((e) => {
				if (e._uid !== uid) return e;
				const updated = { ...e, ...patch };
				if (patch.isCurrentlyStudying) updated.passingYear = "";
				return updated;
			}),
		);
	};

	const handleSubmit = async () => {
		setAttempted(true);
		const cleaned = entries.filter((e) => e.institution.trim());
		if (cleaned.length === 0) {
			toast.error("Add at least one education entry with an institution name.");
			return;
		}
		setSubmitting(true);
		try {
			await onboardingApi.submitEducation({
				entries: cleaned.map(
					({ _uid: _, currentLevel, passingYear, ...rest }) => ({
						...rest,
						currentLevel: currentLevel || null,
						passingYear: passingYear ? Number(passingYear) : null,
					}),
				),
			});
			goForward();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Something went wrong.");
		} finally {
			setSubmitting(false);
		}
	};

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
							<span className="font-medium text-sm">Education {i + 1}</span>
							{entries.length > 1 && (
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
							)}
						</div>

						{/* Level */}
						<div className="space-y-1.5">
							<Label>Education level</Label>
							<Select
								value={entry.currentLevel || undefined}
								onValueChange={(v) =>
									update(entry._uid, { currentLevel: v as EducationLevel })
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue placeholder="Select level" />
								</SelectTrigger>
								<SelectContent>
									{EDUCATION_LEVELS.map((l) => (
										<SelectItem key={l.value} value={l.value}>
											{l.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						{/* Institution */}
						<div className="space-y-1.5">
							<Label>
								Institution <span className="text-destructive">*</span>
							</Label>
							<InstitutionCombobox
								value={entry.institution}
								onChange={(v) => update(entry._uid, { institution: v })}
								hasError={attempted && !entry.institution.trim()}
							/>
							{attempted && !entry.institution.trim() && (
								<p className="text-destructive text-xs">Required</p>
							)}
						</div>

						{/* Subject */}
						<div className="space-y-1.5">
							<Label>Subject / Major</Label>
							<Input
								value={entry.subject}
								onChange={(e) =>
									update(entry._uid, { subject: e.target.value })
								}
								placeholder="e.g. Computer Science"
							/>
						</div>

						<div className="grid grid-cols-3 gap-3">
							{/* GPA */}
							<div className="space-y-1.5">
								<Label>GPA</Label>
								<Input
									type="number"
									step="0.01"
									min="0"
									max="10"
									value={entry.gpa}
									onChange={(e) => update(entry._uid, { gpa: e.target.value })}
									placeholder="e.g. 3.85"
								/>
							</div>

							{/* Out of */}
							<div className="space-y-1.5">
								<Label>Out of</Label>
								<Select
									value={entry.gpaOutOf != null ? String(entry.gpaOutOf) : undefined}
									onValueChange={(v) =>
										update(entry._uid, { gpaOutOf: Number(v) as 3 | 4 | 5 | 10 })
									}
								>
									<SelectTrigger className="w-full">
										<SelectValue placeholder="Scale" />
									</SelectTrigger>
									<SelectContent>
										{([3, 4, 5, 10] as const).map((n) => (
											<SelectItem key={n} value={String(n)}>
												{n}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							{/* Passing year */}
							<div className="space-y-1.5">
								<Label>Passing year</Label>
								<Input
									type="number"
									min="1950"
									max={new Date().getFullYear() + 10}
									value={entry.passingYear}
									onChange={(e) =>
										update(entry._uid, { passingYear: e.target.value })
									}
									placeholder={String(new Date().getFullYear())}
									disabled={entry.isCurrentlyStudying}
								/>
							</div>
						</div>

						{/* Currently studying */}
						<div className="flex items-center gap-2">
							<Checkbox
								id={`studying-${entry._uid}`}
								checked={entry.isCurrentlyStudying}
								onCheckedChange={(checked) =>
									update(entry._uid, { isCurrentlyStudying: !!checked })
								}
							/>
							<Label
								htmlFor={`studying-${entry._uid}`}
								className="cursor-pointer font-normal"
							>
								Currently studying here
							</Label>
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
				<button
					type="button"
					onClick={goBack}
					className="text-muted-foreground text-sm underline-offset-4 hover:underline"
				>
					Back
				</button>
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
