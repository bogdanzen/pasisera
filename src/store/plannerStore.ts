import { create } from "zustand";
import { plantBySlug } from "@/data/plants";

export type Bed = {
  id: "A" | "B";
  name: string;
  // metres in greenhouse coords. x is across width, y is along depth.
  x: number;
  y: number;
  width: number;
  depth: number;
};

export type PlantedCrop = {
  id: string;
  slug: string;
  bedId: "A" | "B";
  // metres in greenhouse coords (centre of plant).
  x: number;
  y: number;
  sowDate: string; // ISO yyyy-mm-dd
};

export type Tool = "select" | "pan" | "plant" | "bed" | "measure";

export type SidePanelTab = "details" | "calendar" | "economics" | "journal";

type State = {
  // Greenhouse dimensions (metres).
  width: number;
  depth: number;
  beds: Bed[];
  // Crops keyed by year.
  year: 1 | 2 | 3 | 4;
  cropsByYear: Record<number, PlantedCrop[]>;
  // Editor state.
  tool: Tool;
  selectedIds: string[];
  hoveredSlug: string | null;
  zoom: number;
  pan: { x: number; y: number };
  snap: boolean;
  showGrid: boolean;
  showRoof: boolean;
  sidePanel: SidePanelTab;
  sidebarOpen: boolean;
  panelOpen: boolean;
  language: "en" | "ro";
  // History.
  past: Snapshot[];
  future: Snapshot[];

  setTool: (t: Tool) => void;
  setZoom: (z: number) => void;
  setPan: (p: { x: number; y: number }) => void;
  setSnap: (b: boolean) => void;
  setShowGrid: (b: boolean) => void;
  setShowRoof: (b: boolean) => void;
  setSidePanel: (t: SidePanelTab) => void;
  setSidebarOpen: (b: boolean) => void;
  setPanelOpen: (b: boolean) => void;
  setLanguage: (l: "en" | "ro") => void;
  setHovered: (slug: string | null) => void;
  setYear: (y: 1 | 2 | 3 | 4) => void;

  addPlant: (p: Omit<PlantedCrop, "id">) => void;
  movePlant: (id: string, x: number, y: number) => void;
  removePlants: (ids: string[]) => void;
  selectOnly: (ids: string[]) => void;
  toggleSelect: (id: string) => void;
  duplicateSelected: () => void;
  cloneYear: (from: number, to: number) => void;
  loadCrops: (year: number, crops: PlantedCrop[]) => void;
  resetBed: (bedId: "A" | "B") => void;
  setBedSize: (bedId: "A" | "B", width: number) => void;

  undo: () => void;
  redo: () => void;

  hydrate: (partial: Partial<State>) => void;
  exportJSON: () => string;
  importJSON: (raw: string) => boolean;
};

type Snapshot = {
  cropsByYear: Record<number, PlantedCrop[]>;
  beds: Bed[];
};

const DEFAULT_BEDS: Bed[] = [
  { id: "A", name: "Bed A", x: 0.5, y: 0.5, width: 1, depth: 19 },
  { id: "B", name: "Bed B", x: 8.5, y: 0.5, width: 1, depth: 19 },
];

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function snap(state: State): Snapshot {
  return {
    cropsByYear: JSON.parse(JSON.stringify(state.cropsByYear)),
    beds: JSON.parse(JSON.stringify(state.beds)),
  };
}

function withHistory<T extends State>(state: T, mut: (s: T) => Partial<T>): Partial<T> {
  const past = [...state.past, snap(state)].slice(-50);
  return { ...mut(state), past, future: [] } as Partial<T>;
}

const STORAGE_KEY = "pasisera.planner.v1";

