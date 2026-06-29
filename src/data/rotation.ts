import type { PlantFamily } from "./plants";

/** Years a family should NOT return to the same bed. */
export const ROTATION_EXCLUSION_YEARS: Record<PlantFamily, number> = {
  Nightshade: 3,
  Brassica: 2,
  Cucurbit: 2,
  Allium: 1,
  Root: 1,
  Leaf: 0,
  Herb: 0,
  Legume: 0,
};

/** Suggested next family after a given family. */
export const ROTATION_NEXT: Record<PlantFamily, PlantFamily[]> = {
  Nightshade: ["Legume", "Brassica"],
  Brassica: ["Allium", "Legume"],
  Legume: ["Root", "Brassica"],
  Allium: ["Root", "Cucurbit"],
  Root: ["Legume"],
  Cucurbit: ["Allium", "Legume"],
  Leaf: ["Root", "Allium"],
  Herb: ["Legume"],
};
