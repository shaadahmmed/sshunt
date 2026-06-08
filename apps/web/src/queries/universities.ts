import { queryOptions } from "@tanstack/react-query";
import axios from "axios";

export type University = {
	name: string;
	country: string;
	alpha_two_code: string;
	"state-province": string | null;
	domains: string[];
	web_pages: string[];
};

export const universitiesKeys = {
	search: (q: string) => ["universities", "search", q] as const,
};

export const universitiesApi = {
	search: (q: string): Promise<University[]> =>
		axios
			.get<University[]>("http://universities.hipolabs.com/search", {
				params: { name: q },
			})
			.then((r) => r.data),
};

export const universitiesQueries = {
	search: (q: string) =>
		queryOptions({
			queryKey: universitiesKeys.search(q),
			queryFn: () => universitiesApi.search(q),
			enabled: q.trim().length >= 2,
			staleTime: 5 * 60 * 1000, // 5 min — university names don't change often
		}),
};
