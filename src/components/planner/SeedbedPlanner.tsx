import { useEffect, useMemo, useRef, useState } from "react";
import { crops, type Crop } from "@/data/crops";
import { motion } from "motion/react";
import {
  Drop,
  Sun,
  Thermometer,
  CurrencyEur,
  Plant,
  ArrowsClockwise,
  Ruler,
  ChartLineUp,
} from "@phosphor-icons/react";

type Mode = "condensed" | "spread";
type EnergyTier = "passive" | "smart" | "autonomous";

const TIER_OVERHEAD: Record<EnergyTier, { capexEurPerM2: number; opexEurPerM2Yr: number; yieldMultiplier: number }> = {
  passive: { capexEurPerM2: 180, opexEurPerM2Yr: 4, yieldMultiplier: 1.0 },
  smart: { capexEurPerM2: 320, opexEurPerM2Yr: 9, yieldMultiplier: 1.18 },
  autonomous: { capexEurPerM2: 540, opexEurPerM2Yr: 14, yieldMultiplier: 1.32 },
};

/**
 * Seedbed planner: tactile 2D bed visualisations, full economic + agronomic
 * read-out, and a 52-week rotation Gantt that targets continuous coverage.
 */
export function SeedbedPlanner() {
  const [width, setWidth] = useState(6);
  const [depth, setDepth] = useState(4);
  const [selected, setSelected] = useState<string[]>([
    "tomato-roma",
    "lettuce-romaine",
    "basil",
  ]);
  const [quantity, setQuantity] = useState(48);
  const [mode, setMode] = useState<Mode>("spread");
  const [tier, setTier] = useState<EnergyTier>("smart");
  const [allocation, setAllocation] = useState<Record<string, number>>({});
  const [selectedPlant, setSelectedPlant] = useState<{ id: string; crop: Crop; mode: Mode } | null>(
    null,
  );

  const chosen = useMemo(
    () => selected.map((s) => crops.find((c) => c.slug === s)).filter(Boolean) as Crop[],
    [selected],
  );

  // Normalize allocations so they sum to 1.
  const weights = useMemo(() => {
    if (chosen.length === 0) return {} as Record<string, number>;
    const raw = chosen.map((c) => allocation[c.slug] ?? 1);
    const sum = raw.reduce((a, b) => a + b, 0) || 1;
    return Object.fromEntries(chosen.map((c, i) => [c.slug, raw[i] / sum]));
  }, [chosen, allocation]);

  const area = width * depth;

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr_320px]">
      {/* Left: inputs */}
      <aside className="flex flex-col gap-4">
        <Panel title="Bed" eyebrow="Geometry" icon={<Ruler size={11} weight="bold" />}>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Width (m)" value={width} setValue={setWidth} min={2} max={30} />
            <NumberField label="Depth (m)" value={depth} setValue={setDepth} min={1} max={30} />
            <NumberField
              label="Plants total"
              value={quantity}
              setValue={setQuantity}
              min={4}
              max={4000}
            />
            <Stat label="Footprint" value={`${area.toFixed(1)} m²`} />
          </div>
        </Panel>

        <Panel title="Crops" eyebrow="Mix" icon={<Plant size={11} weight="bold" />}>
          <div className="flex flex-wrap gap-2">
            {crops.map((c) => {
              const on = selected.includes(c.slug);
              return (
                <button
                  key={c.slug}
                  onClick={() =>
                    setSelected((s) =>
                      s.includes(c.slug) ? s.filter((x) => x !== c.slug) : [...s, c.slug],
                    )
                  }
                  className="rounded-full px-3 py-1 text-xs shadow-border transition-colors duration-200"
                  style={{
                    backgroundColor: on ? c.color : "transparent",
                    color: on ? "oklch(0.16 0.01 240)" : "var(--color-foreground)",
                  }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {chosen.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Allocation
              </div>
              {chosen.map((c) => {
                const w = weights[c.slug] ?? 0;
                return (
                  <label key={c.slug} className="block">
                    <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        {c.name}
                      </span>
                      <span className="text-foreground">{(w * 100).toFixed(0)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={allocation[c.slug] ?? 1}
                      onChange={(e) =>
                        setAllocation((a) => ({ ...a, [c.slug]: Number(e.target.value) }))
                      }
                      className="mt-1 w-full accent-primary"
                    />
                  </label>
                );
              })}
            </div>
          )}
        </Panel>

        <Panel title="Layout" eyebrow="Density" icon={<ArrowsClockwise size={11} weight="bold" />}>
          <div className="inline-flex rounded-full bg-background/60 p-1 shadow-border">
            {(["condensed", "spread"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-200"
                style={{
                  backgroundColor: mode === m ? "var(--color-primary)" : "transparent",
                  color: mode === m ? "var(--color-primary-foreground)" : "var(--color-foreground)",
                }}
              >
                {m === "condensed" ? "Condensed" : "Spread"}
              </button>
            ))}
          </div>
          <div className="mt-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Greenhouse tier
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {(["passive", "smart", "autonomous"] as EnergyTier[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTier(t)}
                  className="rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider shadow-border"
                  style={{
                    backgroundColor: tier === t ? "var(--color-primary)" : "transparent",
                    color:
                      tier === t ? "var(--color-primary-foreground)" : "var(--color-foreground)",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </Panel>
      </aside>

      {/* Centre: beds + Gantt */}
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <BedSVG
            title="Condensed · max density"
            width={width}
            depth={depth}
            crops={chosen}
            weights={weights}
            quantity={quantity}
            mode="condensed"
            active={mode === "condensed"}
            tier={tier}
            selectedId={selectedPlant?.mode === "condensed" ? selectedPlant.id : null}
            onSelect={(id, crop) => setSelectedPlant({ id, crop, mode: "condensed" })}
          />
          <BedSVG
            title="Spread · optimal spacing"
            width={width}
            depth={depth}
            crops={chosen}
            weights={weights}
            quantity={quantity}
            mode="spread"
            active={mode === "spread"}
            tier={tier}
            selectedId={selectedPlant?.mode === "spread" ? selectedPlant.id : null}
            onSelect={(id, crop) => setSelectedPlant({ id, crop, mode: "spread" })}
          />
        </div>
        {selectedPlant && (
          <PlantDetail
            crop={selectedPlant.crop}
            mode={selectedPlant.mode}
            tier={tier}
            onClose={() => setSelectedPlant(null)}
          />
        )}
        <RotationGantt crops={chosen} weights={weights} />
      </div>

      {/* Right: live metrics */}
      <aside className="flex flex-col gap-4">
        <YieldPanel
          crops={chosen}
          weights={weights}
          width={width}
          depth={depth}
          mode={mode}
          tier={tier}
        />
        <ResourcePanel crops={chosen} weights={weights} width={width} depth={depth} mode={mode} />
        <ClimatePanel crops={chosen} weights={weights} />
      </aside>
    </div>
  );
}

/* --------------------------- placement maths --------------------------- */

function computePlacements(
  chosen: Crop[],
  weights: Record<string, number>,
  width: number,
  depth: number,
  quantity: number,
  mode: Mode,
) {
  if (chosen.length === 0) return [];
  const out: { gx: number; gy: number; crop: Crop }[] = [];
  // capacity-first packing: for each crop, place a grid block sized to its share.
  const totalShare = chosen.reduce((s, c) => s + (weights[c.slug] ?? 1 / chosen.length), 0) || 1;
  let cursorX = 0;
  let bandY = 0;
  for (const c of chosen) {
    const share = (weights[c.slug] ?? 1 / chosen.length) / totalShare;
    const spacing = (mode === "condensed" ? c.condensedCm : c.spreadCm) / 100;
    const target = Math.max(1, Math.round(quantity * share));
    let placed = 0;
    // Wrap into rows within the bed; if depth exhausted, just stop.
    while (placed < target && bandY + spacing <= depth) {
      if (cursorX + spacing > width) {
        cursorX = 0;
        bandY += spacing;
        if (bandY + spacing > depth) break;
      }
      out.push({ gx: cursorX + spacing / 2, gy: bandY + spacing / 2, crop: c });
      cursorX += spacing;
      placed += 1;
    }
    // New crop starts on a fresh row to keep bands tidy.
    cursorX = 0;
    bandY += spacing;
  }
  return out;
}

/* --------------------------- bed svg (clickable plants) --------------------------- */

function PlantGlyph({
  cx,
  cy,
  r,
  color,
  selected,
  onClick,
  onHover,
  onLeave,
  label,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  selected: boolean;
  onClick: () => void;
  onHover: () => void;
  onLeave: () => void;
  label: string;
}) {
  // Six leaves arranged radially around a central crown.
  const leaves = Array.from({ length: 6 }).map((_, i) => {
    const a = (i / 6) * Math.PI * 2;
    const lx = cx + Math.cos(a) * r * 0.55;
    const ly = cy + Math.sin(a) * r * 0.55;
    const rot = (a * 180) / Math.PI + 90;
    return (
      <ellipse
        key={i}
        cx={lx}
        cy={ly}
        rx={r * 0.55}
        ry={r * 0.28}
        fill={color}
        opacity={0.72}
        transform={`rotate(${rot} ${lx} ${ly})`}
      />
    );
  });
  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      style={{ cursor: "pointer" }}
    >
      <title>{label}</title>
      {/* halo / soil ring */}
      <circle cx={cx} cy={cy} r={r * 1.5} fill={color} opacity={0.1} />
      {leaves}
      <circle cx={cx} cy={cy} r={r * 0.55} fill={color} opacity={0.95} />
      <circle cx={cx} cy={cy} r={r * 0.22} fill="oklch(0.97 0.005 90 / 0.85)" />
      {selected && (
        <circle
          cx={cx}
          cy={cy}
          r={r * 1.8}
          fill="none"
          stroke="oklch(0.97 0.005 90)"
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
      )}
    </g>
  );
}

function BedSVG({
  title,
  width,
  depth,
  crops: chosen,
  weights,
  quantity,
  mode,
  active,
  tier,
  selectedId,
  onSelect,
}: {
  title: string;
  width: number;
  depth: number;
  crops: Crop[];
  weights: Record<string, number>;
  quantity: number;
  mode: Mode;
  active: boolean;
  tier: EnergyTier;
  selectedId: string | null;
  onSelect: (id: string, crop: Crop) => void;
}) {
  const placements = useMemo(
    () => computePlacements(chosen, weights, width, depth, quantity, mode),
    [chosen, weights, width, depth, quantity, mode],
  );
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  // Render in a 1m grid; viewBox uses metres directly so geometry is honest.
  const padding = 0.4;
  const vbW = width + padding * 2;
  const vbH = depth + padding * 2;

  const totalKg = placements.reduce(
    (s, p) => s + p.crop.yieldKgPerPlant * TIER_OVERHEAD[tier].yieldMultiplier,
    0,
  );

  // Build soil texture stripes
  const stripes = Array.from({ length: Math.floor(depth / 0.5) + 1 }).map((_, i) => (
    <rect
      key={i}
      x={padding}
      y={padding + i * 0.5}
      width={width}
      height={0.05}
      fill="oklch(0.32 0.04 70 / 0.4)"
    />
  ));

  return (
    <motion.div
      animate={{ opacity: active ? 1 : 0.55, scale: active ? 1 : 0.99 }}
      transition={{ type: "spring", duration: 0.45, bounce: 0 }}
      className="rounded-2xl bg-surface p-5 shadow-card"
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            {mode === "condensed" ? "Max density" : "Optimal spacing"}
          </div>
          <h4 className="mt-1 text-base font-medium">{title}</h4>
        </div>
        <div className="text-right font-mono text-[11px] text-muted-foreground">
          <div>PLANTS {placements.length}</div>
          <div>~{totalKg.toFixed(1)}kg / cycle</div>
        </div>
      </div>
      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="block aspect-[4/3] w-full rounded-lg"
          style={{ background: "oklch(0.22 0.04 60)" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* soil bed */}
          <defs>
            <linearGradient id={`soil-${mode}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.36 0.06 60)" />
              <stop offset="100%" stopColor="oklch(0.24 0.05 55)" />
            </linearGradient>
          </defs>
          <rect
            x={padding}
            y={padding}
            width={width}
            height={depth}
            fill={`url(#soil-${mode})`}
            stroke="oklch(0.72 0.17 155 / 0.6)"
            strokeWidth={0.04}
            rx={0.1}
          />
          {stripes}
          {/* metre grid */}
          {Array.from({ length: Math.floor(width) + 1 }).map((_, i) => (
            <line
              key={`vx${i}`}
              x1={padding + i}
              y1={padding}
              x2={padding + i}
              y2={padding + depth}
              stroke="oklch(0.97 0.005 90 / 0.06)"
              strokeWidth={0.02}
            />
          ))}
          {Array.from({ length: Math.floor(depth) + 1 }).map((_, i) => (
            <line
              key={`hy${i}`}
              x1={padding}
              y1={padding + i}
              x2={padding + width}
              y2={padding + i}
              stroke="oklch(0.97 0.005 90 / 0.06)"
              strokeWidth={0.02}
            />
          ))}
          {placements.map((p, i) => {
            const spacing = (mode === "condensed" ? p.crop.condensedCm : p.crop.spreadCm) / 100;
            const r = Math.max(0.08, spacing / 2.4);
            const id = `${p.crop.slug}-${i}`;
            const selected = selectedId === id;
            return (
              <PlantGlyph
                key={id}
                cx={padding + p.gx}
                cy={padding + p.gy}
                r={r}
                color={p.crop.color}
                selected={selected}
                onClick={() => onSelect(id, p.crop)}
                onHover={() => setHoverIdx(i)}
                onLeave={() => setHoverIdx((v) => (v === i ? null : v))}
                label={`${p.crop.name} · ${p.crop.cycleDays}d · ${p.crop.yieldKgPerPlant}kg`}
              />
            );
          })}
          {/* scale bar: 1m */}
          <g>
            <line
              x1={padding}
              y1={vbH - padding * 0.4}
              x2={padding + 1}
              y2={vbH - padding * 0.4}
              stroke="oklch(0.97 0.005 90 / 0.6)"
              strokeWidth={0.04}
            />
            <text
              x={padding + 0.5}
              y={vbH - padding * 0.1}
              textAnchor="middle"
              fontSize={0.18}
              fill="oklch(0.97 0.005 90 / 0.6)"
              fontFamily="var(--font-mono)"
            >
              1m
            </text>
          </g>
        </svg>
        {hoverIdx !== null && placements[hoverIdx] && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-background/95 px-3 py-2 font-mono text-[10px] uppercase tracking-wider shadow-border">
            <div className="text-foreground">{placements[hoverIdx].crop.name}</div>
            <div className="text-muted-foreground">
              {mode === "condensed"
                ? placements[hoverIdx].crop.condensedCm
                : placements[hoverIdx].crop.spreadCm}
              cm · {placements[hoverIdx].crop.cycleDays}d ·{" "}
              {placements[hoverIdx].crop.yieldKgPerPlant}kg
            </div>
            <div className="mt-1 text-primary">Click for detail</div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* --------------------------- plant detail card --------------------------- */

function PlantDetail({
  crop,
  mode,
  tier,
  onClose,
}: {
  crop: Crop;
  mode: Mode;
  tier: EnergyTier;
  onClose: () => void;
}) {
  const spacingCm = mode === "condensed" ? crop.condensedCm : crop.spreadCm;
  const mult = TIER_OVERHEAD[tier].yieldMultiplier;
  const kgPerPlantYear = crop.yieldKgPerPlant * crop.successions * mult;
  const eurPerPlantYear = kgPerPlantYear * crop.marketEurPerKg;
  const waterPerPlantYear = crop.waterLPerWeek * 52;
  const harvestDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + crop.cycleDays);
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  })();
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", duration: 0.45, bounce: 0 }}
      className="rounded-2xl bg-surface p-6 shadow-card"
    >
      <div className="flex items-start gap-5">
        <div
          className="relative grid h-24 w-24 shrink-0 place-items-center rounded-xl"
          style={{ backgroundColor: `${crop.color}33` }}
        >
          <svg viewBox="-1 -1 2 2" className="h-20 w-20">
            <PlantGlyph
              cx={0}
              cy={0}
              r={0.6}
              color={crop.color}
              selected={false}
              onClick={() => {}}
              onHover={() => {}}
              onLeave={() => {}}
              label={crop.name}
            />
          </svg>
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                {crop.family}
              </div>
              <h3 className="mt-1 font-display text-3xl leading-none tracking-[-0.02em]">
                {crop.name}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="rounded-full bg-background/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border hover:text-foreground"
            >
              Close
            </button>
          </div>
          <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">
            One plant in {mode === "condensed" ? "condensed" : "spread"} layout occupies a{" "}
            {spacingCm}×{spacingCm} cm cell. In a {tier} greenhouse it yields ~
            {kgPerPlantYear.toFixed(2)} kg over {crop.successions} successions, worth €
            {eurPerPlantYear.toFixed(2)} a year.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
            <Metric label="Spacing" value={`${spacingCm} cm`} />
            <Metric label="Cycle" value={`${crop.cycleDays} d`} />
            <Metric label="Per cycle" value={`${crop.yieldKgPerPlant} kg`} />
            <Metric label="Per year" value={`${kgPerPlantYear.toFixed(2)} kg`} accent />
            <Metric label="Revenue / yr" value={`€ ${eurPerPlantYear.toFixed(2)}`} accent />
            <Metric label="Water / yr" value={`${waterPerPlantYear.toFixed(0)} L`} />
            <Metric label="DLI" value={`${crop.dliMolM2Day} mol`} />
            <Metric label="Temp band" value={`${crop.tempMinC}–${crop.tempMaxC}°C`} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span>
              <Sun size={11} weight="bold" className="mr-1 inline" />
              Successions: <span className="text-foreground">{crop.successions}/yr</span>
            </span>
            <span>
              <Drop size={11} weight="bold" className="mr-1 inline" />
              Water: <span className="text-foreground">{crop.waterLPerWeek} L/wk</span>
            </span>
            <span>
              <CurrencyEur size={11} weight="bold" className="mr-1 inline" />
              Market: <span className="text-foreground">€ {crop.marketEurPerKg}/kg</span>
            </span>
            <span>
              <Plant size={11} weight="bold" className="mr-1 inline" />
              First harvest: <span className="text-foreground">{harvestDate}</span>
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* --------------------------- yield + economics --------------------------- */

function computeYield(
  chosen: Crop[],
  weights: Record<string, number>,
  width: number,
  depth: number,
  mode: Mode,
  tier: EnergyTier,
) {
  const area = width * depth;
  const mult = TIER_OVERHEAD[tier].yieldMultiplier;
  const rows = chosen.map((c) => {
    const spacing = (mode === "condensed" ? c.condensedCm : c.spreadCm) / 100;
    const plantsPerM2 = 1 / (spacing * spacing);
    const cropArea = area * (weights[c.slug] ?? 0);
    const plants = Math.floor(cropArea * plantsPerM2);
    const kgPerCycle = plants * c.yieldKgPerPlant * mult;
    const cyclesPerYear = c.successions;
    const kgYear = kgPerCycle * cyclesPerYear;
    const revenueYear = kgYear * c.marketEurPerKg;
    return { crop: c, plants, kgPerCycle, cyclesPerYear, kgYear, revenueYear };
  });
  const kgYear = rows.reduce((s, r) => s + r.kgYear, 0);
  const revenueYear = rows.reduce((s, r) => s + r.revenueYear, 0);
  const opex = TIER_OVERHEAD[tier].opexEurPerM2Yr * area;
  const capex = TIER_OVERHEAD[tier].capexEurPerM2 * area;
  const margin = revenueYear - opex;
  const paybackYears = margin > 0 ? capex / margin : Infinity;
  return { rows, kgYear, revenueYear, opex, capex, margin, paybackYears, area };
}

function YieldPanel({
  crops: chosen,
  weights,
  width,
  depth,
  mode,
  tier,
}: {
  crops: Crop[];
  weights: Record<string, number>;
  width: number;
  depth: number;
  mode: Mode;
  tier: EnergyTier;
}) {
  const y = useMemo(
    () => computeYield(chosen, weights, width, depth, mode, tier),
    [chosen, weights, width, depth, mode, tier],
  );
  return (
    <Panel title="Yield" eyebrow="Annualised" icon={<ChartLineUp size={11} weight="bold" />}>
      <div className="grid grid-cols-2 gap-2">
        <Metric label="Mass / yr" value={`${y.kgYear.toFixed(0)} kg`} />
        <Metric label="Revenue" value={`€ ${y.revenueYear.toFixed(0)}`} accent />
        <Metric label="OPEX" value={`€ ${y.opex.toFixed(0)}`} />
        <Metric label="Margin" value={`€ ${y.margin.toFixed(0)}`} />
        <Metric label="CAPEX" value={`€ ${y.capex.toFixed(0)}`} />
        <Metric
          label="Payback"
          value={Number.isFinite(y.paybackYears) ? `${y.paybackYears.toFixed(1)} yr` : "—"}
        />
      </div>
      <div className="mt-4 space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Per crop
        </div>
        {y.rows.length === 0 && (
          <p className="text-xs text-muted-foreground">Add at least one crop to model yield.</p>
        )}
        {y.rows.map((r) => (
          <div key={r.crop.slug} className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-2 text-foreground">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: r.crop.color }}
                />
                {r.crop.name}
              </span>
              <span className="font-mono text-muted-foreground">
                {r.kgYear.toFixed(0)} kg · € {r.revenueYear.toFixed(0)}
              </span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-background/60">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${y.revenueYear > 0 ? (r.revenueYear / y.revenueYear) * 100 : 0}%`,
                  backgroundColor: r.crop.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/* --------------------------- resource use --------------------------- */

function ResourcePanel({
  crops: chosen,
  weights,
  width,
  depth,
  mode,
}: {
  crops: Crop[];
  weights: Record<string, number>;
  width: number;
  depth: number;
  mode: Mode;
}) {
  const area = width * depth;
  const totals = chosen.reduce(
    (acc, c) => {
      const spacing = (mode === "condensed" ? c.condensedCm : c.spreadCm) / 100;
      const plantsPerM2 = 1 / (spacing * spacing);
      const cropArea = area * (weights[c.slug] ?? 0);
      const plants = Math.floor(cropArea * plantsPerM2);
      acc.waterWeek += plants * c.waterLPerWeek;
      acc.dliAvg += (c.dliMolM2Day * (weights[c.slug] ?? 0));
      return acc;
    },
    { waterWeek: 0, dliAvg: 0 },
  );
  return (
    <Panel title="Resources" eyebrow="Demand" icon={<Drop size={11} weight="bold" />}>
      <div className="grid grid-cols-2 gap-2">
        <Metric label="Water / wk" value={`${totals.waterWeek.toFixed(0)} L`} />
        <Metric label="Water / yr" value={`${(totals.waterWeek * 52 / 1000).toFixed(1)} m³`} />
        <Metric label="DLI target" value={`${totals.dliAvg.toFixed(1)} mol/m²/d`} />
        <Metric label="Bed area" value={`${area.toFixed(1)} m²`} />
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Water demand assumes vegetative-stage transpiration with closed-loop recirculation.
        DLI averages across the selected mix; pair with the solar map at <code>/solar</code> to
        verify on-site light budget.
      </p>
    </Panel>
  );
}

/* --------------------------- climate window --------------------------- */

function ClimatePanel({
  crops: chosen,
  weights,
}: {
  crops: Crop[];
  weights: Record<string, number>;
}) {
  if (chosen.length === 0)
    return (
      <Panel title="Climate" eyebrow="Windows" icon={<Thermometer size={11} weight="bold" />}>
        <p className="text-xs text-muted-foreground">Pick crops to see compatible temperatures.</p>
      </Panel>
    );
  const minOverlap = Math.max(...chosen.map((c) => c.tempMinC));
  const maxOverlap = Math.min(...chosen.map((c) => c.tempMaxC));
  const compatible = minOverlap < maxOverlap;
  const weightedNicheMin =
    chosen.reduce((s, c) => s + c.tempMinC * (weights[c.slug] ?? 0), 0) || 0;
  const weightedNicheMax =
    chosen.reduce((s, c) => s + c.tempMaxC * (weights[c.slug] ?? 0), 0) || 0;
  return (
    <Panel title="Climate" eyebrow="Windows" icon={<Thermometer size={11} weight="bold" />}>
      <div className="grid grid-cols-2 gap-2">
        <Metric
          label="Overlap"
          value={compatible ? `${minOverlap}–${maxOverlap} °C` : "none"}
          accent={compatible}
        />
        <Metric
          label="Weighted niche"
          value={`${weightedNicheMin.toFixed(0)}–${weightedNicheMax.toFixed(0)} °C`}
        />
      </div>
      <div className="mt-4 space-y-2">
        {chosen.map((c) => (
          <div key={c.slug}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-foreground">{c.name}</span>
              <span className="font-mono text-muted-foreground">
                {c.tempMinC}–{c.tempMaxC} °C
              </span>
            </div>
            <div className="relative mt-1 h-1.5 rounded-full bg-background/60">
              <div
                className="absolute top-0 h-full rounded-full"
                style={{
                  left: `${(c.tempMinC / 35) * 100}%`,
                  width: `${((c.tempMaxC - c.tempMinC) / 35) * 100}%`,
                  backgroundColor: c.color,
                  opacity: 0.85,
                }}
              />
            </div>
          </div>
        ))}
      </div>
      {!compatible && (
        <p className="mt-3 rounded-md bg-background/60 px-3 py-2 text-[11px] text-amber-200 shadow-border">
          Selected mix has no shared temperature band. Split into separate beds or compartments.
        </p>
      )}
    </Panel>
  );
}

/* --------------------------- gantt --------------------------- */

function RotationGantt({
  crops: chosen,
  weights,
}: {
  crops: Crop[];
  weights: Record<string, number>;
}) {
  const weeks = 52;
  if (chosen.length === 0)
    return (
      <div className="rounded-2xl bg-surface p-6 text-sm text-muted-foreground shadow-card">
        Pick at least one crop to see the rotation calendar.
      </div>
    );
  const rows = chosen.map((c) => {
    const cycleWeeks = Math.max(2, Math.round(c.cycleDays / 7));
    const seedings: { start: number; end: number; n: number }[] = [];
    let cursor = 0;
    let n = 1;
    while (cursor < weeks) {
      seedings.push({
        start: cursor,
        end: Math.min(weeks, cursor + cycleWeeks),
        n: n++,
      });
      cursor += Math.max(2, Math.floor(cycleWeeks / 2));
    }
    return { crop: c, cycleWeeks, seedings, share: weights[c.slug] ?? 0 };
  });

  return (
    <div className="rounded-2xl bg-surface p-6 shadow-card">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            Yearly rotation
          </div>
          <h4 className="mt-1 text-lg font-medium tracking-[-0.02em]">
            Seeding schedule for 100% annual coverage
          </h4>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          52 weeks
        </div>
      </div>
      <div className="mt-6 overflow-x-auto">
        <div className="min-w-[720px]">
          <div className="grid pl-40" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
            {Array.from({ length: weeks }).map((_, i) => (
              <div
                key={i}
                className="font-mono text-[9px] text-muted-foreground"
                style={{ opacity: i % 4 === 0 ? 1 : 0 }}
              >
                W{i + 1}
              </div>
            ))}
          </div>
          <div className="mt-2 space-y-2">
            {rows.map((r) => (
              <div
                key={r.crop.slug}
                className="grid items-center"
                style={{ gridTemplateColumns: `160px 1fr` }}
              >
                <div className="pr-4">
                  <div className="text-sm text-foreground">{r.crop.name}</div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {r.cycleWeeks}w cycle · {(r.share * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="relative h-7 rounded-md bg-background/40 shadow-border">
                  {r.seedings.map((s, i) => (
                    <div
                      key={i}
                      className="absolute top-1 bottom-1 rounded-sm"
                      style={{
                        left: `${(s.start / weeks) * 100}%`,
                        width: `${((s.end - s.start) / weeks) * 100}%`,
                        backgroundColor: r.crop.color,
                        opacity: 0.85,
                      }}
                      title={`Sow ${r.crop.name} #${s.n} W${s.start + 1}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Bars are successive sowings from seed to first harvest. Overlap keeps the bed in
        continuous production through the year.
      </p>
    </div>
  );
}

/* --------------------------- primitives --------------------------- */

function Panel({
  title,
  eyebrow,
  icon,
  children,
}: {
  title: string;
  eyebrow: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          {eyebrow}
        </div>
        {icon && <span className="text-primary">{icon}</span>}
      </div>
      <h3 className="mt-2 font-display text-xl leading-none tracking-[-0.01em]">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NumberField({
  label,
  value,
  setValue,
  min,
  max,
}: {
  label: string;
  value: number;
  setValue: (n: number) => void;
  min: number;
  max: number;
}) {
  return (
    <label className="flex flex-col gap-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => setValue(Math.max(min, Math.min(max, Number(e.target.value) || min)))}
        className="rounded-lg bg-background/60 px-3 py-2 font-display text-base text-foreground shadow-border outline-none focus:shadow-[var(--shadow-border),0_0_0_2px_oklch(0.72_0.17_155/0.35)]"
      />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-background/60 px-3 py-2 shadow-border">
      <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="font-display text-base text-foreground">{value}</div>
    </div>
  );
}

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div
      className="rounded-lg bg-background/60 px-3 py-2 shadow-border"
      style={accent ? { boxShadow: "0 0 0 1px oklch(0.72 0.17 155 / 0.45)" } : undefined}
    >
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div
        className="font-display text-base"
        style={{ color: accent ? "var(--color-primary)" : "var(--color-foreground)" }}
      >
        {value}
      </div>
    </div>
  );
}
