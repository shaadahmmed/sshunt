import { queryOptions } from "@tanstack/react-query";
import axios from "axios";

export type Country = {
	name: { common: string };
	flags: { svg: string; png: string; alt: string };
};

export const countriesKeys = {
	all: ["countries"] as const,
};

export const countriesApi = {
	getAll: (): Promise<Country[]> =>
		axios
			.get<Country[]>(
				"https://restcountries.com/v3.1/all?fields=name,flags",
			)
			.then((r) =>
				r.data.sort((a, b) =>
					a.name.common.localeCompare(b.name.common),
				),
			),
};

export const countriesQueries = {
	all: () =>
		queryOptions({
			queryKey: countriesKeys.all,
			queryFn: () => countriesApi.getAll(),
			staleTime: 24 * 60 * 60 * 1000, // 24 h — countries rarely change
		}),
};
