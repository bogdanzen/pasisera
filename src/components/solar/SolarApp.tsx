import { useEffect, useMemo, useRef, useState } from "react";
import { CesiumGlobe } from "./CesiumGlobe";
import { TimeController } from "./TimeController";
import { SunHUD } from "./SunHUD";
import { SettingsPanel } from "./SettingsPanel";
import { WebGLFallback } from "./WebGLFallback";
import { useSolarStore } from "@/store/solarStore";
import { sunPosition } from "@/lib/sun";
import { decodeShareState } from "@/lib/share-state";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getIrradiance, getWeather, getMetar } from "@/lib/solar.functions";
import { crops } from "@/data/crops";

import {
  Sun,
  Drop,
  Wind,
  Cloud,
  Thermometer,
  MapPin,
  House,
  Lightning,
  ArrowRight,
  Crosshair,
  Eye,
  EyeSlash,
} from "@phosphor-icons/react";

type Probe = { lon: number; lat: number; height: number; inSun: boolean } | null;

export default function SolarApp() {
  const viewerRef = useRef<any>(null);
  const greenhouseRef = useRef<any>(null);
  const sunPathPrimRef = useRef<any>(null);
  const panelEntitiesRef = useRef<Map<string, any>>(new Map());
  const [probe, setProbe] = useState<Probe>(null);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const lat = useSolarStore((s) => s.lat);
  const lng = useSolarStore((s) => s.lng);
  const date = useSolarStore((s) => s.date);
  const greenhouseRotation = useSolarStore((s) => s.greenhouseRotation);
  const setRotation = useSolarStore((s) => s.setRotation);
  const panels = useSolarStore((s) => s.panels);
  const addPanel = useSolarStore((s) => s.addPanel);
  const removePanel = useSolarStore((s) => s.removePanel);
  const clearPanels = useSolarStore((s) => s.clearPanels);
  const setLocation = useSolarStore((s) => s.setLocation);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const toggle = useSolarStore((s) => s.toggle);
  const hydrate = useSolarStore((s) => s.hydrate);

  // WebGL detection
  const [webglOK, setWebglOK] = useState(true);
  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      setWebglOK(!!gl);
    } catch {
      setWebglOK(false);
    }
  }, []);

  // Hydrate from URL hash once on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const decoded = decodeShareState(window.location.hash);
    if (!decoded) return;
    hydrate({
      lat: decoded.lat ?? undefined,
      lng: decoded.lng ?? undefined,
      date: decoded.t ? new Date(decoded.t) : undefined,
      greenhouseRotation: decoded.r ?? undefined,
      quality: decoded.q ?? undefined,
      units: decoded.u ?? undefined,
      panels: decoded.p ?? undefined,
    } as any);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  // Drive Cesium clock from store date
  useEffect(() => {
    (async () => {
      const v = viewerRef.current;
      if (!v) return;
      const Cesium = await import("cesium");
      v.clock.currentTime = Cesium.JulianDate.fromDate(date);
      v.clock.shouldAnimate = false;
    })();
  }, [date]);

  // Maintain greenhouse model entity + sun-path polyline
  useEffect(() => {
    (async () => {
      const v = viewerRef.current;
      if (!v) return;
      const Cesium = await import("cesium");
      // Greenhouse: a parameterized 3D box (placeholder until .glb is uploaded)
      const position = Cesium.Cartesian3.fromDegrees(lng, lat, 0);
      const headingRad = Cesium.Math.toRadians(greenhouseRotation);
      const hpr = new Cesium.HeadingPitchRoll(headingRad, 0, 0);
      const orientation = Cesium.Transforms.headingPitchRollQuaternion(position, hpr);

      if (greenhouseRef.current) {
        v.entities.remove(greenhouseRef.current);
        greenhouseRef.current = null;
      }
      greenhouseRef.current = v.entities.add({
        id: "greenhouse",
        position,
        orientation,
        box: {
          dimensions: new Cesium.Cartesian3(8, 16, 4),
          material: Cesium.Color.fromCssColorString("rgba(190,230,210,0.35)"),
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString("#34d399"),
          shadows: Cesium.ShadowMode.ENABLED,
        },
        ellipse: {
          semiMinorAxis: 4,
          semiMajorAxis: 8,
          height: 0,
          material: Cesium.Color.fromCssColorString("rgba(52,211,153,0.18)"),
        },
      });
      // Roof ridge (gable cue)
      v.entities.add({
        id: "greenhouse-ridge",
        position,
        orientation,
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArrayHeights([
            lng - 0.00007 * Math.sin(headingRad),
            lat - 0.00007 * Math.cos(headingRad),
            6,
            lng + 0.00007 * Math.sin(headingRad),
            lat + 0.00007 * Math.cos(headingRad),
            6,
          ]),
          width: 2,
          material: Cesium.Color.fromCssColorString("#34d399"),
        },
      });
    })();
  }, [lat, lng, greenhouseRotation]);

  // Sun path 3D arc above the site
  useEffect(() => {
    (async () => {
      const v = viewerRef.current;
      if (!v) return;
      const Cesium = await import("cesium");
      if (sunPathPrimRef.current) {
        v.entities.removeById(sunPathPrimRef.current);
        sunPathPrimRef.current = null;
      }
      if (!showSunPath) return;
      const positions: number[] = [];
      for (let h = 0; h < 24; h += 0.25) {
        const d = new Date(date);
        d.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
        const p = sunPosition(d, lat, lng);
        if (p.altitude < 0) continue;
        const r = 400; // m
        const az = (p.azimuth - 90) * (Math.PI / 180);
        const alt = (p.altitude * Math.PI) / 180;
        const dx = Math.cos(az) * Math.cos(alt) * r;
        const dy = Math.sin(az) * Math.cos(alt) * r;
        const dz = Math.sin(alt) * r;
        // dx is east, dy is north; convert to lon/lat offsets (meters→deg approx)
        const lonO = dx / (111_320 * Math.cos((lat * Math.PI) / 180));
        const latO = -dy / 110_540; // svg-style? — we want north positive; flip sign below
        positions.push(lng + lonO, lat - latO, dz);
      }
      if (positions.length < 6) return;
      const id = "sun-path";
      v.entities.add({
        id,
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArrayHeights(positions),
          width: 2.5,
          material: Cesium.Color.fromCssColorString("rgba(250,204,21,0.8)"),
        },
      });
      sunPathPrimRef.current = id;
    })();
  }, [date, lat, lng, showSunPath]);

  // Shadow probe handler
  async function handleProbe() {
    const v = viewerRef.current;
    if (!v) return;
    const Cesium = await import("cesium");
    const handler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas);
    handler.setInputAction(async (evt: any) => {
      const ray = v.camera.getPickRay(evt.position);
      const ground = ray ? v.scene.globe.pick(ray, v.scene) : undefined;
      if (!ground) return;
      const carto = Cesium.Cartographic.fromCartesian(ground);
      const sp = sunPosition(date, lat, lng);
      const inSun = sp.altitude > 0; // simplified: above horizon means sun
      setProbe({
        lon: Cesium.Math.toDegrees(carto.longitude),
        lat: Cesium.Math.toDegrees(carto.latitude),
        height: carto.height,
        inSun,
      });
      handler.destroy();
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  // Auto-orient: pick rotation that maximizes winter midday sun across long axis
  function autoOrient() {
    const winter = new Date(date.getFullYear(), 11, 21, 12);
    let best = 0;
    let bestScore = -Infinity;
    for (let r = 0; r < 180; r += 5) {
      const sp = sunPosition(winter, lat, lng);
      // We want the south face (perpendicular to long axis) to face the sun.
      // Long axis points along heading; south face normal = heading + 90°
      const normalAz = (r + 90) % 360;
      const delta = Math.abs(((sp.azimuth - normalAz + 540) % 360) - 180);
      const score = Math.cos((delta * Math.PI) / 180) * Math.max(sp.altitude, 0);
      if (score > bestScore) {
        bestScore = score;
        best = r;
      }
    }
    setRotation(best);
  }

  // Drop a panel on click (toggle mode)
  const [panelMode, setPanelMode] = useState(false);
  useEffect(() => {
    if (!panelMode) return;
    const v = viewerRef.current;
    if (!v) return;
    let handler: any;
    (async () => {
      const Cesium = await import("cesium");
      handler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas);
      handler.setInputAction(async (evt: any) => {
        const ray = v.camera.getPickRay(evt.position);
        const ground = ray ? v.scene.globe.pick(ray, v.scene) : undefined;
        if (!ground) return;
        const carto = Cesium.Cartographic.fromCartesian(ground);
        addPanel({
          id: crypto.randomUUID(),
          lat: Cesium.Math.toDegrees(carto.latitude),
          lon: Cesium.Math.toDegrees(carto.longitude),
          tilt: Math.abs(lat),
          azimuth: lat >= 0 ? 180 : 0,
          area: 1.8, // m² per panel
        });
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    })();
    return () => handler?.destroy?.();
  }, [panelMode, addPanel, lat]);

  // Render panels
  useEffect(() => {
    (async () => {
      const v = viewerRef.current;
      if (!v) return;
      const Cesium = await import("cesium");
      // Clean removed
      for (const [id, ent] of panelEntitiesRef.current) {
        if (!panels.find((p) => p.id === id)) {
          v.entities.remove(ent);
          panelEntitiesRef.current.delete(id);
        }
      }
      for (const p of panels) {
        if (panelEntitiesRef.current.has(p.id)) continue;
        const ent = v.entities.add({
          position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat, 4.5),
          box: {
            dimensions: new Cesium.Cartesian3(1.7, 1.0, 0.06),
            material: Cesium.Color.fromCssColorString("rgba(30,80,180,0.85)"),
            outline: true,
            outlineColor: Cesium.Color.fromCssColorString("#0ea5e9"),
          },
        });
        panelEntitiesRef.current.set(p.id, ent);
      }
    })();
  }, [panels]);

  // --- Server data: irradiance + weather + metar ---
  const irrFn = useServerFn(getIrradiance);
  const wxFn = useServerFn(getWeather);
  const metarFn = useServerFn(getMetar);

  const irrQ = useQuery({
    queryKey: ["irradiance", lat.toFixed(2), lng.toFixed(2), greenhouseRotation],
    queryFn: () =>
      irrFn({ data: { lat, lng, tilt: Math.abs(lat), azimuth: (greenhouseRotation + 90) % 360 } }),
    staleTime: 60 * 60_000,
  });
  const wxQ = useQuery({
    queryKey: ["wx", lat.toFixed(2), lng.toFixed(2)],
    queryFn: () => wxFn({ data: { lat, lng } }),
    staleTime: 10 * 60_000,
  });
  const metarQ = useQuery({
    queryKey: ["metar", "LRBS"],
    queryFn: () => metarFn({ data: { station: "LRBS" } }),
    staleTime: 30 * 60_000,
  });

  const annualKWh = irrQ.data?.annualKWhPerM2 ?? 0;
  const panelAreaTotal = panels.reduce((a, p) => a + p.area, 0);
  // panel efficiency ~ 20%, performance ratio ~ 0.8
  const panelYield = annualKWh * panelAreaTotal * 0.2 * 0.8;

  const cropPicks = useMemo(() => {
    if (!wxQ.data?.daily?.length) return [] as typeof crops;
    const avgSunHours =
      wxQ.data.daily.reduce((a, d) => a + d.sunHours, 0) / wxQ.data.daily.length;
    return crops
      .map((c) => ({ ...c, fit: 1 - Math.abs(avgSunHours - 6) / 8 }))
      .sort((a, b) => (b as any).fit - (a as any).fit)
      .slice(0, 5);
  }, [wxQ.data]);

  const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

  return (
    <section className="pb-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {!webglOK && (
          <div className="mb-6">
            <WebGLFallback />
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">

          {/* Globe */}
          <div className="relative h-[640px]">
            <CesiumGlobe onViewer={(v) => (viewerRef.current = v)} />
            {/* HUD overlays */}
            <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-2">
              <span className="rounded-md bg-background/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-border backdrop-blur">
                <MapPin size={10} className="mr-1 inline" weight="fill" /> {lat.toFixed(3)},{" "}
                {lng.toFixed(3)}
              </span>
              <span className="rounded-md bg-background/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-border backdrop-blur">
                Click globe to move site
              </span>
            </div>
            <div className="absolute right-3 top-3 flex flex-col gap-2">
              <OverlayBtn active={panelMode} onClick={() => setPanelMode((m) => !m)}>
                <Lightning weight="fill" size={12} />
                {panelMode ? "Placing panels" : "Place panels"}
              </OverlayBtn>
              <OverlayBtn onClick={handleProbe}>
                <Crosshair weight="bold" size={12} />
                Shadow probe
              </OverlayBtn>
              <OverlayBtn onClick={autoOrient}>
                <House weight="duotone" size={12} />
                Auto-orient
              </OverlayBtn>
              <OverlayBtn onClick={() => toggle("showSunPath")}>
                {showSunPath ? <Eye size={12} weight="bold" /> : <EyeSlash size={12} weight="bold" />}
                Sun arc
              </OverlayBtn>
            </div>
            {probe && (
              <div className="absolute bottom-3 left-3 rounded-md bg-background/85 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-border backdrop-blur">
                {probe.inSun ? "In sun" : "In shadow"} · {probe.height.toFixed(0)} m
              </div>
            )}
          </div>

          {/* Right rail */}
          <div className="flex flex-col gap-4">
            <SunHUD />
            <TimeController />

            <div className="rounded-2xl bg-surface p-5 shadow-card">
              <div className="flex items-center justify-between">
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                  Greenhouse
                </div>
                <button
                  onClick={autoOrient}
                  className="rounded-full bg-background/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-foreground shadow-border hover:bg-background"
                >
                  Optimize
                </button>
              </div>
              <label className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>Rotation</span>
                <span className="text-foreground">{greenhouseRotation}°</span>
              </label>
              <input
                type="range"
                min={0}
                max={359}
                value={greenhouseRotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="mt-1 w-full accent-primary"
              />
              <div className="mt-2 font-mono text-[10px] text-muted-foreground">
                Long axis aligns to {greenhouseRotation}° from north. South-facing roof is at{" "}
                {((greenhouseRotation + 90) % 360).toFixed(0)}°.
            </div>
            <SettingsPanel />
          </div>
        </div>

        </div>

        {/* Analytics row */}
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {/* Irradiance */}
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Irradiance · {irrQ.data?.source ?? "loading"}
              </div>
              <Sun size={14} weight="duotone" className="text-primary" />
            </div>
            <div className="mt-3 font-sans text-3xl font-medium tracking-[-0.02em]">
              {annualKWh.toLocaleString()}{" "}
              <span className="font-mono text-xs text-muted-foreground">kWh/m²/yr</span>
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Surface tilt {Math.abs(lat).toFixed(0)}° · azimuth{" "}
              {((greenhouseRotation + 90) % 360).toFixed(0)}°
            </div>
            <div className="mt-4 flex h-24 items-end gap-1">
              {(irrQ.data?.monthly ?? []).map((m) => {
                const max = Math.max(...(irrQ.data?.monthly ?? []).map((x) => x.kWh), 1);
                const h = (m.kWh / max) * 100;
                return (
                  <button
                    key={m.month}
                    onClick={() => setSelectedMonth(m.month === selectedMonth ? null : m.month)}
                    className={`group flex-1 rounded-t-sm transition-colors ${
                      selectedMonth === m.month ? "bg-primary" : "bg-primary/40 hover:bg-primary/70"
                    }`}
                    style={{ height: `${h}%` }}
                    title={`${months[m.month - 1]}: ${m.kWh} kWh/m²`}
                  />
                );
              })}
            </div>
            <div className="mt-1 grid grid-cols-12 gap-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {months.map((m, i) => (
                <span key={i} className="text-center">
                  {m}
                </span>
              ))}
            </div>
            {selectedMonth && (
              <div className="mt-3 font-mono text-[10px] uppercase tracking-wider text-foreground">
                {months[selectedMonth - 1]} ·{" "}
                {irrQ.data?.monthly[selectedMonth - 1].kWh.toFixed(1)} kWh/m²
              </div>
            )}
          </div>

          {/* Panels */}
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Panel array
              </div>
              <button
                onClick={clearPanels}
                disabled={panels.length === 0}
                className="rounded-full bg-background/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-foreground shadow-border hover:bg-background disabled:opacity-30"
              >
                Clear
              </button>
            </div>
            <div className="mt-3 font-sans text-3xl font-medium tracking-[-0.02em]">
              {panelYield.toFixed(0)}{" "}
              <span className="font-mono text-xs text-muted-foreground">kWh/yr</span>
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {panels.length} panels · {panelAreaTotal.toFixed(1)} m² · 20% eff · 0.8 PR
            </div>
            <div className="mt-3 grid max-h-32 gap-1 overflow-y-auto pr-1">
              {panels.length === 0 && (
                <div className="rounded-md bg-background/40 px-3 py-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border">
                  Click "Place panels" then tap the map.
                </div>
              )}
              {panels.map((p, i) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-md bg-background/40 px-3 py-1.5 font-mono text-[10px] shadow-border"
                >
                  <span className="text-muted-foreground">
                    #{(i + 1).toString().padStart(2, "0")} · {p.lat.toFixed(3)}, {p.lon.toFixed(3)}
                  </span>
                  <button
                    onClick={() => removePanel(p.id)}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    remove
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={() => exportCSV(irrQ.data?.monthly ?? [], panels, panelYield)}
              className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-primary hover:underline"
            >
              Export CSV <ArrowRight size={10} weight="bold" />
            </button>
          </div>

          {/* Weather */}
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Atmosphere
              </div>
              <span className="rounded-full bg-background/60 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-foreground shadow-border">
                METAR {metarQ.data?.station ?? "—"}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Stat
                Icon={Thermometer}
                k="TMP"
                v={wxQ.data?.current ? `${Math.round(wxQ.data.current.tempC)}°C` : "—"}
              />
              <Stat
                Icon={Drop}
                k="RH"
                v={wxQ.data?.current ? `${wxQ.data.current.humidity}%` : "—"}
              />
              <Stat
                Icon={Wind}
                k="WND"
                v={wxQ.data?.current ? `${Math.round(wxQ.data.current.windKmh)}km/h` : "—"}
              />
              <Stat
                Icon={Cloud}
                k="CLD"
                v={wxQ.data?.current ? `${wxQ.data.current.cloudPct}%` : "—"}
              />
            </div>
            {metarQ.data?.raw && (
              <div className="mt-3 rounded-md bg-background/40 px-3 py-2 font-mono text-[10px] text-foreground shadow-border break-all">
                {metarQ.data.raw}
              </div>
            )}
            <div className="mt-3 grid grid-cols-7 gap-1">
              {(wxQ.data?.daily ?? []).slice(0, 14).map((d) => (
                <div
                  key={d.date}
                  className="flex flex-col items-center rounded bg-background/30 px-1 py-1.5 font-mono text-[9px] shadow-border"
                  title={`${d.date} · ${d.sunHours}h sun`}
                >
                  <span className="text-muted-foreground">
                    {new Date(d.date).getDate()}
                  </span>
                  <span className="text-primary">{d.sunHours.toFixed(1)}h</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Crop recommendation row */}
        {cropPicks.length > 0 && (
          <div className="mt-6 rounded-2xl bg-surface p-5 shadow-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              Recommended crops · 14-day sun average
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-5">
              {cropPicks.map((c) => (
                <div
                  key={c.slug}
                  className="rounded-xl bg-background/40 p-3 shadow-border"
                >
                  <div className="font-sans text-sm font-medium">{c.name}</div>
                  <div className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {c.cycleDays}d cycle · {c.yieldKgPerPlant}kg/plant
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick-jump location chips */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { name: "Bucharest", lat: 44.4268, lng: 26.1025 },
            { name: "Reykjavík", lat: 64.1466, lng: -21.9426 },
            { name: "Nairobi", lat: -1.2921, lng: 36.8219 },
            { name: "Quito", lat: -0.1807, lng: -78.4678 },
            { name: "Anchorage", lat: 61.2181, lng: -149.9003 },
            { name: "Singapore", lat: 1.3521, lng: 103.8198 },
          ].map((p) => (
            <button
              key={p.name}
              onClick={() => setLocation(p.lat, p.lng)}
              className="rounded-full bg-background/40 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border transition-colors hover:text-foreground"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function OverlayBtn({
  children,
  onClick,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider shadow-border backdrop-blur transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "bg-background/70 text-foreground hover:bg-background"
      }`}
    >
      {children}
    </button>
  );
}

function Stat({
  Icon,
  k,
  v,
}: {
  Icon: any;
  k: string;
  v: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-background/40 px-3 py-2 shadow-border">
      <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <Icon size={12} weight="light" />
        {k}
      </span>
      <span className="font-mono text-xs text-foreground">{v}</span>
    </div>
  );
}

function exportCSV(
  monthly: { month: number; kWh: number }[],
  panels: { id: string; lat: number; lon: number; area: number }[],
  panelYield: number,
) {
  const rows = [
    ["section", "key", "value"],
    ["summary", "annual_panel_yield_kwh", panelYield.toFixed(1)],
    ["summary", "panel_count", String(panels.length)],
    ...monthly.map((m) => ["irradiance_monthly", String(m.month), String(m.kWh)]),
    ...panels.map((p, i) => [
      "panel",
      String(i + 1),
      `${p.lat.toFixed(5)},${p.lon.toFixed(5)} ${p.area}m²`,
    ]),
  ];
  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `pasisera-solar-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
