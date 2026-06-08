import { createFileRoute } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";

export const Route = createFileRoute("/_protected/chat/")({
	component: ChatIndexPage,
});

function ChatIndexPage() {
	return (
		<div className="hidden flex-1 flex-col items-center justify-center gap-3 text-center md:flex">
			<MessageSquare className="size-10 text-white/15" />
			<p className="font-medium text-sm text-white/50">
				Select a conversation to start chatting.
			</p>
		</div>
	);
}
