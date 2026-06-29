import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { Nav } from "@/components/site/Nav";

const SolarApp = lazy(() => import("@/components/solar/ShadowMapApp"));

export const Route = createFileRoute("/solar")({
  head: () => ({
    meta: [
      { title: "Pasisera Solar · Site assessment in 3D" },
      {
        name: "description",
        content:
          "Place your greenhouse on a real 3D map. See sun paths, shadows, and irradiance — then design the panel array that pays for itself.",
      },
      { property: "og:title", content: "Pasisera Solar · Site assessment in 3D" },
      {
        property: "og:description",
        content: "3D sun, shadows, and solar yield for any greenhouse site on Earth.",
      },
    ],
  }),
  component: SolarPage,
});

function SolarPage() {
  return (
    <main className="bg-background text-foreground">
      <Nav />
      <ClientOnly
        fallback={
          <div className="h-screen w-screen bg-surface animate-pulse" />
        }
      >
        <Suspense
          fallback={
            <div className="h-screen w-screen bg-surface animate-pulse" />
          }
        >
          <SolarApp />
        </Suspense>
      </ClientOnly>
    </main>
  );
}
