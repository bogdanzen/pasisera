import { useEffect, useMemo, useRef, useState } from "react";
import { ShadowMap } from "./ShadowMap";
import { CropPlanner } from "./CropPlanner";
import { useSolarStore } from "@/store/solarStore";
import {
  sunDirFromDate,
  wallTimeToInstant,
  instantToWall,
  dayEvents,
  angleBetween,
  detectTimezone,
} from "@/lib/sunMath";
import * as SunCalcLegacy from "suncalc";
import {
  Play,
  Pause,
  Sun,
  Moon,
  CompassRose,
  Eye,
  EyeSlash,
  MapPin,
  Buildings,
  ArrowsClockwise,
  Plant,
  Tree,
  CaretLeft,
  CaretRight,
  GlobeHemisphereEast,
  Bug,
  ArrowRight,
  Crosshair,
} from "@phosphor-icons/react";


// Common IANA timezones (covers all major regions; users get a Detect button for their own).
const TIMEZONES = [
  "UTC",
  "Europe/London", "Europe/Lisbon", "Europe/Madrid", "Europe/Paris",
  "Europe/Berlin", "Europe/Rome", "Europe/Bucharest", "Europe/Athens",
  "Europe/Moscow", "Africa/Cairo", "Africa/Johannesburg",
  "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata", "Asia/Bangkok",
  "Asia/Shanghai", "Asia/Tokyo", "Asia/Seoul",
  "Australia/Perth", "Australia/Sydney", "Pacific/Auckland",
  "America/Halifax", "America/New_York", "America/Chicago",
  "America/Denver", "America/Los_Angeles", "America/Anchorage",
  "Pacific/Honolulu", "America/Mexico_City", "America/Bogota",
  "America/Sao_Paulo", "America/Buenos_Aires",
];

// Wall-clock <-> instant helpers delegated to sunMath (DST-safe via Intl).
function partsInTz(d: Date, tz: string) {
  const w = instantToWall(d, tz);
  return { y: w.year, m: w.month, d: w.day, h: w.hour % 24, min: w.minute };
}
function dateFromTz(y: number, mo: number, d: number, h: number, min: number, tz: string) {
  return wallTimeToInstant(y, mo, d, h, min, tz);
}

const PRESETS: { label: string; lat: number; lng: number }[] = [
  { label: "Bucharest", lat: 44.4268, lng: 26.1025 },
  { label: "New York", lat: 40.7549, lng: -73.984 },
  { label: "Reykjavík", lat: 64.1466, lng: -21.9426 },
  { label: "Singapore", lat: 1.2839, lng: 103.8517 },
  { label: "Sydney", lat: -33.8568, lng: 151.2153 },
];

function fmtTime(d: Date, tz?: string) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: tz });
}
function fmtDate(d: Date, tz?: string) {
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric", timeZone: tz });
}
function pad(n: number) {
  return String(n).padStart(2, "0");
}

