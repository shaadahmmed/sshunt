import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import createHttpError from "http-errors";
import db from "@/db";
import { user } from "@/db/schema/auth";

export const requireOnboarding = async (
	req: Request,
	_: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.user?.id;
		if (!userId) return next(createHttpError.Unauthorized());

		const [row] = await db
			.select({ onboardingCompleted: user.onboardingCompleted })
			.from(user)
			.where(eq(user.id, userId))
			.limit(1);

		if (!row?.onboardingCompleted) {
			return next(createHttpError.Forbidden("Onboarding not completed"));
		}

		next();
	} catch {
		next(createHttpError.InternalServerError());
	}
};
