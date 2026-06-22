import axios from "axios";
import { Router } from "express";
import { env } from "@/env";

const countriesRouter: Router = Router();

const COUNTRIES_URL =
	"https://restcountries.com/countries/v5?response_fields=names.common,flag.url_png&limit=300";

countriesRouter.get("/", async (_req, res) => {
	const response = await axios.get(COUNTRIES_URL, {
		headers: {
			Authorization: `Bearer ${env.COUNTRY_API_KEY}`,
		},
	});

	res.json(response.data.data);
});

export default countriesRouter;
