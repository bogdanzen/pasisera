import { create } from "zustand";

export type Quality = "low" | "medium" | "high";
export type Units = "metric" | "imperial";

export type Panel = {
  id: string;
  lon: number;
  lat: number;
  tilt: number;
  azimuth: number;
  area: number; // m²
};

type SolarState = {
  lat: number;
  lng: number;
  date: Date;
  timezone: string;
  playing: boolean;
  quality: Quality;
  units: Units;
  greenhouseRotation: number;
  greenhouseWidth: number;
  greenhouseDepth: number;
  placedGreenhouse: boolean;
  showBuildings: boolean;
  showSunPath: boolean;
  showCompass: boolean;
  showShadows: boolean;
  showTrees: boolean;
  panels: Panel[];
  debug: boolean;
  syncThreshold: number;
  bearing: number;
  pitch: number;
  zoom: number;
  tier: 1 | 2 | 3;
  densityFactor: number;
  scenarios: Scenario[];

  setLocation: (lat: number, lng: number) => void;
  setDate: (d: Date) => void;
  setTimezone: (tz: string) => void;
  setRotation: (r: number) => void;
  setGreenhouseSize: (w: number, d: number) => void;
  togglePlacedGreenhouse: () => void;
  setQuality: (q: Quality) => void;
  setUnits: (u: Units) => void;
  togglePlaying: () => void;
  setPlaying: (p: boolean) => void;
  toggle: (key: "showBuildings" | "showSunPath" | "showCompass" | "showShadows" | "showTrees" | "debug") => void;
  setSyncThreshold: (v: number) => void;
  setView: (bearing: number, pitch: number, zoom?: number) => void;
  setTier: (t: 1 | 2 | 3) => void;
  setDensityFactor: (v: number) => void;
  saveScenario: (s: Scenario) => void;
  removeScenario: (id: string) => void;
  clearScenarios: () => void;
  addPanel: (p: Panel) => void;
  removePanel: (id: string) => void;
  clearPanels: () => void;
  setPanels: (panels: Panel[]) => void;
  hydrate: (partial: Partial<SolarState>) => void;
};

export type Scenario = {
  id: string;
  label: string;
  tier: 1 | 2 | 3;
  densityFactor: number;
  crops: string[];
  kg: number;
  revenue: number;
  water: number;
  createdAt: number;
};

const SCENARIO_KEY = "pasisera.scenarios.v1";
function loadScenarios(): Scenario[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SCENARIO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function persistScenarios(list: Scenario[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SCENARIO_KEY, JSON.stringify(list));
  } catch {}
}



export const useSolarStore = create<SolarState>((set) => ({
  lat: 44.4268,
  lng: 26.1025,
  date: new Date(),
  timezone:
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
      : "UTC",
  playing: false,
  quality: "medium",
  units: "metric",
  greenhouseRotation: 0,
  greenhouseWidth: 8,
  greenhouseDepth: 12,
  placedGreenhouse: false,
  showBuildings: true,
  showSunPath: true,
  showCompass: true,
  showShadows: true,
  showTrees: true,
  panels: [],
  debug: false,
  syncThreshold: 1,
  bearing: -18,
  pitch: 55,
  zoom: 16.6,
  tier: 2,
  densityFactor: 1,
  scenarios: loadScenarios(),

  setLocation: (lat, lng) => set({ lat, lng }),
  setDate: (date) => set({ date }),
  setTimezone: (timezone) => set({ timezone }),
  setRotation: (greenhouseRotation) => set({ greenhouseRotation }),
  setGreenhouseSize: (greenhouseWidth, greenhouseDepth) => set({ greenhouseWidth, greenhouseDepth }),
  togglePlacedGreenhouse: () => set((s) => ({ placedGreenhouse: !s.placedGreenhouse })),
  setQuality: (quality) => set({ quality }),
  setUnits: (units) => set({ units }),
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  setPlaying: (playing) => set({ playing }),
  toggle: (key) => set((s) => ({ [key]: !s[key as keyof SolarState] }) as Partial<SolarState>),
  setSyncThreshold: (syncThreshold) => set({ syncThreshold }),
  setView: (bearing, pitch, zoom) =>
    set((s) => ({ bearing, pitch, zoom: zoom ?? s.zoom })),
  setTier: (tier) => set({ tier }),
  setDensityFactor: (densityFactor) => set({ densityFactor }),
  saveScenario: (sc) =>
    set((s) => {
      const next = [...s.scenarios.filter((x) => x.id !== sc.id), sc].slice(-12);
      persistScenarios(next);
      return { scenarios: next };
    }),
  removeScenario: (id) =>
    set((s) => {
      const next = s.scenarios.filter((x) => x.id !== id);
      persistScenarios(next);
      return { scenarios: next };
    }),
  clearScenarios: () => {
    persistScenarios([]);
    return set({ scenarios: [] });
  },
  addPanel: (p) => set((s) => ({ panels: [...s.panels, p] })),
  removePanel: (id) => set((s) => ({ panels: s.panels.filter((x) => x.id !== id) })),
  clearPanels: () => set({ panels: [] }),
  setPanels: (panels) => set({ panels }),
  hydrate: (partial) => set((s) => ({ ...s, ...partial })),
}));


