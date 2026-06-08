import { createAccessControl } from 'better-auth/plugins';

const statements = {
	scholarship: ['create', 'read', 'update', 'delete', 'publish', 'close'],
	scholarshipApplication: ['create', 'read', 'update', 'request-document'],
	agency: ['read', 'update', 'verify'],
	team: ['invite', 'remove'],
	user: ['read', 'update', 'ban'],
} as const;

export const ac = createAccessControl(statements);

export const roles = {
	user: ac.newRole({
		scholarship: ['read'],
		scholarshipApplication: ['create', 'read'],
	}),
	'agency-moderator': ac.newRole({
		scholarship: ['create', 'read', 'update'],
		scholarshipApplication: ['read', 'update'],
		agency: ['read'],
	}),
	'agency-admin': ac.newRole({
		scholarship: ['create', 'read', 'update', 'delete', 'publish', 'close'],
		scholarshipApplication: ['read', 'update', 'request-document'],
		agency: ['read', 'update'],
		team: ['invite', 'remove'],
	}),
	admin: ac.newRole({
		scholarship: ['create', 'read', 'update', 'delete', 'publish', 'close'],
		scholarshipApplication: ['create', 'read', 'update', 'request-document'],
		agency: ['read', 'update', 'verify'],
		team: ['invite', 'remove'],
		user: ['read', 'update', 'ban'],
	}),
};

export type AppRole = keyof typeof roles;
