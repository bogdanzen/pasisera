import { motion, useReducedMotion } from "motion/react";
import { WeatherWidget } from "@/components/weather/WeatherWidget";
import { Pulse as Activity, Drop, Plant, Camera, ChartLineUp } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useT } from "@/i18n";

export function LiveDashboard() {
  const reduce = useReducedMotion();
  const { t } = useT();
  const tiles = [
    { Icon: Camera, k: t("dash.t1.k"), v: "8 / 8", sub: t("dash.t1.sub") },
    { Icon: Drop, k: t("dash.t2.k"), v: "62%", sub: t("dash.t2.sub") },
    { Icon: Plant, k: t("dash.t3.k"), v: "0.91", sub: t("dash.t3.sub") },
    { Icon: Activity, k: t("dash.t4.k"), v: "+12%", sub: t("dash.t4.sub") },
  ];

  return (
    <section className="bg-background py-32 md:py-48">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("dash.eyebrow")}
            </div>
            <h2
              className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
              style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            >
              {t("dash.title")}
            </h2>
            <p className="mt-6 max-w-[55ch] text-base text-muted-foreground">{t("dash.lede")}</p>
          </div>
          <div className="flex items-end justify-end gap-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="rounded-full bg-surface px-3 py-1 shadow-border">
              <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle" />
              {t("dash.streaming")}
            </span>
            <span>{t("dash.sample")}</span>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {tiles.map((tile, i) => (
                <motion.div
                  key={tile.k}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ type: "spring", duration: 0.45, bounce: 0, delay: i * 0.05 }}
                  className="rounded-2xl bg-surface p-5 shadow-card"
                >
                  <tile.Icon weight="light" size={20} className="text-primary" />
                  <div className="mt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                    {tile.k}
                  </div>
                  <div className="mt-1 text-2xl font-medium tracking-[-0.02em]">{tile.v}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{tile.sub}</div>
                </motion.div>
              ))}
            </div>

            <div className="rounded-2xl bg-surface p-6 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                    {t("dash.yield")}
                  </div>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-3xl font-medium tracking-[-0.02em]">418 kg</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {t("dash.yield.delta")}
                    </span>
                  </div>
                </div>
                <ChartLineUp weight="light" size={28} className="text-muted-foreground" />
              </div>
              <svg viewBox="0 0 600 160" className="mt-4 h-40 w-full">
                <defs>
                  <linearGradient id="yieldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.72 0.17 155 / 0.4)" />
                    <stop offset="100%" stopColor="oklch(0.72 0.17 155 / 0)" />
                  </linearGradient>
                </defs>
                {(() => {
                  const data = [
                    8, 10, 11, 9, 12, 14, 13, 16, 18, 17, 19, 22, 21, 24, 23, 26, 28, 27, 30, 29,
                    31, 33, 32, 35, 34, 37,
                  ];
                  const max = Math.max(...data);
                  const min = Math.min(...data);
                  const pts = data
                    .map((v, i) => {
                      const x = (i / (data.length - 1)) * 600;
                      const y = 150 - ((v - min) / (max - min)) * 130;
                      return `${x},${y}`;
                    })
                    .join(" ");
                  const area = `0,160 ${pts} 600,160`;
                  return (
                    <>
                      <polygon points={area} fill="url(#yieldFill)" />
                      <polyline
                        points={pts}
                        fill="none"
                        stroke="oklch(0.72 0.17 155)"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </>
                  );
                })()}
              </svg>
            </div>
          </div>

          <div className="space-y-6">
            <WeatherWidget />
            <div className="rounded-2xl bg-surface p-5 shadow-card">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                {t("dash.next")}
              </div>
              <div className="mt-2 text-sm text-foreground">{t("dash.nextBody")}</div>
              <Link
                to="/planner"
                className="mt-4 inline-flex items-center gap-2 text-sm text-primary hover:underline"
              >
                {t("dash.openPlanner")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
