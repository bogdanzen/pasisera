import { plantBySlug, type Plant } from "@/data/plants";
import type { PlantedCrop } from "@/store/plannerStore";

export type Phase = "sow" | "transplant" | "grow" | "flower" | "fruit" | "harvest" | "done";

export type Timeline = {
  plant: Plant;
  sow: Date;
  transplant: Date;
  firstHarvest: Date;
  harvestEnd: Date;
};

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function mid([a, b]: [number, number]) {
  return Math.round((a + b) / 2);
}

export function timelineFor(crop: PlantedCrop): Timeline | null {
  const plant = plantBySlug(crop.slug);
  if (!plant) return null;
  const sow = new Date(crop.sowDate);
  if (Number.isNaN(sow.getTime())) return null;
  const transplant = addDays(sow, mid(plant.daysToTransplant));
  const firstHarvest = addDays(transplant, mid(plant.daysToFirstHarvest));
  const harvestWindow = Math.max(14, Math.round(plant.daysToMaturity * 0.6));
  const harvestEnd = addDays(firstHarvest, harvestWindow);
  return { plant, sow, transplant, firstHarvest, harvestEnd };
}

export function phaseAt(t: Timeline, now: Date): Phase {
  if (now < t.sow) return "sow";
  if (now < t.transplant) return "sow";
  if (now < t.firstHarvest) {
    const total = t.firstHarvest.getTime() - t.transplant.getTime();
    const elapsed = now.getTime() - t.transplant.getTime();
    const pct = elapsed / total;
    if (pct < 0.4) return "grow";
    if (pct < 0.7) return "flower";
    return "fruit";
  }
  if (now <= t.harvestEnd) return "harvest";
  return "done";
}

export function phaseLabel(phase: Phase): string {
  switch (phase) {
    case "sow":
      return "SOW";
    case "transplant":
      return "PLANT";
    case "grow":
      return "GROW";
    case "flower":
      return "FLOWER";
    case "fruit":
      return "FRUIT";
    case "harvest":
      return "HARVEST";
    case "done":
      return "DONE";
  }
}

export function weekTasks(crops: PlantedCrop[], now: Date) {
  const oneWeek = 7 * 24 * 3600 * 1000;
  const out: Array<{ kind: Phase; date: Date; cropId: string; plant: Plant; note: string }> = [];
  for (const c of crops) {
    const t = timelineFor(c);
    if (!t) continue;
    for (const [kind, date] of [
      ["sow", t.sow],
      ["transplant", t.transplant],
      ["harvest", t.firstHarvest],
    ] as const) {
      const dt = date.getTime() - now.getTime();
      if (dt >= -oneWeek && dt <= oneWeek) {
        out.push({
          kind,
          date,
          cropId: c.id,
          plant: t.plant,
          note:
            kind === "sow"
              ? `Sow ${t.plant.name} seeds in Bed ${c.bedId}`
              : kind === "transplant"
                ? `Transplant ${t.plant.name} seedlings to Bed ${c.bedId}`
                : `Begin harvesting ${t.plant.name} from Bed ${c.bedId}`,
        });
      }
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function yieldFor(crop: PlantedCrop): { kg: number; revenue: number } {
  const p = plantBySlug(crop.slug);
  if (!p) return { kg: 0, revenue: 0 };
  // Each crop instance occupies its spacing footprint.
  const footprintSqm = (p.spacingCm / 100) * (p.rowSpacingCm / 100);
  const kgMid = (p.yieldKgPerSqm[0] + p.yieldKgPerSqm[1]) / 2;
  const eurMid = (p.revenueEurPerSqm[0] + p.revenueEurPerSqm[1]) / 2;
  return { kg: kgMid * footprintSqm, revenue: eurMid * footprintSqm };
}
