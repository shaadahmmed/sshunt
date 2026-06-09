import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";
import type { AgencyProfile, AgencyProfileUpdate } from "#/lib/types";

const base = env.VITE_APP_BASE_URL;

// ─── Keys ─────────────────────────────────────────────────────────────────────

export const agencyKeys = {
	all: ["agency"] as const,
	profile: () => [...agencyKeys.all, "profile"] as const,
	membership: () => [...agencyKeys.all, "membership"] as const,
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const agencyApi = {
	getProfile: (): Promise<AgencyProfile> =>
		axios
			.get(`${base}/api/agency/profile`, { withCredentials: true })
			.then((r) => r.data.data),

	updateProfile: (data: AgencyProfileUpdate): Promise<AgencyProfile> =>
		axios
			.patch(`${base}/api/agency/profile`, data, { withCredentials: true })
			.then((r) => r.data.data),
};

// ─── Query options ────────────────────────────────────────────────────────────

export const agencyQueries = {
	profile: () =>
		queryOptions({
			queryKey: agencyKeys.profile(),
			queryFn: () => agencyApi.getProfile(),
		}),

	// Returns null on any error (404 until backend adds /api/agency/profile)
	// Used in agency layout beforeLoad to guard non-agency users
	membership: () =>
		queryOptions({
			queryKey: agencyKeys.membership(),
			queryFn: () => agencyApi.getProfile().catch(() => null),
			staleTime: 30_000,
			retry: false,
		}),
};
