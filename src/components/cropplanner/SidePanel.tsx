import { useMemo, useState } from "react";
import { usePlannerStore } from "@/store/plannerStore";
import { plantBySlug, plants } from "@/data/plants";
import { findRelations } from "@/data/companions";
import { timelineFor, weekTasks, yieldFor } from "@/lib/plannerCalendar";
import { STRINGS } from "./i18n";
import {
  CaretDoubleRight,
  CaretDoubleLeft,
  Thermometer,
  Drop,
  Sun,
  Plant as PlantIcon,
  CurrencyEur,
  CheckCircle,
  Warning,
  BookOpen,
} from "@phosphor-icons/react";

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export function SidePanel() {
  const open = usePlannerStore((s) => s.panelOpen);
  const setOpen = usePlannerStore((s) => s.setPanelOpen);
  const tab = usePlannerStore((s) => s.sidePanel);
  const setTab = usePlannerStore((s) => s.setSidePanel);
  const language = usePlannerStore((s) => s.language);
  const t = STRINGS[language];

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute right-0 top-1/2 z-20 -translate-y-1/2 rounded-l-xl bg-surface px-1.5 py-3 shadow-card"
        aria-label="Open details"
      >
        <CaretDoubleLeft size={14} weight="bold" />
      </button>
    );
  }

  return (
    <aside className="flex h-full w-[300px] shrink-0 flex-col rounded-2xl bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border/40 px-2 py-1.5">
        <div className="flex gap-1">
          {(["details", "calendar", "economics", "journal"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${
                tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t[k]}
            </button>
          ))}
        </div>
        <button
          onClick={() => setOpen(false)}
          className="rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <CaretDoubleRight size={12} weight="bold" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {tab === "details" && <DetailsTab />}
        {tab === "calendar" && <CalendarTab />}
        {tab === "economics" && <EconomicsTab />}
        {tab === "journal" && <JournalTab />}
      </div>
    </aside>
  );
}

