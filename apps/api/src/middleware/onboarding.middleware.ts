import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import createHttpError from "http-errors";
import db from "@/db";
import { userProfiles } from "@/db/schema/user";

export const requireOnboarding = async (
	req: Request,
	_: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.user?.id;
		if (!userId) return next(createHttpError.Unauthorized());

		const [profile] = await db
			.select({ onboardingCompleted: userProfiles.onboardingCompleted })
			.from(userProfiles)
			.where(eq(userProfiles.userId, userId))
			.limit(1);

		if (!profile?.onboardingCompleted) {
			return next(createHttpError.Forbidden("Onboarding not completed"));
		}

		next();
	} catch {
		next(createHttpError.InternalServerError());
	}
};
