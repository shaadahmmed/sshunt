import type { BetterAuthOptions } from 'better-auth';
import db from '@/db';
import { userProfiles } from '@/db/schema/user';

export const databaseHooks: BetterAuthOptions['databaseHooks'] = {
	user: {
		create: {
			before: async (user) => {
				if (!user.username) {
					const baseUsername =
						user.name
							?.toLowerCase()
							.replace(/\s+/g, '')
							.replace(/[^a-z0-9]/g, '') || user.email.split('@')[0];
					const randomSuffix = Math.floor(Math.random() * 1000);
					const generatedUsername = `${baseUsername}${randomSuffix}`;
					return {
						data: {
							...user,
							username: generatedUsername,
						},
					};
				}
				return { data: user };
			},
			after: async (user) => {
				await db.insert(userProfiles).values({
					userId: user.id,
				});
			},
		},
	},
};
