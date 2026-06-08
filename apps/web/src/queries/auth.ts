import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";
import { authClient } from "#/lib/auth-client";

const base = env.VITE_APP_BASE_URL;

export const authKeys = {
	session: ["session"] as const,
};

export const authApi = {
	getSession: () => authClient.getSession(),
	checkUsernameAvailable: (username: string): Promise<{ available: boolean }> =>
		axios
			.post(
				`${base}/api/auth/is-username-available`,
				{ username },
				{ withCredentials: true },
			)
			.then((r) => r.data),
};

export const authQueries = {
	session: () =>
		queryOptions({
			queryKey: authKeys.session,
			queryFn: () => authClient.getSession(),
			staleTime: 30_000,
		}),
};
