import type { NextFunction, Request, Response } from 'express';
import createHttpError from 'http-errors';
import type { ZodType } from 'zod';

export const validate =
	(schema: ZodType) => (req: Request, _: Response, next: NextFunction) => {
		const result = schema.safeParse(req.body);
		if (!result.success)
			return next(
				createHttpError(createHttpError.BadRequest, 'Validation Error', {
					details: result.error.issues,
				}),
			);

		req.body = result.data;
		next();
	};
