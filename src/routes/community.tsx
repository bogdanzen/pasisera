import { createFileRoute } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { growers, activity } from "@/data/community";
import { UserPlus, Star, ArrowUpRight } from "@phosphor-icons/react";
import { useState } from "react";

export const Route = createFileRoute("/community")({
  component: CommunityPage,
});

function CommunityPage() {
  const [following, setFollowing] = useState<Set<string>>(new Set(["lukas.bv"]));
  const ranked = [...growers].sort((a, b) => b.efficiency - a.efficiency);

  return (
    <main className="bg-background text-foreground">
      <Nav />

      <section className="pt-40 pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            Community
          </div>
          <h1
            className="mt-4 max-w-[20ch] font-sans font-medium tracking-[-0.03em] leading-[1]"
            style={{ fontSize: "clamp(2.25rem, 6vw, 5rem)" }}
          >
            Open-source greenhouses, followable blueprints.
          </h1>
          <p className="mt-6 max-w-[60ch] text-base text-muted-foreground">
            Publish your layout and rotation. Follow growers whose efficiency you respect. Apply
            their blueprint to your own greenhouse in one click.
          </p>
        </div>
      </section>

      <section className="pb-24">
        <div className="mx-auto max-w-7xl px-5 md:px-10 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          {/* Leaderboard */}
          <div className="rounded-2xl bg-surface p-6 shadow-card">
            <div className="flex items-end justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                  Leaderboard
                </div>
                <div className="mt-1 text-lg font-medium tracking-[-0.02em]">
                  Yield efficiency · kg / m² / yr
                </div>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {growers.length} growers
              </div>
            </div>

            <ul className="mt-6 divide-y divide-border">
              {ranked.map((g, i) => {
                const isFollowing = following.has(g.handle);
                return (
                  <li key={g.handle} className="py-5">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="font-mono text-xs text-muted-foreground w-8">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <div className="flex-1 min-w-[180px]">
                        <div className="text-base text-foreground">{g.name}</div>
                        <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                          @{g.handle} · {g.location} · tier {g.tier} · {g.bedSqm}m²
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-base text-foreground">{g.efficiency.toFixed(1)}</div>
                        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                          {g.yieldKgYr}kg / yr
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          setFollowing((s) => {
                            const n = new Set(s);
                            n.has(g.handle) ? n.delete(g.handle) : n.add(g.handle);
                            return n;
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs transition-colors duration-200 shadow-border"
                        style={{
                          backgroundColor: isFollowing
                            ? "var(--color-primary)"
                            : "transparent",
                          color: isFollowing
                            ? "var(--color-primary-foreground)"
                            : "var(--color-foreground)",
                        }}
                      >
                        {isFollowing ? (
                          <>
                            <Star weight="fill" size={12} />
                            Following
                          </>
                        ) : (
                          <>
                            <UserPlus weight="regular" size={12} />
                            Follow
                          </>
                        )}
                      </button>
                    </div>
                    <div className="mt-3 ml-12 flex flex-wrap gap-2">
                      {g.crops.map((c) => (
                        <span
                          key={c}
                          className="rounded-md bg-background/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 ml-12 text-xs text-muted-foreground">
                      Blueprint: {g.blueprint}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Activity */}
          <aside className="space-y-6">
            <div className="rounded-2xl bg-surface p-6 shadow-card">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Activity
              </div>
              <ul className="mt-4 space-y-4">
                {activity.map((a) => (
                  <li key={a.id} className="flex gap-3 text-sm">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <div>
                      <span className="text-foreground">@{a.handle}</span>{" "}
                      <span className="text-muted-foreground">{a.text}</span>
                      {a.metric && (
                        <span className="ml-2 rounded-md bg-background/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary shadow-border">
                          {a.metric}
                        </span>
                      )}
                      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        {a.ts}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-surface p-6 shadow-card">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Publish your blueprint
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                Once you've run a full cycle, export your layout, rotation, and yield log as a
                followable template.
              </p>
              <a
                href="#request"
                className="mt-4 inline-flex items-center gap-2 text-sm text-foreground hover:text-primary"
              >
                Learn more
                <ArrowUpRight weight="bold" size={14} />
              </a>
            </div>
          </aside>
        </div>
      </section>

      <Footer />
    </main>
  );
}
