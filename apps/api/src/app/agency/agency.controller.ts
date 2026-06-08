import type { Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import { ListQuerySchema, type RejectAgencyInput } from "./agency.schema";
import {
	approveAgency,
	getAgencyById,
	listPendingAgencies,
	rejectAgency,
} from "./agency.service";

export async function listPendingAgenciesHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const { page, limit } = ListQuerySchema.parse(req.query);
	const { rows, total } = await listPendingAgencies(page, limit);
	sendList(res, rows, { total, page, limit }, "Pending agencies retrieved");
}

export async function getAgencyHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const agency = await getAgencyById(req.params.id);
	sendSuccess(res, agency, "Agency retrieved");
}

export async function approveAgencyHandler(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
) {
	const agency = await approveAgency(req.params.id);
	sendSuccess(res, agency, "Agency approved");
}

export async function rejectAgencyHandler(
	req: AuthenticatedRequest<{ id: string }, unknown, RejectAgencyInput>,
	res: Response,
) {
	const agency = await rejectAgency(req.params.id, req.body.reason);
	sendSuccess(res, agency, "Agency rejected");
}
