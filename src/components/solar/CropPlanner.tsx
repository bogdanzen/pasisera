import { useMemo, useState } from "react";
import { crops, type Crop } from "@/data/crops";
import { useSolarStore, type Scenario } from "@/store/solarStore";
import {
  Plant,
  Drop,
  CurrencyEur,
  Thermometer,
  Sun,
  Lightning,
  Cpu,
  Robot,
  FloppyDisk,
  Trash,
  ChartBar,
} from "@phosphor-icons/react";
import { useT } from "@/i18n";

function climateAt(lat: number) {
  const absL = Math.abs(lat);
  const meanT = 27 - absL * 0.45;
  const annualDLI = Math.max(6, 38 - absL * 0.32);
  return { meanT, annualDLI };
}

function fitScore(c: Crop, meanT: number, dli: number) {
  const tMid = (c.tempMinC + c.tempMaxC) / 2;
  const tFit = 1 - Math.min(1, Math.abs(meanT - tMid) / 14);
  const dliFit = 1 - Math.min(1, Math.abs(dli - c.dliMolM2Day) / 16);
  return Math.max(0, tFit * 0.6 + dliFit * 0.4);
}

function reasonFor(c: Crop, meanT: number, dli: number) {
  const tMid = (c.tempMinC + c.tempMaxC) / 2;
  const dT = meanT - tMid;
  const dD = dli - c.dliMolM2Day;
  const parts: string[] = [];
  if (Math.abs(dT) < 3) parts.push("thermal envelope matches site");
  else if (dT > 3) parts.push("greenhouse vents needed to shed summer heat");
  else parts.push("supplemental heating recommended in winter");
  if (Math.abs(dD) < 4) parts.push("native light meets crop DLI");
  else if (dD < -4) parts.push("LED top-up extends viable months");
  else parts.push("shade screens prevent leaf scorch");
  return parts.join(" · ");
}

const TIERS = {
  1: { yield: 0.78, water: 1.0, opexEurPerM2: 6, label: "Core", icon: Plant },
  2: { yield: 1.0, water: 0.82, opexEurPerM2: 14, label: "Smart", icon: Cpu },
  3: { yield: 1.22, water: 0.7, opexEurPerM2: 28, label: "Autonomous", icon: Robot },
} as const;

