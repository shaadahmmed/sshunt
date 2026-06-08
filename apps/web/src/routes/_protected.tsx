import {
	createFileRoute,
	Outlet,
	redirect,
	useRouterState,
} from "@tanstack/react-router";
import { StudentSidebar } from "#/components/layout/student-sidebar";
import { cn } from "#/lib/utils";
import { authQueries } from "#/queries/auth";

// Routes that bypass the shell (full-screen flows)
const SHELL_EXCLUDED = ["/onboarding", "/agency-onboarding"];

const ONBOARDING_PATHS = ["/onboarding", "/agency-onboarding"];

export const Route = createFileRoute("/_protected")({
	ssr: false,
	beforeLoad: async ({ context, location }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		const session = result?.data;
		if (!session) throw redirect({ to: "/auth/login" });
		if (!session.user.emailVerified)
			throw redirect({ to: "/auth/verify-email" });
		const onOnboardingRoute = ONBOARDING_PATHS.some((p) =>
			location.pathname.startsWith(p),
		);
		if (!session.user.onboardingCompleted && !onOnboardingRoute)
			throw redirect({ to: "/onboarding" });
	},
	component: ProtectedLayout,
});

function ProtectedLayout() {
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	if (SHELL_EXCLUDED.some((r) => pathname.startsWith(r))) {
		return <Outlet />;
	}

	const isChat = pathname.startsWith("/chat");

	return (
		<div className="relative h-screen overflow-hidden bg-[#050d0e]">
			{/* Noise overlay */}
			<div
				className="pointer-events-none fixed inset-0 opacity-[0.15] mix-blend-overlay"
				style={{
					backgroundImage: "url(/noise.svg)",
					backgroundSize: "200px 200px",
				}}
			/>
			{/* Ambient orb */}
			<div className="pointer-events-none fixed bottom-0 left-0 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.12)_0%,transparent_70%)] blur-[100px]" />

			<StudentSidebar />

			<main
				className={cn(
					"relative z-10 ml-64 h-screen flex-1",
					isChat ? "overflow-hidden" : "overflow-y-auto p-8",
				)}
			>
				<Outlet />
			</main>
		</div>
	);
}
