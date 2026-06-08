import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import db from '@/db';
import * as authSchema from '@/db/schema/auth';
import { env } from '@/env';
import {
	emailAndPassword,
	emailVerification,
} from './auth-options/authentication';
import { databaseHooks } from './auth-options/hooks';
import { plugins } from './auth-options/plugins';
import { socialProviders } from './auth-options/social-provider';

export const auth = betterAuth({
	trustedOrigins: env.ORIGIN,
	database: drizzleAdapter(db, {
		provider: 'pg',
		schema: authSchema,
		camelCase: false,
	}),
	user: {
		additionalFields: {
			onboarding: {
				type: 'boolean',
				defaultValue: true,
				input: false,
			},
			currentStep: {
				type: 'number',
				defaultValue: 0,
				input: false,
			},
		},
	},
	databaseHooks,
	emailAndPassword,
	emailVerification,
	socialProviders,
	plugins,
});
