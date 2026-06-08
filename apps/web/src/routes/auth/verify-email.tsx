import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap, Mail } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "#/components/ui/button";
import { Card, CardContent } from "#/components/ui/card";
import { env } from "#/env";
import { useAppForm } from "#/hooks/form/form-hook";
import { authClient } from "#/lib/auth-client";

export const Route = createFileRoute("/auth/verify-email")({
	validateSearch: z.object({ email: z.string().optional() }),
	component: VerifyEmailPage,
});

const COOLDOWN_KEY = "verify-email-resend-ts";
const COOLDOWN_MS = 30_000;

function VerifyEmailPage() {
	const { email: paramEmail } = Route.useSearch();
	const [cooldownLeft, setCooldownLeft] = useState(0);
	const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

	const startCooldown = useCallback((duration: number) => {
		setCooldownLeft(Math.ceil(duration / 1000));
		intervalRef.current = setInterval(() => {
			setCooldownLeft((prev) => {
				if (prev <= 1) {
					const ref = intervalRef.current;
					if (ref) clearInterval(ref);
					return 0;
				}
				return prev - 1;
			});
		}, 1000);
	}, []);

	useEffect(() => {
		const saved = sessionStorage.getItem(COOLDOWN_KEY);
		if (saved) {
			const remaining = COOLDOWN_MS - (Date.now() - Number(saved));
			if (remaining > 0) startCooldown(remaining);
		}
		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
		};
	}, [startCooldown]);

	const resendForm = useAppForm({
		defaultValues: { email: paramEmail ?? "" },
		validators: {
			onChange: z.object({ email: z.string().email("Enter a valid email") }),
		},
		onSubmit: async ({ value }) => {
			const callbackURL = `${env.VITE_APP_CLIENT_URL}/onboarding`;
			const { error } = await authClient.sendVerificationEmail({
				email: value.email,
				callbackURL,
			});
			if (error) {
				toast.error(error.message ?? "Something went wrong");
				return;
			}
			sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
			startCooldown(COOLDOWN_MS);
			toast.success("Verification email sent");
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
						<motion.div
							initial={{ scale: 0, rotate: -15 }}
							animate={{ scale: 1, rotate: 0 }}
							transition={{
								type: "spring",
								stiffness: 300,
								damping: 18,
								delay: 0.15,
							}}
							className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10"
						>
							<Mail className="size-7 text-emerald-400" />
						</motion.div>

						<div className="space-y-1">
							<h1 className="font-bold text-xl">Check your inbox</h1>
							{paramEmail ? (
								<p className="text-muted-foreground text-sm">
									We sent a verification link to{" "}
									<span className="font-medium text-foreground">
										{paramEmail}
									</span>
								</p>
							) : (
								<p className="text-muted-foreground text-sm">
									Enter your email to resend the verification link
								</p>
							)}
						</div>

						{!paramEmail && (
							<form
								className="w-full"
								onSubmit={(e) => {
									e.preventDefault();
									resendForm.handleSubmit();
								}}
							>
								<resendForm.AppForm>
									<resendForm.AppField name="email">
										{(field) => (
											<field.TextInput label="Email" autoComplete="email" />
										)}
									</resendForm.AppField>
								</resendForm.AppForm>
							</form>
						)}

						<resendForm.AppForm>
							<resendForm.Subscribe
								selector={(s) => [s.canSubmit, s.isSubmitting]}
							>
								{([canSubmit, isSubmitting]) => (
									<Button
										type="button"
										variant="outline"
										className="w-full"
										disabled={cooldownLeft > 0 || !canSubmit || isSubmitting}
										onClick={() => resendForm.handleSubmit()}
									>
										{cooldownLeft > 0
											? `Resend in ${cooldownLeft}s`
											: "Resend verification email"}
									</Button>
								)}
							</resendForm.Subscribe>
						</resendForm.AppForm>

						<Link
							to="/auth/login"
							className="text-muted-foreground text-xs hover:text-foreground"
						>
							Back to sign in
						</Link>
					</CardContent>
				</Card>
			</motion.div>
		</div>
	);
}
