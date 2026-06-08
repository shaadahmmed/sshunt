import type { NextFunction, Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import { ListAlumniQuerySchema } from "./alumni.schema";
import { getAlumniById, getMyAlumniProfile, listAlumni } from "./alumni.service";

export async function listAlumniController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = ListAlumniQuerySchema.parse(req.query);
		const { data, meta } = await listAlumni(query);
		sendList(res, data, meta, "Alumni fetched");
	} catch (err) {
		next(err);
	}
}

export async function getMyAlumniProfileController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const profile = await getMyAlumniProfile(req.user.id);
		sendSuccess(res, profile, "Alumni profile fetched");
	} catch (err) {
		next(err);
	}
}

export async function getAlumniByIdController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const profile = await getAlumniById(req.params.id);
		sendSuccess(res, profile, "Alumni profile fetched");
	} catch (err) {
		next(err);
	}
}