export default function ShadowMapApp() {
  const lat = useSolarStore((s) => s.lat);
  const lng = useSolarStore((s) => s.lng);
  const date = useSolarStore((s) => s.date);
  const setDate = useSolarStore((s) => s.setDate);
  const setLocation = useSolarStore((s) => s.setLocation);
  const playing = useSolarStore((s) => s.playing);
  const togglePlaying = useSolarStore((s) => s.togglePlaying);
  const showShadows = useSolarStore((s) => s.showShadows);
  const showBuildings = useSolarStore((s) => s.showBuildings);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const showTrees = useSolarStore((s) => s.showTrees);
  const timezone = useSolarStore((s) => s.timezone);
  const setTimezone = useSolarStore((s) => s.setTimezone);
  const toggle = useSolarStore((s) => s.toggle);
  const placedGreenhouse = useSolarStore((s) => s.placedGreenhouse);
  const togglePlacedGreenhouse = useSolarStore((s) => s.togglePlacedGreenhouse);
  const greenhouseRotation = useSolarStore((s) => s.greenhouseRotation);
  const setRotation = useSolarStore((s) => s.setRotation);
  const greenhouseWidth = useSolarStore((s) => s.greenhouseWidth);
  const greenhouseDepth = useSolarStore((s) => s.greenhouseDepth);
  const setGreenhouseSize = useSolarStore((s) => s.setGreenhouseSize);
  const bearing = useSolarStore((s) => s.bearing);
  const pitch = useSolarStore((s) => s.pitch);
  const zoom = useSolarStore((s) => s.zoom);



  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [railOpen, setRailOpen] = useState(true);
  const [stage, setStage] = useState<"map" | "planner">("map");
  const [selectedCrops, setSelectedCrops] = useState<Set<string>>(new Set());
  const toggleCrop = (slug: string) =>
    setSelectedCrops((prev) => {
      const next = new Set(prev);
      next.has(slug) ? next.delete(slug) : next.add(slug);
      return next;
    });


  const tzParts = useMemo(() => partsInTz(date, timezone), [date, timezone]);
  const minutesOfDay = tzParts.h * 60 + tzParts.min;
  const dayOfYear = useMemo(() => {
    const start = Date.UTC(tzParts.y, 0, 0);
    return Math.floor((Date.UTC(tzParts.y, tzParts.m - 1, tzParts.d) - start) / 86_400_000);
  }, [tzParts]);

  function setHourMinute(min: number) {
    const h = Math.floor(min / 60);
    const mm = min % 60;
    setDate(dateFromTz(tzParts.y, tzParts.m, tzParts.d, h, mm, timezone));
  }
  function setDayOfYear(day: number) {
    const base = new Date(Date.UTC(tzParts.y, 0, day));
    const m = base.getUTCMonth() + 1;
    const d = base.getUTCDate();
    setDate(dateFromTz(tzParts.y, m, d, tzParts.h, tzParts.min, timezone));
  }
  function setDateOnly(iso: string) {
    // iso = YYYY-MM-DD
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return;
    setDate(dateFromTz(y, m, d, tzParts.h, tzParts.min, timezone));
  }
  function setTimeOnly(iso: string) {
    // iso = HH:MM
    const [h, mm] = iso.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(mm)) return;
    setDate(dateFromTz(tzParts.y, tzParts.m, tzParts.d, h, mm, timezone));
  }

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number>(0);
  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (!lastTsRef.current) lastTsRef.current = ts;
      const dt = ts - lastTsRef.current;
      if (dt > 33) {
        lastTsRef.current = ts;
        const d = useSolarStore.getState().date;
        const next = new Date(d.getTime() + 60_000);
        useSolarStore.getState().setDate(next);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = 0;
    };
  }, [playing]);

  // Day-level cache: sunrise/sunset/noon only recompute when location/day/tz change.
  const dayKey = `${lat.toFixed(5)}|${lng.toFixed(5)}|${tzParts.y}-${tzParts.m}-${tzParts.d}|${timezone}`;
  const times = useMemo(() => dayEvents(date, lat, lng, timezone), [dayKey]);

  // Live sun position via suncalc3 + ENU vector.
  const sunNow = useMemo(() => sunDirFromDate(date, lat, lng), [date, lat, lng]);
  const altDeg = (sunNow.altitude * 180) / Math.PI;
  const azDeg = (sunNow.azimuth * 180) / Math.PI;
  const isNight = altDeg <= 0;

  // Solar-engine sync check: compare suncalc3 (panel/sun-path math) vs the
  // legacy SunCalc the MapLibre shadow projector uses. They should agree to
  // <0.01° everywhere; >threshold flips the badge to "drift".
  const debug = useSolarStore((s) => s.debug);
  const syncThreshold = useSolarStore((s) => s.syncThreshold);
  const setSyncThreshold = useSolarStore((s) => s.setSyncThreshold);
  const syncDelta = useMemo(() => {
    // suncalc v2 returns degrees, compass-from-north — no +π rotation needed.
    const legacy = SunCalcLegacy.getPosition(date, lat, lng);
    const azRad = ((((legacy.azimuth as number) % 360) + 360) % 360) * (Math.PI / 180);
    const altRad = (legacy.altitude as number) * (Math.PI / 180);
    const ch = Math.cos(altRad);
    const b = { east: Math.sin(azRad) * ch, north: Math.cos(azRad) * ch, up: Math.sin(altRad) };
    return angleBetween(sunNow, b);
  }, [date, lat, lng, sunNow]);
  useEffect(() => {
    if (syncDelta > syncThreshold) {
      // eslint-disable-next-line no-console
      console.warn(`[Solar] engine drift ${syncDelta.toFixed(3)}° > ${syncThreshold}°`);
    }
  }, [syncDelta, syncThreshold]);

  async function geocode() {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
        { headers: { "Accept-Language": "en" } },
      );
      const json = (await res.json()) as Array<{ lat: string; lon: string }>;
      if (json[0]) setLocation(Number(json[0].lat), Number(json[0].lon));
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="fixed inset-0 top-0 z-0 pt-16">
      {/* Map container: full bleed in stage 1, bento card in stage 2 */}
      <div
        className={
          stage === "map"
            ? "absolute inset-0 top-16 transition-all duration-500"
            : "absolute left-4 top-20 z-20 h-[40vh] w-[44vw] overflow-hidden rounded-2xl shadow-card ring-1 ring-black/10 transition-all duration-500"
        }
        style={{ transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)" }}
      >
        <ShadowMap />

        {/* Centre crosshair: lives on the ground plane at the map centre.
            Uses the same perspective + rotateX(pitch) + rotateZ(-bearing) camera
            as MapLibre so the reticle deforms identically to the map terrain
            and scales with zoom (each level doubles linear scale). */}
        {stage === "map" && (
          <CrosshairOverlay bearingDeg={bearing} pitchDeg={pitch} zoom={zoom} />
        )}

        {/* 3D compass: same camera transform as the map, so the disc reads as
            a real plane on the ground beneath the cursor. */}
        {stage === "map" && (
          <Compass3D
            azimuthDeg={azDeg}
            altitudeDeg={altDeg}
            bearingDeg={bearing}
            pitchDeg={pitch}
            zoom={zoom}
          />
        )}



        {/* Bento-mode overlay: invite user to re-enter the map */}
        {stage === "planner" && (
          <button
            onClick={() => setStage("map")}
            className="absolute inset-0 z-10 grid place-items-center bg-background/40 opacity-0 transition-opacity hover:opacity-100"
          >
            <span className="rounded-full bg-background/95 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.22em] text-foreground shadow-card">
              Edit location
            </span>
          </button>
        )}
      </div>

      {/* Planner stage occupies the remaining canvas */}
      {stage === "planner" && (
        <div className="absolute bottom-4 left-4 right-4 top-20 z-10 grid grid-cols-1 gap-4 md:grid-cols-[44vw_1fr]">
          <div />
          <CropPlanner selected={selectedCrops} onToggle={toggleCrop} />
        </div>
      )}

      {/* Floating stage Next/Back button */}
      <button
        onClick={() => setStage(stage === "map" ? "planner" : "map")}
        className="absolute bottom-6 right-6 z-30 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-mono text-[11px] uppercase tracking-[0.22em] text-primary-foreground shadow-card transition-transform active:scale-[0.97]"
      >
        {stage === "map" ? (
          <>
            Next · Crops <ArrowRight size={13} weight="bold" />
          </>
        ) : (
          <>
            <CaretLeft size={13} weight="bold" /> Back to map
          </>
        )}
      </button>

      {/* Stage-1 UI: hide everything map-specific while in the planner */}
      {stage === "map" && (
        <>


      {/* Top-left: search + presets */}
      <div className="absolute left-4 top-20 z-10 flex w-[300px] flex-col gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            geocode();
          }}
          className="flex items-center gap-2 rounded-full bg-background/85 px-3 py-2 shadow-card backdrop-blur"
        >
          <MapPin size={13} weight="fill" className="text-primary" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search address or city"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="submit"
            className="text-[10px] font-mono uppercase tracking-wider text-primary disabled:opacity-50"
            disabled={searching}
          >
            {searching ? "..." : "Go"}
          </button>
        </form>
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => setLocation(p.lat, p.lng)}
              className="rounded-full bg-background/75 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground shadow-border backdrop-blur hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top-center: layer toggles */}
      <div className="absolute left-1/2 top-20 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-background/85 p-1 shadow-card backdrop-blur">
        <ToggleChip
          active={showBuildings}
          onClick={() => toggle("showBuildings")}
          icon={<Buildings size={12} weight="fill" />}
          label="Buildings"
        />
        <ToggleChip
          active={showShadows}
          onClick={() => toggle("showShadows")}
          icon={<Moon size={12} weight="fill" />}
          label="Shadows"
        />
        <ToggleChip
          active={showSunPath}
          onClick={() => toggle("showSunPath")}
          icon={<Sun size={12} weight="fill" />}
          label="Sun path"
        />
        <ToggleChip
          active={showTrees}
          onClick={() => toggle("showTrees")}
          icon={<Tree size={12} weight="fill" />}
          label="Trees"
        />
        <ToggleChip
          active={placedGreenhouse}
          onClick={togglePlacedGreenhouse}
          icon={<Plant size={12} weight="fill" />}
          label="Greenhouse"
        />
      </div>

      {/* Bottom time HUD */}
      <div className="absolute inset-x-4 bottom-4 z-10 rounded-2xl bg-background/90 px-4 py-3 shadow-card backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlaying}
              className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-[0.97]"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}
            </button>
            <div>
              <div className="font-display text-2xl leading-none tracking-[-0.01em]">
                {fmtTime(date, timezone)}
              </div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {fmtDate(date, timezone)} · {timezone} · {lat.toFixed(3)}, {lng.toFixed(3)}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 rounded-full bg-background/60 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border">
              <GlobeHemisphereEast size={11} weight="bold" />
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="bg-transparent text-foreground focus:outline-none"
              >
                {TIMEZONES.includes(timezone) ? null : <option value={timezone}>{timezone}</option>}
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
              <button
                type="button"
                className="ml-1 text-primary"
                onClick={() => {
                  const d = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
                  setTimezone(d);
                }}
              >
                detect
              </button>
            </label>
            <label className="flex items-center gap-1 rounded-full bg-background/60 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border">
              Date
              <input
                type="date"
                value={`${tzParts.y}-${pad(tzParts.m)}-${pad(tzParts.d)}`}
                onChange={(e) => setDateOnly(e.target.value)}
                className="bg-transparent text-foreground focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-1 rounded-full bg-background/60 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border">
              Time
              <input
                type="time"
                value={`${pad(tzParts.h)}:${pad(tzParts.min)}`}
                onChange={(e) => setTimeOnly(e.target.value)}
                className="bg-transparent text-foreground focus:outline-none"
              />
            </label>
          </div>
          <div className="flex items-center gap-4">
            <Stat
              icon={isNight ? <Moon size={11} weight="fill" /> : <Sun size={11} weight="fill" />}
              label="Altitude"
              value={`${altDeg.toFixed(1)}°`}
            />
            <Stat
              icon={<CompassRose size={11} weight="bold" />}
              label="Azimuth"
              value={`${azDeg.toFixed(0)}°`}
            />
            <Stat
              icon={<Sun size={11} weight="bold" />}
              label="Sunrise"
              value={times.sunrise ? fmtTime(times.sunrise, timezone) : "—"}
            />
            <Stat
              icon={<Moon size={11} weight="bold" />}
              label="Sunset"
              value={times.sunset ? fmtTime(times.sunset, timezone) : "—"}
            />
          </div>
        </div>



        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <SliderRow
            label="Time of day"
            value={minutesOfDay}
            min={0}
            max={1439}
            step={5}
            onChange={setHourMinute}
            display={fmtTime(date, timezone)}
          />
          <SliderRow
            label="Day of year"
            value={dayOfYear}
            min={1}
            max={365}
            step={1}
            onChange={setDayOfYear}
            display={new Date(Date.UTC(tzParts.y, tzParts.m - 1, tzParts.d)).toLocaleDateString([], { month: "short", day: "numeric", timeZone: "UTC" })}
          />
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          {[
            { label: "Equinox Mar", m: 2, d: 20 },
            { label: "Solstice Jun", m: 5, d: 21 },
            { label: "Equinox Sep", m: 8, d: 22 },
            { label: "Solstice Dec", m: 11, d: 21 },
            { label: "Now", m: -1, d: -1 },
          ].map((p) => (
            <button
              key={p.label}
              onClick={() => {
                if (p.m < 0) return setDate(new Date());
                const d = new Date(date);
                d.setMonth(p.m, p.d);
                setDate(d);
              }}
              className="rounded-full bg-background/60 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border hover:text-foreground"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right rail (collapsible) */}
      <button
        onClick={() => setRailOpen((o) => !o)}
        className="absolute right-0 top-1/2 z-20 -translate-y-1/2 grid h-12 w-7 place-items-center rounded-l-md bg-background/85 text-foreground shadow-card backdrop-blur"
        aria-label="Toggle panel"
        style={{ right: railOpen ? 360 : 0, transition: "right 250ms cubic-bezier(0.16,1,0.3,1)" }}
      >
        {railOpen ? <CaretRight size={14} /> : <CaretLeft size={14} />}
      </button>
      <aside
        className="absolute right-0 top-20 bottom-28 z-10 w-[360px] overflow-y-auto rounded-l-2xl bg-background/92 p-4 shadow-card backdrop-blur"
        style={{
          transform: railOpen ? "translateX(0)" : "translateX(100%)",
          transition: "transform 280ms cubic-bezier(0.16,1,0.3,1)",
        }}
      >
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              Site
            </div>
            <h3 className="mt-2 font-display text-2xl leading-none tracking-[-0.01em]">
              {lat.toFixed(4)}°, {lng.toFixed(4)}°
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <LabeledInput
                label="Lat"
                value={lat}
                onChange={(v) => setLocation(v, lng)}
                step={0.0001}
              />
              <LabeledInput
                label="Lng"
                value={lng}
                onChange={(v) => setLocation(lat, v)}
                step={0.0001}
              />
            </div>
            <button
              onClick={() => setDate(new Date())}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-background/60 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-foreground shadow-border hover:bg-background"
            >
              <ArrowsClockwise size={11} weight="bold" />
              Reset to now
            </button>
          </div>

          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Greenhouse
              </div>
              <button
                onClick={togglePlacedGreenhouse}
                className="rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider shadow-border"
                style={{
                  backgroundColor: placedGreenhouse
                    ? "var(--color-primary)"
                    : "transparent",
                  color: placedGreenhouse
                    ? "var(--color-primary-foreground)"
                    : "var(--color-foreground)",
                }}
              >
                {placedGreenhouse ? "Placed" : "Place at site"}
              </button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Drops a {greenhouseWidth.toFixed(0)} × {greenhouseDepth.toFixed(0)} m footprint at
              the site centre. Rotate to find the orientation that exits least shadow at noon.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <LabeledInput
                label="Width m"
                value={greenhouseWidth}
                onChange={(v) => setGreenhouseSize(Math.max(2, v), greenhouseDepth)}
                step={1}
              />
              <LabeledInput
                label="Depth m"
                value={greenhouseDepth}
                onChange={(v) => setGreenhouseSize(greenhouseWidth, Math.max(2, v))}
                step={1}
              />
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>Rotation</span>
                <span className="text-foreground">{greenhouseRotation.toFixed(0)}°</span>
              </div>
              <input
                type="range"
                min={-90}
                max={90}
                step={1}
                value={greenhouseRotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="mt-1 w-full accent-primary"
              />
              <button
                onClick={() => {
                  // Auto-orient: long axis east-west = rotation 0 if depth > width.
                  const target = greenhouseDepth >= greenhouseWidth ? 0 : 90;
                  setRotation(target);
                }}
                className="mt-2 inline-flex items-center gap-2 rounded-full bg-background/60 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border hover:text-foreground"
              >
                <ArrowsClockwise size={10} weight="bold" />
                Auto-orient
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              Solar events
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-y-2 font-mono text-[11px]">
              <EventRow label="Sunrise" t={times.sunrise} />
              <EventRow label="Solar noon" t={times.noon} />
              <EventRow label="Sunset" t={times.sunset} />
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              <Pill label="Altitude" value={`${altDeg.toFixed(1)}°`} />
              <Pill label="Azimuth" value={`${azDeg.toFixed(0)}°`} />
            </div>

            <div className="mt-4 rounded-xl bg-background/60 p-3 shadow-border">
              <div className="flex items-center justify-between">
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  Engine sync
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                    syncDelta <= syncThreshold
                      ? "bg-emerald-500/15 text-emerald-600"
                      : "bg-red-500/15 text-red-600"
                  }`}
                >
                  {syncDelta <= syncThreshold ? "in sync" : "drift"} · Δ {syncDelta.toFixed(3)}°
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Threshold
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={syncThreshold}
                  onChange={(e) => setSyncThreshold(Number(e.target.value) || 0)}
                  className="w-16 rounded bg-background px-2 py-1 font-mono text-[11px] text-foreground shadow-border focus:outline-none"
                />
                <span className="font-mono text-[10px] text-muted-foreground">deg</span>
                <button
                  onClick={() => useSolarStore.getState().toggle("debug")}
                  className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-1 font-mono text-[10px] uppercase tracking-wider shadow-border ${
                    debug ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"
                  }`}
                >
                  <Bug size={11} weight="bold" /> Debug
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>
        </>
      )}
    </div>

  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>{label}</span>
        <span className="text-foreground">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 w-full accent-primary"
      />
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="text-right">
      <div className="flex items-center justify-end gap-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="font-display text-sm">{value}</div>
    </div>
  );
}

