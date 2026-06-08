import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { authQueries } from "#/queries/auth";

export const Route = createFileRoute("/auth")({
	ssr: false,
	beforeLoad: async ({ context }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		const sessionData = result?.data;
		if (!sessionData) return;
		const orgId = (
			sessionData.session as { activeOrganizationId?: string | null }
		).activeOrganizationId;
		if (orgId) throw redirect({ to: "/agency/dashboard" as string });
		if (sessionData.user.onboarding)
			throw redirect({ to: "/onboarding" as string });
		throw redirect({ to: "/home" as string });
	},
	component: AuthLayout,
});

function AuthLayout() {
	return <Outlet />;
}
