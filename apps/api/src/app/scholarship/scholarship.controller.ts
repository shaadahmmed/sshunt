import type { NextFunction, Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AgencyRequest } from "@/middleware/agency.middleware";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import type { CreateScholarshipType, UpdateScholarshipType } from "./scholarship.schema";
import {
	BrowseScholarshipsQuerySchema,
	ListAgencyScholarshipsQuerySchema,
} from "./scholarship.schema";
import {
	closeScholarship,
	createScholarship,
	deleteScholarship,
	getAgencyScholarship,
	getPublishedScholarship,
	listAgencyScholarships,
	listPublishedScholarships,
	publishScholarship,
	updateScholarship,
} from "./scholarship.service";

// ─── Agency: scholarship CRUD ─────────────────────────────────────────────────

export async function createScholarshipController(
	req: AgencyRequest<unknown, unknown, CreateScholarshipType>,
	res: Response,
	next: NextFunction,
) {
	try {
		const scholarship = await createScholarship(req.agency.id, req.body);
		sendSuccess(res, scholarship, "Scholarship created", 201);
	} catch (err) {
		next(err);
	}
}

export async function listAgencyScholarshipsController(
	req: AgencyRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = ListAgencyScholarshipsQuerySchema.parse(req.query);
		const { data, meta } = await listAgencyScholarships(req.agency.id, query);
		sendList(res, data, meta, "Scholarships fetched");
	} catch (err) {
		next(err);
	}
}

export async function getAgencyScholarshipController(
	req: AgencyRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const scholarship = await getAgencyScholarship(req.agency.id, req.params.id);
		sendSuccess(res, scholarship, "Scholarship fetched");
	} catch (err) {
		next(err);
	}
}

export async function updateScholarshipController(
	req: AgencyRequest<{ id: string }, unknown, UpdateScholarshipType>,
	res: Response,
	next: NextFunction,
) {
	try {
		const scholarship = await updateScholarship(
			req.agency.id,
			req.params.id,
			req.body,
		);
		sendSuccess(res, scholarship, "Scholarship updated");
	} catch (err) {
		next(err);
	}
}

export async function publishScholarshipController(
	req: AgencyRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const scholarship = await publishScholarship(req.agency.id, req.params.id);
		sendSuccess(res, scholarship, "Scholarship published");
	} catch (err) {
		next(err);
	}
}

export async function closeScholarshipController(
	req: AgencyRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const scholarship = await closeScholarship(req.agency.id, req.params.id);
		sendSuccess(res, scholarship, "Scholarship closed");
	} catch (err) {
		next(err);
	}
}

export async function deleteScholarshipController(
	req: AgencyRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		await deleteScholarship(req.agency.id, req.params.id);
		res.status(204).send();
	} catch (err) {
		next(err);
	}
}

// ─── Student: scholarship browse ──────────────────────────────────────────────

export async function listPublishedScholarshipsController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = BrowseScholarshipsQuerySchema.parse(req.query);
		const { data, meta } = await listPublishedScholarships(query);
		sendList(res, data, meta, "Scholarships fetched");
	} catch (err) {
		next(err);
	}
}

export async function getPublishedScholarshipController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const scholarship = await getPublishedScholarship(req.params.id);
		sendSuccess(res, scholarship, "Scholarship fetched");
	} catch (err) {
		next(err);
	}
}