function DetailsTab() {
  const language = usePlannerStore((s) => s.language);
  const t = STRINGS[language];
  const selectedIds = usePlannerStore((s) => s.selectedIds);
  const year = usePlannerStore((s) => s.year);
  const crops = usePlannerStore((s) => s.cropsByYear[year] ?? []);
  const hovered = usePlannerStore((s) => s.hoveredSlug);
  const selectedSlug =
    crops.find((c) => c.id === selectedIds[0])?.slug ?? hovered ?? "cherry-tomato";
  const plant = plantBySlug(selectedSlug);
  if (!plant) return <p className="text-xs text-muted-foreground">{t.nothingHere}</p>;

  const rels = findRelations(plant.slug);
  const good = rels.filter((r) => r.relation === "companion");
  const bad = rels.filter((r) => r.relation === "antagonist");

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="h-8 w-8 rounded-full" style={{ background: plant.color }} />
        <div className="min-w-0">
          <div className="font-display text-lg leading-none">
            {language === "en" ? plant.name : plant.nameRO}
          </div>
          <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            {plant.family} · {plant.scientific ?? ""}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat icon={<Thermometer size={10} />} label="Day" value={`${plant.optimalTempDayC[0]}–${plant.optimalTempDayC[1]}°C`} />
        <Stat icon={<Thermometer size={10} />} label="Night" value={`${plant.optimalTempNightC[0]}–${plant.optimalTempNightC[1]}°C`} />
        <Stat icon={<Drop size={10} />} label="Humidity" value={`${plant.optimalHumidity[0]}–${plant.optimalHumidity[1]}%`} />
        <Stat icon={<Sun size={10} />} label="Light" value={`${plant.lightHoursMin}h+`} />
        <Stat icon={<PlantIcon size={10} />} label={t.spacing} value={`${plant.spacingCm}×${plant.rowSpacingCm} cm`} />
        <Stat icon={<CurrencyEur size={10} />} label={t.revenue} value={`€${plant.revenueEurPerSqm[0]}–${plant.revenueEurPerSqm[1]}/m²`} />
      </div>

      <div>
        <div className="font-mono text-[9px] uppercase tracking-wider text-primary">{t.cycle}</div>
        <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-background/60">
          <div className="bg-emerald-400/70" style={{ width: "20%" }} />
          <div className="bg-amber-300/70" style={{ width: "40%" }} />
          <div className="bg-rose-400/70" style={{ width: "40%" }} />
        </div>
        <div className="mt-1 flex justify-between font-mono text-[9px] text-muted-foreground">
          <span>sow</span>
          <span>transplant</span>
          <span>harvest</span>
        </div>
      </div>

      {plant.waterNote && (
        <Card title="Water">
          <p className="text-[11.5px] leading-snug">{plant.waterNote}</p>
        </Card>
      )}

      {good.length > 0 && (
        <Card title={t.companions} accent="emerald">
          <ul className="space-y-1">
            {good.map((r) => {
              const op = plantBySlug(r.other);
              return (
                <li key={r.other} className="flex items-start gap-1.5 text-[11px]">
                  <CheckCircle size={11} weight="fill" className="mt-0.5 text-emerald-400" />
                  <span>
                    <b>{op?.name ?? r.other}</b> — {r.reason}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {bad.length > 0 && (
        <Card title={t.avoid} accent="rose">
          <ul className="space-y-1">
            {bad.map((r) => {
              const op = plantBySlug(r.other);
              return (
                <li key={r.other} className="flex items-start gap-1.5 text-[11px]">
                  <Warning size={11} weight="fill" className="mt-0.5 text-rose-400" />
                  <span>
                    <b>{op?.name ?? r.other}</b> — {r.reason}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {plant.risks.length > 0 && (
        <Card title={t.risks}>
          <ul className="list-disc space-y-0.5 pl-4 text-[11px]">
            {plant.risks.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>
      )}

      {plant.keyDifference && (
        <Card title="Key difference">
          <p className="text-[11px]">{plant.keyDifference}</p>
        </Card>
      )}

      {plant.research && (
        <Card title={t.research}>
          <p className="flex items-start gap-1 text-[10.5px] italic text-muted-foreground">
            <BookOpen size={10} className="mt-0.5" /> {plant.research}
          </p>
        </Card>
      )}
    </div>
  );
}

function CalendarTab() {
  const year = usePlannerStore((s) => s.year);
  const crops = usePlannerStore((s) => s.cropsByYear[year] ?? []);
  const language = usePlannerStore((s) => s.language);
  const t = STRINGS[language];

  if (crops.length === 0) return <p className="text-xs text-muted-foreground">{t.noCrops}</p>;

  const Y = new Date().getFullYear();
  const dayOf = (d: Date) => {
    const start = new Date(Y, 0, 1).getTime();
    return Math.max(0, Math.min(364, Math.round((d.getTime() - start) / 86_400_000)));
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-12 gap-px font-mono text-[9px] uppercase text-muted-foreground">
        {MONTHS.map((m, i) => (
          <div key={i} className="text-center">{m}</div>
        ))}
      </div>
      <div className="space-y-1.5">
        {crops.map((c) => {
          const tl = timelineFor(c);
          if (!tl) return null;
          const left = (dayOf(tl.sow) / 365) * 100;
          const transplantLeft = (dayOf(tl.transplant) / 365) * 100;
          const harvestLeft = (dayOf(tl.firstHarvest) / 365) * 100;
          const endLeft = (dayOf(tl.harvestEnd) / 365) * 100;
          return (
            <div key={c.id} className="space-y-0.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                <span className="h-2 w-2 rounded-full" style={{ background: tl.plant.color }} />
                <span className="truncate">{tl.plant.name}</span>
                <span className="ml-auto text-muted-foreground">Bed {c.bedId}</span>
              </div>
              <div className="relative h-2 rounded-full bg-background/50">
                <div
                  className="absolute h-2 rounded-l-full bg-emerald-400/70"
                  style={{ left: `${left}%`, width: `${Math.max(1, transplantLeft - left)}%` }}
                />
                <div
                  className="absolute h-2"
                  style={{
                    left: `${transplantLeft}%`,
                    width: `${Math.max(1, harvestLeft - transplantLeft)}%`,
                    background: tl.plant.color,
                  }}
                />
                <div
                  className="absolute h-2 rounded-r-full bg-amber-300/80"
                  style={{ left: `${harvestLeft}%`, width: `${Math.max(1, endLeft - harvestLeft)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EconomicsTab() {
  const year = usePlannerStore((s) => s.year);
  const crops = usePlannerStore((s) => s.cropsByYear[year] ?? []);
  const totals = useMemo(() => {
    let kg = 0;
    let rev = 0;
    const byFamily: Record<string, number> = {};
    for (const c of crops) {
      const y = yieldFor(c);
      kg += y.kg;
      rev += y.revenue;
      const p = plantBySlug(c.slug);
      if (p) byFamily[p.family] = (byFamily[p.family] ?? 0) + y.revenue;
    }
    return { kg, rev, byFamily };
  }, [crops]);

  const families = Object.entries(totals.byFamily).sort((a, b) => b[1] - a[1]);
  const max = families[0]?.[1] ?? 1;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <Big label="Plants" value={crops.length.toString()} />
        <Big label="Yield" value={`${totals.kg.toFixed(1)} kg`} />
        <Big label="Revenue" value={`€${totals.rev.toFixed(0)}`} />
        <Big label="€/m²" value={`€${(totals.rev / 100).toFixed(1)}`} />
      </div>
      <div>
        <div className="font-mono text-[9px] uppercase tracking-wider text-primary">By family</div>
        <ul className="mt-2 space-y-1">
          {families.length === 0 && (
            <li className="text-xs text-muted-foreground">No plants placed yet.</li>
          )}
          {families.map(([fam, rev]) => (
            <li key={fam}>
              <div className="flex items-center justify-between text-[11px]">
                <span>{fam}</span>
                <span className="font-mono">€{rev.toFixed(0)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-background/50">
                <div
                  className="h-1.5 rounded-full bg-primary"
                  style={{ width: `${(rev / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl bg-background/40 p-2 text-[10.5px] leading-snug text-muted-foreground">
        Greenhouse benchmark: PasiSera targets €25–40/m² annually across a Tier 1 layout.
        Add a Tier 2 sensor package to compound succession revenue.
      </div>
    </div>
  );
}

function JournalTab() {
  const year = usePlannerStore((s) => s.year);
  const crops = usePlannerStore((s) => s.cropsByYear[year] ?? []);
  const tasks = useMemo(() => weekTasks(crops, new Date()), [crops]);
  if (tasks.length === 0) {
    return <p className="text-xs text-muted-foreground">No tasks for the next 7 days.</p>;
  }
  return (
    <ul className="space-y-2">
      {tasks.map((task, i) => (
        <li key={i} className="flex items-start gap-2 rounded-lg bg-background/40 p-2 text-[11.5px] shadow-border">
          <span className="mt-0.5 h-2 w-2 rounded-full" style={{ background: task.plant.color }} />
          <div className="min-w-0 flex-1">
            <div className="leading-snug">{task.note}</div>
            <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {task.date.toLocaleDateString()} · {task.kind}
            </div>
          </div>
          <input type="checkbox" className="mt-1 h-3.5 w-3.5 accent-primary" />
        </li>
      ))}
    </ul>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg bg-background/40 px-2 py-1.5 shadow-border">
      <div className="flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-0.5 text-[12px]">{value}</div>
    </div>
  );
}

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-background/40 px-2 py-2 shadow-border">
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-display text-xl leading-none tracking-tight">{value}</div>
    </div>
  );
}

function Card({
  title,
  children,
  accent,
}: {
  title: string;
  children: React.ReactNode;
  accent?: "emerald" | "rose";
}) {
  const border =
    accent === "emerald" ? "ring-1 ring-emerald-500/30" : accent === "rose" ? "ring-1 ring-rose-500/30" : "";
  return (
    <div className={`rounded-xl bg-background/40 p-2.5 shadow-border ${border}`}>
      <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-primary">{title}</div>
      {children}
    </div>
  );
}
