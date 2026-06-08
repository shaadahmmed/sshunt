import { GraduationCap, Sparkles } from "lucide-react";

function PageLoader() {
	return (
		<div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background">
			<div className="relative flex flex-col items-center gap-6">
				<div className="relative">
					<div className="loader-cap-wrapper">
						<div className="loader-cap-inner">
							<GraduationCap className="size-16 text-accent" />
						</div>
					</div>
					<Sparkles className="loader-sparkle absolute -top-2 -right-2 size-5 text-accent/50" />
					<Sparkles className="loader-sparkle-delayed absolute -bottom-1 -left-3 size-3 text-accent/40" />
				</div>

				<div className="text-center">
					<h1 className="font-bold font-heading text-2xl text-foreground tracking-tight">
						Scholarship <span className="text-accent">Hunt</span>
					</h1>
					<p className="mt-2 text-muted-foreground text-sm">
						Loading
						<span className="loader-dot ms-0.5">.</span>
						<span className="loader-dot loader-dot-2 ms-0.5">.</span>
						<span className="loader-dot loader-dot-3 ms-0.5">.</span>
					</p>
				</div>
			</div>
		</div>
	);
}

export { PageLoader };
