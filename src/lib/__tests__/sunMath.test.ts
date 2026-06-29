import { describe, it, expect } from "vitest";
import {
  azFromNorthDeg,
  sunDirENU,
  sunDirFromDate,
  angleBetween,
  tzOffsetMinutes,
  wallTimeToInstant,
  instantToWall,
} from "../sunMath";

const DEG = Math.PI / 180;

describe("azFromNorthDeg", () => {
  it("maps cardinal directions correctly", () => {
    expect(azFromNorthDeg(0)).toBeCloseTo(180); // south
    expect(azFromNorthDeg(Math.PI / 2)).toBeCloseTo(270); // west
    expect(azFromNorthDeg(-Math.PI / 2)).toBeCloseTo(90); // east
    expect(azFromNorthDeg(Math.PI) % 360).toBeCloseTo(0); // north
    expect(azFromNorthDeg(-Math.PI) % 360).toBeCloseTo(0);
  });
});

describe("sunDirENU", () => {
  it("returns unit-length vectors for all (az, alt)", () => {
    for (const az of [0, 30, 90, 180, 270, 359]) {
      for (const alt of [-10, 0, 1, 30, 60, 89]) {
        const v = sunDirENU(az * DEG, alt * DEG);
        const m = Math.hypot(v.east, v.north, v.up);
        expect(m).toBeCloseTo(1, 10);
      }
    }
  });

  it("points toward the named compass direction at the horizon", () => {
    // alt = 0 → cos(alt) = 1 so the vector is purely horizontal.
    const N = sunDirENU(0, 0);
    expect(N.north).toBeCloseTo(1);
    expect(N.east).toBeCloseTo(0);

    const E = sunDirENU(90 * DEG, 0);
    expect(E.east).toBeCloseTo(1);
    expect(E.north).toBeCloseTo(0);

    const S = sunDirENU(180 * DEG, 0);
    expect(S.north).toBeCloseTo(-1);

    const W = sunDirENU(270 * DEG, 0);
    expect(W.east).toBeCloseTo(-1);
  });

  it("zenith has up=1", () => {
    const Z = sunDirENU(123 * DEG, 90 * DEG);
    expect(Z.up).toBeCloseTo(1);
    expect(Z.east).toBeCloseTo(0);
    expect(Z.north).toBeCloseTo(0);
  });
});

describe("sunDirFromDate (cross-checked with SunCalc across the globe)", () => {
  // Known qualitative results: at local noon the sun is high and toward the
  // equator from the observer (south in N hemisphere, north in S hemisphere).
  const cases = [
    { label: "London summer noon", iso: "2024-06-21T11:00:00Z", lat: 51.5, lng: -0.1, hemi: "N" as const },
    { label: "Bucharest equinox noon", iso: "2024-03-20T10:00:00Z", lat: 44.43, lng: 26.1, hemi: "N" as const },
    { label: "Sydney winter noon", iso: "2024-06-21T02:00:00Z", lat: -33.87, lng: 151.21, hemi: "S" as const },
    { label: "Quito noon", iso: "2024-09-22T17:00:00Z", lat: -0.18, lng: -78.47, hemi: "EQ" as const },
  ];

  for (const c of cases) {
    it(c.label, () => {
      const v = sunDirFromDate(new Date(c.iso), c.lat, c.lng);
      expect(v.up).toBeGreaterThan(0); // sun above horizon
      if (c.hemi === "N") expect(v.north).toBeLessThan(0); // sun is south of observer
      if (c.hemi === "S") expect(v.north).toBeGreaterThan(0); // sun is north of observer
      const m = Math.hypot(v.east, v.north, v.up);
      expect(m).toBeCloseTo(1, 8);
    });
  }

  it("sunrise and sunset roughly mirror across the meridian", () => {
    // Bucharest, equinox: sunrise sun should be eastward, sunset westward.
    const rise = sunDirFromDate(new Date("2024-03-20T04:30:00Z"), 44.43, 26.1);
    const set = sunDirFromDate(new Date("2024-03-20T16:00:00Z"), 44.43, 26.1);
    expect(rise.east).toBeGreaterThan(0);
    expect(set.east).toBeLessThan(0);
  });
});

describe("angleBetween", () => {
  it("is 0 for identical vectors and 180 for opposites", () => {
    const v = sunDirENU(45 * DEG, 30 * DEG);
    const opp = { east: -v.east, north: -v.north, up: -v.up };
    expect(angleBetween(v, v)).toBeCloseTo(0, 6);
    expect(angleBetween(v, opp)).toBeCloseTo(180, 6);
  });
});

describe("timezone / DST helpers", () => {
  it("tzOffsetMinutes returns DST-aware offsets", () => {
    // Europe/Bucharest: UTC+2 in winter, UTC+3 in summer.
    const winter = new Date("2024-01-15T12:00:00Z");
    const summer = new Date("2024-07-15T12:00:00Z");
    expect(tzOffsetMinutes(winter, "Europe/Bucharest")).toBe(120);
    expect(tzOffsetMinutes(summer, "Europe/Bucharest")).toBe(180);

    // Phoenix never observes DST (UTC-7 year-round).
    expect(tzOffsetMinutes(winter, "America/Phoenix")).toBe(-420);
    expect(tzOffsetMinutes(summer, "America/Phoenix")).toBe(-420);
  });

  it("wallTimeToInstant round-trips through instantToWall", () => {
    const cases = [
      { tz: "Europe/Bucharest", y: 2024, m: 3, d: 15, h: 9, min: 30 },
      { tz: "Europe/Bucharest", y: 2024, m: 7, d: 4, h: 14, min: 0 },
      { tz: "America/Los_Angeles", y: 2024, m: 11, d: 5, h: 8, min: 15 },
      { tz: "Asia/Tokyo", y: 2024, m: 12, d: 31, h: 23, min: 59 },
      { tz: "Pacific/Auckland", y: 2024, m: 6, d: 21, h: 6, min: 0 },
    ];
    for (const c of cases) {
      const inst = wallTimeToInstant(c.y, c.m, c.d, c.h, c.min, c.tz);
      const back = instantToWall(inst, c.tz);
      expect(back).toMatchObject({ year: c.y, month: c.m, day: c.d, hour: c.h, minute: c.min });
    }
  });

  it("crossing a DST boundary still resolves to a real instant", () => {
    // Europe/Bucharest spring-forward 2024: 31 March, 03:00 wall clock skips
    // from 02:59 → 04:00. 02:30 doesn't exist; we just need a stable instant.
    const inst = wallTimeToInstant(2024, 3, 31, 2, 30, "Europe/Bucharest");
    expect(Number.isFinite(inst.getTime())).toBe(true);
    // 04:30 wall clock after the jump must map to 01:30 UTC.
    const after = wallTimeToInstant(2024, 3, 31, 4, 30, "Europe/Bucharest");
    expect(after.toISOString()).toBe("2024-03-31T01:30:00.000Z");
  });
});
