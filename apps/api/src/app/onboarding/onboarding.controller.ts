import type { Response } from "express";
import createHttpError from "http-errors";
import { sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import type {
	EducationStepType,
	ProfileStepType,
	SocialLinksStepType,
	TestStepType,
} from "./onboarding.schema";
import {
	completeOnboarding,
	getOnboardingStatus,
	saveEducation,
	saveProfile,
	saveProfileAvatar,
	saveSocialLinks,
	saveTests,
} from "./onboarding.service";

export async function getStatus(req: AuthenticatedRequest, res: Response) {
	const status = await getOnboardingStatus(req.user.id);
	sendSuccess(res, status, "Onboarding status fetched");
}

export async function submitProfile(
	req: AuthenticatedRequest<unknown, unknown, ProfileStepType>,
	res: Response,
) {
	await saveProfile(req.user.id, req.body);
	sendSuccess(res, { currentStep: 1 }, "Profile saved");
}

export async function submitEducation(
	req: AuthenticatedRequest<unknown, unknown, EducationStepType>,
	res: Response,
) {
	await saveEducation(req.user.id, req.body);
	sendSuccess(res, { currentStep: 2 }, "Education saved");
}

export async function submitTest(
	req: AuthenticatedRequest<unknown, unknown, TestStepType>,
	res: Response,
) {
	await saveTests(req.user.id, req.body);
	sendSuccess(res, { currentStep: 3 }, "Tests saved");
}

export async function submitSocialLinks(
	req: AuthenticatedRequest<unknown, unknown, SocialLinksStepType>,
	res: Response,
) {
	await saveSocialLinks(req.user.id, req.body);
	sendSuccess(res, { currentStep: 4 }, "Social links saved");
}

export async function submitAvatar(req: AuthenticatedRequest, res: Response) {
	const file = req.file as (Express.Multer.File & { path: string }) | undefined;
	if (!file) throw createHttpError.BadRequest("No file uploaded");
	await saveProfileAvatar(req.user.id, file.path);
	sendSuccess(res, { avatarUrl: file.path }, "Avatar uploaded");
}

export async function finishOnboarding(req: AuthenticatedRequest, res: Response) {
	await completeOnboarding(req.user.id);
	sendSuccess(res, { onboardingCompleted: true }, "Onboarding complete");
}
