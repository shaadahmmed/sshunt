import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, GraduationCap, ShieldAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Card, CardContent } from "#/components/ui/card";
import { useAppForm } from "#/hooks/form/form-hook";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/auth/reset-password")({
	validateSearch: z.object({ token: z.string().min(1) }),
	errorComponent: InvalidTokenCard,
	component: ResetPasswordPage,
});

const resetSchema = z
	.object({
		newPassword: z.string().min(8, "Password must be at least 8 characters"),
		confirmPassword: z.string().min(8),
	})
	.refine((v) => v.newPassword === v.confirmPassword, {
		message: "Passwords do not match",
		path: ["confirmPassword"],
	});

function InvalidTokenCard() {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center p-6">
			<div className="mb-10 flex items-center gap-2">
				<GraduationCap className="size-6" />
				<span className="font-semibold text-base">Scholarship Hunt</span>
			</div>
			<div className="w-full max-w-sm">
				<Card>
					<CardContent className="flex flex-col items-center gap-5 pt-8 pb-6 text-center">
						<div className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
							<ShieldAlert className="size-6 text-destructive" />
						</div>
						<div className="space-y-1">
							<h1 className="font-bold text-xl">Invalid link</h1>
							<p className="text-muted-foreground text-sm">
								This reset link is missing or malformed.
							</p>
						</div>
						<Button asChild className="w-full">
							<Link to="/auth/forgot-password">Request a new link</Link>
						</Button>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}

function ResetPasswordPage() {
	const { token } = Route.useSearch();
	const navigate = useNavigate();
	const [done, setDone] = useState(false);

	useEffect(() => {
		if (done) {
			const timer = setTimeout(() => navigate({ to: "/auth/login" }), 2000);
			return () => clearTimeout(timer);
		}
	}, [done, navigate]);

	const form = useAppForm({
		defaultValues: { newPassword: "", confirmPassword: "" },
		validators: { onChange: resetSchema },
		onSubmit: async ({ value }) => {
			const { error } = await authClient.resetPassword({
				newPassword: value.newPassword,
				token,
			});
			if (error) {
				if (
					error.message?.toLowerCase().includes("expired") ||
					error.message?.toLowerCase().includes("invalid")
				) {
					toast.error("This link has expired. Please request a new one.");
				} else {
					toast.error(error.message ?? "Something went wrong");
				}
				return;
			}
			setDone(true);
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
							{done ? (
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
										<h1 className="font-bold text-xl">Password updated</h1>
										<p className="text-muted-foreground text-sm">
											All sessions have been signed out. Redirecting to sign in…
										</p>
									</div>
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
									<div className="space-y-1">
										<h1 className="font-bold text-xl">Set new password</h1>
										<p className="text-muted-foreground text-sm">
											Must be at least 8 characters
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
											<div className="flex flex-col gap-4 text-left">
												<form.AppField name="newPassword">
													{(field) => (
														<field.PasswordInput
															label="New password"
															autoComplete="new-password"
														/>
													)}
												</form.AppField>

												<form.AppField name="confirmPassword">
													{(field) => (
														<field.PasswordInput
															label="Confirm password"
															autoComplete="new-password"
														/>
													)}
												</form.AppField>

												<form.SubscribeButton className="w-full">
													Set password
												</form.SubscribeButton>
											</div>
										</form.AppForm>
									</form>

									<Link
										to="/auth/forgot-password"
										className="text-muted-foreground text-xs hover:text-foreground"
									>
										Request a new link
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
