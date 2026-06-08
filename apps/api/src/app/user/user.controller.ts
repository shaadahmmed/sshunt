import type { Response } from 'express';
import type { AuthenticatedRequest } from '@/middleware/auth.middleware';
import type {
	EducationUpdateType,
	SocialLinksUpdateType,
	TestsUpdateType,
	UserProfileUpdateType,
} from './user.schema';
import {
	getUserProfile,
	updateEducation,
	updateSocialLinks,
	updateTests,
	updateUserProfile,
} from './user.service';

export async function getUserProfileController(req: AuthenticatedRequest, res: Response) {
	const profile = await getUserProfile(req.user.id);
	res.json(profile);
}

export async function updateUserProfileController(
	req: AuthenticatedRequest<unknown, unknown, UserProfileUpdateType>,
	res: Response,
) {
	const profile = await updateUserProfile(req.user.id, req.body);
	res.json(profile);
}

export async function updateEducationController(
	req: AuthenticatedRequest<unknown, unknown, EducationUpdateType>,
	res: Response,
) {
	const educations = await updateEducation(req.user.id, req.body);
	res.json(educations);
}

export async function updateTestsController(
	req: AuthenticatedRequest<unknown, unknown, TestsUpdateType>,
	res: Response,
) {
	const tests = await updateTests(req.user.id, req.body);
	res.json(tests);
}

export async function updateSocialLinksController(
	req: AuthenticatedRequest<unknown, unknown, SocialLinksUpdateType>,
	res: Response,
) {
	const links = await updateSocialLinks(req.user.id, req.body);
	res.json(links);
}
