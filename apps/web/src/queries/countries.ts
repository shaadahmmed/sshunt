import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { env } from "#/env";

type CountriesResponse = {
	objects: Country[];
};

export type Country = {
	names: { common: string };
	flag: { url_png: string };
	_meta: {
		lastUpdateTimestamp: string;
	};
};

export const countriesKeys = {
	all: ["countries"] as const,
};

export const countriesApi = {
	getAll: (): Promise<Country[]> =>
		axios
			.get<CountriesResponse>(`${env.VITE_APP_BASE_URL}/api/countries`, {
				withCredentials: true,
			})
			.then((r) => r.data.objects),
};

export const countriesQueries = {
	all: () =>
		queryOptions({
			queryKey: countriesKeys.all,
			queryFn: () => countriesApi.getAll(),
			staleTime: 24 * 60 * 60 * 1000, // 24 h — countries rarely change
		}),
};
