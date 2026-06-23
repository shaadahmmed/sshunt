import { SHARED_VERSION } from "@scholarship-hunt/shared";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<div className="p-8">
			<h1 className="text-4xl font-bold">Welcome to Scholarship Hunt</h1>
			<p className="mt-4 text-lg">
				Shared package version: <code>{SHARED_VERSION}</code>
			</p>
		</div>
	);
}
