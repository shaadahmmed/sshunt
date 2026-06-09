import type { Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import {
	ListQuerySchema,
	type RejectAgencyInput,
	type UpdateAgencyProfileType,
} from "./agency.schema";
import {
	approveAgency,
	getAgencyById,
	getAgencyProfile,
	listPendingAgencies,
	rejectAgency,
	updateAgencyProfile,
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

export async function getAgencyProfileHandler(
	req: AuthenticatedRequest,
	res: Response,
) {
	const profile = await getAgencyProfile(req.user.id);
	sendSuccess(res, profile, "Agency profile retrieved");
}

export async function updateAgencyProfileHandler(
	req: AuthenticatedRequest<unknown, unknown, UpdateAgencyProfileType>,
	res: Response,
) {
	const profile = await updateAgencyProfile(req.user.id, req.body);
	sendSuccess(res, profile, "Agency profile updated");
}
