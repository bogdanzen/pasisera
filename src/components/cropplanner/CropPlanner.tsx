import { useEffect, useRef, useState } from "react";
import { PlannerCanvas } from "./PlannerCanvas";
import { PlantLibrary } from "./PlantLibrary";
import { SidePanel } from "./SidePanel";
import { AskPasisera } from "./AskPasisera";
import { usePlannerStore } from "@/store/plannerStore";
import { TEMPLATES } from "@/data/plannerTemplates";
import { plantBySlug } from "@/data/plants";
import { ROTATION_EXCLUSION_YEARS } from "@/data/rotation";
import {
  Cursor,
  Hand,
  Leaf,
  Square,
  Ruler,
  ArrowCounterClockwise,
  ArrowClockwise,
  GridFour,
  Magnet,
  Plus,
  Minus,
  FloppyDisk,
  DownloadSimple,
  Translate,
  Printer,
} from "@phosphor-icons/react";

export function CropPlanner({ embedded = false }: { embedded?: boolean }) {
  const wrap = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  const tool = usePlannerStore((s) => s.tool);
  const setTool = usePlannerStore((s) => s.setTool);
  const zoom = usePlannerStore((s) => s.zoom);
  const setZoom = usePlannerStore((s) => s.setZoom);
  const snap = usePlannerStore((s) => s.snap);
  const setSnap = usePlannerStore((s) => s.setSnap);
  const showGrid = usePlannerStore((s) => s.showGrid);
  const setShowGrid = usePlannerStore((s) => s.setShowGrid);
  const undo = usePlannerStore((s) => s.undo);
  const redo = usePlannerStore((s) => s.redo);
  const year = usePlannerStore((s) => s.year);
  const setYear = usePlannerStore((s) => s.setYear);
  const cloneYear = usePlannerStore((s) => s.cloneYear);
  const language = usePlannerStore((s) => s.language);
  const setLanguage = usePlannerStore((s) => s.setLanguage);
  const beds = usePlannerStore((s) => s.beds);
  const cropsByYear = usePlannerStore((s) => s.cropsByYear);
  const crops = cropsByYear[year] ?? [];
  const loadCrops = usePlannerStore((s) => s.loadCrops);
  const exportJSON = usePlannerStore((s) => s.exportJSON);
  const importJSON = usePlannerStore((s) => s.importJSON);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // rotation warnings: families repeated within exclusion window
  const rotationWarnings = (() => {
    const out: string[] = [];
    for (const bed of beds) {
      const here = crops.filter((c) => c.bedId === bed.id);
      for (const c of here) {
        const p = plantBySlug(c.slug);
        if (!p) continue;
        const ex = ROTATION_EXCLUSION_YEARS[p.family];
        if (!ex) continue;
        for (let y = Math.max(1, year - ex); y < year; y++) {
          const past = (cropsByYear[y] ?? []).filter((pc) => pc.bedId === bed.id);
          if (past.some((pc) => plantBySlug(pc.slug)?.family === p.family)) {
            out.push(`${p.family} repeated in Bed ${bed.id} within ${ex}y window`);
            break;
          }
        }
      }
    }
    return Array.from(new Set(out));
  })();

  function applyTemplate(slug: string) {
    const tpl = TEMPLATES.find((t) => t.slug === slug);
    if (!tpl) return;
    const out: typeof crops = [];
    for (const item of tpl.plantings) {
      const p = plantBySlug(item.slug);
      if (!p) continue;
      const bed = beds.find((b) => b.id === item.bed);
      if (!bed) continue;
      const stepY = p.spacingCm / 100;
      let placed = 0;
      let y = bed.y + stepY / 2;
      while (placed < item.quantity && y + stepY / 2 <= bed.y + bed.depth) {
        const x = bed.x + bed.width / 2;
        out.push({
          id: Math.random().toString(36).slice(2, 10),
          slug: p.slug,
          bedId: bed.id,
          x,
          y,
          sowDate: new Date().toISOString().slice(0, 10),
        });
        y += stepY;
        placed++;
      }
    }
    loadCrops(year, out);
  }

  function handleExport() {
    const data = exportJSON();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pasisera-planner.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      importJSON(text);
    };
    input.click();
  }

  const root = embedded ? "relative h-full w-full" : "fixed inset-0 top-16 z-0 bg-background";

  return (
    <div className={root}>
      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 border-b border-border/40 bg-background/85 px-3 py-2 backdrop-blur">
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          PasiSera crop planner
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">10 × 20 m · Tier 1</span>

        <div className="ml-3 flex items-center gap-1">
          <ToolBtn icon={<Cursor size={12} weight="bold" />} active={tool === "select"} onClick={() => setTool("select")} label="Select" />
          <ToolBtn icon={<Hand size={12} weight="bold" />} active={tool === "pan"} onClick={() => setTool("pan")} label="Pan" />
          <ToolBtn icon={<Leaf size={12} weight="bold" />} active={tool === "plant"} onClick={() => setTool("plant")} label="Plant" />
          <ToolBtn icon={<Square size={12} weight="bold" />} active={tool === "bed"} onClick={() => setTool("bed")} label="Bed" />
          <ToolBtn icon={<Ruler size={12} weight="bold" />} active={tool === "measure"} onClick={() => setTool("measure")} label="Measure" />
        </div>

        <div className="mx-2 h-5 w-px bg-border" />
        <button onClick={undo} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Undo">
          <ArrowCounterClockwise size={12} weight="bold" />
        </button>
        <button onClick={redo} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Redo">
          <ArrowClockwise size={12} weight="bold" />
        </button>
        <button onClick={() => setShowGrid(!showGrid)} className={`rounded p-1 ${showGrid ? "text-primary" : "text-muted-foreground"}`} title="Grid">
          <GridFour size={12} weight="bold" />
        </button>
        <button onClick={() => setSnap(!snap)} className={`rounded p-1 ${snap ? "text-primary" : "text-muted-foreground"}`} title="Snap">
          <Magnet size={12} weight="bold" />
        </button>

        <div className="mx-2 h-5 w-px bg-border" />
        <div className="flex items-center gap-0.5 rounded-full bg-background/60 px-1.5 py-0.5 shadow-border">
          <button onClick={() => setZoom(zoom / 1.15)} className="p-0.5"><Minus size={10} /></button>
          <span className="font-mono text-[10px] tabular-nums">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(zoom * 1.15)} className="p-0.5"><Plus size={10} /></button>
        </div>

        <div className="mx-2 h-5 w-px bg-border" />
        <span className="font-mono text-[10px] text-muted-foreground">Year</span>
        {[1, 2, 3, 4].map((y) => (
          <button
            key={y}
            onClick={() => setYear(y as 1 | 2 | 3 | 4)}
            className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
              year === y ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {y}
          </button>
        ))}
        {year < 4 && (
          <button
            onClick={() => cloneYear(year, year + 1)}
            className="rounded-full px-2 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
            title="Clone to next year"
          >
            ⤳
          </button>
        )}

        <div className="ml-auto flex items-center gap-1">
          <select
            onChange={(e) => e.target.value && applyTemplate(e.target.value)}
            className="rounded-md bg-background/60 px-2 py-1 font-mono text-[10px] shadow-border focus:outline-none"
            defaultValue=""
          >
            <option value="">Template…</option>
            {TEMPLATES.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
          <button onClick={() => setLanguage(language === "en" ? "ro" : "en")} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Language">
            <Translate size={12} weight="bold" />
          </button>
          <button onClick={handleImport} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Import">
            <FloppyDisk size={12} weight="bold" />
          </button>
          <button onClick={handleExport} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Export">
            <DownloadSimple size={12} weight="bold" />
          </button>
          <button onClick={() => window.print()} className="rounded p-1 text-muted-foreground hover:text-foreground" title="Print">
            <Printer size={12} weight="bold" />
          </button>
        </div>
      </div>

      {rotationWarnings.length > 0 && (
        <div className="absolute left-1/2 top-12 z-20 -translate-x-1/2 rounded-full bg-amber-500/15 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-amber-300 shadow-border">
          {rotationWarnings.join(" · ")}
        </div>
      )}

      {/* Three-panel body */}
      <div className="absolute inset-0 top-11 flex gap-3 p-3 pb-12">
        <PlantLibrary onSelect={() => {}} />
        <div ref={wrap} className="relative min-w-0 flex-1">
          <PlannerCanvas width={size.w} height={size.h} />
        </div>
        <SidePanel />
      </div>

      {/* Bottom bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between border-t border-border/40 bg-background/85 px-3 py-1.5 font-mono text-[10px] text-muted-foreground backdrop-blur">
        <span>10cm grid · {snap ? "snap on" : "free placement"}</span>
        <span>{crops.length} plants placed · Year {year}</span>
        <span>Autosave to this browser</span>
      </div>

      <AskPasisera />
    </div>
  );
}

function ToolBtn({
  icon,
  active,
  onClick,
  label,
}: {
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`grid h-7 w-7 place-items-center rounded-md ${
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
      }`}
    >
      {icon}
    </button>
  );
}
