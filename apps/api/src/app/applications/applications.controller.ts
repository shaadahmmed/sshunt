import type { NextFunction, Response } from "express";
import { sendList, sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import { ApplySchema, ListMyApplicationsQuerySchema, UploadDocumentBodySchema } from "./applications.schema";
import {
	applyToScholarship,
	getMyApplication,
	getMyApplications,
	uploadStepDocument,
	withdrawApplication,
} from "./applications.service";

export async function applyToScholarshipController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const { scholarshipId } = ApplySchema.parse(req.body);
		const application = await applyToScholarship(req.user.id, scholarshipId);
		sendSuccess(res, application, "Application submitted", 201);
	} catch (err) {
		next(err);
	}
}

export async function getMyApplicationsController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = ListMyApplicationsQuerySchema.parse(req.query);
		const { data, meta } = await getMyApplications(req.user.id, query);
		sendList(res, data, meta, "Applications fetched");
	} catch (err) {
		next(err);
	}
}

export async function getMyApplicationController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const application = await getMyApplication(req.user.id, req.params.id);
		sendSuccess(res, application, "Application fetched");
	} catch (err) {
		next(err);
	}
}

export async function withdrawApplicationController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		await withdrawApplication(req.user.id, req.params.id);
		res.status(204).send();
	} catch (err) {
		next(err);
	}
}

export async function uploadStepDocumentController(
	req: AuthenticatedRequest<{ id: string; stepId: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		if (!req.file) throw { status: 400, message: "No file uploaded" };
		const { documentLabel } = UploadDocumentBodySchema.parse(req.body);
		const cloudinaryUrl = (req.file as Express.Multer.File & { path: string }).path;
		const result = await uploadStepDocument(
			req.user.id,
			req.params.id,
			req.params.stepId,
			cloudinaryUrl,
			documentLabel,
		);
		sendSuccess(res, result, "Document submitted", 201);
	} catch (err) {
		next(err);
	}
}
