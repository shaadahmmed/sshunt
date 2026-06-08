import { queryOptions } from "@tanstack/react-query";
import { authClient } from "#/lib/auth-client";

export const authKeys = {
	session: ["session"] as const,
};

export const authApi = {
	getSession: () => authClient.getSession(),
};

export const authQueries = {
	session: () =>
		queryOptions({
			queryKey: authKeys.session,
			queryFn: () => authClient.getSession(),
			staleTime: 30_000,
		}),
};
