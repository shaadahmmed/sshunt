import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Link,
	Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "#/components/ui/sonner";
import { TooltipProvider } from "#/components/ui/tooltip";
import { getLocale } from "#/paraglide/runtime";
import TanStackQueryDevtools from "../integrations/tanstack-query/devtools";
import appCss from "../styles.css?url";

interface MyRouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
	beforeLoad: async () => {
		// Other redirect strategies are possible; see
		// https://github.com/TanStack/router/tree/main/examples/react/i18n-paraglide#offline-redirect
		if (typeof document !== "undefined") {
			document.documentElement.setAttribute("lang", getLocale());
		}
	},

	head: () => ({
		meta: [
			{
				charSet: "utf-8",
			},
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{
				title: "Scholarship Hunt",
			},
		],
		links: [
			{
				rel: "stylesheet",
				href: appCss,
			},
			{
				rel: "icon",
				href: "/favicon.svg",
			},
		],
	}),
	shellComponent: RootDocument,
	notFoundComponent: NotFound,
	errorComponent: RootError,
});

function NotFound() {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#060e0f] px-4 text-center">
			<p className="select-none font-bold text-[7rem] text-emerald-500/10 leading-none">
				404
			</p>
			<div className="-mt-4 space-y-2">
				<h1 className="font-bold text-2xl text-white tracking-tight">
					Page not found
				</h1>
				<p className="text-sm text-white/40">
					The page you're looking for doesn't exist or has been moved.
				</p>
			</div>
			<Link
				to="/"
				className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 font-medium text-sm text-white transition-colors hover:bg-emerald-400"
			>
				<Home className="size-4" />
				Go home
			</Link>
		</div>
	);
}

function RootError({ error, reset }: { error: Error; reset: () => void }) {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#060e0f] px-4 text-center">
			<div className="flex size-16 items-center justify-center rounded-full bg-red-500/10">
				<AlertTriangle className="size-7 text-red-400" />
			</div>
			<div className="space-y-2">
				<h1 className="font-bold text-2xl text-white tracking-tight">
					Something went wrong
				</h1>
				<p className="text-sm text-white/40">
					An unexpected error occurred. You can try again or go back home.
				</p>
			</div>
			{error?.message && (
				<p className="max-w-sm rounded-lg border border-white/6 bg-white/3 px-4 py-2.5 font-mono text-red-400/70 text-xs">
					{error.message}
				</p>
			)}
			<div className="flex items-center gap-3">
				<button
					type="button"
					onClick={reset}
					className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-5 py-2.5 font-medium text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
				>
					<RefreshCw className="size-4" />
					Try again
				</button>
				<Link
					to="/"
					className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 font-medium text-sm text-white transition-colors hover:bg-emerald-400"
				>
					<Home className="size-4" />
					Go home
				</Link>
			</div>
		</div>
	);
}

function RootDocument({ children }: { children: ReactNode }) {
	return (
		<html lang={getLocale()}>
			<head>
				<HeadContent />
			</head>
			<body>
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					storageKey="ss-theme"
				>
					<TooltipProvider>
						{children} <Toaster />
					</TooltipProvider>
				</ThemeProvider>
				<TanStackDevtools
					config={{
						position: "bottom-right",
					}}
					plugins={[
						{
							name: "Tanstack Router",
							render: <TanStackRouterDevtoolsPanel />,
						},
						TanStackQueryDevtools,
					]}
				/>
				<Scripts />
			</body>
		</html>
	);
}
