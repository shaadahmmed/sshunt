import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/_protected/scholarships")({
	component: () => <Outlet />,
});
