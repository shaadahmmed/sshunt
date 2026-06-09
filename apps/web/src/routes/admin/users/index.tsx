import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Input } from '#/components/ui/input';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '#/components/ui/table';
import { useDebounce } from '#/hooks/use-debounce';
import { cn } from '#/lib/utils';
import { adminQueries, type UserListParams } from '#/queries/admin';

export const Route = createFileRoute('/admin/users/')({
	validateSearch: (search): UserListParams => ({
		page: Number(search.page) || 1,
		limit: 20,
		search: String(search.search ?? ''),
	}),
	loaderDeps: ({ search }) => search,
	loader: ({ context, deps }) =>
		context.queryClient.ensureQueryData(adminQueries.users(deps)),
	component: UsersPage,
});

function UsersPage() {
	const navigate = useNavigate({ from: '/admin/users/' });
	const params = Route.useSearch();
	const { data } = useSuspenseQuery(adminQueries.users(params));

	const { data: users, meta } = data;
	const totalPages = Math.ceil(meta.total / meta.limit);

	const [searchInput, setSearchInput] = useState(params.search ?? '');
	const debouncedSearch = useDebounce(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch !== (params.search ?? '')) {
			navigate({ search: { page: 1, limit: 20, search: debouncedSearch } });
		}
	}, [debouncedSearch, navigate, params.search]);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="font-bold text-2xl text-white">Users</h1>
				<p className="mt-1 text-sm text-white/50">
					{meta.total.toLocaleString()} total
				</p>
			</div>

			{/* Search */}
			<div className="relative w-72">
				<Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/30" />
				<Input
					value={searchInput}
					onChange={(e) => setSearchInput(e.target.value)}
					placeholder="Search by name or email…"
					className="pl-9 border-white/10 bg-white/[0.03] text-white placeholder:text-white/30 focus:border-white/20"
				/>
			</div>

			<div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
				<Table>
					<TableHeader>
						<TableRow className="border-white/[0.06] hover:bg-transparent">
							<TableHead className="text-white/50">Name</TableHead>
							<TableHead className="text-white/50">Email</TableHead>
							<TableHead className="text-white/50">Role</TableHead>
							<TableHead className="text-white/50">Status</TableHead>
							<TableHead className="text-white/50">Joined</TableHead>
							<TableHead className="text-white/50" />
						</TableRow>
					</TableHeader>
					<TableBody>
						{users.length === 0 && (
							<TableRow>
								<TableCell
									colSpan={6}
									className="py-12 text-center text-white/30"
								>
									No users found
								</TableCell>
							</TableRow>
						)}
						{users.map((user) => (
							<TableRow
								key={user.id}
								className="border-white/[0.04] hover:bg-white/[0.02]"
							>
								<TableCell>
									<p className="font-medium text-sm text-white">{user.name}</p>
									{user.username && (
										<p className="text-white/40 text-xs">@{user.username}</p>
									)}
								</TableCell>
								<TableCell className="text-sm text-white/70">
									{user.email}
								</TableCell>
								<TableCell>
									<span
										className={cn(
											'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
											user.role === 'admin'
												? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
												: 'bg-white/5 text-white/50 border-white/10',
										)}
									>
										{user.role}
									</span>
								</TableCell>
								<TableCell>
									{user.banned ? (
										<span className="inline-flex rounded-full border border-rose-500/20 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-400">
											Banned
										</span>
									) : (
										<span className="text-white/30 text-xs">Active</span>
									)}
								</TableCell>
								<TableCell className="text-white/40 text-sm">
									{new Date(user.createdAt).toLocaleDateString()}
								</TableCell>
								<TableCell>
									<Link
										to="/admin/users/$id"
										params={{ id: user.id }}
										className="text-indigo-400 text-sm hover:text-indigo-300"
									>
										View →
									</Link>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>

			{totalPages > 1 && (
				<div className="flex items-center justify-between text-sm text-white/40">
					<span>
						Page {meta.page} of {totalPages}
					</span>
					<div className="flex gap-2">
						<button
							type="button"
							disabled={meta.page <= 1}
							onClick={() =>
								navigate({ search: { ...params, page: meta.page - 1 } })
							}
							className="rounded-lg border border-white/10 px-3 py-1.5 transition-colors hover:border-white/20 hover:text-white/70 disabled:opacity-40 disabled:cursor-not-allowed"
						>
							Previous
						</button>
						<button
							type="button"
							disabled={meta.page >= totalPages}
							onClick={() =>
								navigate({ search: { ...params, page: meta.page + 1 } })
							}
							className="rounded-lg border border-white/10 px-3 py-1.5 transition-colors hover:border-white/20 hover:text-white/70 disabled:opacity-40 disabled:cursor-not-allowed"
						>
							Next
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
