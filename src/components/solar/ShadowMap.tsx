import { useEffect, useRef } from "react";
import maplibregl, { type Map as MLMap, type StyleSpecification } from "maplibre-gl";
import * as SunCalc from "suncalc";
import * as turf from "@turf/turf";
import { useSolarStore } from "@/store/solarStore";
import { sunDirFromDate } from "@/lib/sunMath";

// suncalc v2 returns DEGREES, compass-from-north (0=N, 90=E, 180=S, 270=W).
// Normalise to radians so the rest of the file can reason in one unit.
function getSun(date: Date, lat: number, lng: number) {
  const p = SunCalc.getPosition(date, lat, lng);
  const azCompassDeg = ((p.azimuth % 360) + 360) % 360;
  return {
    azCompassDeg,
    azCompassRad: (azCompassDeg * Math.PI) / 180,
    altDeg: p.altitude,
    altRad: (p.altitude * Math.PI) / 180,
  };
}

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const BUILDING_LAYER_ID = "pasisera-3d-buildings";
const SHADOW_LAYER_ID = "pasisera-shadows";
const SHADOW_SOURCE_ID = "pasisera-shadows-src";
const GH_SOURCE_ID = "pasisera-greenhouse-src";
const GH_LAYER_ID = "pasisera-greenhouse";
const GH_OUTLINE_LAYER_ID = "pasisera-greenhouse-outline";
const SUN_PATH_SOURCE_ID = "pasisera-sunpath-src";
const SUN_PATH_LAYER_ID = "pasisera-sunpath";
const SUN_PATH_GLOW_LAYER_ID = "pasisera-sunpath-glow";
const SUN_DOT_SOURCE_ID = "pasisera-sundot-src";
const SUN_DOT_LAYER_ID = "pasisera-sundot";
const EXPOSURE_LAYER_ID = "pasisera-exposure";
const TREES_SOURCE_ID = "pasisera-trees-src";
const TREES_CANOPY_ID = "pasisera-trees-canopy";
const TREES_TRUNK_ID = "pasisera-trees-trunk";
const TREE_SHADOW_SOURCE_ID = "pasisera-tree-shadows-src";
const TREE_SHADOW_LAYER_ID = "pasisera-tree-shadows";

// Mapbox-inspired light palette: warm paper land, soft blue water, white roads.
const BRAND = {
  background: "#eef1ee",
  water: "#a8d3e8",
  waterShimmer: "#7fb8d4",
  park: "#cfe6c5",
  wood: "#bcdcb0",
  built: "#e6e4dc",
  builtAlt: "#dedbd1",
  road: "#ffffff",
  roadCasing: "#c8c6bd",
  highway: "#ffd76b",
  highwayCasing: "#c89a2b",
  artery: "#ffe8a8",
  arteryCasing: "#c8b06a",
  rail: "#b5b3a8",
  label: "#3a3a36",
  labelHalo: "#ffffff",
};

