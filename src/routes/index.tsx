import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { GreenhouseHero } from "@/components/hero/GreenhouseHero";
import { Tiers } from "@/components/sections/Tiers";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { LiveDashboard } from "@/components/sections/LiveDashboard";
import { CommunityPreview } from "@/components/sections/CommunityPreview";
import { RequestSection } from "@/components/sections/RequestSection";
import { Gallery } from "@/components/sections/Gallery";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <main className="bg-background text-foreground">
      <Nav />
      <GreenhouseHero />
      <Tiers />
      <Gallery />
      <HowItWorks />
      <LiveDashboard />
      <CommunityPreview />
      <RequestSection />
      <Footer />
    </main>
  );
}
