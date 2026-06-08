import { PlusCircle } from "lucide-react";
import { AddScholarshipForm } from "@/components/scholarship/add-scholarship-form";
import { env } from "@/env";
import type { ScholarshipCreatePayload } from "@/lib/types";

async function submitScholarship(
	payload: ScholarshipCreatePayload,
): Promise<void> {
	const body = {
		title: payload.title,
		description: payload.description,
		amount: payload.amount > 0 ? String(payload.amount) : null,
		currency: payload.currency,
		deadline: payload.deadline || null,
		country: payload.country || null,
		fieldOfStudy: payload.fieldOfStudy || null,
		degreeLevel: payload.degreeLevel || null,
		maxApplicants: payload.max_applicant || null,
	};

	const res = await fetch(`${env.VITE_APP_BASE_URL}/api/scholarship`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		credentials: "include",
		body: JSON.stringify(body),
	});

	if (!res.ok) {
		const err = await res.json().catch(() => ({}));
		throw new Error(
			(err as { message?: string }).message ?? "Failed to create scholarship",
		);
	}

	const created = (await res.json()) as { id: string };

	if (payload.status === "active") {
		const publishRes = await fetch(
			`${env.VITE_APP_BASE_URL}/api/scholarship/${created.id}/publish`,
			{ method: "PATCH", credentials: "include" },
		);
		if (!publishRes.ok) {
			throw new Error(
				"Scholarship created but failed to publish. You can publish it from the dashboard.",
			);
		}
	}
}

export default function ScholarshipPostPage() {
	return (
		<div className="min-h-screen bg-[#050d0e] px-4 py-12 text-white md:px-8">
			<div className="mx-auto max-w-4xl space-y-8">
				<div className="flex items-center gap-3">
					<PlusCircle className="text-[#34d399]" size={28} />
					<h1 className="font-['Sora'] font-bold text-3xl tracking-tight">
						Post New Scholarship
					</h1>
				</div>
				<p className="font-['Inter'] text-white/50">
					Fill out the form below to create a new scholarship. Save as draft or
					publish immediately.
				</p>
				<AddScholarshipForm onSubmit={submitScholarship} />
			</div>
		</div>
	);
}