export function CropPlanner({
  selected,
  onToggle,
}: {
  selected: Set<string>;
  onToggle: (slug: string) => void;
}) {
  const { t } = useT();
  const lat = useSolarStore((s) => s.lat);
  const lng = useSolarStore((s) => s.lng);
  const width = useSolarStore((s) => s.greenhouseWidth);
  const depth = useSolarStore((s) => s.greenhouseDepth);
  const tier = useSolarStore((s) => s.tier);
  const setTier = useSolarStore((s) => s.setTier);
  const densityFactor = useSolarStore((s) => s.densityFactor);
  const setDensityFactor = useSolarStore((s) => s.setDensityFactor);
  const scenarios = useSolarStore((s) => s.scenarios);
  const saveScenarioStore = useSolarStore((s) => s.saveScenario);
  const removeScenario = useSolarStore((s) => s.removeScenario);
  const clearScenarios = useSolarStore((s) => s.clearScenarios);
  const [spacingMode, setSpacingMode] = useState<"condensed" | "spread">("spread");

  const climate = useMemo(() => climateAt(lat), [lat]);
  const area = width * depth;
  const tierMeta = TIERS[tier];

  const ranked = useMemo(() => {
    return crops
      .map((c) => ({
        c,
        fit: fitScore(c, climate.meanT, climate.annualDLI),
        reason: reasonFor(c, climate.meanT, climate.annualDLI),
      }))
      .sort((a, b) => b.fit - a.fit);
  }, [climate]);

  const projections = useMemo(() => {
    return Array.from(selected).map((slug) => {
      const c = crops.find((x) => x.slug === slug)!;
      const spacing = spacingMode === "condensed" ? c.condensedCm : c.spreadCm;
      const basePerM2 = 10_000 / (spacing * spacing);
      const plantsPerM2 = basePerM2 * densityFactor;
      const plants = Math.max(0, Math.floor(plantsPerM2 * area));
      const competition = densityFactor <= 1 ? 1 : 1 - Math.min(0.25, (densityFactor - 1) * 0.4);
      const kg = plants * c.yieldKgPerPlant * c.successions * tierMeta.yield * competition;
      const revenue = kg * c.marketEurPerKg;
      const water = plants * c.waterLPerWeek * 52 * tierMeta.water;
      return { c, plants, kg, revenue, water, plantsPerM2 };
    });
  }, [selected, spacingMode, area, tierMeta, densityFactor]);

  const totals = projections.reduce(
    (a, p) => ({ kg: a.kg + p.kg, revenue: a.revenue + p.revenue, water: a.water + p.water }),
    { kg: 0, revenue: 0, water: 0 },
  );
  const annualOpex = area * tierMeta.opexEurPerM2;
  const netRevenue = totals.revenue - annualOpex;

  // Scenarios filtered to the active tier and crop selection so the chart
  // compares apples to apples — different density dials, same context.
  const cropsKey = Array.from(selected).sort().join(",");
  const tierScenarios = useMemo(
    () =>
      scenarios
        .filter((s) => s.tier === tier && s.crops.slice().sort().join(",") === cropsKey)
        .sort((a, b) => a.densityFactor - b.densityFactor),
    [scenarios, tier, cropsKey],
  );

  const currentScenario: Omit<Scenario, "id" | "createdAt"> = {
    label: `${(densityFactor * 100).toFixed(0)}% · ${spacingMode}`,
    tier,
    densityFactor,
    crops: Array.from(selected),
    kg: totals.kg,
    revenue: totals.revenue,
    water: totals.water,
  };

  function saveScenario() {
    if (selected.size === 0) return;
    saveScenarioStore({
      ...currentScenario,
      id: `${tier}-${cropsKey}-${densityFactor.toFixed(2)}-${Date.now()}`,
      createdAt: Date.now(),
    });
  }

  // Chart series uses saved scenarios PLUS the live "current" point so users
  // can preview what saving will add without committing.
  const series = useMemo(() => {
    const live = {
      id: "__live__",
      label: t("cp.live"),
      densityFactor,
      kg: totals.kg,
      revenue: totals.revenue,
      water: totals.water,
      live: true,
    };
    const saved = tierScenarios.map((s) => ({
      id: s.id,
      label: s.label,
      densityFactor: s.densityFactor,
      kg: s.kg,
      revenue: s.revenue,
      water: s.water,
      live: false,
    }));
    return [...saved, live];
  }, [tierScenarios, totals, densityFactor, t]);

  const maxKg = Math.max(1, ...series.map((s) => s.kg));
  const maxRev = Math.max(1, ...series.map((s) => s.revenue));
  const maxWater = Math.max(1, ...series.map((s) => s.water));

  return (
    <div className="grid h-full grid-rows-[auto_1fr_auto] gap-4">
      <header className="rounded-2xl bg-surface p-5 shadow-card">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          {t("cp.stage")}
        </div>
        <h2 className="mt-2 font-display text-3xl leading-none tracking-[-0.01em]">
          {t("cp.title")} {lat.toFixed(3)}, {lng.toFixed(3)}
        </h2>
        <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">{t("cp.lede")}</p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[auto_1fr_auto]">
          <div className="flex gap-1.5 rounded-full bg-background/60 p-1 shadow-border">
            {([1, 2, 3] as const).map((tt) => {
              const meta = TIERS[tt];
              const Icon = meta.icon;
              const active = tier === tt;
              return (
                <button
                  key={tt}
                  onClick={() => setTier(tt)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon size={11} weight="bold" />
                  {t("cp.tier")} {tt} · {meta.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-full bg-background/60 px-4 py-1.5 shadow-border">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <span>{t("cp.density")}</span>
              <span className="text-foreground">
                {(densityFactor * 100).toFixed(0)}% ·{" "}
                {densityFactor < 0.95
                  ? t("cp.density.loose")
                  : densityFactor > 1.05
                    ? t("cp.density.intensive")
                    : t("cp.density.balanced")}
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={densityFactor}
              onChange={(e) => setDensityFactor(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </div>

          <div className="flex gap-1.5">
            {(["spread", "condensed"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setSpacingMode(m)}
                className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider shadow-border ${
                  spacingMode === m
                    ? "bg-primary text-primary-foreground"
                    : "bg-background/60 text-muted-foreground"
                }`}
              >
                {m === "spread" ? t("cp.spread") : t("cp.condensed")}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[1.1fr_0.9fr_0.9fr]">
        {/* Recommendations */}
        <div className="overflow-y-auto rounded-2xl bg-surface p-4 shadow-card">
          <div className="mb-2 flex items-center justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("cp.recs")}
            </div>
            <div className="font-mono text-[10px] text-muted-foreground">
              {ranked.filter((r) => r.fit >= 0.55).length} {t("cp.viable")}
            </div>
          </div>
          <ul className="grid grid-cols-1 gap-2">
            {ranked.map(({ c, fit, reason }) => {
              const on = selected.has(c.slug);
              const conf =
                fit >= 0.78
                  ? { label: t("cp.conf.high"), tone: "bg-emerald-500/15 text-emerald-700" }
                  : fit >= 0.55
                    ? { label: t("cp.conf.med"), tone: "bg-amber-500/15 text-amber-700" }
                    : { label: t("cp.conf.low"), tone: "bg-rose-500/15 text-rose-700" };
              return (
                <li key={c.slug}>
                  <button
                    onClick={() => onToggle(c.slug)}
                    className={`group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left shadow-border transition-colors ${
                      on ? "bg-primary/10" : "bg-background/40 hover:bg-background/70"
                    }`}
                  >
                    <span
                      className="mt-0.5 h-8 w-8 shrink-0 rounded-full"
                      style={{ background: c.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate font-display text-base">{c.name}</div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${conf.tone}`}
                          >
                            {conf.label}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                            {(fit * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      <div className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                        {reason}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] text-muted-foreground">
                        <span>
                          <Thermometer size={10} weight="bold" className="inline" />{" "}
                          {c.tempMinC}–{c.tempMaxC}°C
                        </span>
                        <span>
                          <Sun size={10} weight="bold" className="inline" /> DLI{" "}
                          {c.dliMolM2Day}
                        </span>
                        <span>
                          <Drop size={10} weight="bold" className="inline" /> {c.waterLPerWeek}{" "}
                          L/wk
                        </span>
                        <span>
                          {c.cycleDays}d · {c.successions}×/yr
                        </span>
                      </div>
                    </div>
                    <div
                      className={`mt-1 grid h-5 w-5 place-items-center rounded-full text-[10px] ${
                        on ? "bg-primary text-primary-foreground" : "bg-background shadow-border"
                      }`}
                    >
                      {on ? "✓" : ""}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Prevision */}
        <div className="overflow-y-auto rounded-2xl bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("cp.prevision")} · {t("cp.tier")} {tier}
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-background/60 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground shadow-border">
              <Lightning size={10} weight="bold" /> {t("cp.live")}
            </span>
          </div>
          {projections.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">{t("cp.pickToSee")}</p>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Pill
                  icon={<Plant size={11} weight="bold" />}
                  label={t("cp.yield")}
                  value={`${totals.kg.toFixed(0)} kg`}
                />
                <Pill
                  icon={<CurrencyEur size={11} weight="bold" />}
                  label={t("cp.revenue")}
                  value={`€${(totals.revenue / 1000).toFixed(1)}k`}
                />
                <Pill
                  icon={<Drop size={11} weight="bold" />}
                  label={t("cp.water")}
                  value={`${(totals.water / 1000).toFixed(1)} m³`}
                />
              </div>
              <div className="mt-2 rounded-xl bg-background/50 px-3 py-2 shadow-border">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <span>{t("cp.net")}</span>
                  <span className={netRevenue >= 0 ? "text-emerald-600" : "text-rose-600"}>
                    €{netRevenue.toFixed(0)}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-muted-foreground">
                  Opex €{annualOpex.toFixed(0)}/yr · yield ×{tierMeta.yield.toFixed(2)} · water ×
                  {tierMeta.water.toFixed(2)}
                </div>
              </div>
              <ul className="mt-3 space-y-2">
                {projections.map(({ c, plants, kg, revenue, plantsPerM2 }) => (
                  <li
                    key={c.slug}
                    className="flex items-center justify-between rounded-xl bg-background/50 px-3 py-2 shadow-border"
                  >
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: c.color }} />
                      <div>
                        <div className="font-display text-sm">{c.name}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">
                          {plants} plants · {plantsPerM2.toFixed(1)}/m² · {kg.toFixed(0)} kg/yr
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-[11px] text-foreground">
                      €{revenue.toFixed(0)}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={saveScenario}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-primary-foreground shadow-card active:scale-[0.97]"
                >
                  <FloppyDisk size={11} weight="bold" />
                  {t("cp.save")}
                </button>
                {tierScenarios.length > 0 && (
                  <button
                    onClick={clearScenarios}
                    className="inline-flex items-center gap-1.5 rounded-full bg-background/60 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border hover:text-foreground"
                  >
                    <Trash size={11} weight="bold" />
                    {t("cp.clear")}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Scenario chart */}
        <div className="overflow-y-auto rounded-2xl bg-surface p-4 shadow-card">
          <div className="flex items-center justify-between">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("cp.compare")}
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-background/60 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground shadow-border">
              <ChartBar size={10} weight="bold" /> {tierScenarios.length}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{t("cp.compare.lede")}</p>

          {selected.size === 0 || series.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("cp.noScenarios")}</p>
          ) : (
            <>
              <ScenarioChart
                series={series}
                maxKg={maxKg}
                maxRev={maxRev}
                maxWater={maxWater}
                labels={{
                  yield: t("cp.yield"),
                  revenue: t("cp.revenue"),
                  water: t("cp.water"),
                }}
              />
              <ul className="mt-3 space-y-1.5">
                {tierScenarios.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded-lg bg-background/50 px-2.5 py-1.5 font-mono text-[10px] shadow-border"
                  >
                    <span className="text-foreground">{s.label}</span>
                    <span className="text-muted-foreground">
                      {s.kg.toFixed(0)} kg · €{(s.revenue / 1000).toFixed(1)}k ·{" "}
                      {(s.water / 1000).toFixed(1)} m³
                    </span>
                    <button
                      onClick={() => removeScenario(s.id)}
                      className="grid h-5 w-5 place-items-center rounded-full text-muted-foreground hover:text-rose-600"
                      aria-label="Remove scenario"
                    >
                      <Trash size={10} weight="bold" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <footer className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4 text-xs text-muted-foreground shadow-card">
        <span>
          {t("cp.climateProxy")}: mean {climate.meanT.toFixed(1)}°C, annual DLI ≈{" "}
          {climate.annualDLI.toFixed(0)} mol/m²/day.
        </span>
        <a
          href={`/cropplanner${selected.size ? `#crops=${Array.from(selected).join(",")}` : ""}`}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-primary-foreground shadow-card active:scale-[0.97]"
        >
          {t("cp.next")} →
        </a>
      </footer>
    </div>
  );
}

function Pill({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background/60 px-3 py-2 shadow-border">
      <div className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 font-display text-base leading-none">{value}</div>
    </div>
  );
}

type SeriesRow = {
  id: string;
  label: string;
  densityFactor: number;
  kg: number;
  revenue: number;
  water: number;
  live: boolean;
};

function ScenarioChart({
  series,
  maxKg,
  maxRev,
  maxWater,
  labels,
}: {
  series: SeriesRow[];
  maxKg: number;
  maxRev: number;
  maxWater: number;
  labels: { yield: string; revenue: string; water: string };
}) {
  const W = 280;
  const H = 150;
  const padX = 14;
  const padY = 18;
  const groupW = (W - padX * 2) / Math.max(1, series.length);
  const barW = Math.max(4, groupW / 3.4);

  const metrics: Array<{ key: "kg" | "revenue" | "water"; max: number; color: string; label: string }> = [
    { key: "kg", max: maxKg, color: "var(--color-primary)", label: labels.yield },
    { key: "revenue", max: maxRev, color: "oklch(0.75 0.17 70)", label: labels.revenue },
    { key: "water", max: maxWater, color: "oklch(0.72 0.13 230)", label: labels.water },
  ];

  return (
    <div className="mt-3 rounded-xl bg-background/50 p-3 shadow-border">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        role="img"
        aria-label="Scenario comparison chart"
      >
        {/* Baseline */}
        <line
          x1={padX}
          x2={W - padX}
          y1={H - padY}
          y2={H - padY}
          stroke="rgba(0,0,0,0.15)"
          strokeWidth={1}
        />
        {series.map((s, i) => {
          const x0 = padX + groupW * i + groupW / 2 - (barW * 3 + 6) / 2;
          return (
            <g key={s.id}>
              {metrics.map((m, idx) => {
                const v = s[m.key];
                const h = Math.max(1, ((H - padY * 2) * v) / m.max);
                const x = x0 + idx * (barW + 3);
                return (
                  <g key={m.key}>
                    <rect
                      x={x}
                      y={H - padY - h}
                      width={barW}
                      height={h}
                      rx={2}
                      fill={m.color}
                      opacity={s.live ? 0.55 : 1}
                    />
                    {s.live && (
                      <rect
                        x={x}
                        y={H - padY - h}
                        width={barW}
                        height={h}
                        rx={2}
                        fill="none"
                        stroke={m.color}
                        strokeDasharray="2 2"
                        strokeWidth={1}
                      />
                    )}
                  </g>
                );
              })}
              <text
                x={padX + groupW * i + groupW / 2}
                y={H - 4}
                textAnchor="middle"
                fontSize={8}
                fontFamily="monospace"
                fill="currentColor"
                opacity={0.7}
              >
                {(s.densityFactor * 100).toFixed(0)}%
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-muted-foreground">
        {metrics.map((m) => (
          <span key={m.key} className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-sm"
              style={{ background: m.color }}
            />
            {m.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm border border-dashed border-foreground/60" />
          live
        </span>
      </div>
    </div>
  );
}
