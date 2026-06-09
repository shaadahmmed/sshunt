import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { AdminSidebar } from '#/components/layout/admin-sidebar';
import { authQueries } from '#/queries/auth';

export const Route = createFileRoute('/admin')({
	ssr: false,
	beforeLoad: async ({ context }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		const user = result?.data?.user;
		if (!user) throw redirect({ to: '/auth/login' });
		if (user.role !== 'admin') throw redirect({ to: '/home' as string });
	},
	loader: async ({ context }) => {
		const result = await context.queryClient.ensureQueryData(
			authQueries.session(),
		);
		return result?.data?.user;
	},
	component: AdminLayout,
});

function AdminLayout() {
	const user = Route.useLoaderData();
	if (!user) return null;

	return (
		<div className="relative h-screen overflow-hidden bg-[#050d0e]">
			{/* Noise overlay */}
			<div
				aria-hidden
				className="pointer-events-none fixed inset-0 bg-[url('/noise.svg')] opacity-[0.15] mix-blend-overlay"
			/>
			{/* Ambient orb — indigo */}
			<div
				aria-hidden
				className="pointer-events-none fixed top-0 left-0 h-96 w-96 -translate-x-1/4 -translate-y-1/4 rounded-full opacity-20 blur-[100px]"
				style={{ background: 'radial-gradient(circle, #6366f1, transparent)' }}
			/>
			<AdminSidebar name={user.name} email={user.email} />
			<main className="relative z-10 ml-64 h-screen flex-1 overflow-y-auto p-8">
				<Outlet />
			</main>
		</div>
	);
}
