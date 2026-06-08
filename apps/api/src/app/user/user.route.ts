import { type RequestHandler, Router } from 'express';
import { requireAuth } from '@/middleware/auth.middleware';
import { validate } from '@/middleware/validate.middleware';
import {
	getUserProfileController,
	updateEducationController,
	updateSocialLinksController,
	updateTestsController,
	updateUserProfileController,
} from './user.controller';
import {
	EducationUpdateSchema,
	SocialLinksUpdateSchema,
	TestsUpdateSchema,
	UserProfileUpdateSchema,
} from './user.schema';

const userRouter: Router = Router();

userRouter.use(requireAuth);

userRouter.get('/profile', getUserProfileController as unknown as RequestHandler);

userRouter.patch(
	'/profile',
	validate(UserProfileUpdateSchema),
	updateUserProfileController as unknown as RequestHandler,
);

userRouter.patch(
	'/education',
	validate(EducationUpdateSchema),
	updateEducationController as unknown as RequestHandler,
);

userRouter.patch(
	'/tests',
	validate(TestsUpdateSchema),
	updateTestsController as unknown as RequestHandler,
);

userRouter.patch(
	'/social-links',
	validate(SocialLinksUpdateSchema),
	updateSocialLinksController as unknown as RequestHandler,
);

export default userRouter;
