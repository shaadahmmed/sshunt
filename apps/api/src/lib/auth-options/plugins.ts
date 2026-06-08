import { admin, organization, username } from 'better-auth/plugins';
import { env } from '@/env';
import { emailQueue } from '@/lib/queues/email.queue';
import { ac, roles } from '../rbac';

export const plugins = [
	username({
		usernameValidator: (username) => {
			return (
				/[a-z0-9.@_-]/.test(username) &&
				!['admin', 'root', 'support', 'scholarshiphunt'].includes(
					username.toLowerCase(),
				)
			);
		},
		usernameNormalization: (username) => username.trim().toLowerCase(),
		minUsernameLength: 3,
		maxUsernameLength: 32,
	}),
	admin({
		defaultRole: 'user',
		ac,
		roles,
	}),
	organization({
		sendInvitationEmail: async (data) => {
			await emailQueue.add('org-invite', {
				to: data.email,
				template: 'org-invite',
				data: {
					inviteUrl: `${env.BETTER_AUTH_URL}/accept-invitation/${data.id}`,
					inviterName: data.inviter.user.name,
					organizationName: data.organization.name,
					role: data.role,
				},
			});
		},
	}),
];
