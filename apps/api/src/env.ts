import 'dotenv/config';
import { createEnv } from '@t3-oss/env-core';
import z from 'zod';

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		BETTER_AUTH_SECRET: z.string().nonempty(),
		BETTER_AUTH_URL: z.url(),
		ORIGIN: z
			.string()
			.transform((val) => val.split(',').map((s) => s.trim()))
			.default(['http://localhost:4000']),

		//Nodemailer
		EMAIL_ADDRESS: z.email(),
		EMAIL_CLIENT_ID: z.string().nonempty(),
		EMAIL_CLIENT_SECRET: z.string().nonempty(),
		EMAIL_REFRESH_TOKEN: z.string().nonempty(),

		//Google OAuth
		OAUTH_CLIENT_ID: z.string().nonempty(),
		OAUTH_CLIENT_SECRET: z.string().nonempty(),

		// Cloudinary
		CLOUDINARY_CLOUD_NAME: z.string().min(1),
		CLOUDINARY_API_KEY: z.string().min(1),
		CLOUDINARY_API_SECRET: z.string().min(1),

		// Redis
		REDIS_URL: z.url(),

		// Scraper trigger secret (used by GitHub Actions)
		SCRAPER_SECRET: z.string().min(1),

		// REST Countries v5
		COUNTRY_API_KEY: z.string().min(1),
	},
	runtimeEnv: process.env,
});