function ToggleChip({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {active ? <Eye size={11} weight="bold" /> : <EyeSlash size={11} weight="bold" />}
      {icon}
      {label}
    </button>
  );
}

function LabeledInput({
  label,
  value,
  onChange,
  step,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <input
        type="number"
        value={value}
        step={step}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(n);
        }}
        className="mt-1 w-full rounded-md bg-background/60 px-2 py-1 font-mono text-xs text-foreground shadow-border focus:outline-none focus:ring-1 focus:ring-primary"
      />
    </label>
  );
}

function EventRow({ label, t }: { label: string; t?: Date | null }) {
  return (
    <>
      <dt className="uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="text-right text-foreground">
        {t && !isNaN(t.getTime()) ? fmtTime(t) : "—"}
      </dd>
    </>
  );
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background/60 px-3 py-2 shadow-border">
      <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="font-display text-lg">{value}</div>
    </div>
  );
}

// 3D-styled compass: tilted disc with cardinal letters and a sun needle.
// The needle's length encodes altitude — shrinks toward the dot at zenith,
// grows along the horizon ring at sunrise/sunset.
// Shared base zoom for overlay-plane scaling. Crosshair and compass anchor
// here so their on-ground sizes track the map (2× per zoom level).
const BASE_ZOOM = 16.6;
function zoomScale(zoom: number) {
  // Cap to keep the overlay legible at city zooms and survey zooms alike.
  return Math.max(0.45, Math.min(2.6, Math.pow(2, zoom - BASE_ZOOM)));
}

