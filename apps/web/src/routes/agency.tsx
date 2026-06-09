import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { AgencySidebar } from "#/components/layout/agency-sidebar";
import { agencyQueries } from "#/queries/agency";
import { authQueries } from "#/queries/auth";

export const Route = createFileRoute("/agency")({
	ssr: false,
	beforeLoad: async ({ context }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		const session = result?.data;
		if (!session) throw redirect({ to: "/auth/login" });
		// membership() catches errors and returns null — non-agency users get null → redirect
		const profile = await context.queryClient.ensureQueryData(
			agencyQueries.membership(),
		);
		if (!profile) throw redirect({ to: "/home" as string });
		// pending/rejected agencies are allowed through — dashboard handles the status screen
	},
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(agencyQueries.profile()),
	component: AgencyLayout,
});

function AgencyLayout() {
	const profile = Route.useLoaderData();

	return (
		<div className="relative h-screen overflow-hidden bg-[#050d0e]">
			{/* Noise overlay — locally bundled, no external URL */}
			<div
				aria-hidden
				className="pointer-events-none fixed inset-0 bg-[url('/noise.svg')] opacity-[0.15] mix-blend-overlay"
			/>
			{/* Ambient orb */}
			<div
				aria-hidden
				className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 translate-x-1/4 translate-y-1/4 rounded-full opacity-20 blur-[100px]"
				style={{
					background: "radial-gradient(circle, #10b981, transparent)",
				}}
			/>
			<AgencySidebar profile={profile} />
			<main className="relative z-10 ml-64 h-screen flex-1 overflow-y-auto p-8">
				<Outlet />
			</main>
		</div>
	);
}
