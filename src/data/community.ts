export type Grower = {
  handle: string;
  name: string;
  location: string;
  tier: 1 | 2 | 3;
  bedSqm: number;
  followers: number;
  yieldKgYr: number;
  efficiency: number; // kg/m²/yr
  crops: string[];
  blueprint: string;
};

export const growers: Grower[] = [
  {
    handle: "maria.cluj",
    name: "Maria Popa",
    location: "Cluj-Napoca, RO",
    tier: 2,
    bedSqm: 32,
    followers: 412,
    yieldKgYr: 612,
    efficiency: 19.1,
    crops: ["Tomato", "Basil", "Pepper"],
    blueprint: "Mediterranean staples · 4 succession lettuces",
  },
  {
    handle: "lukas.bv",
    name: "Lukáš Novák",
    location: "Brașov, RO",
    tier: 3,
    bedSqm: 48,
    followers: 1287,
    yieldKgYr: 1104,
    efficiency: 23.0,
    crops: ["Strawberry", "Cucumber", "Lettuce"],
    blueprint: "Vertical strawberry stack · cucumber trellis",
  },
  {
    handle: "ana.ag",
    name: "Ana Georgescu",
    location: "Sibiu, RO",
    tier: 2,
    bedSqm: 18,
    followers: 198,
    yieldKgYr: 274,
    efficiency: 15.2,
    crops: ["Lettuce", "Basil", "Strawberry"],
    blueprint: "Compact herb wall · weekly rotation",
  },
  {
    handle: "petar.sf",
    name: "Petar Iliev",
    location: "Sofia, BG",
    tier: 2,
    bedSqm: 60,
    followers: 540,
    yieldKgYr: 1056,
    efficiency: 17.6,
    crops: ["Tomato", "Pepper"],
    blueprint: "Solanaceae focused · summer-only operation",
  },
  {
    handle: "ioana.tm",
    name: "Ioana Marcu",
    location: "Timișoara, RO",
    tier: 1,
    bedSqm: 24,
    followers: 86,
    yieldKgYr: 312,
    efficiency: 13.0,
    crops: ["Tomato", "Lettuce"],
    blueprint: "Manual two-crop rotation · entry tier",
  },
];

export type Activity = {
  id: string;
  handle: string;
  text: string;
  ts: string;
  metric?: string;
};

export const activity: Activity[] = [
  {
    id: "a1",
    handle: "maria.cluj",
    text: "harvested Roma tomatoes from Bed 2.",
    ts: "12 min ago",
    metric: "12.4 kg",
  },
  {
    id: "a2",
    handle: "lukas.bv",
    text: "rotated cucumber stand into bed segment B.",
    ts: "1 h ago",
  },
  {
    id: "a3",
    handle: "ana.ag",
    text: "logged a CO₂ enrichment cycle.",
    ts: "3 h ago",
    metric: "850 ppm",
  },
  {
    id: "a4",
    handle: "petar.sf",
    text: "published a new blueprint: Summer Pepper Wall.",
    ts: "yesterday",
  },
  {
    id: "a5",
    handle: "lukas.bv",
    text: "hit a new weekly yield record.",
    ts: "yesterday",
    metric: "29.1 kg",
  },
];