function CrosshairOverlay({
  bearingDeg,
  pitchDeg,
  zoom,
}: {
  bearingDeg: number;
  pitchDeg: number;
  zoom: number;
}) {
  // Mirror MapLibre's camera: rotateX(pitch) tilts the ground plane away,
  // rotateZ(-bearing) keeps the reticle north-aligned regardless of map rotation.
  const scale = zoomScale(zoom);
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] grid place-items-center">
      <div style={{ perspective: "900px" }}>
        <div
          className="relative h-[68px] w-[68px]"
          style={{
            transform: `rotateX(${pitchDeg}deg) rotateZ(${-bearingDeg}deg) scale(${scale})`,
            transformOrigin: "50% 50%",
            transition: "transform 80ms linear",
          }}
        >
          {/* Ground ring */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: "1.5px solid var(--color-primary)",
              boxShadow: "0 0 0 3px rgba(255,255,255,0.45), 0 8px 18px -10px rgba(0,0,0,0.5)",
            }}
          />
          {/* N/E/S/W ticks on the plane */}
          {[0, 90, 180, 270].map((a) => (
            <span
              key={a}
              className="absolute left-1/2 top-1/2 origin-bottom"
              style={{
                width: 1.5,
                height: a % 180 === 0 ? 14 : 10,
                background: a === 0 ? "var(--color-primary)" : "rgba(0,0,0,0.55)",
                transform: `translate(-50%, -100%) rotate(${a}deg) translateY(-26px)`,
              }}
            />
          ))}
          {/* Centre pin */}
          <div
            className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              background: "var(--color-primary)",
              boxShadow: "0 0 0 3px rgba(255,255,255,0.85)",
            }}
          />
        </div>
        <div className="mt-2 grid place-items-center font-mono text-[9px] uppercase tracking-wider text-foreground">
          <span className="rounded-full bg-background/90 px-2 py-0.5 shadow-border">N</span>
        </div>
      </div>
    </div>
  );
}

