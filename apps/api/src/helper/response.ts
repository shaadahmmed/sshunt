import type { Response } from 'express';

export function sendSuccess<T>(
	res: Response,
	data: T,
	message: string,
	status = 200,
) {
	res.status(status).json({ data, message });
}

export function sendList<T>(
	res: Response,
	data: T[],
	meta: { total: number; page: number; limit: number },
	message: string,
) {
	res.status(200).json({ data, meta, message });
}
