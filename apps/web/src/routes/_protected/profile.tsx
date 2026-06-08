import {
	useMutation,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useState } from "react";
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
import { Textarea } from "#/components/ui/textarea";
import { cn } from "#/lib/utils";
import {
	type DegreeLevel,
	type EducationEntry,
	type Gender,
	type ProfileUpdateInput,
	type SocialLinkEntry,
	type TestEntry,
	type UserProfile,
	userApi,
	userKeys,
	userQueries,
} from "#/queries/user";

export const Route = createFileRoute("/_protected/profile")({
	loader: ({ context: { queryClient } }) =>
		queryClient.ensureQueryData(userQueries.profile()),
	component: ProfilePage,
});

// ─── Constants ────────────────────────────────────────────────────────────────

const DEGREE_LABELS: Record<DegreeLevel, string> = {
	diploma: "Diploma",
	bachelor: "Bachelor's",
	master: "Master's",
	phd: "PhD",
	other: "Other",
};

const GENDER_LABELS: Record<Gender, string> = {
	male: "Male",
	female: "Female",
	other: "Other",
	prefer_not_to_say: "Prefer not to say",
};

const stagger = {
	hidden: {},
	show: { transition: { staggerChildren: 0.07 } },
};

const fadeUp = {
	hidden: { opacity: 0, y: 12 },
	show: { opacity: 1, y: 0, transition: { duration: 0.28 } },
};