export const usePlannerStore = create<State>((set, get) => ({
  width: 10,
  depth: 20,
  beds: DEFAULT_BEDS,
  year: 1,
  cropsByYear: { 1: [], 2: [], 3: [], 4: [] },
  tool: "select",
  selectedIds: [],
  hoveredSlug: null,
  zoom: 1,
  pan: { x: 0, y: 0 },
  snap: true,
  showGrid: true,
  showRoof: true,
  sidePanel: "details",
  sidebarOpen: true,
  panelOpen: true,
  language: "en",
  past: [],
  future: [],

  setTool: (tool) => set({ tool }),
  setZoom: (zoom) => set({ zoom: Math.max(0.5, Math.min(5, zoom)) }),
  setPan: (pan) => set({ pan }),
  setSnap: (snap) => set({ snap }),
  setShowGrid: (showGrid) => set({ showGrid }),
  setShowRoof: (showRoof) => set({ showRoof }),
  setSidePanel: (sidePanel) => set({ sidePanel }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  setLanguage: (language) => set({ language }),
  setHovered: (hoveredSlug) => set({ hoveredSlug }),
  setYear: (year) => set({ year, selectedIds: [] }),

  addPlant: (p) =>
    set((s) =>
      withHistory(s, (st) => {
        const id = newId();
        const list = [...(st.cropsByYear[st.year] ?? []), { id, ...p }];
        return { cropsByYear: { ...st.cropsByYear, [st.year]: list }, selectedIds: [id] };
      }),
    ),

  movePlant: (id, x, y) =>
    set((s) => {
      const list = (s.cropsByYear[s.year] ?? []).map((c) => (c.id === id ? { ...c, x, y } : c));
      return { cropsByYear: { ...s.cropsByYear, [s.year]: list } };
    }),

  removePlants: (ids) =>
    set((s) =>
      withHistory(s, (st) => {
        const list = (st.cropsByYear[st.year] ?? []).filter((c) => !ids.includes(c.id));
        return {
          cropsByYear: { ...st.cropsByYear, [st.year]: list },
          selectedIds: [],
        };
      }),
    ),

  selectOnly: (ids) => set({ selectedIds: ids }),
  toggleSelect: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id)
        ? s.selectedIds.filter((x) => x !== id)
        : [...s.selectedIds, id],
    })),

  duplicateSelected: () =>
    set((s) =>
      withHistory(s, (st) => {
        const list = st.cropsByYear[st.year] ?? [];
        const copies = list
          .filter((c) => st.selectedIds.includes(c.id))
          .map((c) => ({ ...c, id: newId(), x: c.x + 0.2, y: c.y + 0.2 }));
        const next = [...list, ...copies];
        return {
          cropsByYear: { ...st.cropsByYear, [st.year]: next },
          selectedIds: copies.map((c) => c.id),
        };
      }),
    ),

  cloneYear: (from, to) =>
    set((s) =>
      withHistory(s, (st) => {
        const src = st.cropsByYear[from] ?? [];
        const copies = src.map((c) => ({ ...c, id: newId() }));
        return { cropsByYear: { ...st.cropsByYear, [to]: copies } };
      }),
    ),

  loadCrops: (year, crops) =>
    set((s) =>
      withHistory(s, (st) => ({
        cropsByYear: { ...st.cropsByYear, [year]: crops },
      })),
    ),

  resetBed: (bedId) =>
    set((s) =>
      withHistory(s, (st) => {
        const list = (st.cropsByYear[st.year] ?? []).filter((c) => c.bedId !== bedId);
        return { cropsByYear: { ...st.cropsByYear, [st.year]: list } };
      }),
    ),

  setBedSize: (bedId, width) =>
    set((s) =>
      withHistory(s, (st) => {
        const beds = st.beds.map((b) =>
          b.id === bedId ? { ...b, width: Math.max(0.5, Math.min(2, width)) } : b,
        );
        return { beds };
      }),
    ),

  undo: () =>
    set((s) => {
      const prev = s.past[s.past.length - 1];
      if (!prev) return s;
      return {
        cropsByYear: prev.cropsByYear,
        beds: prev.beds,
        past: s.past.slice(0, -1),
        future: [snap(s), ...s.future].slice(0, 50),
      };
    }),

  redo: () =>
    set((s) => {
      const next = s.future[0];
      if (!next) return s;
      return {
        cropsByYear: next.cropsByYear,
        beds: next.beds,
        past: [...s.past, snap(s)].slice(-50),
        future: s.future.slice(1),
      };
    }),

  hydrate: (partial) => set((s) => ({ ...s, ...partial })),

  exportJSON: () => {
    const s = get();
    return JSON.stringify({
      width: s.width,
      depth: s.depth,
      beds: s.beds,
      cropsByYear: s.cropsByYear,
      year: s.year,
    });
  },

  importJSON: (raw) => {
    try {
      const obj = JSON.parse(raw);
      set({
        width: obj.width ?? 10,
        depth: obj.depth ?? 20,
        beds: obj.beds ?? DEFAULT_BEDS,
        cropsByYear: obj.cropsByYear ?? { 1: [], 2: [], 3: [], 4: [] },
        year: obj.year ?? 1,
        past: [],
        future: [],
      });
      return true;
    } catch {
      return false;
    }
  },
}));

// Validation helpers
export function isInsideBed(bed: Bed, x: number, y: number, radiusM: number) {
  return (
    x - radiusM >= bed.x &&
    x + radiusM <= bed.x + bed.width &&
    y - radiusM >= bed.y &&
    y + radiusM <= bed.y + bed.depth
  );
}

export function findBedForPoint(beds: Bed[], x: number, y: number): Bed | null {
  return beds.find((b) => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.depth) ?? null;
}

export function minDistanceOk(
  x: number,
  y: number,
  slug: string,
  existing: PlantedCrop[],
  ignoreId?: string,
): boolean {
  const p = plantBySlug(slug);
  if (!p) return true;
  const minM = (p.spacingCm / 100) * 0.9;
  for (const c of existing) {
    if (c.id === ignoreId) continue;
    const other = plantBySlug(c.slug);
    if (!other) continue;
    const required = ((p.spacingCm + other.spacingCm) / 2 / 100) * 0.9;
    const dx = c.x - x;
    const dy = c.y - y;
    if (dx * dx + dy * dy < required * required) return false;
    if (dx * dx + dy * dy < minM * minM) return false;
  }
  return true;
}

// localStorage persistence (autosave).
if (typeof window !== "undefined") {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) usePlannerStore.getState().importJSON(raw);
  } catch {
    /* ignore */
  }
  let t: ReturnType<typeof setTimeout> | null = null;
  usePlannerStore.subscribe((state) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, state.exportJSON());
      } catch {
        /* ignore */
      }
    }, 1500);
  });
}
