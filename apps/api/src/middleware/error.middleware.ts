import type { NextFunction, Request, Response } from 'express';
import type { HttpError } from 'http-errors';

export const errorMiddleware = (
	err: HttpError,
	_: Request,
	res: Response,
	__: NextFunction,
) => {
	res.status(err.status || 500).json({
		error: {
			status: err.status || 500,
			message: err.message || 'Internal Server Error',
		},
	});
};
