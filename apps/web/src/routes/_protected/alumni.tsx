import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { authQueries } from "#/queries/auth";

export const Route = createFileRoute("/_protected/alumni")({
	beforeLoad: async ({ context }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		if (result?.data?.user.onboarding) {
			throw redirect({ to: "/onboarding" as string });
		}
	},
	component: () => <Outlet />,
});
