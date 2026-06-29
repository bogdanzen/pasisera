// Pure sun-math helpers shared by the Solar Intelligence module and its tests.
// No DOM / no Cesium imports here — keep this importable from node + vitest.

// Single sun engine across the whole app — use suncalc v2 (degrees, compass-
// from-north) so the MapLibre shadow projector and this helper can never drift.
import * as SunCalc from "suncalc";

export type SunDirENU = { east: number; north: number; up: number };

// suncalc3 returns azimuth in radians measured from due NORTH, clockwise
// positive (compass convention: 0=N, π/2=E, π=S, 3π/2=W). The base SunCalc
// formula gives "from south, westward positive"; suncalc3's `azimuthCalc`
// adds +π internally, so the value you receive is already compass-from-north.
// Verified against node_modules/suncalc3/suncalc.js.
//
// Kept for the case where you receive a south-referenced angle from some
// other source: converts to compass-from-north degrees.
export function azFromNorthDeg(azRadFromSouth: number): number {
  const deg = (azRadFromSouth * 180) / Math.PI + 180;
  return ((deg % 360) + 360) % 360;
}

// Normalise a compass-from-north radian into [0, 2π).
export function normCompassRad(rad: number): number {
  const tau = Math.PI * 2;
  return ((rad % tau) + tau) % tau;
}

// Unit vector pointing FROM observer TOWARD the sun, in local East-North-Up.
// With compass azimuth A (from north, clockwise) and altitude h above horizon:
//   east  = sin(A) · cos(h)
//   north = cos(A) · cos(h)
//   up    = sin(h)
// The horizontal shadow direction is the negated horizontal projection,
// scaled by 1/tan(h).
export function sunDirENU(azCompassRad: number, altRad: number): SunDirENU {
  const ch = Math.cos(altRad);
  return {
    east: Math.sin(azCompassRad) * ch,
    north: Math.cos(azCompassRad) * ch,
    up: Math.sin(altRad),
  };
}

// Sun direction from an absolute Date (UTC instant) + observer lat/lng.
// SunCalc handles all astronomical time corrections internally; the only
// thing the caller has to get right is the absolute instant — see
// `wallTimeToInstant` for timezone/DST-aware construction.
export function sunDirFromDate(
  date: Date,
  lat: number,
  lng: number,
): SunDirENU & { altitude: number; azimuth: number } {
  const p = SunCalc.getPosition(date, lat, lng);
  // suncalc v2: azimuth/altitude are in DEGREES, azimuth is compass-from-north.
  const azCompass = normCompassRad((p.azimuth * Math.PI) / 180);
  const altRad = (p.altitude * Math.PI) / 180;
  const dir = sunDirENU(azCompass, altRad);
  return { ...dir, altitude: altRad, azimuth: azCompass };
}

// Angle in degrees between two ENU unit vectors. Used by the regression check.
export function angleBetween(a: SunDirENU, b: SunDirENU): number {
  const dot = Math.max(-1, Math.min(1, a.east * b.east + a.north * b.north + a.up * b.up));
  return (Math.acos(dot) * 180) / Math.PI;
}

// ---------- Timezone / DST helpers ----------
// All built on Intl — works in every modern browser without an external DB.

type WallParts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function wallParts(date: Date, tz: string): WallParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const out: Record<string, string> = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== "literal") out[p.type] = p.value;
  let hour = Number(out.hour);
  if (hour === 24) hour = 0; // some engines emit "24" for midnight
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour,
    minute: Number(out.minute),
    second: Number(out.second),
  };
}

// Offset (in minutes) of `tz` relative to UTC at the given instant.
// Positive east of UTC (Europe/Bucharest summer = +180).
export function tzOffsetMinutes(date: Date, tz: string): number {
  const w = wallParts(date, tz);
  const asUTC = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return Math.round((asUTC - date.getTime()) / 60000);
}

// Convert wall-clock components in `tz` to an absolute UTC Date.
// Handles DST transitions by doing a 2-step fixed-point iteration: the first
// guess may land on the wrong side of a spring-forward / fall-back boundary,
// and the second pass corrects the offset.
export function wallTimeToInstant(
  year: number,
  month: number, // 1-12
  day: number,
  hour: number,
  minute: number,
  tz: string,
): Date {
  const guessUTC = Date.UTC(year, month - 1, day, hour, minute);
  const off1 = tzOffsetMinutes(new Date(guessUTC), tz);
  let instant = new Date(guessUTC - off1 * 60_000);
  const off2 = tzOffsetMinutes(instant, tz);
  if (off2 !== off1) instant = new Date(guessUTC - off2 * 60_000);
  return instant;
}

// Inverse: extract wall-clock fields of an instant as seen in `tz`.
export function instantToWall(date: Date, tz: string): WallParts {
  return wallParts(date, tz);
}

// Detect the browser's IANA timezone, falling back to UTC.
export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// Sunrise / sunset / noon for a calendar day at (lat, lng). The "date" only
// needs to be any instant on the desired day in the target tz — we anchor to
// local noon to avoid edge cases where suncalc bisects across midnight.
export function dayEvents(date: Date, lat: number, lng: number, tz?: string) {
  let anchor = date;
  if (tz) {
    const w = wallParts(date, tz);
    anchor = wallTimeToInstant(w.year, w.month, w.day, 12, 0, tz);
  }
  const t = SunCalc.getTimes(anchor, lat, lng);
  return {
    sunrise: t.sunrise as Date | undefined,
    sunset: t.sunset as Date | undefined,
    noon: t.solarNoon as Date | undefined,
  };
}
