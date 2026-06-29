import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { products } from "@/data/products";
import { ArrowUpRight } from "@phosphor-icons/react";

export const Route = createFileRoute("/shop/")({
  component: ShopIndex,
});

const cats = ["All", "Solar", "Battery", "Sensors", "Robotics", "Materials"] as const;

function ShopIndex() {
  const [cat, setCat] = useState<(typeof cats)[number]>("All");
  const list = products.filter((p) => cat === "All" || p.category === cat);

  return (
    <main className="bg-background text-foreground">
      <Nav />

      <section className="pt-40 pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Pasishop
              </div>
              <h1
                className="mt-4 max-w-[18ch] font-sans font-medium tracking-[-0.03em] leading-[1]"
                style={{ fontSize: "clamp(2.25rem, 6vw, 5rem)" }}
              >
                Partner kit and NZEB materials, vetted against the Pasisera benchmark.
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className="rounded-full px-4 py-2 text-sm shadow-border transition-colors duration-200"
                  style={{
                    backgroundColor: cat === c ? "var(--color-primary)" : "transparent",
                    color:
                      cat === c
                        ? "var(--color-primary-foreground)"
                        : "var(--color-foreground)",
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="pb-32">
        <div className="mx-auto max-w-7xl px-5 md:px-10 divide-y divide-border">
          {list.map((p, i) => (
            <Link
              key={p.slug}
              to="/shop/$slug"
              params={{ slug: p.slug }}
              className="group grid gap-8 py-10 md:grid-cols-12 md:py-14 first:pt-0"
            >
              <div
                className="md:col-span-5 aspect-[4/3] rounded-2xl shadow-card"
                style={{ background: p.hero }}
              />
              <div className="md:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                    {p.category} · {p.origin}
                  </div>
                  <h2
                    className="mt-3 font-sans font-medium tracking-[-0.03em] leading-[1.05]"
                    style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.75rem)" }}
                  >
                    {p.name}
                  </h2>
                  <p className="mt-4 max-w-[55ch] text-base text-muted-foreground">
                    {p.story[0]}
                  </p>
                </div>
                <div className="mt-6 flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">by {p.maker}</span>
                  <span className="inline-flex items-center gap-2 text-sm text-foreground transition-colors group-hover:text-primary">
                    Read the story
                    <ArrowUpRight weight="bold" size={14} />
                  </span>
                </div>
              </div>
              {/* index marker shown silently */}
              <span className="sr-only">{i}</span>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
