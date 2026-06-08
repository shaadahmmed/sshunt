import { type RequestHandler, Router } from "express";
import { uploadAvatar as avatarUpload } from "@/lib/multer";
import { requireAuth } from "@/middleware/auth.middleware";
import { requirePermission } from "@/middleware/role.middleware";
import { validate } from "@/middleware/validate.middleware";
import {
	finishOnboarding,
	getStatus,
	submitAvatar,
	submitEducation,
	submitProfile,
	submitSocialLinks,
	submitTest,
} from "./onboarding.controller";
import {
	EducationStepSchema,
	ProfileStepSchema,
	SocialLinksStepSchema,
	TestStepSchema,
} from "./onboarding.schema";

const onboardingRouter: Router = Router();

// only the 'user' RBAC role (students) can access student onboarding
onboardingRouter.use(
	requireAuth,
	requirePermission({ scholarshipApplication: ["create"] }),
);

onboardingRouter.get("/status", getStatus as RequestHandler);
onboardingRouter.post(
	"/avatar",
	avatarUpload.single("avatar"),
	submitAvatar as RequestHandler,
);
onboardingRouter.post(
	"/profile",
	validate(ProfileStepSchema),
	submitProfile as RequestHandler,
);
onboardingRouter.post(
	"/education",
	validate(EducationStepSchema),
	submitEducation as RequestHandler,
);
onboardingRouter.post(
	"/test",
	validate(TestStepSchema),
	submitTest as RequestHandler,
);
onboardingRouter.post(
	"/social-links",
	validate(SocialLinksStepSchema),
	submitSocialLinks as RequestHandler,
);
onboardingRouter.post("/complete", finishOnboarding as RequestHandler);

export default onboardingRouter;
