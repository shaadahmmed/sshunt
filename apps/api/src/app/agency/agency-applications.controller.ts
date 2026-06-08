import type { NextFunction, Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AgencyRequest } from "@/middleware/agency.middleware";
import {
	ListAgencyApplicationsQuerySchema,
	RejectApplicationSchema,
	ReviewStepSchema,
} from "./agency.schema";
import {
	getAgencyApplication,
	listAgencyApplications,
	rejectApplication,
	reviewApplicationStep,
} from "./agency-applications.service";

export async function listAgencyApplicationsController(
	req: AgencyRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = ListAgencyApplicationsQuerySchema.parse(req.query);
		const { data, meta } = await listAgencyApplications(req.agency.id, query);
		sendList(res, data, meta, "Applications fetched");
	} catch (err) {
		next(err);
	}
}

export async function getAgencyApplicationController(
	req: AgencyRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const application = await getAgencyApplication(req.agency.id, req.params.id);
		sendSuccess(res, application, "Application fetched");
	} catch (err) {
		next(err);
	}
}

export async function reviewApplicationStepController(
	req: AgencyRequest<{ id: string; stepId: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const body = ReviewStepSchema.parse(req.body);
		const result = await reviewApplicationStep(
			req.agency.id,
			req.params.id,
			req.params.stepId,
			body,
		);
		sendSuccess(res, result, "Step reviewed");
	} catch (err) {
		next(err);
	}
}

export async function rejectApplicationController(
	req: AgencyRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const { reason } = RejectApplicationSchema.parse(req.body);
		const result = await rejectApplication(req.agency.id, req.params.id, reason);
		sendSuccess(res, result, "Application rejected");
	} catch (err) {
		next(err);
	}
}
