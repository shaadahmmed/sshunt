import { useForm } from "@tanstack/react-form";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import {
	ArrowRight,
	CalendarIcon,
	Camera,
	Check,
	X,
	ZoomIn,
	ZoomOut,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Calendar } from "#/components/ui/calendar";
import {
	Combobox,
	ComboboxCollection,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "#/components/ui/combobox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog";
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
import { Slider } from "#/components/ui/slider";
import { Spinner } from "#/components/ui/spinner";
import { Textarea } from "#/components/ui/textarea";
import { cn } from "#/lib/utils";
import { authApi, authQueries } from "#/queries/auth";
import { countriesQueries } from "#/queries/countries";
import { onboardingApi, onboardingQueries } from "#/queries/onboarding";
import type { StepProps } from "#/routes/_protected/onboarding";

// ─── Crop utility ─────────────────────────────────────────────────────────────

function loadImage(url: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.addEventListener("load", () => resolve(img));
		img.addEventListener("error", reject);
		img.setAttribute("crossOrigin", "anonymous");
		img.src = url;
	});
}

async function cropImage(src: string, px: Area): Promise<Blob> {
	const img = await loadImage(src);
	const canvas = document.createElement("canvas");
	canvas.width = px.width;
	canvas.height = px.height;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("No 2d context");
	ctx.drawImage(
		img,
		px.x,
		px.y,
		px.width,
		px.height,
		0,
		0,
		px.width,
		px.height,
	);
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(b) => (b ? resolve(b) : reject(new Error("Canvas is empty"))),
			"image/jpeg",
			0.92,
		),
	);
}

// ─── Avatar upload ────────────────────────────────────────────────────────────

