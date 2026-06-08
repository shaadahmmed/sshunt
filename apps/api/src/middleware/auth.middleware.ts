import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import createHttpError from 'http-errors';
import { auth } from '@/lib/auth';

declare global {
	namespace Express {
		interface Request {
			user?: typeof auth.$Infer.Session.user & { role?: string | null };
			session?: typeof auth.$Infer.Session.session;
		}
	}
}

export type AuthenticatedRequest<
	Params = unknown,
	ResBody = unknown,
	ReqBody = unknown,
	Query = unknown,
> = Request<Params, ResBody, ReqBody, Query> & {
	user: typeof auth.$Infer.Session.user;
	session: typeof auth.$Infer.Session.session;
};

export const requireAuth = async (
	req: Request,
	_: Response,
	next: NextFunction,
) => {
	const data = await auth.api.getSession({
		headers: fromNodeHeaders(req.headers),
	});
	if (!data) return next(createHttpError.Unauthorized('Unauthorized'));
	if (!data.user.emailVerified)
		return next(createHttpError.Forbidden('Email not verified'));
	req.user = data.user;
	req.session = data.session;
	next();
};
