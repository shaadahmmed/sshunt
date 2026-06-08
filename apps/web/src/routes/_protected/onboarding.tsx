import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { Check, CheckCircle2, GraduationCap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { EducationStep } from "#/features/onboarding/education-step";
import { ProfileStep } from "#/features/onboarding/profile-step";
import { SocialLinksStep } from "#/features/onboarding/social-links-step";
import { TestsStep } from "#/features/onboarding/tests-step";
import { cn } from "#/lib/utils";
import { authQueries } from "#/queries/auth";
import { onboardingQueries } from "#/queries/onboarding";

export const Route = createFileRoute("/_protected/onboarding")({
	beforeLoad: async ({ context }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		const session = result?.data;
		if (!session) throw redirect({ to: "/auth/login" });
		if (session.user.onboardingCompleted) throw redirect({ to: "/home" as string });
	},
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(onboardingQueries.studentStatus()),
	component: OnboardingPage,
});

// ─── Step config ──────────────────────────────────────────────────────────────

const STEPS = [
	{ label: "Profile", description: "Tell us a bit about yourself" },
	{ label: "Education", description: "Add your academic background" },
	{ label: "Tests", description: "Any standardised tests you've taken" },
	{ label: "Social Links", description: "Where can agencies find you?" },
] as const;

// ─── Step props interface (used by all step components) ───────────────────────

export interface StepProps {
	goForward: () => void;
	goBack: () => void;
	isFirst: boolean;
	isLast: boolean;
}

// ─── Step indicator ───────────────────────────────────────────────────────────

interface StepIndicatorProps {
	steps: readonly { label: string }[];
	current: number;
}

function StepIndicator({ steps, current }: StepIndicatorProps) {
	return (
		<div className="flex items-center">
			{steps.map((s, i) => (
				<div key={s.label} className="flex flex-1 items-center last:flex-none">
					<div className="relative flex flex-col items-center gap-1.5">
						<div
							className={cn(
								"flex size-8 items-center justify-center rounded-full border-2 font-semibold text-xs transition-colors duration-300",
								i < current
									? "border-emerald-500 bg-emerald-500 text-white"
									: i === current
										? "border-emerald-500 bg-emerald-500 text-white ring-4 ring-emerald-500/20"
										: "border-border bg-background text-muted-foreground",
							)}
						>
							{i < current ? (
								<Check className="size-3.5 stroke-3" />
							) : (
								<span>{i + 1}</span>
							)}
						</div>
						<span
							className={cn(
								"absolute top-10 whitespace-nowrap font-medium text-[10px]",
								i <= current
									? "text-emerald-600 dark:text-emerald-400"
									: "text-muted-foreground",
							)}
						>
							{s.label}
						</span>
					</div>

					{i < steps.length - 1 && (
						<div className="relative mx-2 mt-4 h-px flex-1 bg-border">
							<motion.div
								className="absolute inset-y-0 left-0 origin-left bg-emerald-500"
								initial={false}
								animate={{ scaleX: i < current ? 1 : 0 }}
								transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
								style={{ width: "100%" }}
							/>
						</div>
					)}
				</div>
			))}
		</div>
	);
}

// ─── Slide variants ───────────────────────────────────────────────────────────

const slideVariants = {
	enter: (d: number) => ({ opacity: 0, x: d * 40 }),
	center: { opacity: 1, x: 0 },
	exit: (d: number) => ({ opacity: 0, x: d * -40 }),
};

// ─── Success screen ───────────────────────────────────────────────────────────

function SuccessScreen() {
	return (
		<motion.div
			initial={{ opacity: 0, scale: 0.95 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
			className="flex flex-col items-center py-8 text-center"
		>
			<motion.div
				initial={{ scale: 0, rotate: -20 }}
				animate={{ scale: 1, rotate: 0 }}
				transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
				className="mb-5 flex size-16 items-center justify-center rounded-full bg-emerald-500/10"
			>
				<CheckCircle2 className="size-8 text-emerald-400" />
			</motion.div>
			<h2 className="font-bold text-xl">You're all set!</h2>
			<p className="mt-1 text-muted-foreground text-sm">
				Taking you to your dashboard…
			</p>
		</motion.div>
	);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function OnboardingPage() {
	const loaderData = Route.useLoaderData();
	const router = useRouter();
	const [step, setStep] = useState(loaderData?.currentStep ?? 0);
	const [direction, setDirection] = useState(1);
	const [done, setDone] = useState(false);

	const totalSteps = STEPS.length;

	const goForward = () => {
		setDirection(1);
		setStep((s) => s + 1);
	};

	const goBack = () => {
		if (step <= 0) return;
		setDirection(-1);
		setStep((s) => s - 1);
	};

	const handleComplete = () => {
		setDone(true);
		setTimeout(() => router.navigate({ to: "/home" as string }), 800);
	};

	const stepProps: StepProps = {
		goForward,
		goBack,
		isFirst: step === 0,
		isLast: step === totalSteps - 1,
	};

	return (
		<div className="flex min-h-screen flex-col items-center py-10">
			{/* Logo */}
			<div className="mb-10 flex items-center gap-2">
				<GraduationCap className="size-6 text-emerald-500" />
				<span className="font-bold text-lg">Scholarship Hunt</span>
			</div>

			<div className="w-full max-w-lg space-y-10 px-4">
				{/* Step indicator — hidden when done */}
				{!done && (
					<div className="pb-6">
						<StepIndicator steps={STEPS} current={step} />
					</div>
				)}

				{/* Step card */}
				<div className="overflow-hidden rounded-2xl border bg-card p-8 shadow-sm">
					{done ? (
						<SuccessScreen />
					) : (
						<>
							{/* Step heading */}
							<div className="mb-6">
								<h1 className="font-bold text-xl">{STEPS[step].label}</h1>
								<p className="mt-1 text-muted-foreground text-sm">
									{STEPS[step].description}
								</p>
							</div>

							{/* Animated step content */}
							<AnimatePresence mode="wait" custom={direction}>
								<motion.div
									key={step}
									custom={direction}
									variants={slideVariants}
									initial="enter"
									animate="center"
									exit="exit"
									transition={{
										duration: 0.28,
										ease: [0.25, 0.46, 0.45, 0.94],
									}}
								>
									{step === 0 && <ProfileStep {...stepProps} />}
									{step === 1 && <EducationStep {...stepProps} />}
									{step === 2 && <TestsStep {...stepProps} />}
									{step === 3 && (
										<SocialLinksStep
											{...stepProps}
											onComplete={handleComplete}
										/>
									)}
								</motion.div>
							</AnimatePresence>
						</>
					)}
				</div>

				{/* Step counter — hidden when done */}
				{!done && (
					<p className="text-center text-muted-foreground text-xs">
						Step {step + 1} of {totalSteps}
					</p>
				)}
			</div>
		</div>
	);
}
