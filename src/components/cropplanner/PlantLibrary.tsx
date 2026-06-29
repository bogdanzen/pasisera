import { useMemo, useState } from "react";
import { plants, type PlantCategory } from "@/data/plants";
import { usePlannerStore } from "@/store/plannerStore";
import { MagnifyingGlass, DotsSixVertical, CaretDoubleLeft, CaretDoubleRight } from "@phosphor-icons/react";

const TABS: PlantCategory[] = ["Vegetables", "Herbs", "Fruits", "Flowers", "Microgreens"];

export function PlantLibrary({ onSelect }: { onSelect: (slug: string) => void }) {
  const sidebarOpen = usePlannerStore((s) => s.sidebarOpen);
  const setSidebarOpen = usePlannerStore((s) => s.setSidebarOpen);
  const setHovered = usePlannerStore((s) => s.setHovered);
  const language = usePlannerStore((s) => s.language);

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<PlantCategory>("Vegetables");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plants
      .filter((p) => p.category === tab)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.nameRO.toLowerCase().includes(q) ||
          p.family.toLowerCase().includes(q),
      );
  }, [query, tab]);

  if (!sidebarOpen) {
    return (
      <button
        onClick={() => setSidebarOpen(true)}
        className="absolute left-0 top-1/2 z-20 -translate-y-1/2 rounded-r-xl bg-surface px-1.5 py-3 shadow-card"
        aria-label="Open library"
      >
        <CaretDoubleRight size={14} weight="bold" />
      </button>
    );
  }

  return (
    <aside className="flex h-full w-[260px] shrink-0 flex-col rounded-2xl bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border/40 px-3 py-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          {language === "en" ? "Plant library" : "Bibliotecă plante"}
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded p-1 text-muted-foreground hover:text-foreground"
        >
          <CaretDoubleLeft size={12} weight="bold" />
        </button>
      </div>
      <div className="px-3 pt-3">
        <label className="flex items-center gap-2 rounded-lg bg-background/60 px-2 py-1.5 shadow-border">
          <MagnifyingGlass size={12} weight="bold" className="text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={language === "en" ? "Search" : "Caută"}
            className="w-full bg-transparent text-xs focus:outline-none"
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-1 px-3 pt-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider shadow-border ${
              tab === t ? "bg-primary text-primary-foreground" : "bg-background/40 text-muted-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <ul className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 && (
          <li className="px-2 py-4 text-xs text-muted-foreground">No plants in this view.</li>
        )}
        {filtered.map((p) => {
          const revEur = (p.revenueEurPerSqm[0] + p.revenueEurPerSqm[1]) / 2;
          return (
            <li key={p.slug}>
              <button
                draggable
                onDragStart={(e) => {
                  e.dataTransfer?.setData("text/plain", p.slug);
                  if (e.dataTransfer) e.dataTransfer.effectAllowed = "copy";
                }}
                onMouseEnter={() => setHovered(p.slug)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelect(p.slug)}
                className="group flex w-full cursor-grab items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-background/60 active:cursor-grabbing"
              >
                <span
                  className="h-6 w-6 shrink-0 rounded-full"
                  style={{ background: p.color }}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] leading-tight">
                    {language === "en" ? p.name : p.nameRO}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                    {p.spacingCm}cm · {p.daysToMaturity}d · €{revEur.toFixed(0)}/m²
                  </div>
                </div>
                <DotsSixVertical
                  size={12}
                  weight="bold"
                  className="text-muted-foreground opacity-0 group-hover:opacity-100"
                />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-border/40 px-3 py-2 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        Drag onto a bed
      </div>
    </aside>
  );
}