function AvatarUpload({
	initialImage,
	onUploaded,
}: {
	initialImage?: string | null;
	onUploaded?: () => void;
}) {
	const [preview, setPreview] = useState<string | null>(initialImage ?? null);
	const [rawSrc, setRawSrc] = useState<string | null>(null);
	const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
	const [zoom, setZoom] = useState(1);
	const [croppedPx, setCroppedPx] = useState<Area | null>(null);
	const [uploading, setUploading] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;
		// reset so same file can be re-picked after cancel
		e.target.value = "";
		setCrop({ x: 0, y: 0 });
		setZoom(1);
		setRawSrc(URL.createObjectURL(file));
	}

	function handleDialogClose(open: boolean) {
		if (!open && !uploading) setRawSrc(null);
	}

	async function handleConfirm() {
		if (!rawSrc || !croppedPx) return;
		setUploading(true);
		try {
			const blob = await cropImage(rawSrc, croppedPx);
			const formData = new FormData();
			formData.append("avatar", blob, "avatar.jpg");
			await onboardingApi.uploadAvatar(formData);
			setPreview(URL.createObjectURL(blob));
			setRawSrc(null);
			toast.success("Profile picture saved");
			onUploaded?.();
		} catch {
			toast.error("Failed to upload — try again");
		} finally {
			setUploading(false);
		}
	}

	return (
		<>
			{/* ── Trigger button ── */}
			<div className="flex flex-col items-center gap-2">
				<div className="relative size-20">
					<button
						type="button"
						onClick={() => inputRef.current?.click()}
						className="size-full overflow-hidden rounded-full ring-2 ring-border transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
						aria-label="Upload profile picture"
					>
						{preview ? (
							<img
								src={preview}
								alt="Avatar preview"
								className="size-full object-cover"
							/>
						) : (
							<div className="flex size-full items-center justify-center bg-emerald-500/10">
								<Camera className="size-7 text-emerald-500" />
							</div>
						)}
					</button>
					<div className="pointer-events-none absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full bg-emerald-500 shadow">
						<Camera className="size-3 text-white" />
					</div>
				</div>
				<p className="text-muted-foreground text-xs">
					JPEG, PNG or WebP · max 5 MB
				</p>
				<input
					ref={inputRef}
					type="file"
					accept="image/jpeg,image/png,image/webp"
					className="sr-only"
					onChange={handleFileSelect}
				/>
			</div>

			{/* ── Crop dialog ── */}
			<Dialog open={!!rawSrc} onOpenChange={handleDialogClose}>
				<DialogContent
					className="gap-0 overflow-hidden p-0 sm:max-w-md"
					showCloseButton={!uploading}
				>
					<DialogHeader className="px-5 pt-5 pb-3">
						<DialogTitle>Crop your photo</DialogTitle>
						<DialogDescription>
							Drag to reposition · pinch or use the slider to zoom
						</DialogDescription>
					</DialogHeader>

					{/* Crop canvas */}
					<div className="relative h-72 w-full bg-black">
						{rawSrc && (
							<Cropper
								image={rawSrc}
								crop={crop}
								zoom={zoom}
								aspect={1}
								cropShape="round"
								showGrid={false}
								onCropChange={setCrop}
								onZoomChange={setZoom}
								onCropComplete={(_area, areaPixels) => setCroppedPx(areaPixels)}
								style={{
									cropAreaStyle: {
										border: "2px solid rgb(52 211 153)",
										boxShadow: "0 0 0 9999px rgba(0,0,0,0.6)",
									},
								}}
							/>
						)}
					</div>

					{/* Zoom slider */}
					<div className="flex items-center gap-3 px-5 pt-4 pb-2">
						<ZoomOut className="size-4 shrink-0 text-muted-foreground" />
						<Slider
							min={1}
							max={3}
							step={0.01}
							value={[zoom]}
							onValueChange={([v]) => setZoom(v ?? 1)}
							aria-label="Zoom"
							className="flex-1"
						/>
						<ZoomIn className="size-4 shrink-0 text-muted-foreground" />
					</div>

					<DialogFooter className="px-5 pb-5 pt-3">
						<Button
							type="button"
							variant="ghost"
							onClick={() => setRawSrc(null)}
							disabled={uploading}
						>
							Cancel
						</Button>
						<Button
							type="button"
							onClick={handleConfirm}
							disabled={uploading || !croppedPx}
							className="gap-2"
						>
							{uploading ? (
								<>
									<Spinner className="size-4" />
									Saving…
								</>
							) : (
								<>
									<Check className="size-4" />
									Crop &amp; save
								</>
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

// ─── Step ─────────────────────────────────────────────────────────────────────

export function ProfileStep({ goForward, goBack, isFirst }: StepProps) {
	const { data: sessionResult } = useSuspenseQuery(authQueries.session());
	const user = sessionResult?.data?.user;
	const { data: statusData } = useSuspenseQuery(
		onboardingQueries.studentStatus(),
	);
	const savedStep = statusData?.currentStep ?? 0;
	const [dateOpen, setDateOpen] = useState(false);
	const [hasAvatar, setHasAvatar] = useState(!!user?.image);
	const { data: countries = [], isPending: countriesLoading } = useQuery(
		countriesQueries.all(),
	);
	const countryNames = useMemo(
		() => countries.map((c) => c.names.common),
		[countries],
	);
	const countryFlagMap = useMemo(
		() =>
			Object.fromEntries(
				countries.map((c) => [c.names.common, c.flag.url_png]),
			),
		[countries],
	);

	const form = useForm({
		defaultValues: {
			username: user?.username ?? "",
			bio: statusData?.bio ?? "",
			dateOfBirth: statusData?.dateOfBirth ?? "",
			gender: (statusData?.gender ?? "") as
				| "male"
				| "female"
				| "other"
				| "prefer_not_to_say"
				| "",
			nationality: statusData?.nationality ?? "",
		},
		onSubmit: async ({ value }) => {
			try {
				await onboardingApi.submitProfile({
					username: value.username || null,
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
			className="space-y-5"
		>
			{/* Avatar upload */}
			<AvatarUpload
				initialImage={user?.image ?? null}
				onUploaded={() => setHasAvatar(true)}
			/>

			{/* Profile completion bar */}
			<form.Subscribe
				selector={(s) => ({
					username: s.values.username,
					bio: s.values.bio,
					dateOfBirth: s.values.dateOfBirth,
					gender: s.values.gender,
					nationality: s.values.nationality,
				})}
			>
				{({ username, bio, dateOfBirth, gender, nationality }) => {
					const liveFields = [
						username,
						bio,
						dateOfBirth,
						gender,
						nationality,
					].filter(Boolean).length;
					const liveScore = liveFields + (hasAvatar ? 1 : 0);
					const liveFraction = liveScore / 6;
					// Profile counts as fully done if it was already submitted (savedStep >= 1)
					const profileFraction = savedStep >= 1 ? 1 : liveFraction;
					const stepsAfterProfile = Math.max(0, savedStep - 1);
					const overallPct = Math.round(
						((stepsAfterProfile + profileFraction) / 4) * 100,
					);
					return (
						<div className="space-y-1.5">
							<div className="flex items-center justify-between text-xs">
								<span className="text-muted-foreground">
									Onboarding progress
								</span>
								<span className="font-semibold text-foreground">
									{overallPct}%
								</span>
							</div>
							<div className="h-1.5 overflow-hidden rounded-full bg-muted">
								<motion.div
									className="h-full rounded-full bg-emerald-500"
									animate={{ width: `${overallPct}%` }}
									transition={{ duration: 0.35, ease: "easeOut" }}
								/>
							</div>
							<p className="text-muted-foreground text-xs">
								{savedStep >= 1
									? `Step ${Math.min(savedStep, 4)} of 4 complete`
									: `${liveScore} of 6 profile fields filled`}
							</p>
						</div>
					);
				}}
			</form.Subscribe>

			<div className="space-y-4">
				{/* Username */}
				<form.Field
					name="username"
					asyncDebounceMs={400}
					validators={{
						onChangeAsync: async ({ value }) => {
							const val = value ?? "";
							if (
								!val ||
								!/^[a-z0-9_-]{3,30}$/.test(val) ||
								val === (user?.username ?? "")
							) {
								return undefined;
							}
							const { available } = await authApi.checkUsernameAvailable(val);
							return available ? undefined : "That username is already taken";
						},
					}}
				>
					{(field) => {
						const { isValidating, isTouched, errors } = field.state.meta;
						const val = field.state.value ?? "";
						const isValidFormat = /^[a-z0-9_-]{3,30}$/.test(val);

						return (
							<div className="space-y-1.5">
								<Label>
									Username{" "}
									<span className="text-muted-foreground font-normal">
										(optional)
									</span>
								</Label>
								<div className="relative">
									<span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground text-sm">
										@
									</span>
									<Input
										value={field.state.value}
										onChange={(e) =>
											field.handleChange(e.target.value.toLowerCase())
										}
										onBlur={field.handleBlur}
										placeholder="yourhandle"
										className="pl-7 pr-8"
										autoComplete="username"
										maxLength={30}
									/>
									<span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
										{isValidating && (
											<Spinner className="size-4 text-muted-foreground" />
										)}
										{!isValidating &&
											isTouched &&
											isValidFormat &&
											errors.length === 0 && (
												<Check className="size-4 text-emerald-500" />
											)}
										{!isValidating && isTouched && errors.length > 0 && (
											<X className="size-4 text-destructive" />
										)}
									</span>
								</div>
								{isTouched && errors[0] && (
									<p className="text-destructive text-xs">
										{String(errors[0])}
									</p>
								)}
							</div>
						);
					}}
				</form.Field>

				{/* Bio */}
				<form.Field
					name="bio"
					validators={{
						onChange: ({ value }) =>
							value.length > 500
								? "Bio must be under 500 characters"
								: undefined,
					}}
				>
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
									{String(field.state.meta.errors[0])}
								</p>
							)}
						</div>
					)}
				</form.Field>

				{/* Date of birth */}
				<form.Field name="dateOfBirth">
					{(field) => {
						const selected = field.state.value
							? new Date(field.state.value)
							: undefined;
						return (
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
											{selected
												? dayjs(selected).format("MMMM D, YYYY")
												: "Pick a date"}
										</Button>
									</PopoverTrigger>
									<PopoverContent className="w-auto p-0" align="start">
										<Calendar
											mode="single"
											captionLayout="dropdown"
											startMonth={new Date(1950, 0)}
											endMonth={new Date(new Date().getFullYear() - 13, 11)}
											defaultMonth={
												selected ?? new Date(new Date().getFullYear() - 20, 0)
											}
											selected={selected}
											onSelect={(date) => {
												field.handleChange(
													date ? dayjs(date).format("YYYY-MM-DD") : "",
												);
												setDateOpen(false);
											}}
											disabled={{
												after: new Date(
													new Date().getFullYear() - 13,
													new Date().getMonth(),
													new Date().getDate(),
												),
											}}
										/>
									</PopoverContent>
								</Popover>
							</div>
						);
					}}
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
							<Combobox
								value={field.state.value || null}
								onValueChange={(v) => field.handleChange(v ?? "")}
								disabled={countriesLoading}
								items={countryNames}
							>
								<ComboboxInput
									placeholder={
										countriesLoading ? "Loading countries…" : "Search country…"
									}
									showClear
									className="w-full"
									onBlur={field.handleBlur}
								/>
								<ComboboxContent>
									<ComboboxList>
										<ComboboxEmpty>No country found</ComboboxEmpty>
										<ComboboxCollection>
											{(name: string) => {
												const flags = countryFlagMap[name];
												return (
													<ComboboxItem key={name} value={name}>
														{flags && (
															<img
																src={flags}
																alt={`Flag of ${name}`}
																className="size-4 shrink-0 rounded-sm object-cover"
															/>
														)}
														{name}
													</ComboboxItem>
												);
											}}
										</ComboboxCollection>
									</ComboboxList>
								</ComboboxContent>
							</Combobox>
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
