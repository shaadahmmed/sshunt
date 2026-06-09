import type { NextFunction, Request, Response } from 'express';
import createHttpError from 'http-errors';

export const requireAdmin = (req: Request, _: Response, next: NextFunction) => {
	if (req.user?.role !== 'admin') {
		return next(createHttpError.Forbidden('Admin access required'));
	}
	next();
};
