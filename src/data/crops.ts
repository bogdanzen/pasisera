/**
 * Crop catalogue: realistic-ish agriculture numbers.
 * Spacings in centimetres. Cycle in days. Yield in kg per plant per cycle.
 * Water in litres / plant / week at vegetative stage. Light in PAR DLI mol/m²/d.
 * Temperature window in °C. Market price is wholesale EU avg, EUR / kg.
 */
export type Crop = {
  slug: string;
  name: string;
  family: string;
  condensedCm: number;
  spreadCm: number;
  cycleDays: number;
  yieldKgPerPlant: number;
  waterLPerWeek: number;
  dliMolM2Day: number;
  tempMinC: number;
  tempMaxC: number;
  marketEurPerKg: number;
  successions: number; // healthy successions per year in a heated greenhouse
  color: string;
};

export const crops: Crop[] = [
  {
    slug: "tomato-roma",
    name: "Tomato (Roma)",
    family: "Solanaceae",
    condensedCm: 45,
    spreadCm: 60,
    cycleDays: 95,
    yieldKgPerPlant: 4.5,
    waterLPerWeek: 12,
    dliMolM2Day: 22,
    tempMinC: 18,
    tempMaxC: 27,
    marketEurPerKg: 2.4,
    successions: 2,
    color: "oklch(0.65 0.18 25)",
  },
  {
    slug: "lettuce-romaine",
    name: "Lettuce (Romaine)",
    family: "Asteraceae",
    condensedCm: 20,
    spreadCm: 30,
    cycleDays: 55,
    yieldKgPerPlant: 0.45,
    waterLPerWeek: 2.5,
    dliMolM2Day: 14,
    tempMinC: 10,
    tempMaxC: 22,
    marketEurPerKg: 3.1,
    successions: 6,
    color: "oklch(0.78 0.16 140)",
  },
  {
    slug: "cucumber",
    name: "Cucumber",
    family: "Cucurbitaceae",
    condensedCm: 40,
    spreadCm: 55,
    cycleDays: 70,
    yieldKgPerPlant: 3.2,
    waterLPerWeek: 14,
    dliMolM2Day: 20,
    tempMinC: 18,
    tempMaxC: 30,
    marketEurPerKg: 1.9,
    successions: 3,
    color: "oklch(0.7 0.14 145)",
  },
  {
    slug: "pepper-bell",
    name: "Bell Pepper",
    family: "Solanaceae",
    condensedCm: 35,
    spreadCm: 50,
    cycleDays: 85,
    yieldKgPerPlant: 1.8,
    waterLPerWeek: 9,
    dliMolM2Day: 20,
    tempMinC: 18,
    tempMaxC: 28,
    marketEurPerKg: 3.4,
    successions: 2,
    color: "oklch(0.72 0.18 70)",
  },
  {
    slug: "basil",
    name: "Basil",
    family: "Lamiaceae",
    condensedCm: 18,
    spreadCm: 25,
    cycleDays: 45,
    yieldKgPerPlant: 0.25,
    waterLPerWeek: 2,
    dliMolM2Day: 16,
    tempMinC: 16,
    tempMaxC: 28,
    marketEurPerKg: 12,
    successions: 7,
    color: "oklch(0.72 0.17 155)",
  },
  {
    slug: "strawberry",
    name: "Strawberry",
    family: "Rosaceae",
    condensedCm: 25,
    spreadCm: 35,
    cycleDays: 110,
    yieldKgPerPlant: 0.5,
    waterLPerWeek: 4,
    dliMolM2Day: 18,
    tempMinC: 12,
    tempMaxC: 26,
    marketEurPerKg: 6.5,
    successions: 2,
    color: "oklch(0.68 0.2 12)",
  },
  {
    slug: "spinach",
    name: "Spinach",
    family: "Amaranthaceae",
    condensedCm: 12,
    spreadCm: 20,
    cycleDays: 42,
    yieldKgPerPlant: 0.15,
    waterLPerWeek: 1.8,
    dliMolM2Day: 12,
    tempMinC: 7,
    tempMaxC: 22,
    marketEurPerKg: 4.2,
    successions: 7,
    color: "oklch(0.6 0.15 150)",
  },
  {
    slug: "kale",
    name: "Kale",
    family: "Brassicaceae",
    condensedCm: 30,
    spreadCm: 45,
    cycleDays: 65,
    yieldKgPerPlant: 0.6,
    waterLPerWeek: 3.5,
    dliMolM2Day: 14,
    tempMinC: 8,
    tempMaxC: 24,
    marketEurPerKg: 4.8,
    successions: 4,
    color: "oklch(0.55 0.14 155)",
  },
  {
    slug: "chili",
    name: "Chili Pepper",
    family: "Solanaceae",
    condensedCm: 30,
    spreadCm: 45,
    cycleDays: 90,
    yieldKgPerPlant: 1.1,
    waterLPerWeek: 6,
    dliMolM2Day: 22,
    tempMinC: 20,
    tempMaxC: 32,
    marketEurPerKg: 7.5,
    successions: 2,
    color: "oklch(0.62 0.2 28)",
  },
  {
    slug: "mint",
    name: "Mint",
    family: "Lamiaceae",
    condensedCm: 20,
    spreadCm: 30,
    cycleDays: 50,
    yieldKgPerPlant: 0.18,
    waterLPerWeek: 3,
    dliMolM2Day: 12,
    tempMinC: 12,
    tempMaxC: 26,
    marketEurPerKg: 14,
    successions: 6,
    color: "oklch(0.75 0.15 165)",
  },
];

export const cropBySlug = (slug: string) => crops.find((c) => c.slug === slug);
