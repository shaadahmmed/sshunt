import bcrypt from 'bcrypt';
import type { BetterAuthOptions } from 'better-auth';
import { emailQueue } from '@/lib/queues/email.queue';

export const emailAndPassword: BetterAuthOptions['emailAndPassword'] = {
	enabled: true,
	minPasswordLength: 8,
	requireEmailVerification: true,
	autoSignIn: false,
	onExistingUserSignUp: async (_data) => {},
	resetPasswordTokenExpiresIn: 15 * 60,
	revokeSessionsOnPasswordReset: true,
	sendResetPassword: async ({ user, url }) => {
		await emailQueue.add('reset-password', {
			to: user.email,
			template: 'reset-password',
			data: {
				name: user.name,
				resetUrl: url,
				expiresInMinutes: 15,
			},
		});
	},
	password: {
		hash: (password) => bcrypt.hash(password, 10),
		verify: ({ hash, password }) => bcrypt.compare(password, hash),
	},
};

export const emailVerification: BetterAuthOptions['emailVerification'] = {
	sendVerificationEmail: async ({ url, user }) => {
		await emailQueue.add('verification', {
			to: user.email,
			template: 'verification',
			data: {
				name: user.name,
				verificationUrl: url,
				expiresInMinutes: 15,
			},
		});
	},
	autoSignInAfterVerification: true,
	expiresIn: 15 * 60,
};
