import { createFileRoute } from "@tanstack/react-router";
import { AgencySection } from "#/components/landing/AgencySection";
import { BackgroundGlow } from "#/components/landing/BackgroundGlow";
import { CtaSection } from "#/components/landing/CtaSection";
import { FeaturesSection } from "#/components/landing/FeaturesSection";
import { Footer } from "#/components/landing/Footer";
import { HeroSection } from "#/components/landing/HeroSection";
import { Navbar } from "#/components/landing/Navbar";
import { SearchDemoSection } from "#/components/landing/SearchDemoSection";
import { StatsSection } from "#/components/landing/StatsSection";
import { TestimonialsSection } from "#/components/landing/TestimonialsSection";
import { TrackerSection } from "#/components/landing/TrackerSection";

export const Route = createFileRoute("/")({
	head: () => ({
		meta: [{ title: "Scholarship Hunt — Find Your Dream Scholarship" }],
	}),
	component: LandingPage,
});

function LandingPage() {
	return (
		<div className="relative min-h-screen overflow-x-hidden bg-[#050d0e] text-white">
			<BackgroundGlow />
			<Navbar />
			<HeroSection />
			<StatsSection />
			<FeaturesSection />
			<SearchDemoSection />
			<TrackerSection />
			<AgencySection />
			<TestimonialsSection />
			<CtaSection />
			<Footer />
		</div>
	);
}