export function ShadowMap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const rafRef = useRef<number | null>(null);
  const readyRef = useRef(false);

  const lat = useSolarStore((s) => s.lat);
  const lng = useSolarStore((s) => s.lng);
  const date = useSolarStore((s) => s.date);
  const showShadows = useSolarStore((s) => s.showShadows);
  const showBuildings = useSolarStore((s) => s.showBuildings);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const showTrees = useSolarStore((s) => s.showTrees);
  const placedGreenhouse = useSolarStore((s) => s.placedGreenhouse);
  const greenhouseRotation = useSolarStore((s) => s.greenhouseRotation);
  const greenhouseWidth = useSolarStore((s) => s.greenhouseWidth);
  const greenhouseDepth = useSolarStore((s) => s.greenhouseDepth);
  const setLocation = useSolarStore((s) => s.setLocation);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: [lng, lat],
      zoom: 16.6,
      pitch: 55,
      bearing: -18,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");

    map.on("load", () => {
      applyBrandTheme(map);
      injectBuildingLayer(map);
      injectShadowLayer(map);
      injectExposureLayer(map);
      injectGreenhouseLayer(map);
      injectTreeLayers(map);
      injectSunPathLayers(map);
      try {
        map.setSky({
          "sky-color": "#cfe5f3",
          "horizon-color": "#eaf2f7",
          "fog-color": "#f3f1ea",
          "fog-ground-blend": 0.5,
          "horizon-fog-blend": 0.3,
          "sky-horizon-blend": 0.85,
        } as any);
      } catch {}
      readyRef.current = true;
      applyLight();
      updateGreenhouse();
      updateTrees();
      updateSunPath();
      map.once("idle", () => {
        updateShadows();
        updateExposure();
      });
    });

    // Continuous re-scale + live calculator: arc redraws and the store's
    // lat/lng/bearing/pitch/zoom tick along with the user's pan so the readout,
    // sun vector, and overlay camera transforms reflect the current viewport.
    let lastPush = 0;
    const pushView = () => {
      const now = performance.now();
      if (now - lastPush < 90) return;
      lastPush = now;
      const c = map.getCenter();
      const s = useSolarStore.getState();
      if (Math.abs(c.lat - s.lat) > 5e-6 || Math.abs(c.lng - s.lng) > 5e-6) {
        s.setLocation(c.lat, c.lng);
      }
      const b = map.getBearing();
      const p = map.getPitch();
      const z = map.getZoom();
      if (
        Math.abs(b - s.bearing) > 0.3 ||
        Math.abs(p - s.pitch) > 0.3 ||
        Math.abs(z - s.zoom) > 0.05
      ) {
        s.setView(b, p, z);
      }
    };
    map.on("move", () => {
      updateSunPath();
      pushView();
    });
    map.on("rotate", pushView);
    map.on("pitch", pushView);
    map.on("zoom", pushView);
    map.on("moveend", () => {
      pushView();
      scheduleShadowUpdate();
      updateExposure();
      updateTrees();
    });
    map.on("zoomend", scheduleShadowUpdate);
    map.on("sourcedata", (e: any) => {
      if (!readyRef.current) return;
      if (e.isSourceLoaded && e.sourceId && /openmaptiles|composite|building/i.test(e.sourceId)) {
        scheduleShadowUpdate();
      }
    });



    map.on("click", (e) => {
      if ((e.originalEvent as MouseEvent).shiftKey) {
        setLocation(e.lngLat.lat, e.lngLat.lng);
      }
    });


    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      map.remove();
      mapRef.current = null;
      readyRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    const c = m.getCenter();
    // Skip the easeTo if the map is already pointing here (the change came
    // from our own moveend handler), otherwise we'd loop forever.
    if (Math.abs(c.lat - lat) > 1e-5 || Math.abs(c.lng - lng) > 1e-5) {
      m.easeTo({ center: [lng, lat], duration: 1200 });
    }
    const t = window.setTimeout(() => {
      scheduleShadowUpdate();
      updateGreenhouse();
      updateTrees();
      updateSunPath();
      updateExposure();
    }, 1300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);


  useEffect(() => {
    applyLight();
    scheduleShadowUpdate();
    updateSunPath();
    updateExposure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  useEffect(() => {
    updateGreenhouse();
    scheduleShadowUpdate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedGreenhouse, greenhouseRotation, greenhouseWidth, greenhouseDepth]);

  useEffect(() => {
    updateTrees();
    scheduleShadowUpdate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTrees]);

  useEffect(() => {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const set = (id: string, v: boolean) => {
      if (m.getLayer(id)) m.setLayoutProperty(id, "visibility", v ? "visible" : "none");
    };
    set(BUILDING_LAYER_ID, showBuildings);
    set(SHADOW_LAYER_ID, showShadows);
    set(EXPOSURE_LAYER_ID, showShadows);
    set(TREE_SHADOW_LAYER_ID, showShadows && showTrees);
    set(TREES_CANOPY_ID, showTrees);
    set(TREES_TRUNK_ID, showTrees);
    set(SUN_PATH_LAYER_ID, showSunPath);
    set(SUN_PATH_GLOW_LAYER_ID, showSunPath);
    set(SUN_DOT_LAYER_ID, showSunPath);
    set("pasisera-sunpath-hours", showSunPath);
    set("pasisera-sunpath-hours-lbl", showSunPath);
  }, [showBuildings, showShadows, showSunPath, showTrees]);

  function scheduleShadowUpdate() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      updateShadows();
      updateExposure();
    });
  }

  function applyLight() {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const sun = getSun(date, lat, lng);
    const altDeg = sun.altDeg;
    const azDeg = sun.azCompassDeg;
    const polar = Math.max(0, Math.min(90, 90 - altDeg));
    try {
      m.setLight({
        anchor: "map",
        position: [1.5, azDeg, polar],
        color: altDeg > 0 ? "#fff8e7" : "#9aaab8",
        intensity: altDeg > 0 ? Math.min(0.75, 0.25 + altDeg / 70) : 0.1,
      });
    } catch {}
  }

  function updateGreenhouse() {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const src = m.getSource(GH_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    if (!placedGreenhouse) {
      src.setData({ type: "FeatureCollection", features: [] } as any);
      return;
    }
    const center = turf.point([lng, lat]);
    const rect = turf.transformRotate(
      turf.polygon([rectCoords(lng, lat, greenhouseWidth, greenhouseDepth)]),
      greenhouseRotation,
      { pivot: center as any },
    );
    (rect.properties as any) = { height: 5.5, min_height: 0 };
    src.setData({ type: "FeatureCollection", features: [rect as any] } as any);
  }

  // Sun path radius scales with the current viewport so the arc reads at any zoom,
  // mirroring shadowmap.org's celestial-dome-on-the-ground projection.
  function sunPathRadiusMeters(): number {
    const m = mapRef.current;
    if (!m) return 250;
    const b = m.getBounds();
    const widthM = haversineM(b.getWest(), lat, b.getEast(), lat);
    return Math.max(120, Math.min(widthM * 0.28, 4000));
  }

  function updateSunPath() {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const pathSrc = m.getSource(SUN_PATH_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    const dotSrc = m.getSource(SUN_DOT_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (!pathSrc || !dotSrc) return;

    const RADIUS_M = sunPathRadiusMeters();
    const project = (altRad: number, azCompassDeg: number) => {
      const r = RADIUS_M * Math.cos(Math.max(0, altRad));
      return offsetLngLat(lng, lat, azCompassDeg, r);
    };

    const sampleArc = (refDate: Date, step = 4) => {
      const arc: number[][] = [];
      const r0 = new Date(refDate);
      r0.setHours(0, 0, 0, 0);
      for (let mins = 0; mins <= 1440; mins += step) {
        const t = new Date(r0.getTime() + mins * 60_000);
        const p = getSun(t, lat, lng);
        if (p.altRad <= 0) continue;
        arc.push(project(p.altRad, p.azCompassDeg));
      }
      return arc;
    };

    const features: any[] = [];
    const year = date.getFullYear();

    // Solstice + equinox envelopes (annual range at this latitude).
    const summer = sampleArc(new Date(year, 5, 21), 6);
    const winter = sampleArc(new Date(year, 11, 21), 6);
    const equinox = sampleArc(new Date(year, 2, 20), 6);
    if (summer.length > 1) features.push(turf.lineString(summer, { kind: "summer" }));
    if (winter.length > 1) features.push(turf.lineString(winter, { kind: "winter" }));
    if (equinox.length > 1) features.push(turf.lineString(equinox, { kind: "equinox" }));

    // Today's arc — drawn on top, bright + solid.
    const today = sampleArc(date, 4);
    if (today.length > 1) features.push(turf.lineString(today, { kind: "day" }));

    // Hour markers along today's arc.
    const d0 = new Date(date);
    d0.setHours(0, 0, 0, 0);
    for (let h = 0; h < 24; h++) {
      const t = new Date(d0);
      t.setHours(h, 0, 0, 0);
      const p = getSun(t, lat, lng);
      if (p.altRad <= 0) continue;
      features.push(
        turf.point(project(p.altRad, p.azCompassDeg), {
          hour: h,
          major: h % 3 === 0,
        }),
      );
    }

    pathSrc.setData({ type: "FeatureCollection", features } as any);

    const cur = getSun(date, lat, lng);
    if (cur.altRad > 0) {
      dotSrc.setData({
        type: "FeatureCollection",
        features: [turf.point(project(cur.altRad, cur.azCompassDeg)) as any],
      } as any);
    } else {
      dotSrc.setData({ type: "FeatureCollection", features: [] } as any);
    }
  }

  function updateTrees() {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const treeSrc = m.getSource(TREES_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    const shadowSrc = m.getSource(TREE_SHADOW_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (!treeSrc || !shadowSrc) return;
    if (!showTrees) {
      treeSrc.setData({ type: "FeatureCollection", features: [] } as any);
      shadowSrc.setData({ type: "FeatureCollection", features: [] } as any);
      return;
    }

    const trees: any[] = [];
    const seen = new Set<string>();
    const center = m.getCenter();
    const cosLat = Math.cos((center.lat * Math.PI) / 180);
    const mPerDegLng = 111_320 * cosLat;
    const mPerDegLat = 110_540;

    // Scatter inside visible park / wood polygons.
    let parks: any[] = [];
    try {
      const style = m.getStyle() as StyleSpecification;
      const parkLayerIds = (style.layers as any[])
        .filter(
          (l) =>
            l.type === "fill" &&
            /(park|wood|forest|grass|cemetery|garden|recreation|pitch|nature_reserve)/i.test(l.id),
        )
        .map((l) => l.id);
      if (parkLayerIds.length) {
        parks = m.queryRenderedFeatures(undefined, { layers: parkLayerIds });
      }
    } catch {}

    const rand = mulberry32(0xc0ffee);
    for (const f of parks) {
      const geom = f.geometry;
      const polys =
        geom.type === "Polygon"
          ? [(geom as GeoJSON.Polygon).coordinates]
          : geom.type === "MultiPolygon"
            ? (geom as GeoJSON.MultiPolygon).coordinates
            : [];
      for (const poly of polys) {
        const ring = poly[0];
        if (!ring || ring.length < 3) continue;
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        for (const [x, y] of ring) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        const area =
          (maxX - minX) * mPerDegLng * ((maxY - minY) * mPerDegLat);
        const target = Math.min(40, Math.max(3, Math.floor(area / 600)));
        let attempts = 0;
        let placed = 0;
        while (placed < target && attempts < target * 8) {
          attempts++;
          const x = minX + rand() * (maxX - minX);
          const y = minY + rand() * (maxY - minY);
          if (!pointInRing([x, y], ring)) continue;
          const key = `${x.toFixed(5)},${y.toFixed(5)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          trees.push(turf.point([x, y], { h: 6 + rand() * 4, r: 2.2 + rand() * 1.4 }));
          placed++;
        }
      }
    }

    // Decorative ring around the placed greenhouse.
    if (placedGreenhouse) {
      const rOuter = Math.max(greenhouseWidth, greenhouseDepth) * 0.85 + 4;
      const N = 16;
      for (let i = 0; i < N; i++) {
        const az = (i / N) * 360 + 11.25;
        const [x, y] = offsetLngLat(lng, lat, az, rOuter);
        const key = `${x.toFixed(5)},${y.toFixed(5)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        trees.push(turf.point([x, y], { h: 5.5, r: 1.8 }));
      }
    }

    treeSrc.setData({ type: "FeatureCollection", features: trees } as any);

    // Tree shadows: each tree becomes a soft ellipse offset along the anti-sun vector.
    const sun = getSun(date, lat, lng);
    if (sun.altRad <= 0.02) {
      shadowSrc.setData({ type: "FeatureCollection", features: [] } as any);
      return;
    }
    const azCompass = sun.azCompassRad;
    const k = Math.min(1 / Math.tan(sun.altRad), 30);
    const dirE = -Math.sin(azCompass);
    const dirN = -Math.cos(azCompass);
    const shadows: any[] = [];
    for (const t of trees) {
      const [x, y] = t.geometry.coordinates as [number, number];
      const h = (t.properties?.h as number) ?? 6;
      const r = (t.properties?.r as number) ?? 2;
      const offM = h * k;
      const dLng = (dirE * offM) / mPerDegLng;
      const dLat = (dirN * offM) / mPerDegLat;
      const cx = x + dLng;
      const cy = y + dLat;
      // Approximate canopy shadow with an n-gon circle.
      const ring: number[][] = [];
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        ring.push([
          cx + (Math.cos(a) * r) / mPerDegLng,
          cy + (Math.sin(a) * r) / mPerDegLat,
        ]);
      }
      try {
        shadows.push(turf.polygon([ring]));
      } catch {}
    }
    shadowSrc.setData({ type: "FeatureCollection", features: shadows } as any);
  }

  // Compute the integral of daylight a point receives over the current date,
  // expressed as a radial overlay around the site (brighter = more sun).
  function updateExposure() {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const src = m.getSource(EXPOSURE_LAYER_ID + "-src") as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    let total = 0;
    let count = 0;
    const d0 = new Date(date);
    d0.setHours(0, 0, 0, 0);
    for (let m2 = 0; m2 < 1440; m2 += 15) {
      const p = getSun(new Date(d0.getTime() + m2 * 60_000), lat, lng);
      total += Math.max(0, Math.sin(p.altRad));
      count++;
    }
    const intensity = Math.min(1, total / (count * 0.5));
    const circle = turf.circle([lng, lat], 0.14, { steps: 64, units: "kilometers" });
    (circle.properties as any) = { intensity };
    src.setData({ type: "FeatureCollection", features: [circle as any] } as any);
  }

  // Real-time shadow projection: for every visible building footprint, sweep
  // each edge along the sun-anti-direction (length = h / tan(altitude)) and
  // emit per-edge quads + the displaced cap. Handles concave footprints
  // correctly without needing turf.union per frame.
  function updateShadows() {
    const m = mapRef.current;
    if (!m || !m.isStyleLoaded()) return;
    const src = m.getSource(SHADOW_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    const sun = getSun(date, lat, lng);
    const altRad = sun.altRad;
    if (altRad <= 0.02) {
      src.setData({ type: "FeatureCollection", features: [] } as any);
      return;
    }
    // Shadow falls opposite the sun. suncalc v2 returns compass-from-north
    // in degrees; getSun() normalises to radians.
    const azCompass = sun.azCompassRad;
    const k = Math.min(1 / Math.tan(altRad), 40);
    // Direction vector pointing AWAY from sun, in metres per metre of height.
    const dirE = -Math.sin(azCompass); // east component
    const dirN = -Math.cos(azCompass); // north component

    const center = m.getCenter();
    const cosLat = Math.cos((center.lat * Math.PI) / 180);
    const mPerDegLng = 111_320 * cosLat;
    const mPerDegLat = 110_540;

    let buildings: any[] = [];
    try {
      if (m.getLayer(BUILDING_LAYER_ID)) {
        buildings = m.queryRenderedFeatures(undefined, { layers: [BUILDING_LAYER_ID] });
      }
    } catch {}
    let ghFeats: any[] = [];
    if (placedGreenhouse) {
      try {
        ghFeats = m.querySourceFeatures(GH_SOURCE_ID) || [];
      } catch {}
    }
    const features = [...buildings, ...ghFeats];

    const out: GeoJSON.Feature[] = [];
    const seen = new Set<string | number>();
    for (const f of features) {
      const id = (f as any).id ?? `${f.properties?.osm_id ?? f.properties?.["@id"] ?? Math.random()}`;
      if (seen.has(id)) continue;
      seen.add(id);

      const h = Number(
        f.properties?.render_height ??
          f.properties?.height ??
          (f.properties?.levels ? Number(f.properties.levels) * 3 : 8),
      );
      if (!Number.isFinite(h) || h <= 1) continue;
      const offM = h * k;
      const dLng = (dirE * offM) / mPerDegLng;
      const dLat = (dirN * offM) / mPerDegLat;

      const geom = f.geometry;
      const polys: number[][][][] =
        geom.type === "Polygon"
          ? [(geom as GeoJSON.Polygon).coordinates]
          : geom.type === "MultiPolygon"
            ? (geom as GeoJSON.MultiPolygon).coordinates
            : [];

      for (const poly of polys) {
        const ring = poly[0];
        if (!ring || ring.length < 3) continue;

        // 1. Per-edge swept quads — correct for any (convex or concave) footprint.
        for (let i = 0; i < ring.length - 1; i++) {
          const [x1, y1] = ring[i];
          const [x2, y2] = ring[i + 1];
          const quad: number[][] = [
            [x1, y1],
            [x2, y2],
            [x2 + dLng, y2 + dLat],
            [x1 + dLng, y1 + dLat],
            [x1, y1],
          ];
          try {
            out.push(turf.polygon([quad]) as any);
          } catch {}
        }
        // 2. The displaced roof footprint — caps the swept band.
        const cap = ring.map(([x, y]) => [x + dLng, y + dLat]);
        try {
          out.push(turf.polygon([cap]) as any);
        } catch {}
      }
    }
    src.setData({ type: "FeatureCollection", features: out } as any);
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      <DebugOverlay lat={lat} lng={lng} date={date} />
      <div className="pointer-events-none absolute bottom-2 left-3 z-10 rounded-md bg-background/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground shadow-border backdrop-blur">
        shift + click to place site
      </div>
    </div>
  );
}

function DebugOverlay({ lat, lng, date }: { lat: number; lng: number; date: Date }) {
  const debug = useSolarStore((s) => s.debug);
  if (!debug) return null;
  const v = sunDirFromDate(date, lat, lng);
  const R = 70;
  const cx = 90, cy = 90;
  // ENU → SVG: east → +x, north → -y. Sun ray length shrinks with altitude.
  const horiz = Math.max(0.05, Math.hypot(v.east, v.north));
  const sx = cx + (v.east / horiz) * R * Math.cos(Math.max(0, Math.asin(v.up)));
  const sy = cy - (v.north / horiz) * R * Math.cos(Math.max(0, Math.asin(v.up)));
  return (
    <div className="pointer-events-none absolute right-3 top-3 z-10 rounded-xl bg-background/85 p-2 shadow-card backdrop-blur">
      <div className="mb-1 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
        ENU debug
      </div>
      <svg width={180} height={180} viewBox="0 0 180 180">
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="rgba(0,0,0,0.15)" strokeDasharray="2 3" />
        {/* East: red */}
        <line x1={cx} y1={cy} x2={cx + R} y2={cy} stroke="#dc2626" strokeWidth={1.5} />
        <text x={cx + R + 4} y={cy + 3} fontFamily="monospace" fontSize="9" fill="#dc2626">E</text>
        {/* North: green */}
        <line x1={cx} y1={cy} x2={cx} y2={cy - R} stroke="#16a34a" strokeWidth={1.5} />
        <text x={cx - 3} y={cy - R - 4} fontFamily="monospace" fontSize="9" fill="#16a34a">N</text>
        {/* West / South tick */}
        <line x1={cx} y1={cy} x2={cx - R} y2={cy} stroke="rgba(0,0,0,0.25)" />
        <line x1={cx} y1={cy} x2={cx} y2={cy + R} stroke="rgba(0,0,0,0.25)" />
        {/* Sun ray (magenta) */}
        <line x1={cx} y1={cy} x2={sx} y2={sy} stroke="#d946ef" strokeWidth={2} />
        <circle cx={sx} cy={sy} r={3} fill="#d946ef" />
      </svg>
      <div className="mt-1 font-mono text-[9px] text-muted-foreground">
        alt {(Math.asin(v.up) * 180 / Math.PI).toFixed(1)}° · az {((v.azimuth * 180) / Math.PI).toFixed(0)}°
      </div>
    </div>
  );
}

/* --------------------------- helpers --------------------------- */

function rectCoords(lng: number, lat: number, widthM: number, depthM: number) {
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const dLng = widthM / 2 / (111_320 * cosLat);
  const dLat = depthM / 2 / 110_540;
  return [
    [lng - dLng, lat - dLat],
    [lng + dLng, lat - dLat],
    [lng + dLng, lat + dLat],
    [lng - dLng, lat + dLat],
    [lng - dLng, lat - dLat],
  ];
}

function offsetLngLat(lng: number, lat: number, azDeg: number, distM: number) {
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const az = (azDeg * Math.PI) / 180;
  const dE = Math.sin(az) * distM;
  const dN = Math.cos(az) * distM;
  return [lng + dE / (111_320 * cosLat), lat + dN / 110_540];
}

function haversineM(lng1: number, lat1: number, lng2: number, lat2: number) {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointInRing(pt: number[], ring: number[][]) {
  let inside = false;
  const [x, y] = pt;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}



function applyBrandTheme(map: MLMap) {
  const style = map.getStyle() as StyleSpecification;
  for (const l of style.layers as any[]) {
    try {
      const id: string = l.id;
      const t: string = l.type;
      if (t === "background") {
        map.setPaintProperty(id, "background-color", BRAND.background);
        continue;
      }
      if (id.includes("water") || id.includes("ocean") || id.includes("sea")) {
        if (t === "fill") map.setPaintProperty(id, "fill-color", BRAND.water);
        if (t === "line") map.setPaintProperty(id, "line-color", BRAND.waterShimmer);
        continue;
      }
      if (id.includes("park") || id.includes("grass") || id.includes("cemetery")) {
        if (t === "fill") {
          map.setPaintProperty(id, "fill-color", BRAND.park);
          try { map.setPaintProperty(id, "fill-opacity", 0.55); } catch {}
        }
        continue;
      }
      if (id.includes("wood") || id.includes("forest")) {
        if (t === "fill") map.setPaintProperty(id, "fill-color", BRAND.wood);
        continue;
      }
      if (id.includes("residential") || id.includes("landuse") || id.includes("built")) {
        if (t === "fill") map.setPaintProperty(id, "fill-color", BRAND.built);
        continue;
      }
      if (id.includes("rail")) {
        if (t === "line") map.setPaintProperty(id, "line-color", BRAND.rail);
        continue;
      }
      // Primary / secondary arteries — amber
      if ((id.includes("primary") || id.includes("secondary")) && t === "line") {
        if (id.includes("casing")) map.setPaintProperty(id, "line-color", BRAND.arteryCasing);
        else map.setPaintProperty(id, "line-color", BRAND.artery);
        continue;
      }
      // Motorways — emerald
      if ((id.includes("motorway") || id.includes("trunk")) && t === "line") {
        if (id.includes("casing")) map.setPaintProperty(id, "line-color", BRAND.highwayCasing);
        else map.setPaintProperty(id, "line-color", BRAND.highway);
        continue;
      }
      if (
        (id.includes("road") ||
          id.includes("highway") ||
          id.includes("street") ||
          id.includes("transportation")) &&
        t === "line"
      ) {
        if (id.includes("casing") || id.includes("outline"))
          map.setPaintProperty(id, "line-color", BRAND.roadCasing);
        else map.setPaintProperty(id, "line-color", BRAND.road);
        continue;
      }
      if (t === "symbol") {
        try {
          map.setPaintProperty(id, "text-color", BRAND.label);
          map.setPaintProperty(id, "text-halo-color", BRAND.labelHalo);
          map.setPaintProperty(id, "text-halo-width", 1.6);
        } catch {}
      }
    } catch {}
  }
}

function injectBuildingLayer(map: MLMap) {
  const style = map.getStyle() as StyleSpecification;
  let source = "openmaptiles";
  let sourceLayer = "building";
  const existing = (style.layers as any[]).find(
    (l) => l["source-layer"] === "building" || l.id?.toLowerCase().includes("building"),
  );
  if (existing) {
    source = existing.source;
    sourceLayer = existing["source-layer"] ?? sourceLayer;
    try {
      map.setLayoutProperty(existing.id, "visibility", "none");
    } catch {}
  }

  let beforeId: string | undefined;
  for (const l of style.layers as any[]) {
    if (l.type === "symbol") {
      beforeId = l.id;
      break;
    }
  }

  if (map.getLayer(BUILDING_LAYER_ID)) return;
  map.addLayer(
    {
      id: BUILDING_LAYER_ID,
      type: "fill-extrusion",
      source,
      "source-layer": sourceLayer,
      minzoom: 13,
      filter: ["!=", ["geometry-type"], "Point"],
      paint: {
        "fill-extrusion-color": [
          "interpolate",
          ["linear"],
          ["coalesce", ["get", "render_height"], ["get", "height"], 10],
          0,
          "#f4f1e8",
          15,
          "#e6e2d4",
          45,
          "#d4cfbf",
          120,
          "#bdb7a4",
        ],
        "fill-extrusion-height": [
          "coalesce",
          ["get", "render_height"],
          ["get", "height"],
          ["*", ["coalesce", ["get", "levels"], 3], 3],
        ],
        "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], ["get", "min_height"], 0],
        "fill-extrusion-opacity": 0.96,
        "fill-extrusion-vertical-gradient": true,
      },
    } as any,
    beforeId,
  );
}

function injectShadowLayer(map: MLMap) {
  if (!map.getSource(SHADOW_SOURCE_ID)) {
    map.addSource(SHADOW_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (map.getLayer(SHADOW_LAYER_ID)) return;
  // Place ABOVE most ground fills but below buildings so it reads on roads/parks.
  map.addLayer(
    {
      id: SHADOW_LAYER_ID,
      type: "fill",
      source: SHADOW_SOURCE_ID,
      paint: {
        "fill-color": "#1a1d24",
        "fill-opacity": 0.42,
        "fill-antialias": true,
      },
    },
    BUILDING_LAYER_ID,
  );
}

function injectExposureLayer(map: MLMap) {
  const srcId = EXPOSURE_LAYER_ID + "-src";
  if (!map.getSource(srcId)) {
    map.addSource(srcId, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (map.getLayer(EXPOSURE_LAYER_ID)) return;
  map.addLayer(
    {
      id: EXPOSURE_LAYER_ID,
      type: "fill",
      source: srcId,
      paint: {
        "fill-color": [
          "interpolate",
          ["linear"],
          ["coalesce", ["get", "intensity"], 0],
          0,
          "#9aa3ad",
          0.5,
          "#ffe9a8",
          0.8,
          "#ffc94a",
          1,
          "#fff3b5",
        ],
        "fill-opacity": 0.18,
        "fill-antialias": true,
      },
    },
    BUILDING_LAYER_ID,
  );
}

function injectGreenhouseLayer(map: MLMap) {
  if (!map.getSource(GH_SOURCE_ID)) {
    map.addSource(GH_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getLayer(GH_LAYER_ID)) {
    map.addLayer({
      id: GH_LAYER_ID,
      type: "fill-extrusion",
      source: GH_SOURCE_ID,
      paint: {
        "fill-extrusion-color": "#c8c2b0",
        "fill-extrusion-height": ["coalesce", ["get", "height"], 5.5],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0.96,
        "fill-extrusion-vertical-gradient": true,
      },
    } as any);
  }
  if (!map.getLayer(GH_OUTLINE_LAYER_ID)) {
    map.addLayer({
      id: GH_OUTLINE_LAYER_ID,
      type: "line",
      source: GH_SOURCE_ID,
      paint: {
        "line-color": "#16a34a",
        "line-width": 2,
      },
    } as any);
  }
}

function injectSunPathLayers(map: MLMap) {
  if (!map.getSource(SUN_PATH_SOURCE_ID)) {
    map.addSource(SUN_PATH_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getSource(SUN_DOT_SOURCE_ID)) {
    map.addSource(SUN_DOT_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getLayer(SUN_PATH_GLOW_LAYER_ID)) {
    map.addLayer({
      id: SUN_PATH_GLOW_LAYER_ID,
      type: "line",
      source: SUN_PATH_SOURCE_ID,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#fbbf24",
        "line-width": 12,
        "line-opacity": 0.22,
        "line-blur": 8,
      },
    } as any);
  }
  if (!map.getLayer(SUN_PATH_LAYER_ID)) {
    map.addLayer({
      id: SUN_PATH_LAYER_ID,
      type: "line",
      source: SUN_PATH_SOURCE_ID,
      filter: ["has", "kind"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": [
          "match",
          ["get", "kind"],
          "day", "#f59e0b",
          "summer", "#fb923c",
          "winter", "#60a5fa",
          "equinox", "#94a3b8",
          "#fde68a",
        ],
        "line-width": [
          "match",
          ["get", "kind"],
          "day", 3.2,
          "summer", 1.6,
          "winter", 1.6,
          "equinox", 1.4,
          2,
        ],
        "line-opacity": [
          "match",
          ["get", "kind"],
          "day", 1,
          "summer", 0.7,
          "winter", 0.7,
          "equinox", 0.55,
          0.8,
        ],
        "line-dasharray": [
          "match",
          ["get", "kind"],
          "day", ["literal", [1]],
          "summer", ["literal", [3, 2]],
          "winter", ["literal", [3, 2]],
          "equinox", ["literal", [1, 2]],
          ["literal", [1]],
        ] as any,
      },
    } as any);
  }
  if (!map.getLayer("pasisera-sunpath-hours")) {
    map.addLayer({
      id: "pasisera-sunpath-hours",
      type: "circle",
      source: SUN_PATH_SOURCE_ID,
      filter: ["has", "hour"],
      paint: {
        "circle-radius": ["case", ["==", ["get", "major"], true], 4.5, 2.5],
        "circle-color": "#fff7e0",
        "circle-stroke-color": "#b45309",
        "circle-stroke-width": ["case", ["==", ["get", "major"], true], 1.6, 1],
      },
    } as any);
    map.addLayer({
      id: "pasisera-sunpath-hours-lbl",
      type: "symbol",
      source: SUN_PATH_SOURCE_ID,
      filter: ["all", ["has", "hour"], ["==", ["get", "major"], true]],
      layout: {
        "text-field": ["concat", ["to-string", ["get", "hour"]], "h"],
        "text-size": 10,
        "text-offset": [0, -1.3],
        "text-font": ["Noto Sans Regular"],
      },
      paint: {
        "text-color": "#7a4a06",
        "text-halo-color": "#fff7e0",
        "text-halo-width": 1.6,
      },
    } as any);
  }

  if (!map.getLayer(SUN_DOT_LAYER_ID)) {
    map.addLayer({
      id: SUN_DOT_LAYER_ID,
      type: "circle",
      source: SUN_DOT_SOURCE_ID,
      paint: {
        "circle-radius": 9,
        "circle-color": "#fbbf24",
        "circle-stroke-color": "#fff7e0",
        "circle-stroke-width": 2.5,
        "circle-blur": 0.2,
      },
    } as any);
  }
}

function injectTreeLayers(map: MLMap) {
  if (!map.getSource(TREE_SHADOW_SOURCE_ID)) {
    map.addSource(TREE_SHADOW_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getSource(TREES_SOURCE_ID)) {
    map.addSource(TREES_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });
  }
  if (!map.getLayer(TREE_SHADOW_LAYER_ID)) {
    map.addLayer(
      {
        id: TREE_SHADOW_LAYER_ID,
        type: "fill",
        source: TREE_SHADOW_SOURCE_ID,
        paint: {
          "fill-color": "#1a1d24",
          "fill-opacity": 0.32,
          "fill-antialias": true,
        },
      } as any,
      BUILDING_LAYER_ID,
    );
  }
  if (!map.getLayer(TREES_TRUNK_ID)) {
    map.addLayer({
      id: TREES_TRUNK_ID,
      type: "circle",
      source: TREES_SOURCE_ID,
      minzoom: 14,
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 14, 1.2, 18, 3],
        "circle-color": "#6b4a2b",
        "circle-opacity": 0.9,
      },
    } as any);
  }
  if (!map.getLayer(TREES_CANOPY_ID)) {
    map.addLayer({
      id: TREES_CANOPY_ID,
      type: "circle",
      source: TREES_SOURCE_ID,
      minzoom: 14,
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 14, 3, 18, 9],
        "circle-color": "#3f7d4a",
        "circle-stroke-color": "#2c5a36",
        "circle-stroke-width": 1,
        "circle-opacity": 0.92,
        "circle-translate": [0, -2],
      },
    } as any);
  }
}

