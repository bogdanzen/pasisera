import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { SeedbedPlanner } from "@/components/planner/SeedbedPlanner";
import { PlacementMap } from "@/components/weather/PlacementMap";

export const Route = createFileRoute("/planner")({
  component: PlannerPage,
});

function PlannerPage() {
  return (
    <main className="bg-background text-foreground">
      <Nav />
      <section className="pt-40 pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            Planner
          </div>
          <h1
            className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
            style={{ fontSize: "clamp(2.25rem, 6vw, 5rem)" }}
          >
            Place it. Plant it. Rotate it.
          </h1>
          <p className="mt-6 max-w-[60ch] text-base text-muted-foreground">
            Two interactive tools share the same dataset: a placement map for orientation, and a
            seedbed planner that turns plant lists into rotation schedules.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="mb-6 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Site placement
          </div>
          <PlacementMap />
        </div>
      </section>

      <section className="py-16 pb-40">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Seedbed planner
            </div>
            <a
              href="/cropplanner"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] text-primary-foreground shadow-card active:scale-[0.97]"
            >
              Open full crop planner →
            </a>
          </div>
          <SeedbedPlanner />
        </div>
      </section>

      <Footer />
    </main>
  );
}