const slideDown = {
	initial: { opacity: 0, height: 0 },
	animate: { opacity: 1, height: "auto" },
	exit: { opacity: 0, height: 0 },
	transition: { duration: 0.25 },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDOB(dob: string) {
	return new Date(dob).toLocaleDateString("en-US", {
		day: "numeric",
		month: "short",
		year: "numeric",
	});
}

function getInitials(name: string) {
	return (
		name
			.split(" ")
			.map((n) => n[0])
			.join("")
			.toUpperCase()
			.slice(0, 2) || "?"
	);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function ProfilePage() {
	const { data: profile } = useSuspenseQuery(userQueries.profile());

	return (
		<div className="mx-auto max-w-2xl space-y-2">
			<div className="mb-6">
				<h1 className="font-bold text-2xl text-white">My Profile</h1>
				<p className="mt-1 text-sm text-white/40">
					Keep your profile up to date to get better scholarship matches.
				</p>
			</div>

			<motion.div
				variants={stagger}
				initial="hidden"
				animate="show"
				className="flex flex-col gap-5"
			>
				<motion.div variants={fadeUp}>
					<CoreProfileSection profile={profile} />
				</motion.div>
				<motion.div variants={fadeUp}>
					<EducationSection profile={profile} />
				</motion.div>
				<motion.div variants={fadeUp}>
					<TestScoresSection profile={profile} />
				</motion.div>
				<motion.div variants={fadeUp}>
					<SocialLinksSection profile={profile} />
				</motion.div>
			</motion.div>
		</div>
	);
}

// ─── Core Profile Section ─────────────────────────────────────────────────────

function CoreProfileSection({ profile }: { profile: UserProfile }) {
	const [isEditing, setIsEditing] = useState(false);
	const [fields, setFields] = useState<ProfileUpdateInput>({});
	const queryClient = useQueryClient();

	function startEditing() {
		setFields({
			bio: profile.bio ?? "",
			nationality: profile.nationality ?? "",
			gender: profile.gender ?? undefined,
			dateOfBirth: profile.dateOfBirth ?? "",
			gpa: profile.gpa ?? "",
			degreeLevel: profile.degreeLevel ?? undefined,
			fieldOfStudy: profile.fieldOfStudy ?? "",
		});
		setIsEditing(true);
	}

	const mutation = useMutation({
		mutationFn: () => userApi.updateProfile(fields),
		onSuccess: (updated) => {
			queryClient.setQueryData(userKeys.profile(), updated);
			setIsEditing(false);
			toast.success("Profile updated.");
		},
		onError: () => toast.error("Failed to update profile."),
	});

	const initials = getInitials(profile.name);

	return (
		<SectionCard
			title="Profile"
			action={!isEditing ? <EditButton onClick={startEditing} /> : undefined}
		>
			{/* Display */}
			<div className="flex items-start gap-5">
				{profile.avatarUrl ? (
					<img
						src={profile.avatarUrl}
						alt={profile.name}
						className="size-[72px] shrink-0 rounded-full object-cover"
					/>
				) : (
					<div className="flex size-[72px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 font-bold text-lg text-white shadow-[0_0_20px_rgba(52,211,153,0.2)]">
						{initials}
					</div>
				)}
				<div className="min-w-0">
					<p className="font-semibold text-lg text-white">{profile.name}</p>
					<p className="text-sm text-white/50">{profile.email}</p>
					{profile.username && (
						<p className="text-white/30 text-xs">@{profile.username}</p>
					)}
					{profile.bio && (
						<p className="mt-2 text-sm text-white/60 leading-relaxed">
							{profile.bio}
						</p>
					)}
				</div>
			</div>

			{/* Attribute chips */}
			{(profile.nationality ||
				profile.gender ||
				profile.dateOfBirth ||
				profile.gpa ||
				profile.degreeLevel ||
				profile.fieldOfStudy) && (
				<div className="mt-4 flex flex-wrap gap-2">
					{profile.nationality && (
						<InfoChip label="Nationality" value={profile.nationality} />
					)}
					{profile.gender && (
						<InfoChip label="Gender" value={GENDER_LABELS[profile.gender]} />
					)}
					{profile.dateOfBirth && (
						<InfoChip
							label="Date of birth"
							value={formatDOB(profile.dateOfBirth)}
						/>
					)}
					{profile.gpa && (
						<InfoChip label="GPA" value={`${profile.gpa} / 4.00`} />
					)}
					{profile.degreeLevel && (
						<InfoChip
							label="Degree"
							value={DEGREE_LABELS[profile.degreeLevel]}
						/>
					)}
					{profile.fieldOfStudy && (
						<InfoChip label="Field of study" value={profile.fieldOfStudy} />
					)}
				</div>
			)}

			{/* Edit form */}
			<AnimatePresence>
				{isEditing && (
					<motion.div {...slideDown} className="overflow-hidden">
						<div className="mt-6 space-y-4 border-white/6 border-t pt-6">
							<div className="grid gap-4 sm:grid-cols-2">
								<div className="sm:col-span-2">
									<Label className="text-white/50 text-xs">Bio</Label>
									<Textarea
										value={fields.bio ?? ""}
										onChange={(e) =>
											setFields((f) => ({ ...f, bio: e.target.value }))
										}
										placeholder="Tell us about yourself..."
										className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
										rows={3}
									/>
								</div>
								<div>
									<Label className="text-white/50 text-xs">Nationality</Label>
									<Input
										value={fields.nationality ?? ""}
										onChange={(e) =>
											setFields((f) => ({
												...f,
												nationality: e.target.value,
											}))
										}
										placeholder="e.g. Bangladeshi"
										className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
									/>
								</div>
								<div>
									<Label className="text-white/50 text-xs">Gender</Label>
									<Select
										value={fields.gender ?? ""}
										onValueChange={(v) =>
											setFields((f) => ({
												...f,
												gender: v as Gender,
											}))
										}
									>
										<SelectTrigger className="mt-1 border-white/10 bg-white/4 text-white/70">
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
								<div>
									<Label className="text-white/50 text-xs">Date of birth</Label>
									<Input
										type="date"
										value={fields.dateOfBirth ?? ""}
										onChange={(e) =>
											setFields((f) => ({
												...f,
												dateOfBirth: e.target.value,
											}))
										}
										className="mt-1 border-white/10 bg-white/4 text-white focus-visible:border-emerald-500/50 focus-visible:ring-0"
									/>
								</div>
								<div>
									<Label className="text-white/50 text-xs">Overall GPA</Label>
									<Input
										value={fields.gpa ?? ""}
										onChange={(e) =>
											setFields((f) => ({ ...f, gpa: e.target.value }))
										}
										placeholder="e.g. 3.75"
										className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
									/>
								</div>
								<div>
									<Label className="text-white/50 text-xs">Degree level</Label>
									<Select
										value={fields.degreeLevel ?? ""}
										onValueChange={(v) =>
											setFields((f) => ({
												...f,
												degreeLevel: v as DegreeLevel,
											}))
										}
									>
										<SelectTrigger className="mt-1 border-white/10 bg-white/4 text-white/70">
											<SelectValue placeholder="Select degree" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="diploma">Diploma</SelectItem>
											<SelectItem value="bachelor">Bachelor's</SelectItem>
											<SelectItem value="master">Master's</SelectItem>
											<SelectItem value="phd">PhD</SelectItem>
											<SelectItem value="other">Other</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="sm:col-span-2">
									<Label className="text-white/50 text-xs">
										Field of study
									</Label>
									<Input
										value={fields.fieldOfStudy ?? ""}
										onChange={(e) =>
											setFields((f) => ({
												...f,
												fieldOfStudy: e.target.value,
											}))
										}
										placeholder="e.g. Computer Science"
										className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
									/>
								</div>
							</div>
							<FormActions
								isPending={mutation.isPending}
								onSave={() => mutation.mutate()}
								onCancel={() => setIsEditing(false)}
							/>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</SectionCard>
	);
}

// ─── Education Section ────────────────────────────────────────────────────────

type EduEntry = Omit<EducationEntry, "id"> & { _key: string };

function EducationSection({ profile }: { profile: UserProfile }) {
	const [isEditing, setIsEditing] = useState(false);
	const [entries, setEntries] = useState<EduEntry[]>([]);
	const queryClient = useQueryClient();

	function startEditing() {
		setEntries(
			profile.educations.map(
				({
					id,
					institution,
					subject,
					currentLevel,
					gpa,
					passingYear,
					isCurrentlyStudying,
				}) => ({
					_key: id,
					institution,
					subject,
					currentLevel,
					gpa,
					passingYear,
					isCurrentlyStudying,
				}),
			),
		);
		setIsEditing(true);
	}

	function addEntry() {
		setEntries((prev) => [
			...prev,
			{
				_key: crypto.randomUUID(),
				institution: "",
				subject: null,
				currentLevel: null,
				gpa: null,
				passingYear: null,
				isCurrentlyStudying: false,
			},
		]);
	}

	const mutation = useMutation({
		mutationFn: () =>
			userApi.updateEducation({
				entries: entries.map(({ _key: _, ...rest }) => rest),
			}),
		onSuccess: (newEntries) => {
			queryClient.setQueryData(userKeys.profile(), (old: UserProfile) => ({
				...old,
				educations: newEntries,
			}));
			setIsEditing(false);
			toast.success("Education updated.");
		},
		onError: () => toast.error("Failed to update education."),
	});

	return (
		<SectionCard
			title="Education"
			action={!isEditing ? <EditButton onClick={startEditing} /> : undefined}
		>
			{profile.educations.length === 0 ? (
				<p className="text-sm text-white/30">No education history added yet.</p>
			) : (
				<div className="space-y-3">
					{profile.educations.map((edu) => (
						<div
							key={edu.id}
							className="rounded-xl border border-white/6 bg-white/2 p-4"
						>
							<div className="flex items-start justify-between gap-2">
								<p className="font-medium text-sm text-white">
									{edu.institution}
								</p>
								{edu.isCurrentlyStudying && (
									<span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-400 text-xs">
										Current
									</span>
								)}
							</div>
							<div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-white/40 text-xs">
								{edu.subject && <span>{edu.subject}</span>}
								{edu.currentLevel && <span>{edu.currentLevel}</span>}
								{edu.gpa && <span>GPA: {edu.gpa}</span>}
								{edu.passingYear && <span>{edu.passingYear}</span>}
							</div>
						</div>
					))}
				</div>
			)}

			<AnimatePresence>
				{isEditing && (
					<motion.div {...slideDown} className="overflow-hidden">
						<div className="mt-6 space-y-3 border-white/6 border-t pt-6">
							{entries.length === 0 && (
								<p className="text-sm text-white/30">
									No entries yet. Add one below.
								</p>
							)}
							{entries.map((entry, i) => (
								<EducationEntryEditor
									key={entry._key}
									index={i}
									entry={entry}
									onChange={(patch) =>
										setEntries((prev) =>
											prev.map((e, idx) =>
												idx === i ? { ...e, ...patch } : e,
											),
										)
									}
									onRemove={() =>
										setEntries((prev) => prev.filter((_, idx) => idx !== i))
									}
								/>
							))}
							<button
								type="button"
								onClick={addEntry}
								className="text-emerald-400 text-sm hover:text-emerald-300"
							>
								+ Add entry
							</button>
							<FormActions
								isPending={mutation.isPending}
								onSave={() => mutation.mutate()}
								onCancel={() => setIsEditing(false)}
							/>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</SectionCard>
	);
}

// ─── Test Scores Section ──────────────────────────────────────────────────────

type TestEntryDraft = Omit<TestEntry, "id"> & { _key: string };

function TestScoresSection({ profile }: { profile: UserProfile }) {
	const [isEditing, setIsEditing] = useState(false);
	const [entries, setEntries] = useState<TestEntryDraft[]>([]);
	const queryClient = useQueryClient();

	function startEditing() {
		setEntries(
			profile.tests.map(({ id, testName, score, maxScore }) => ({
				_key: id,
				testName,
				score,
				maxScore,
			})),
		);
		setIsEditing(true);
	}

	function addEntry() {
		setEntries((prev) => [
			...prev,
			{ _key: crypto.randomUUID(), testName: "", score: null, maxScore: null },
		]);
	}

	const mutation = useMutation({
		mutationFn: () =>
			userApi.updateTests({
				entries: entries.map(({ _key: _, ...rest }) => rest),
			}),
		onSuccess: (newTests) => {
			queryClient.setQueryData(userKeys.profile(), (old: UserProfile) => ({
				...old,
				tests: newTests,
			}));
			setIsEditing(false);
			toast.success("Test scores updated.");
		},
		onError: () => toast.error("Failed to update test scores."),
	});

	return (
		<SectionCard
			title="Test Scores"
			action={!isEditing ? <EditButton onClick={startEditing} /> : undefined}
		>
			{profile.tests.length === 0 ? (
				<p className="text-sm text-white/30">No test scores added yet.</p>
			) : (
				<div className="space-y-2">
					{profile.tests.map((t) => (
						<div
							key={t.id}
							className="flex items-center justify-between rounded-xl border border-white/6 bg-white/2 px-4 py-3"
						>
							<p className="font-medium text-sm text-white">{t.testName}</p>
							<p className="text-sm text-white/50">
								{t.score ?? "—"}
								{t.maxScore && (
									<span className="text-white/30"> / {t.maxScore}</span>
								)}
							</p>
						</div>
					))}
				</div>
			)}

			<AnimatePresence>
				{isEditing && (
					<motion.div {...slideDown} className="overflow-hidden">
						<div className="mt-6 space-y-3 border-white/6 border-t pt-6">
							{entries.length === 0 && (
								<p className="text-sm text-white/30">
									No entries yet. Add one below.
								</p>
							)}
							{entries.map((entry, i) => (
								<TestEntryEditor
									key={entry._key}
									entry={entry}
									onChange={(patch) =>
										setEntries((prev) =>
											prev.map((e, idx) =>
												idx === i ? { ...e, ...patch } : e,
											),
										)
									}
									onRemove={() =>
										setEntries((prev) => prev.filter((_, idx) => idx !== i))
									}
								/>
							))}
							<button
								type="button"
								onClick={addEntry}
								className="text-emerald-400 text-sm hover:text-emerald-300"
							>
								+ Add test
							</button>
							<FormActions
								isPending={mutation.isPending}
								onSave={() => mutation.mutate()}
								onCancel={() => setIsEditing(false)}
							/>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</SectionCard>
	);
}

// ─── Social Links Section ─────────────────────────────────────────────────────

type SocialLinkDraft = Omit<SocialLinkEntry, "id"> & { _key: string };

function SocialLinksSection({ profile }: { profile: UserProfile }) {
	const [isEditing, setIsEditing] = useState(false);
	const [entries, setEntries] = useState<SocialLinkDraft[]>([]);
	const queryClient = useQueryClient();

	function startEditing() {
		setEntries(
			profile.socialLinks.map(({ id, platform, url }) => ({
				_key: id,
				platform,
				url,
			})),
		);
		setIsEditing(true);
	}

	function addEntry() {
		setEntries((prev) => [
			...prev,
			{ _key: crypto.randomUUID(), platform: "", url: "" },
		]);
	}

	const mutation = useMutation({
		mutationFn: () =>
			userApi.updateSocialLinks({
				entries: entries.map(({ _key: _, ...rest }) => rest),
			}),
		onSuccess: (newLinks) => {
			queryClient.setQueryData(userKeys.profile(), (old: UserProfile) => ({
				...old,
				socialLinks: newLinks,
			}));
			setIsEditing(false);
			toast.success("Social links updated.");
		},
		onError: () => toast.error("Failed to update social links."),
	});

	return (
		<SectionCard
			title="Social Links"
			action={!isEditing ? <EditButton onClick={startEditing} /> : undefined}
		>
			{profile.socialLinks.length === 0 ? (
				<p className="text-sm text-white/30">No social links added yet.</p>
			) : (
				<div className="space-y-2">
					{profile.socialLinks.map((link) => (
						<div
							key={link.id}
							className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/2 px-4 py-3"
						>
							<span className="w-20 shrink-0 font-medium text-sm text-white/60">
								{link.platform}
							</span>
							<a
								href={link.url}
								target="_blank"
								rel="noreferrer"
								className="flex-1 truncate text-emerald-400 text-sm hover:text-emerald-300"
							>
								{link.url}
							</a>
						</div>
					))}
				</div>
			)}

			<AnimatePresence>
				{isEditing && (
					<motion.div {...slideDown} className="overflow-hidden">
						<div className="mt-6 space-y-3 border-white/6 border-t pt-6">
							{entries.length === 0 && (
								<p className="text-sm text-white/30">
									No entries yet. Add one below.
								</p>
							)}
							{entries.map((entry, i) => (
								<SocialLinkEditor
									key={entry._key}
									entry={entry}
									onChange={(patch) =>
										setEntries((prev) =>
											prev.map((e, idx) =>
												idx === i ? { ...e, ...patch } : e,
											),
										)
									}
									onRemove={() =>
										setEntries((prev) => prev.filter((_, idx) => idx !== i))
									}
								/>
							))}
							<button
								type="button"
								onClick={addEntry}
								className="text-emerald-400 text-sm hover:text-emerald-300"
							>
								+ Add link
							</button>
							<FormActions
								isPending={mutation.isPending}
								onSave={() => mutation.mutate()}
								onCancel={() => setIsEditing(false)}
							/>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</SectionCard>
	);
}

// ─── Entry Editors ────────────────────────────────────────────────────────────

function EducationEntryEditor({
	index,
	entry,
	onChange,
	onRemove,
}: {
	index: number;
	entry: EduEntry;
	onChange: (patch: Partial<EduEntry>) => void;
	onRemove: () => void;
}) {
	return (
		<div className="relative rounded-xl border border-white/6 bg-white/2 p-4">
			<button
				type="button"
				onClick={onRemove}
				className="absolute top-3 right-3 text-white/20 transition-colors hover:text-red-400"
			>
				<X className="size-4" />
			</button>
			<div className="grid gap-3 sm:grid-cols-2">
				<div>
					<Label
						htmlFor={`edu-inst-${index}`}
						className="text-white/40 text-xs"
					>
						Institution *
					</Label>
					<Input
						id={`edu-inst-${index}`}
						value={entry.institution}
						onChange={(e) => onChange({ institution: e.target.value })}
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
				<div>
					<Label
						htmlFor={`edu-subj-${index}`}
						className="text-white/40 text-xs"
					>
						Subject
					</Label>
					<Input
						id={`edu-subj-${index}`}
						value={entry.subject ?? ""}
						onChange={(e) => onChange({ subject: e.target.value || null })}
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
				<div>
					<Label htmlFor={`edu-gpa-${index}`} className="text-white/40 text-xs">
						GPA
					</Label>
					<Input
						id={`edu-gpa-${index}`}
						value={entry.gpa ?? ""}
						onChange={(e) => onChange({ gpa: e.target.value || null })}
						placeholder="e.g. 3.75"
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
				<div>
					<Label
						htmlFor={`edu-year-${index}`}
						className="text-white/40 text-xs"
					>
						Passing year
					</Label>
					<Input
						id={`edu-year-${index}`}
						type="number"
						value={entry.passingYear ?? ""}
						onChange={(e) =>
							onChange({
								passingYear: e.target.value ? Number(e.target.value) : null,
							})
						}
						placeholder="e.g. 2024"
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
			</div>
			<label
				htmlFor={`edu-current-${index}`}
				className="mt-3 flex cursor-pointer items-center gap-2"
			>
				<input
					id={`edu-current-${index}`}
					type="checkbox"
					checked={entry.isCurrentlyStudying}
					onChange={(e) => onChange({ isCurrentlyStudying: e.target.checked })}
					className="size-4 accent-emerald-500"
				/>
				<span className="text-sm text-white/50">Currently studying here</span>
			</label>
		</div>
	);
}

function TestEntryEditor({
	entry,
	onChange,
	onRemove,
}: {
	entry: TestEntryDraft;
	onChange: (patch: Partial<TestEntryDraft>) => void;
	onRemove: () => void;
}) {
	return (
		<div className="flex items-end gap-3">
			<div className="flex flex-1 flex-wrap gap-3">
				<div className="min-w-28 flex-1">
					<Label className="text-white/40 text-xs">Test name *</Label>
					<Input
						value={entry.testName}
						onChange={(e) => onChange({ testName: e.target.value })}
						placeholder="e.g. IELTS"
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
				<div className="w-24">
					<Label className="text-white/40 text-xs">Score</Label>
					<Input
						value={entry.score ?? ""}
						onChange={(e) => onChange({ score: e.target.value || null })}
						placeholder="7.5"
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
				<div className="w-24">
					<Label className="text-white/40 text-xs">Max score</Label>
					<Input
						value={entry.maxScore ?? ""}
						onChange={(e) => onChange({ maxScore: e.target.value || null })}
						placeholder="9.0"
						className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
					/>
				</div>
			</div>
			<button
				type="button"
				onClick={onRemove}
				className="mb-2.5 shrink-0 text-white/20 transition-colors hover:text-red-400"
			>
				<X className="size-4" />
			</button>
		</div>
	);
}

function SocialLinkEditor({
	entry,
	onChange,
	onRemove,
}: {
	entry: SocialLinkDraft;
	onChange: (patch: Partial<SocialLinkDraft>) => void;
	onRemove: () => void;
}) {
	return (
		<div className="flex items-end gap-3">
			<div className="w-32 shrink-0">
				<Label className="text-white/40 text-xs">Platform *</Label>
				<Input
					value={entry.platform}
					onChange={(e) => onChange({ platform: e.target.value })}
					placeholder="linkedin"
					className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
				/>
			</div>
			<div className="flex-1">
				<Label className="text-white/40 text-xs">URL</Label>
				<Input
					value={entry.url}
					onChange={(e) => onChange({ url: e.target.value })}
					placeholder="https://..."
					className="mt-1 border-white/10 bg-white/4 text-white placeholder:text-white/20 focus-visible:border-emerald-500/50 focus-visible:ring-0"
				/>
			</div>
			<button
				type="button"
				onClick={onRemove}
				className="mb-2.5 shrink-0 text-white/20 transition-colors hover:text-red-400"
			>
				<X className="size-4" />
			</button>
		</div>
	);
}

// ─── Shared components ────────────────────────────────────────────────────────

function SectionCard({
	title,
	action,
	children,
}: {
	title: string;
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="rounded-2xl border border-white/7 bg-white/3 p-6">
			<div className="flex items-center justify-between">
				<h2 className="font-semibold text-sm text-white/50 uppercase tracking-wider">
					{title}
				</h2>
				{action}
			</div>
			<div className="mt-4">{children}</div>
		</div>
	);
}

function InfoChip({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border border-white/6 bg-white/4 px-3 py-2">
			<p className="text-white/30 text-xs">{label}</p>
			<p className="mt-0.5 font-medium text-sm text-white">{value}</p>
		</div>
	);
}

function EditButton({ onClick }: { onClick: () => void }) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="text-emerald-400 text-sm hover:text-emerald-300"
		>
			Edit
		</button>
	);
}

function FormActions({
	isPending,
	onSave,
	onCancel,
}: {
	isPending: boolean;
	onSave: () => void;
	onCancel: () => void;
}) {
	return (
		<div className="flex gap-2 pt-1">
			<Button
				type="button"
				onClick={onSave}
				disabled={isPending}
				className={cn(
					"bg-emerald-500 text-white hover:bg-emerald-400",
					isPending && "opacity-60",
				)}
			>
				{isPending ? "Saving…" : "Save changes"}
			</Button>
			<Button
				type="button"
				variant="outline"
				onClick={onCancel}
				className="border-white/10 text-white/60 hover:bg-white/5 hover:text-white"
			>
				Cancel
			</Button>
		</div>
	);
}
