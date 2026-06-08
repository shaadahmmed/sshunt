import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, GraduationCap, Loader2, MessageSquare } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { cn } from "#/lib/utils";
import { alumniQueries } from "#/queries/alumni";
import { chatApi } from "#/queries/chat";

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/_protected/alumni/$alumniId")({
	loader: ({ context, params }) =>
		context.queryClient.ensureQueryData(alumniQueries.detail(params.alumniId)),
	component: AlumniProfilePage,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDegreeLevel(level: string): string {
	switch (level) {
		case "diploma":
			return "Diploma";
		case "bachelor":
			return "Bachelor's";
		case "master":
			return "Master's";
		case "phd":
			return "PhD";
		case "other":
			return "Other";
		default:
			return level;
	}
}

function getInitials(name: string): string {
	return name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AlumniProfilePage() {
	const { alumniId } = Route.useParams();
	const router = useRouter();
	const { data: alumni } = useSuspenseQuery(alumniQueries.detail(alumniId));

	const startChatMutation = useMutation({
		mutationFn: () => chatApi.getOrCreate(alumniId),
		onSuccess: (conversation) => {
			router.navigate({
				to: "/chat/$conversationId",
				params: { conversationId: conversation.id },
			});
		},
		onError: (err) => {
			toast.error(err instanceof Error ? err.message : "Could not start chat");
		},
	});

	const meta: string[] = [];
	if (alumni.fieldOfStudy) meta.push(alumni.fieldOfStudy);
	if (alumni.degreeLevel) meta.push(formatDegreeLevel(alumni.degreeLevel));

	return (
		<motion.div
			initial={{ opacity: 0, y: 18 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.32, ease: [0.25, 0.46, 0.45, 0.94] }}
			className="mx-auto max-w-xl space-y-8"
		>
			{/* Back link */}
			<Link
				to="/alumni/"
				className="inline-flex items-center gap-1.5 text-sm text-white/40 transition-colors hover:text-white/70"
			>
				<ArrowLeft className="size-4" />
				Back to Alumni
			</Link>

			{/* Profile card */}
			<div className="rounded-2xl border border-white/8 bg-white/3 p-6 sm:p-8">
				{/* Header row: avatar + name block + presence */}
				<div className="flex items-start gap-4">
					{/* Avatar */}
					<div className="relative shrink-0">
						{alumni.avatarUrl ? (
							<img
								src={alumni.avatarUrl}
								alt={alumni.name}
								className="size-20 rounded-full object-cover"
							/>
						) : (
							<div className="flex size-20 items-center justify-center rounded-full bg-linear-to-br from-emerald-500 to-emerald-700 font-bold text-white text-xl">
								{getInitials(alumni.name)}
							</div>
						)}
						<span
							className={cn(
								"absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2 border-[#060e0f]",
								alumni.isOnline ? "bg-emerald-400" : "bg-white/20",
							)}
						/>
					</div>

					{/* Name + meta */}
					<div className="min-w-0 flex-1 pt-1">
						<div className="flex items-center justify-between gap-2">
							<h1 className="truncate font-bold text-white text-xl">
								{alumni.name}
							</h1>
							<span
								className={cn(
									"shrink-0 text-xs",
									alumni.isOnline ? "text-emerald-400" : "text-white/30",
								)}
							>
								{alumni.isOnline ? "● Online" : "○ Offline"}
							</span>
						</div>

						{meta.length > 0 && (
							<p className="mt-0.5 text-sm text-white/50">{meta.join(" · ")}</p>
						)}

						{alumni.nationality && (
							<p className="mt-0.5 text-sm text-white/30">
								{alumni.nationality}
							</p>
						)}
					</div>
				</div>

				{/* Bio */}
				{alumni.bio && (
					<p className="mt-6 text-sm text-white/60 leading-relaxed">
						{alumni.bio}
					</p>
				)}

				{/* Accepted scholarship */}
				{alumni.acceptedScholarship && (
					<div className="mt-5 flex items-center gap-2 rounded-lg bg-emerald-500/8 px-3 py-2.5">
						<GraduationCap className="size-4 shrink-0 text-emerald-400" />
						<div className="min-w-0">
							<p className="text-emerald-300/60 text-xs">
								Accepted scholarship
							</p>
							<p className="truncate font-medium text-emerald-300 text-sm">
								{alumni.acceptedScholarship}
							</p>
						</div>
					</div>
				)}

				{/* Start Chat */}
				<div className="mt-8 flex justify-end">
					<Button
						onClick={() => startChatMutation.mutate()}
						disabled={startChatMutation.isPending}
						className="gap-2 bg-emerald-500 text-white hover:bg-emerald-400 disabled:opacity-60"
					>
						{startChatMutation.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<MessageSquare className="size-4" />
						)}
						{startChatMutation.isPending ? "Starting…" : "Start Chat"}
					</Button>
				</div>
			</div>
		</motion.div>
	);
}
