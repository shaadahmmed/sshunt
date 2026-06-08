import type { NextFunction, Response } from "express";
import { sendSuccess } from "@/helper/response";
import type { AuthenticatedRequest } from "@/middleware/auth.middleware";
import { GetMessagesQuerySchema, StartConversationSchema } from "./chat.schema";
import {
	getMessages,
	listConversations,
	startConversation,
	uploadChatFileService,
} from "./chat.service";

export async function startConversationController(
	req: AuthenticatedRequest<unknown, unknown, { alumniId: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const { alumniId } = StartConversationSchema.parse(req.body);
		const { conversation, isNew } = await startConversation(req.user.id, alumniId);
		sendSuccess(res, conversation, "Conversation ready", isNew ? 201 : 200);
	} catch (err) {
		next(err);
	}
}

export async function listConversationsController(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction,
) {
	try {
		const data = await listConversations(req.user.id);
		sendSuccess(res, data, "Conversations fetched");
	} catch (err) {
		next(err);
	}
}

export async function getMessagesController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		const query = GetMessagesQuerySchema.parse(req.query);
		const { data, meta } = await getMessages(req.user.id, req.params.id, query);
		res.status(200).json({ data, meta, message: "Messages fetched" });
	} catch (err) {
		next(err);
	}
}

export async function uploadChatFileController(
	req: AuthenticatedRequest<{ id: string }>,
	res: Response,
	next: NextFunction,
) {
	try {
		if (!req.file) throw { status: 400, message: "No file uploaded" };
		const file = req.file as Express.Multer.File & { path: string };
		const result = await uploadChatFileService(
			req.user.id,
			req.params.id,
			file.path,
			file.originalname,
			file.mimetype,
		);
		sendSuccess(res, result, "File uploaded", 201);
	} catch (err) {
		next(err);
	}
}
