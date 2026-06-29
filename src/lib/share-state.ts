import type { Panel, Quality, Units } from "@/store/solarStore";

export type ShareState = {
  lat: number;
  lng: number;
  t: number; // unix ms
  r: number; // rotation
  q: Quality;
  u: Units;
  p: Panel[];
};

export function encodeShareState(s: ShareState): string {
  const json = JSON.stringify(s);
  try {
    return btoa(unescape(encodeURIComponent(json)));
  } catch {
    return "";
  }
}

export function decodeShareState(hash: string): Partial<ShareState> | null {
  const h = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!h.startsWith("s=")) return null;
  try {
    const json = decodeURIComponent(escape(atob(h.slice(2))));
    return JSON.parse(json) as Partial<ShareState>;
  } catch {
    return null;
  }
}
