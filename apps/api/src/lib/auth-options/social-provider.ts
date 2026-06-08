import type { BetterAuthOptions } from 'better-auth';
import { env } from '@/env';

export const socialProviders: BetterAuthOptions['socialProviders'] = {
	google: {
		clientId: env.OAUTH_CLIENT_ID,
		clientSecret: env.OAUTH_CLIENT_SECRET,
	},
};
