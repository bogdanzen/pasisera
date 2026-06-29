import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "@phosphor-icons/react";
import { growers, activity } from "@/data/community";
import { useT } from "@/i18n";

export function CommunityPreview() {
  const { t } = useT();
  const top = [...growers].sort((a, b) => b.efficiency - a.efficiency).slice(0, 3);
  return (
    <section className="bg-background py-32 md:py-48">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("com.eyebrow")}
            </div>
            <h2
              className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
              style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            >
              {t("com.title")}
            </h2>
          </div>
          <Link
            to="/community"
            className="inline-flex w-fit items-center gap-2 text-sm text-foreground hover:text-primary"
          >
            {t("com.open")}
            <ArrowUpRight weight="bold" size={14} />
          </Link>
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-2xl bg-surface p-6 shadow-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              {t("com.leaderboard")}
            </div>
            <ul className="mt-4 divide-y divide-border">
              {top.map((g, i) => (
                <li key={g.handle} className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="text-base text-foreground">{g.name}</div>
                      <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        @{g.handle} · {g.location} · {t("com.tier")} {g.tier}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-medium tracking-[-0.02em]">
                      {g.efficiency.toFixed(1)}
                    </div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      {g.yieldKgYr}kg / yr
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-surface p-6 shadow-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("com.feed")}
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
        </div>
      </div>
    </section>
  );
}
