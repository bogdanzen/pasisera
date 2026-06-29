import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { Nav } from "@/components/site/Nav";

const CropPlanner = lazy(() =>
  import("@/components/cropplanner/CropPlanner").then((m) => ({ default: m.CropPlanner })),
);

export const Route = createFileRoute("/cropplanner")({
  head: () => ({
    meta: [
      { title: "PasiSera Crop Planner · Design your greenhouse interior" },
      {
        name: "description",
        content:
          "Drag, drop and rotate crops in your PasiSera greenhouse. Get a personalised planting calendar, yield projection and companion-planting intelligence from Romanian agronomic research.",
      },
    ],
  }),
  component: PlannerPage,
});

function PlannerPage() {
  return (
    <main className="bg-background text-foreground">
      <Nav />
      <ClientOnly fallback={<div className="h-screen w-screen animate-pulse bg-surface" />}>
        <Suspense fallback={<div className="h-screen w-screen animate-pulse bg-surface" />}>
          <CropPlanner />
        </Suspense>
      </ClientOnly>
    </main>
  );
}
