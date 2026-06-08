import { Link } from "@tanstack/react-router";
import { BookOpen, DollarSign, GraduationCap, Users } from "lucide-react";
import { motion } from "motion/react";
import type { ComponentType, ReactNode } from "react";
import { cn } from "#/lib/utils";
import type { Scholarship } from "#/queries/scholarship";

const DEGREE_LABELS: Record<string, string> = {
	diploma: "Diploma",
	bachelor: "Bachelor's",
	master: "Master's",
	phd: "PhD",
	other: "Other",
};

function deadlineInfo(deadline: string | null) {
	if (!deadline) return null;
	const days = Math.ceil(
		(new Date(deadline).getTime() - Date.now()) / 86_400_000,
	);
	return { days, passed: days < 0 };
}

function amountLabel(amount: string | null, currency: string | null) {
	if (!amount || Number(amount) === 0) return "Full-ride";
	return `${Number(amount).toLocaleString()} ${currency ?? ""}`.trim();
}

interface Props {
	scholarship: Scholarship;
}

export function ScholarshipCard({ scholarship }: Props) {
	const dl = deadlineInfo(scholarship.deadline);

	return (
		<motion.div
			whileHover={{ y: -4, boxShadow: "0 12px 40px rgba(0,0,0,0.25)" }}
			transition={{ duration: 0.2 }}
			className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/3"
		>
			<Link
				to="/scholarships/$id"
				params={{ id: scholarship.id }}
				className="block"
			>
				{scholarship.coverImageUrl ? (
					<div
						className="h-28 w-full bg-center bg-cover"
						style={{ backgroundImage: `url(${scholarship.coverImageUrl})` }}
					/>
				) : (
					<div className="h-28 w-full bg-linear-to-br from-emerald-900/40 via-emerald-800/20 to-transparent" />
				)}

				<div className="p-5">
					<h3 className="line-clamp-1 font-semibold text-sm text-white">
						{scholarship.title}
					</h3>
					{scholarship.description && (
						<p className="mt-1.5 line-clamp-2 text-white/50 text-xs">
							{scholarship.description}
						</p>
					)}

					<div className="mt-3 flex flex-wrap gap-1.5">
						{scholarship.fieldOfStudy && (
							<Chip icon={BookOpen}>{scholarship.fieldOfStudy}</Chip>
						)}
						{scholarship.degreeLevel && (
							<Chip icon={GraduationCap}>
								{DEGREE_LABELS[scholarship.degreeLevel] ??
									scholarship.degreeLevel}
							</Chip>
						)}
						<Chip icon={DollarSign} highlight>
							{amountLabel(scholarship.amount, scholarship.currency)}
						</Chip>
					</div>

					<div className="mt-4 flex items-center justify-between border-white/6 border-t pt-3 text-xs">
						{dl ? (
							<span
								className={cn(
									dl.passed
										? "text-red-400"
										: dl.days <= 7
											? "text-amber-400"
											: "text-white/40",
								)}
							>
								{dl.passed ? "Closed" : `${dl.days}d left`}
							</span>
						) : (
							<span className="text-white/30">No deadline</span>
						)}
						{scholarship.maxApplicants != null && (
							<span className="flex items-center gap-1 text-white/40">
								<Users className="size-3" />
								{scholarship.maxApplicants} max
							</span>
						)}
					</div>
				</div>
			</Link>
		</motion.div>
	);
}

function Chip({
	icon: Icon,
	children,
	highlight,
}: {
	icon: ComponentType<{ className?: string }>;
	children: ReactNode;
	highlight?: boolean;
}) {
	return (
		<span
			className={cn(
				"flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
				highlight
					? "bg-emerald-500/10 text-emerald-400"
					: "bg-white/5 text-white/50",
			)}
		>
			<Icon className="size-3 shrink-0" />
			{children}
		</span>
	);
}