function Compass3D({
  azimuthDeg,
  altitudeDeg,
  bearingDeg = 0,
  pitchDeg = 55,
  zoom = BASE_ZOOM,
}: {
  azimuthDeg: number;
  altitudeDeg: number;
  bearingDeg?: number;
  pitchDeg?: number;
  zoom?: number;
}) {
  const altClamped = Math.max(-10, Math.min(90, altitudeDeg));
  const altFrac = Math.max(0, Math.min(1, altClamped / 90));
  const needleLen = 46 * (1 - altFrac * 0.65);
  const isNight = altitudeDeg <= 0;
  // Use the map's actual pitch as rotateX — the disc tilts identically to the
  // map view, so the compass plane and the ground plane share one camera.
  const tilt = Math.max(0, Math.min(85, pitchDeg));
  const innerRotation = -bearingDeg;
  // Zoom couples to a subtle disc scale, mirroring how the ground enlarges.
  const scale = 0.85 + (zoomScale(zoom) - 1) * 0.18;
  return (
    <div className="pointer-events-none absolute right-6 top-24 z-[6]">
      <div className="relative h-[170px] w-[190px]">
        <div
          className="relative h-[140px] w-[140px]"
          style={{ perspective: "640px" }}
        >
          <div
            className="absolute inset-0 rounded-full"
            style={{
              transform: `rotateX(${tilt}deg) rotateZ(${innerRotation}deg) scale(${scale})`,
              transformOrigin: "50% 50%",
              background:
                "radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.72) 60%, rgba(255,255,255,0.4) 100%)",
              boxShadow:
                "0 18px 36px -16px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(0,0,0,0.08)",
              transition: "transform 120ms linear",
            }}
          >
            {[
              { l: "N", a: 0 },
              { l: "E", a: 90 },
              { l: "S", a: 180 },
              { l: "W", a: 270 },
            ].map(({ l, a }) => {
              const r = 56;
              const rad = (a - 90) * (Math.PI / 180);
              const x = 70 + Math.cos(rad) * r;
              const y = 70 + Math.sin(rad) * r;
              return (
                <span
                  key={l}
                  className="absolute font-mono text-[10px] font-bold uppercase tracking-wider"
                  style={{
                    left: x,
                    top: y,
                    // Counter the parent's rotations so labels stay face-on to the camera.
                    transform: `translate(-50%, -50%) rotateZ(${-innerRotation}deg) rotateX(${-tilt}deg)`,
                    color: l === "N" ? "var(--color-primary)" : "rgba(0,0,0,0.55)",
                  }}
                >
                  {l}
                </span>
              );
            })}
            {Array.from({ length: 24 }).map((_, i) => {
              const a = (i * 15 - 90) * (Math.PI / 180);
              return (
                <span
                  key={i}
                  className="absolute bg-black/30"
                  style={{
                    left: 70 + Math.cos(a) * 64,
                    top: 70 + Math.sin(a) * 64,
                    width: i % 6 === 0 ? 3 : 1.5,
                    height: i % 6 === 0 ? 6 : 3,
                    transform: `translate(-50%, -50%) rotate(${i * 15}deg)`,
                  }}
                />
              );
            })}
            {/* Sun needle: azimuth is geographic; the parent rotateZ(-bearing)
                already converts it to screen space. */}
            <div
              className="absolute left-1/2 top-1/2 origin-bottom"
              style={{
                width: 3,
                height: needleLen,
                transform: `translate(-50%, -100%) rotate(${azimuthDeg}deg)`,
                transformOrigin: "50% 100%",
                background: isNight
                  ? "linear-gradient(to top, rgba(80,90,120,0.9), rgba(120,140,180,0.4))"
                  : "linear-gradient(to top, oklch(0.78 0.18 70), oklch(0.92 0.18 90))",
                borderRadius: 2,
                boxShadow: isNight ? "none" : "0 0 8px oklch(0.85 0.18 80 / 0.6)",
              }}
            />
            <div
              className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background: "var(--color-primary)",
                boxShadow: "0 0 0 3px rgba(255,255,255,0.85)",
              }}
            />
          </div>
        </div>

        {/* Altitude bar: explicit 0–90° readout so elevation is unambiguous. */}
        <div className="absolute right-0 top-2 flex h-[130px] w-7 flex-col items-center">
          <div className="relative h-full w-2 overflow-hidden rounded-full bg-black/10">
            <div
              className="absolute bottom-0 left-0 right-0 rounded-full"
              style={{
                height: `${altFrac * 100}%`,
                background: isNight
                  ? "linear-gradient(to top, rgba(80,90,120,0.7), rgba(140,160,200,0.4))"
                  : "linear-gradient(to top, oklch(0.7 0.16 60), oklch(0.92 0.18 90))",
                transition: "height 120ms linear",
              }}
            />
            {[30, 60].map((deg) => (
              <span
                key={deg}
                className="absolute left-1/2 h-px w-3 -translate-x-1/2 bg-black/30"
                style={{ bottom: `${(deg / 90) * 100}%` }}
              />
            ))}
          </div>
          <span className="mt-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
            ALT
          </span>
        </div>

        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-background/90 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground shadow-border">
          AZ {azimuthDeg.toFixed(0)}° · ALT {altitudeDeg.toFixed(0)}° · BRG {Math.round(((bearingDeg % 360) + 360) % 360)}° · Z {zoom.toFixed(1)}
        </div>
      </div>
    </div>
  );
}



