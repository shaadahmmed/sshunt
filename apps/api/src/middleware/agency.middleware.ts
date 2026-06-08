import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import createHttpError from "http-errors";
import db from "@/db";
import { agencies } from "@/db/schema/agency";
import { member } from "@/db/schema/auth";
import type { auth } from "@/lib/auth";

declare global {
	namespace Express {
		interface Request {
			agency?: { id: string; orgId: string };
		}
	}
}

export type AgencyRequest<
	Params = unknown,
	ResBody = unknown,
	ReqBody = unknown,
	Query = unknown,
> = Request<Params, ResBody, ReqBody, Query> & {
	user: typeof auth.$Infer.Session.user;
	session: typeof auth.$Infer.Session.session;
	agency: { id: string; orgId: string };
};

// Validates that the authenticated user belongs to an approved agency and
// attaches req.agency = { id, orgId }. Must come after requireAuth.
export const requireApprovedAgency = async (
	req: Request,
	_: Response,
	next: NextFunction,
) => {
	try {
		const userId = req.user?.id;
		if (!userId) return next(createHttpError.Unauthorized());

		const [membership] = await db
			.select({ organizationId: member.organizationId })
			.from(member)
			.where(eq(member.userId, userId))
			.limit(1);

		if (!membership)
			return next(createHttpError.Forbidden("No agency membership found"));

		const [agency] = await db
			.select({ id: agencies.id, orgId: agencies.orgId, status: agencies.status })
			.from(agencies)
			.where(eq(agencies.orgId, membership.organizationId));

		if (!agency)
			return next(createHttpError.Forbidden("Agency profile not found"));

		if (agency.status !== "approved")
			return next(
				createHttpError.Forbidden(
					`Agency is not approved. Current status: ${agency.status}`,
				),
			);

		req.agency = { id: agency.id, orgId: agency.orgId };
		next();
	} catch {
		next(createHttpError.InternalServerError());
	}
};
