import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, GraduationCap } from "lucide-react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardHeader } from "#/components/ui/card";
import { Separator } from "#/components/ui/separator";
import { Spinner } from "#/components/ui/spinner";
import { useAppForm } from "#/hooks/form/form-hook";
import { authClient } from "#/lib/auth-client";
import { authKeys } from "#/queries/auth";
import { SocialLogin } from "./-social-login";

export const Route = createFileRoute("/auth/login")({
	component: LoginPage,
});

const loginSchema = z.object({
	identifier: z.string().min(1, "Email or username is required"),
	password: z.string().min(1, "Password is required"),
});

const socialProof = [
	"Discover scholarships matched to your profile",
	"Apply to multiple scholarships in one place",
	"Track every application from start to finish",
];

const stats = [
	{ value: "1,200+", label: "Scholarships" },
	{ value: "50K+", label: "Students" },
	{ value: "100%", label: "Verified" },
];

function LoginPage() {
	const router = useRouter();
	const controls = useAnimationControls();

	function clearSessionAndNavigate(onboardingCompleted: boolean) {
		router.options.context.queryClient.removeQueries({ queryKey: authKeys.session });
		router.navigate({ to: onboardingCompleted ? "/home" : "/onboarding" });
	}

	const form = useAppForm({
		defaultValues: { identifier: "", password: "" },
		validators: { onChange: loginSchema },
		onSubmit: async ({ value }) => {
			const isEmail = value.identifier.includes("@");
			isEmail
				? await authClient.signIn.email(
						{
							email: value.identifier,
							password: value.password,
						},
						{
							onSuccess: ({ data }) => {
								clearSessionAndNavigate(data?.user.onboardingCompleted ?? false);
							},
							onError: ({ error }) => {
								if (error.status === 403) {
									toast.info(
										"Please verify your email first — check your inbox.",
									);
									router.navigate({ to: "/auth/verify-email" });
									return;
								}
								toast.error(error.message ?? "Something went wrong");
								controls.start({
									x: [0, -8, 8, -6, 6, -3, 3, 0],
									transition: { duration: 0.45 },
								});
								return;
							},
						},
					)
				: await authClient.signIn.username(
						{
							username: value.identifier,
							password: value.password,
						},
						{
							onSuccess: ({ data }) => {
								clearSessionAndNavigate(data?.user.onboardingCompleted ?? false);
							},
							onError: ({ error }) => {
								toast.error(error.message ?? "Something went wrong");
								controls.start({
									x: [0, -8, 8, -6, 6, -3, 3, 0],
									transition: { duration: 0.45 },
								});
							},
						},
					);
		},
	});

	return (
		<div className="flex min-h-screen">
			{/* ── Left panel ─────────────────────────────────────── */}
			<motion.div
				initial={{ opacity: 0, x: -40 }}
				animate={{ opacity: 1, x: 0 }}
				transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
				className="relative hidden w-[42%] flex-col justify-between overflow-hidden p-10 lg:flex"
				style={{ backgroundColor: "#060e0f" }}
			>
				<div className="absolute top-0 left-0 size-80 -translate-x-1/4 -translate-y-1/4 rounded-full bg-emerald-500 opacity-30 blur-[90px]" />
				<div className="absolute right-0 bottom-0 size-80 translate-x-1/4 translate-y-1/4 rounded-full bg-indigo-500 opacity-30 blur-[90px]" />
				<div
					className="absolute inset-0 opacity-[0.055]"
					style={{
						backgroundImage:
							"radial-gradient(circle, #fff 1px, transparent 1px)",
						backgroundSize: "28px 28px",
					}}
				/>

				<div className="relative z-10 flex flex-col gap-10">
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: 0.1 }}
						className="flex items-center gap-2.5 text-white"
					>
						<GraduationCap className="size-7" />
						<span className="font-semibold text-lg tracking-tight">
							Scholarship Hunt
						</span>
					</motion.div>

					<motion.h2
						initial={{ opacity: 0, y: 16 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.2 }}
						className="font-bold text-3xl text-white leading-snug"
					>
						Find scholarships you <br />
						qualify for.
					</motion.h2>

					<ul className="flex flex-col gap-3">
						{socialProof.map((item, i) => (
							<motion.li
								key={item}
								initial={{ opacity: 0, x: -12 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: 0.3 + i * 0.07 }}
								className="flex items-center gap-2.5 text-sm text-white/70"
							>
								<CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
								{item}
							</motion.li>
						))}
					</ul>

					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: 0.55 }}
						className="flex gap-6"
					>
						{stats.map((s) => (
							<div key={s.label} className="flex flex-col gap-0.5">
								<span className="font-bold text-lg text-white">{s.value}</span>
								<span className="text-white/50 text-xs">{s.label}</span>
							</div>
						))}
					</motion.div>
				</div>
			</motion.div>

			{/* ── Right panel ────────────────────────────────────── */}
			<motion.div
				initial={{ opacity: 0, x: 40 }}
				animate={{ opacity: 1, x: 0 }}
				transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
				className="flex flex-1 flex-col items-center justify-center p-6"
			>
				<div className="mb-8 flex items-center gap-2 lg:hidden">
					<GraduationCap className="size-6" />
					<span className="font-semibold text-base">Scholarship Hunt</span>
				</div>

				<motion.div
					animate={controls}
					className="w-full max-w-sm"
					initial={{ opacity: 0, y: 24 }}
					whileInView={{ opacity: 1, y: 0 }}
					transition={{ delay: 0.15, duration: 0.45 }}
				>
					<Card>
						<CardHeader className="pb-2">
							<h1 className="font-bold text-xl">Welcome back</h1>
							<p className="text-muted-foreground text-sm">
								Sign in to your account
							</p>
						</CardHeader>
						<CardContent className="flex flex-col gap-4">
							<SocialLogin className="w-full" />

							<div className="flex items-center gap-3">
								<Separator className="flex-1" />
								<span className="text-muted-foreground text-xs">or</span>
								<Separator className="flex-1" />
							</div>

							<form
								onSubmit={(e) => {
									e.preventDefault();
									form.handleSubmit();
								}}
								className="flex flex-col gap-4"
							>
								<form.AppForm>
									<motion.div
										initial={{ opacity: 0, y: 10 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: 0.25 }}
									>
										<form.AppField name="identifier">
											{(field) => (
												<field.TextInput
													label="Email or username"
													autoComplete="username"
												/>
											)}
										</form.AppField>
									</motion.div>

									<motion.div
										initial={{ opacity: 0, y: 10 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{ delay: 0.31 }}
									>
										<form.AppField name="password">
											{(field) => (
												<field.PasswordInput
													label="Password"
													autoComplete="current-password"
												/>
											)}
										</form.AppField>
									</motion.div>

									<div className="flex justify-end">
										<Link
											to="/auth/forgot-password"
											className="text-muted-foreground text-xs hover:text-foreground"
										>
											Forgot password?
										</Link>
									</div>

									<form.Subscribe
										selector={(state) => [state.canSubmit, state.isSubmitting]}
									>
										{([canSubmit, isSubmitting]) => (
											<Button
												type="submit"
												disabled={!canSubmit || isSubmitting}
												className="w-full"
											>
												<AnimatePresence mode="wait">
													{isSubmitting ? (
														<motion.span
															key="loading"
															initial={{ opacity: 0 }}
															animate={{ opacity: 1 }}
															exit={{ opacity: 0 }}
															className="flex items-center gap-2"
														>
															<Spinner className="size-4" />
															Signing in…
														</motion.span>
													) : (
														<motion.span
															key="idle"
															initial={{ opacity: 0 }}
															animate={{ opacity: 1 }}
															exit={{ opacity: 0 }}
															className="flex items-center gap-2"
														>
															Sign in
															<ArrowRight className="size-4" />
														</motion.span>
													)}
												</AnimatePresence>
											</Button>
										)}
									</form.Subscribe>
								</form.AppForm>
							</form>

							<p className="text-center text-muted-foreground text-xs">
								Don't have an account?{" "}
								<Link
									to="/auth/signup"
									className="text-foreground underline underline-offset-4 hover:text-emerald-600"
								>
									Sign up
								</Link>
							</p>
						</CardContent>
					</Card>
				</motion.div>
			</motion.div>
		</div>
	);
}
