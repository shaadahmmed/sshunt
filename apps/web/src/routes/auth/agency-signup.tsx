import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Card, CardContent, CardHeader } from "#/components/ui/card";
import { Spinner } from "#/components/ui/spinner";
import { env } from "#/env";
import { useAppForm } from "#/hooks/form/form-hook";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/auth/agency-signup")({
	component: AgencySignupPage,
});

const signupSchema = z
	.object({
		name: z.string().min(2, "Name must be at least 2 characters"),
		email: z.string().email("Enter a valid email"),
		password: z.string().min(8, "Password must be at least 8 characters"),
		confirmPassword: z.string().min(8),
	})
	.refine((v) => v.password === v.confirmPassword, {
		message: "Passwords do not match",
		path: ["confirmPassword"],
	});

const perks = [
	"Post unlimited scholarships to verified students",
	"Manage applications with a powerful dashboard",
	"Reach students across 40+ countries",
];

const stats = [
	{ value: "500+", label: "Agencies" },
	{ value: "1,200+", label: "Scholarships" },
	{ value: "40+", label: "Countries" },
];

function AgencySignupPage() {
	const navigate = useNavigate();
	const controls = useAnimationControls();

	const form = useAppForm({
		defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
		validators: { onChange: signupSchema },
		onSubmit: async ({ value }) => {
			const { error } = await authClient.signUp.email({
				name: value.name,
				email: value.email,
				password: value.password,
				callbackURL: `${env.VITE_APP_CLIENT_URL}/agency-onboarding`,
			});

			if (error) {
				toast.error(error.message ?? "Something went wrong");
				controls.start({
					x: [0, -8, 8, -6, 6, -3, 3, 0],
					transition: { duration: 0.45 },
				});
				return;
			}

			navigate({
				to: "/auth/verify-email",
				search: { email: value.email },
			} as never);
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
						Connect students to <br />
						your scholarships.
					</motion.h2>

					<ul className="flex flex-col gap-3">
						{perks.map((perk, i) => (
							<motion.li
								key={perk}
								initial={{ opacity: 0, x: -12 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: 0.3 + i * 0.07 }}
								className="flex items-center gap-2.5 text-sm text-white/70"
							>
								<ShieldCheck className="size-4 shrink-0 text-emerald-400" />
								{perk}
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
							<h1 className="font-bold text-xl">Create agency account</h1>
							<p className="text-muted-foreground text-sm">
								Start posting scholarships to students
							</p>
						</CardHeader>
						<CardContent className="flex flex-col gap-4">
							<form
								onSubmit={(e) => {
									e.preventDefault();
									form.handleSubmit();
								}}
								className="flex flex-col gap-4"
							>
								<form.AppForm>
									{(
										["name", "email", "password", "confirmPassword"] as const
									).map((name, i) => (
										<motion.div
											key={name}
											initial={{ opacity: 0, y: 10 }}
											animate={{ opacity: 1, y: 0 }}
											transition={{ delay: 0.25 + i * 0.06 }}
										>
											<form.AppField name={name}>
												{(field) =>
													name === "password" || name === "confirmPassword" ? (
														<field.PasswordInput
															label={
																name === "confirmPassword"
																	? "Confirm password"
																	: "Password"
															}
															autoComplete="new-password"
														/>
													) : (
														<field.TextInput
															label={
																name === "name"
																	? "Agency / full name"
																	: "Work email"
															}
															autoComplete={name === "name" ? "name" : "email"}
														/>
													)
												}
											</form.AppField>
										</motion.div>
									))}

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
															Creating account…
														</motion.span>
													) : (
														<motion.span
															key="idle"
															initial={{ opacity: 0 }}
															animate={{ opacity: 1 }}
															exit={{ opacity: 0 }}
															className="flex items-center gap-2"
														>
															Create account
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
								Already have an account?{" "}
								<Link
									to="/auth/login"
									className="text-foreground underline underline-offset-4 hover:text-emerald-600"
								>
									Sign in
								</Link>
							</p>
							<p className="text-center text-muted-foreground text-xs">
								Looking for scholarships?{" "}
								<Link
									to="/auth/signup"
									className="text-foreground underline underline-offset-4 hover:text-emerald-600"
								>
									Student sign up
								</Link>
							</p>
						</CardContent>
					</Card>
				</motion.div>
			</motion.div>
		</div>
	);
}
