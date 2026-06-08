import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import createHttpError from 'http-errors';
import db from '@/db';
import { member } from '@/db/schema/auth';
import { type AppRole, roles } from '@/lib/rbac';

// admin role covers all resources — widest valid permission shape
type Permission = Parameters<typeof roles.admin.authorize>[0];

export const requirePermission =
	(permission: Permission) =>
	async (req: Request, _: Response, next: NextFunction) => {
		try {
			let role = (req.user?.role ?? 'user') as AppRole;

			// user.role is 'user' for everyone except platform admins — check org
			// membership to resolve agency-admin / agency-moderator
			if (role === 'user' && req.user?.id) {
				const [membership] = await db
					.select({ role: member.role })
					.from(member)
					.where(eq(member.userId, req.user.id))
					.limit(1);

				const orgRole = membership?.role as AppRole | undefined;
				if (orgRole && roles[orgRole]) role = orgRole;
			}

			const roleObj = roles[role];
			if (!roleObj) return next(createHttpError.Forbidden('Access denied'));

			// Cast needed: TS cannot unify the per-role authorize overload union
			const { success } = (roleObj as typeof roles.admin).authorize(permission);
			if (!success) return next(createHttpError.Forbidden('Access denied'));

			next();
		} catch {
			next(createHttpError.InternalServerError());
		}
	};
