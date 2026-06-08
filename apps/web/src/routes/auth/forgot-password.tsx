import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, GraduationCap, KeyRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Card, CardContent } from "#/components/ui/card";
import { env } from "#/env";
import { useAppForm } from "#/hooks/form/form-hook";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/auth/forgot-password")({
	component: ForgotPasswordPage,
});

const forgotSchema = z.object({
	email: z.string().email("Enter a valid email"),
});

function ForgotPasswordPage() {
	const [sent, setSent] = useState(false);

	const form = useAppForm({
		defaultValues: { email: "" },
		validators: { onChange: forgotSchema },
		onSubmit: async ({ value }) => {
			const { error } = await authClient.requestPasswordReset({
				email: value.email,
				redirectTo: `${env.VITE_APP_CLIENT_URL}/auth/reset-password`,
			});
			if (error) {
				toast.error(error.message ?? "Something went wrong");
				return;
			}
			setSent(true);
		},
	});

	return (
		<div className="flex min-h-screen flex-col items-center justify-center p-6">
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.05 }}
				className="mb-10 flex items-center gap-2"
			>
				<GraduationCap className="size-6" />
				<span className="font-semibold text-base">Scholarship Hunt</span>
			</motion.div>

			<motion.div
				initial={{ opacity: 0, y: 28, scale: 0.97 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
				className="w-full max-w-sm"
			>
				<Card>
					<CardContent className="flex flex-col items-center gap-5 pt-8 pb-6 text-center">
						<AnimatePresence mode="wait">
							{sent ? (
								<motion.div
									key="success"
									initial={{ opacity: 0, scale: 0.95, y: 12 }}
									animate={{ opacity: 1, scale: 1, y: 0 }}
									exit={{ opacity: 0, scale: 0.95, y: -12 }}
									transition={{ duration: 0.3 }}
									className="flex flex-col items-center gap-5"
								>
									<motion.div
										initial={{ scale: 0, rotate: -15 }}
										animate={{ scale: 1, rotate: 0 }}
										transition={{
											type: "spring",
											stiffness: 300,
											damping: 18,
											delay: 0.1,
										}}
										className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10"
									>
										<CheckCircle2 className="size-7 text-emerald-400" />
									</motion.div>

									<div className="space-y-1">
										<h1 className="font-bold text-xl">Check your inbox</h1>
										<p className="text-muted-foreground text-sm">
											If that email is registered, a reset link has been sent.
											It expires in 15 minutes.
										</p>
									</div>

									<Link
										to="/auth/login"
										className="text-muted-foreground text-xs hover:text-foreground"
									>
										Back to sign in
									</Link>
								</motion.div>
							) : (
								<motion.div
									key="form"
									initial={{ opacity: 0, scale: 0.95, y: 12 }}
									animate={{ opacity: 1, scale: 1, y: 0 }}
									exit={{ opacity: 0, scale: 0.95, y: -12 }}
									transition={{ duration: 0.3 }}
									className="flex w-full flex-col items-center gap-5"
								>
									<div className="flex size-14 items-center justify-center rounded-full bg-muted">
										<KeyRound className="size-6 text-muted-foreground" />
									</div>

									<div className="space-y-1">
										<h1 className="font-bold text-xl">Forgot password?</h1>
										<p className="text-muted-foreground text-sm">
											Enter your email and we'll send a reset link
										</p>
									</div>

									<form
										className="w-full"
										onSubmit={(e) => {
											e.preventDefault();
											form.handleSubmit();
										}}
									>
										<form.AppForm>
											<div className="flex flex-col gap-4">
												<form.AppField name="email">
													{(field) => (
														<field.TextInput
															label="Email"
															autoComplete="email"
														/>
													)}
												</form.AppField>

												<form.SubscribeButton className="w-full">
													Send reset link
												</form.SubscribeButton>
											</div>
										</form.AppForm>
									</form>

									<Link
										to="/auth/login"
										className="text-muted-foreground text-xs hover:text-foreground"
									>
										Back to sign in
									</Link>
								</motion.div>
							)}
						</AnimatePresence>
					</CardContent>
				</Card>
			</motion.div>
		</div>
	);
}
