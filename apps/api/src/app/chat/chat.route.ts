import { type RequestHandler, Router } from "express";
import { uploadChatFile } from "@/lib/multer";
import { requireAuth } from "@/middleware/auth.middleware";
import { requireOnboarding } from "@/middleware/onboarding.middleware";
import {
	getMessagesController,
	listConversationsController,
	startConversationController,
	uploadChatFileController,
} from "./chat.controller";

const chatRouter: Router = Router();

chatRouter.use(requireAuth as RequestHandler);

chatRouter.post(
	"/conversations",
	requireOnboarding as RequestHandler,
	startConversationController as unknown as RequestHandler,
);

chatRouter.get(
	"/conversations",
	listConversationsController as unknown as RequestHandler,
);

// /:id routes — specific paths before wildcard
chatRouter.get(
	"/conversations/:id/messages",
	getMessagesController as unknown as RequestHandler,
);

chatRouter.post(
	"/conversations/:id/files",
	uploadChatFile.single("file"),
	uploadChatFileController as unknown as RequestHandler,
);

export default chatRouter;
