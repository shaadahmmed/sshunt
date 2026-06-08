import type { Response } from "express";
import { sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import type { AgencyDetailsType, AgencyInfoType } from "./agency-onboarding.schema";
import {
	completeAgencyOnboarding,
	getAgencyOnboardingStatus,
	saveAgencyDetails,
	saveAgencyInfo,
} from "./agency-onboarding.service";

export async function getStatus(req: AuthenticatedRequest, res: Response) {
	const status = await getAgencyOnboardingStatus(req.user.id);
	sendSuccess(res, status, "Agency onboarding status fetched");
}

export async function submitInfo(
	req: AuthenticatedRequest<unknown, unknown, AgencyInfoType>,
	res: Response,
) {
	await saveAgencyInfo(req.user.id, req.body);
	sendSuccess(res, { currentStep: 1 }, "Agency info saved");
}

export async function submitDetails(
	req: AuthenticatedRequest<unknown, unknown, AgencyDetailsType>,
	res: Response,
) {
	await saveAgencyDetails(req.user.id, req.body);
	sendSuccess(res, { currentStep: 2 }, "Agency details saved");
}

export async function finishOnboarding(req: AuthenticatedRequest, res: Response) {
	await completeAgencyOnboarding(req.user.id);
	sendSuccess(res, { onboardingCompleted: true }, "Onboarding complete");
}
