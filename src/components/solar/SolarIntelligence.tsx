import { useEffect, useMemo, useRef, useState } from "react";
import SunCalc from "suncalc3";
import { ensureCesiumCss, ION_TOKEN } from "./cesium-bootstrap";
import {
  MagnifyingGlass,
  Play,
  Pause,
  ArrowCounterClockwise,
  Plus,
  Minus,
  House,
  Trash,
  Compass,
  Sun,
} from "@phosphor-icons/react";
import {
  sunDirENU,
  sunDirFromDate,
  angleBetween,
  tzOffsetMinutes,
  wallTimeToInstant,
  instantToWall,
  detectTimezone,
  dayEvents,
  normCompassRad,
  type SunDirENU,
} from "@/lib/sunMath";

type LatLng = { lat: number; lng: number };
type Greenhouse = { lat: number; lng: number; width: number; length: number; rotation: number };

const PIN_DEFAULT: LatLng = { lat: 44.4268, lng: 26.1025 };

// Compute the sun direction Cesium's SunLight is actually using for shadow
// casting at `julian`, expressed as an ENU unit vector at (lat, lng).
// We re-use Cesium's planetary-positions table (the same one feeding the
// shadow map) so the regression check is exact, not an approximation.
function cesiumSunDirENU(
  Cesium: any,
  julian: any,
  lat: number,
  lng: number,
): SunDirENU | null {
  try {
    const sunICRF = Cesium.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(
      julian,
      new Cesium.Cartesian3(),
    );
    const icrfToFixed =
      Cesium.Transforms.computeIcrfToFixedMatrix(julian) ||
      Cesium.Transforms.computeTemeToPseudoFixedMatrix(julian);
    if (!icrfToFixed) return null;
    const sunFixed = Cesium.Matrix3.multiplyByVector(icrfToFixed, sunICRF, new Cesium.Cartesian3());
    const observer = Cesium.Cartesian3.fromDegrees(lng, lat, 0);
    const toSun = Cesium.Cartesian3.subtract(sunFixed, observer, new Cesium.Cartesian3());
    // Rotate ECEF → ENU using the inverse of eastNorthUpToFixedFrame.
    const enuToFixed = Cesium.Transforms.eastNorthUpToFixedFrame(observer);
    const fixedToEnu = Cesium.Matrix4.inverseTransformation(enuToFixed, new Cesium.Matrix4());
    const local = Cesium.Matrix4.multiplyByPointAsVector(
      fixedToEnu,
      toSun,
      new Cesium.Cartesian3(),
    );
    const m = Math.hypot(local.x, local.y, local.z);
    if (m === 0) return null;
    return { east: local.x / m, north: local.y / m, up: local.z / m };
  } catch {
    return null;
  }
}

function fmtHM(d?: Date, tz?: string) {
  if (!d) return "—";
  if (tz) {
    const w = instantToWall(d, tz);
    return `${String(w.hour).padStart(2, "0")}:${String(w.minute).padStart(2, "0")}`;
  }
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function SolarIntelligence() {
  const ref = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const cesiumRef = useRef<any>(null);
  const pinEntityRef = useRef<any>(null);
  const sunPathRefs = useRef<{
    curve?: any;
    markers: any[];
    sunSphere?: any;
    vector?: any;
    compass?: any;
    debug: any[];
  }>({ markers: [], debug: [] });
  const greenhouseRefs = useRef<any[]>([]);

  const [ready, setReady] = useState(false);
  const [pin, setPin] = useState<LatLng>(PIN_DEFAULT);
  const [date, setDate] = useState<Date>(() => new Date());
  const [playing, setPlaying] = useState(false);
  const [search, setSearch] = useState("Bucharest, Romania");
  const [greenhouse, setGreenhouse] = useState<Greenhouse | null>(null);
  const [placing, setPlacing] = useState(false);
  const [weather, setWeather] = useState<any | null>(null);
  const [timezone, setTimezone] = useState<string>(() => detectTimezone());
  const [debug, setDebug] = useState(false);
  const [syncDelta, setSyncDelta] = useState<number | null>(null);
  const [syncThreshold, setSyncThreshold] = useState<number>(1);

  // -------- Cesium init --------
  useEffect(() => {
    ensureCesiumCss();
    let cancelled = false;

    (async () => {
      const Cesium = await import("cesium");
      cesiumRef.current = Cesium;
      if (cancelled || !ref.current) return;

      if (ION_TOKEN) Cesium.Ion.defaultAccessToken = ION_TOKEN;

      let terrain: any;
      try {
        terrain = ION_TOKEN ? await Cesium.createWorldTerrainAsync() : new Cesium.EllipsoidTerrainProvider();
      } catch {
        terrain = new Cesium.EllipsoidTerrainProvider();
      }

      const imagery = ION_TOKEN
        ? Cesium.ImageryLayer.fromProviderAsync(
            Cesium.IonImageryProvider.fromAssetId(3).catch(
              () => new Cesium.OpenStreetMapImageryProvider({ url: "https://tile.openstreetmap.org/" }) as any,
            ) as any,
          )
        : Cesium.ImageryLayer.fromProviderAsync(
            Promise.resolve(new Cesium.OpenStreetMapImageryProvider({ url: "https://tile.openstreetmap.org/" })),
          );

      const viewer = new Cesium.Viewer(ref.current, {
        terrainProvider: terrain,
        baseLayer: imagery,
        timeline: false,
        animation: false,
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        fullscreenButton: false,
        infoBox: false,
        selectionIndicator: false,
        shouldAnimate: false,
        requestRenderMode: false,
      });

      try {
        (viewer.cesiumWidget.creditContainer as HTMLElement).style.display = "none";
      } catch {}

      // Lighting + shadows — Cesium drives sun position from clock.currentTime
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.depthTestAgainstTerrain = true;
      viewer.scene.light = new Cesium.SunLight();
      viewer.shadows = true;
      viewer.terrainShadows = Cesium.ShadowMode.ENABLED;
      viewer.shadowMap.enabled = true;
      viewer.shadowMap.size = 2048;
      viewer.shadowMap.softShadows = true;
      viewer.shadowMap.darkness = 0.32;
      viewer.shadowMap.maximumDistance = 5000;
      viewer.shadowMap.normalOffset = true;
      if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = true;

      // Optional OSM buildings if ion token available
      if (ION_TOKEN) {
        try {
          const tileset = await Cesium.createOsmBuildingsAsync();
          tileset.shadows = Cesium.ShadowMode.ENABLED;
          viewer.scene.primitives.add(tileset);
        } catch {}
      }

      // Fly to default
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(PIN_DEFAULT.lng, PIN_DEFAULT.lat, 800),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-45), roll: 0 },
        duration: 0,
      });

      // Click handler: place pin (or greenhouse if placing mode)
      const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
      handler.setInputAction((evt: any) => {
        const ray = viewer.camera.getPickRay(evt.position);
        const pos = ray ? viewer.scene.globe.pick(ray, viewer.scene) : undefined;
        if (!pos) return;
        const c = Cesium.Cartographic.fromCartesian(pos);
        const lat = Cesium.Math.toDegrees(c.latitude);
        const lng = Cesium.Math.toDegrees(c.longitude);
        if (placingRef.current) {
          setGreenhouse({ lat, lng, width: 10, length: 20, rotation: 0 });
          setPlacing(false);
        } else {
          setPin({ lat, lng });
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

      viewerRef.current = viewer;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      const v = viewerRef.current;
      if (v && !v.isDestroyed?.()) v.destroy();
      viewerRef.current = null;
    };
  }, []);

  // Track placing flag in a ref so the click handler sees latest
  const placingRef = useRef(false);
  useEffect(() => {
    placingRef.current = placing;
  }, [placing]);

  // -------- Drive Cesium clock from `date` so sun + shadows follow --------
  useEffect(() => {
    const Cesium = cesiumRef.current;
    const v = viewerRef.current;
    if (!Cesium || !v) return;
    v.clock.currentTime = Cesium.JulianDate.fromDate(date);
    v.scene.requestRender();
  }, [date, ready]);

  // -------- Playback: advance 5 minutes / frame --------
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setDate((d) => new Date(d.getTime() + 5 * 60_000));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing]);

  // -------- Pin entity + camera move on pin change --------
  useEffect(() => {
    const Cesium = cesiumRef.current;
    const v = viewerRef.current;
    if (!Cesium || !v) return;

    if (pinEntityRef.current) v.entities.remove(pinEntityRef.current);
    pinEntityRef.current = v.entities.add({
      position: Cesium.Cartesian3.fromDegrees(pin.lng, pin.lat),
      point: {
        pixelSize: 12,
        color: Cesium.Color.fromCssColorString("#1B4332"),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }, [pin, ready]);

  // -------- Day-level sample cache: only depends on location + day + tz -----
  // Heavy SunCalc work (sunrise/sunset bisection + 180-sample arc + solstices
  // + hour markers) is cached here. The render effect below only re-runs the
  // cheap ENU→Cartesian conversion when the clock minute changes.
  const dayKey = useMemo(() => {
    const w = instantToWall(date, timezone);
    return `${w.year}-${w.month}-${w.day}`;
  }, [date, timezone]);

  const daySamples = useMemo(() => {
    const ev = dayEvents(date, pin.lat, pin.lng, timezone);
    const arcDirs: SunDirENU[] = [];
    if (ev.sunrise && ev.sunset && ev.sunset > ev.sunrise) {
      const totalMs = ev.sunset.getTime() - ev.sunrise.getTime();
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        const t = new Date(ev.sunrise.getTime() + (totalMs * i) / steps);
        const s = sunDirFromDate(t, pin.lat, pin.lng);
        arcDirs.push({ east: s.east, north: s.north, up: s.up });
      }
    } else {
      const day0 = new Date(date);
      day0.setHours(0, 0, 0, 0);
      for (let m = 0; m <= 1440; m += 10) {
        const t = new Date(day0.getTime() + m * 60_000);
        const s = sunDirFromDate(t, pin.lat, pin.lng);
        if (s.altitude > 0) arcDirs.push({ east: s.east, north: s.north, up: s.up });
      }
    }

    const hourMarkers: { hour: number; dir: SunDirENU; major: boolean }[] = [];
    if (ev.sunrise && ev.sunset) {
      const wallSunrise = instantToWall(ev.sunrise, timezone);
      const wallSunset = instantToWall(ev.sunset, timezone);
      const firstHour = wallSunrise.hour + (wallSunrise.minute > 0 ? 1 : 0);
      const lastHour = wallSunset.hour;
      for (let h = firstHour; h <= lastHour; h++) {
        const t = wallTimeToInstant(wallSunrise.year, wallSunrise.month, wallSunrise.day, h, 0, timezone);
        const s = sunDirFromDate(t, pin.lat, pin.lng);
        if (s.altitude <= 0) continue;
        hourMarkers.push({ hour: h, dir: { east: s.east, north: s.north, up: s.up }, major: h % 3 === 0 });
      }
    }

    const solstices: { color: string; dirs: SunDirENU[] }[] = [];
    const year = date.getFullYear();
    for (const { d, color } of [
      { d: new Date(year, 5, 21, 12), color: "#FF8B4A" },
      { d: new Date(year, 11, 21, 12), color: "#5BA3E0" },
    ]) {
      const sev = dayEvents(d, pin.lat, pin.lng, timezone);
      if (!sev.sunrise || !sev.sunset) continue;
      const totalMs = sev.sunset.getTime() - sev.sunrise.getTime();
      const steps = 120;
      const dirs: SunDirENU[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = new Date(sev.sunrise.getTime() + (totalMs * i) / steps);
        const s = sunDirFromDate(t, pin.lat, pin.lng);
        dirs.push({ east: s.east, north: s.north, up: s.up });
      }
      solstices.push({ color, dirs });
    }

    return { ev, arcDirs, hourMarkers, solstices };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin.lat, pin.lng, dayKey, timezone]);

  // -------- Sun path visualization (recompute on pin or date change) --------
  useEffect(() => {
    const Cesium = cesiumRef.current;
    const v = viewerRef.current;
    if (!Cesium || !v) return;

    const refs = sunPathRefs.current;
    [refs.curve, refs.sunSphere, refs.vector, refs.compass, ...refs.markers].forEach(
      (e) => e && v.entities.remove(e),
    );
    refs.markers = [];

    const origin = Cesium.Cartesian3.fromDegrees(pin.lng, pin.lat, 0);
    const enuMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(origin);
    const RADIUS = 200;

    function enuToCartesian(eastM: number, northM: number, upM: number) {
      const local = new Cesium.Cartesian3(eastM, northM, upM);
      return Cesium.Matrix4.multiplyByPoint(enuMatrix, local, new Cesium.Cartesian3());
    }

    refs.debug.forEach((e) => v.entities.remove(e));
    refs.debug = [];

    function sunCart(d: Date, scale = RADIUS) {
      const s = sunDirFromDate(d, pin.lat, pin.lng);
      return {
        cart: enuToCartesian(s.east * scale, s.north * scale, s.up * scale),
        alt: s.altitude,
        dir: { east: s.east, north: s.north, up: s.up } as SunDirENU,
      };
    }

    const ev = daySamples.ev;
    const arcPositions = daySamples.arcDirs.map((d) =>
      enuToCartesian(d.east * RADIUS, d.north * RADIUS, d.up * RADIUS),
    );

    if (arcPositions.length > 1) {
      refs.curve = v.entities.add({
        polyline: {
          positions: arcPositions,
          width: 3,
          material: Cesium.Color.fromCssColorString("#F5C842").withAlpha(0.95),
          clampToGround: false,
          arcType: Cesium.ArcType.NONE,
        },
      });
    }

    // ---- Hour markers (cached samples) ----
    for (const m of daySamples.hourMarkers) {
      const cart = enuToCartesian(m.dir.east * RADIUS, m.dir.north * RADIUS, m.dir.up * RADIUS);
      const marker = v.entities.add({
        position: cart,
        point: {
          pixelSize: m.major ? 8 : 5,
          color: Cesium.Color.fromCssColorString("#F5C842"),
          outlineColor: Cesium.Color.fromCssColorString("#1B4332"),
          outlineWidth: 1,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: m.major
          ? {
              text: `${m.hour}h`,
              font: "10px 'Geist Mono', monospace",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -14),
              disableDepthTestDistance: Number.POSITIVE_INFINITY,
            }
          : undefined,
      });
      refs.markers.push(marker);
    }

    // ---- Solstice arcs (cached samples) ----
    for (const sol of daySamples.solstices) {
      const pts = sol.dirs.map((d) => enuToCartesian(d.east * RADIUS, d.north * RADIUS, d.up * RADIUS));
      if (pts.length > 1) {
        const e = v.entities.add({
          polyline: {
            positions: pts,
            width: 1.5,
            material: new Cesium.PolylineDashMaterialProperty({
              color: Cesium.Color.fromCssColorString(sol.color).withAlpha(0.55),
              dashLength: 12,
            }),
            arcType: Cesium.ArcType.NONE,
          },
        });
        refs.markers.push(e);
      }
    }

    // ---- Current sun sphere + dashed ray (single source of truth) ----
    const nowSC = sunCart(date);
    if (nowSC.alt > -0.05) {
      refs.sunSphere = v.entities.add({
        position: nowSC.cart,
        ellipsoid: {
          radii: new Cesium.Cartesian3(8, 8, 8),
          material: Cesium.Color.fromCssColorString("#F5C842"),
        },
      });
      refs.vector = v.entities.add({
        polyline: {
          positions: [enuToCartesian(0, 0, 0), nowSC.cart],
          width: 1.5,
          material: new Cesium.PolylineDashMaterialProperty({
            color: Cesium.Color.fromCssColorString("#F5C842").withAlpha(0.65),
            dashLength: 8,
          }),
          arcType: Cesium.ArcType.NONE,
        },
      });
    }

    // ---- Compass rose ----
    refs.compass = v.entities.add({
      position: origin,
      ellipse: {
        semiMajorAxis: 50,
        semiMinorAxis: 50,
        material: Cesium.Color.fromCssColorString("#1B4332").withAlpha(0.0),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString("#1B4332").withAlpha(0.5),
        height: 0.1,
      },
    });

    // ---- Debug overlay: ENU axes + Cesium-derived sun ray ----
    if (debug) {
      const AX = 120; // metres
      const addAxis = (e: number, n: number, u: number, color: string, label: string) => {
        refs.debug.push(
          v.entities.add({
            polyline: {
              positions: [enuToCartesian(0, 0, 0), enuToCartesian(e, n, u)],
              width: 4,
              material: Cesium.Color.fromCssColorString(color),
              arcType: Cesium.ArcType.NONE,
            },
          }),
        );
        refs.debug.push(
          v.entities.add({
            position: enuToCartesian(e, n, u),
            label: {
              text: label,
              font: "bold 11px 'Geist Mono', monospace",
              fillColor: Cesium.Color.fromCssColorString(color),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              disableDepthTestDistance: Number.POSITIVE_INFINITY,
            },
          }),
        );
      };
      addAxis(AX, 0, 0, "#FF4D4F", "E");
      addAxis(0, AX, 0, "#52C41A", "N");
      addAxis(0, 0, AX, "#1890FF", "U");

      // The "Cesium-sync" ray: pull Cesium's actual SunLight direction at
      // the current clock and draw it in magenta. If SunCalc and Cesium
      // agree, this overlays the yellow ray exactly.
      const cesDir = cesiumSunDirENU(
        Cesium,
        Cesium.JulianDate.fromDate(date),
        pin.lat,
        pin.lng,
      );
      if (cesDir && cesDir.up > -0.05) {
        refs.debug.push(
          v.entities.add({
            polyline: {
              positions: [
                enuToCartesian(0, 0, 0),
                enuToCartesian(cesDir.east * RADIUS, cesDir.north * RADIUS, cesDir.up * RADIUS),
              ],
              width: 2,
              material: Cesium.Color.fromCssColorString("#FF00FF").withAlpha(0.85),
              arcType: Cesium.ArcType.NONE,
            },
          }),
        );
      }
    }

    // ---- Regression check: log if SunCalc vs Cesium drift > 1° ----
    const cesDirCheck = cesiumSunDirENU(
      Cesium,
      Cesium.JulianDate.fromDate(date),
      pin.lat,
      pin.lng,
    );
    if (cesDirCheck) {
      const delta = angleBetween(nowSC.dir, cesDirCheck);
      setSyncDelta(delta);
      if (delta > syncThreshold) {
        // eslint-disable-next-line no-console
        console.warn(
          `[solar-sync] SunCalc vs Cesium sun direction differ by ${delta.toFixed(3)}° at ${date.toISOString()} (${pin.lat.toFixed(3)}, ${pin.lng.toFixed(3)})`,
        );
      }
    } else {
      setSyncDelta(null);
    }

    v.scene.requestRender();
  }, [pin, date, ready, timezone, debug, daySamples]);

  // -------- Greenhouse model --------
  useEffect(() => {
    const Cesium = cesiumRef.current;
    const v = viewerRef.current;
    if (!Cesium || !v) return;
    greenhouseRefs.current.forEach((e) => v.entities.remove(e));
    greenhouseRefs.current = [];
    if (!greenhouse) return;

    const { lat, lng, width, length, rotation } = greenhouse;
    const center = Cesium.Cartesian3.fromDegrees(lng, lat, 0);
    const hpr = new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(rotation), 0, 0);
    const orientation = Cesium.Transforms.headingPitchRollQuaternion(center, hpr);

    // Body — half-sunken concrete box (height 2.5m, center at 1.25m)
    const body = v.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lng, lat, 1.25),
      orientation,
      box: {
        dimensions: new Cesium.Cartesian3(width, length, 2.5),
        material: Cesium.Color.fromCssColorString("#C4B9A8"),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString("#1B4332"),
        shadows: Cesium.ShadowMode.ENABLED,
      },
    });

    // Glass roof — angled plane (~33°), sits above body
    const tilt = Cesium.Math.toRadians(33);
    const roofHeight = 2.5 + Math.sin(tilt) * (length / 4);
    const roofHpr = new Cesium.HeadingPitchRoll(Cesium.Math.toRadians(rotation), tilt, 0);
    const roof = v.entities.add({
      position: Cesium.Cartesian3.fromDegrees(lng, lat, roofHeight),
      orientation: Cesium.Transforms.headingPitchRollQuaternion(
        Cesium.Cartesian3.fromDegrees(lng, lat, roofHeight),
        roofHpr,
      ),
      plane: {
        plane: new Cesium.Plane(Cesium.Cartesian3.UNIT_Z, 0),
        dimensions: new Cesium.Cartesian2(width, length),
        material: Cesium.Color.fromCssColorString("#7EB6C7").withAlpha(0.55),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString("#1B4332"),
        shadows: Cesium.ShadowMode.ENABLED,
      },
    });

    greenhouseRefs.current = [body, roof];
    v.scene.requestRender();
  }, [greenhouse, ready]);

  // -------- Geocoding (Nominatim) --------
  async function doSearch() {
    if (!search.trim()) return;
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(search)}&format=json&limit=1`,
        { headers: { Accept: "application/json" } },
      );
      const j = await r.json();
      if (j?.[0]) {
        const lat = parseFloat(j[0].lat);
        const lng = parseFloat(j[0].lon);
        setPin({ lat, lng });
        const Cesium = cesiumRef.current;
        const v = viewerRef.current;
        if (Cesium && v) {
          v.camera.flyTo({
            destination: Cesium.Cartesian3.fromDegrees(lng, lat, 800),
            orientation: { heading: 0, pitch: Cesium.Math.toRadians(-45), roll: 0 },
            duration: 1.2,
          });
        }
      }
    } catch {}
  }

  // -------- Weather (Open-Meteo) --------
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const r = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${pin.lat}&longitude=${pin.lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,uv_index`,
        );
        const j = await r.json();
        if (active) setWeather(j.current);
      } catch {
        if (active) setWeather(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [pin]);

  // -------- Derived sun info --------
  const sunInfo = useMemo(() => {
    const ev = dayEvents(date, pin.lat, pin.lng, timezone);
    const s = sunDirFromDate(date, pin.lat, pin.lng);
    return {
      sunrise: ev.sunrise,
      sunset: ev.sunset,
      noon: ev.noon,
      azimuth: (normCompassRad(s.azimuth) * 180) / Math.PI,
      altitude: (s.altitude * 180) / Math.PI,
    };
  }, [date, pin, timezone]);

  // -------- UI handlers (wall-time / tz-aware) --------
  const wall = useMemo(() => instantToWall(date, timezone), [date, timezone]);
  const dayOfYear = useMemo(() => {
    const jan1 = wallTimeToInstant(wall.year, 1, 1, 0, 0, timezone);
    const here = wallTimeToInstant(wall.year, wall.month, wall.day, 0, 0, timezone);
    return Math.floor((here.getTime() - jan1.getTime()) / 86_400_000) + 1;
  }, [wall, timezone]);
  const minuteOfDay = wall.hour * 60 + wall.minute;

  function setDOY(d: number) {
    const jan1 = wallTimeToInstant(wall.year, 1, 1, wall.hour, wall.minute, timezone);
    const target = new Date(jan1.getTime() + (d - 1) * 86_400_000);
    const w = instantToWall(target, timezone);
    setDate(wallTimeToInstant(w.year, w.month, w.day, wall.hour, wall.minute, timezone));
  }
  function setMOD(m: number) {
    setDate(wallTimeToInstant(wall.year, wall.month, wall.day, Math.floor(m / 60), m % 60, timezone));
  }

  function zoom(factor: number) {
    const Cesium = cesiumRef.current;
    const v = viewerRef.current;
    if (!Cesium || !v) return;
    const camera = v.camera;
    const cartographic = camera.positionCartographic;
    const h = cartographic.height;
    camera.zoomIn(h * factor);
  }

  function resetCamera() {
    const Cesium = cesiumRef.current;
    const v = viewerRef.current;
    if (!Cesium || !v) return;
    v.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(pin.lng, pin.lat, 800),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-45), roll: 0 },
      duration: 1,
    });
  }

  return (
    <div className="fixed inset-0 top-0 bg-[#0b0d0c]">
      <div ref={ref} className="absolute inset-0" />

      {/* Loading overlay */}
      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-[#0b0d0c] text-[#FAF8F5]">
          <div className="flex flex-col items-center gap-3">
            <Sun size={28} className="animate-spin text-[#F5C842]" />
            <div className="font-mono text-xs uppercase tracking-[0.22em]">Loading terrain…</div>
          </div>
        </div>
      )}

      {/* Side panel */}
      <aside className="pointer-events-auto absolute right-4 top-4 bottom-24 w-[360px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-black/10 bg-[rgba(250,248,245,0.9)] p-4 text-[#1a1f1c] shadow-xl backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#1B4332]">
            Pasisera Solar
          </div>
          <div className="font-mono text-[10px] text-[#1B4332]/60">
            {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
          </div>
        </div>

        {/* Search */}
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-black/10 bg-white/70 px-2.5 py-1.5">
          <MagnifyingGlass size={14} className="text-[#1B4332]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            placeholder="Search address or place"
            className="w-full bg-transparent text-sm outline-none placeholder:text-black/40"
          />
          <button onClick={doSearch} className="text-xs font-medium text-[#1B4332]">
            Go
          </button>
        </div>

        {/* Sun summary */}
        <Section title="Sun">
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
            <Stat k="Azimuth" v={`${sunInfo.azimuth.toFixed(0)}°`} />
            <Stat k="Altitude" v={`${sunInfo.altitude.toFixed(1)}°`} />
            <Stat k="Sunrise" v={fmtHM(sunInfo.sunrise, timezone)} />
            <Stat k="Sunset" v={fmtHM(sunInfo.sunset, timezone)} />
            <Stat k="Solar noon" v={fmtHM(sunInfo.noon, timezone)} />
            <Stat
              k="Daylight"
              v={
                sunInfo.sunrise && sunInfo.sunset
                  ? `${((sunInfo.sunset.getTime() - sunInfo.sunrise.getTime()) / 3_600_000).toFixed(2)} h`
                  : "—"
              }
            />
            <Stat
              k="Sync Δ"
              v={
                syncDelta == null
                  ? "—"
                  : `${syncDelta.toFixed(2)}° ${syncDelta <= syncThreshold ? "✓" : "✗"}`
              }
            />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                syncDelta == null
                  ? "bg-black/10 text-black/50"
                  : syncDelta <= syncThreshold
                  ? "bg-[#1B4332] text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {syncDelta == null ? "idle" : syncDelta <= syncThreshold ? "in sync" : "drift"}
            </span>
            <label className="flex items-center gap-1.5 font-mono text-[10px] text-black/60">
              <span>Δ ≤</span>
              <input
                type="number"
                min={0.01}
                max={10}
                step={0.05}
                value={syncThreshold}
                onChange={(e) => setSyncThreshold(Math.max(0.01, Number(e.target.value) || 0.01))}
                className="w-14 rounded border border-black/15 bg-white px-1 py-0.5 text-right"
              />
              <span>°</span>
            </label>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 font-mono text-[11px]">

            <Stat k="UTC offset" v={`${tzOffsetMinutes(date, timezone) >= 0 ? "+" : ""}${(tzOffsetMinutes(date, timezone) / 60).toFixed(1)}h`} />
          </div>
        </Section>

        {/* Time controls */}
        <Section title="Time">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-black/60">
            <span>
              {String(wall.year)}-{String(wall.month).padStart(2, "0")}-{String(wall.day).padStart(2, "0")}
            </span>
            <span className="text-[#1B4332]">
              {String(wall.hour).padStart(2, "0")}:{String(wall.minute).padStart(2, "0")}{" "}
              <span className="text-black/40">{timezone}</span>
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={365}
            value={dayOfYear}
            onChange={(e) => setDOY(Number(e.target.value))}
            className="mt-1 w-full accent-[#1B4332]"
          />
          <input
            type="range"
            min={0}
            max={1439}
            value={minuteOfDay}
            onChange={(e) => setMOD(Number(e.target.value))}
            className="mt-2 w-full accent-[#1B4332]"
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              onClick={() => setDate(new Date())}
              className="flex items-center gap-1 rounded-md border border-black/10 bg-white/70 px-2 py-1 text-[11px] font-medium text-[#1B4332] hover:bg-white"
            >
              <ArrowCounterClockwise size={12} /> Now
            </button>
            <button
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-1 rounded-md bg-[#1B4332] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#22573f]"
            >
              {playing ? <Pause size={12} weight="fill" /> : <Play size={12} weight="fill" />}
              {playing ? "Pause" : "Play"}
            </button>
            <div className="ml-auto flex items-center gap-1 text-[10px] font-mono text-black/50">
              <input
                type="date"
                value={`${String(wall.year).padStart(4, "0")}-${String(wall.month).padStart(2, "0")}-${String(wall.day).padStart(2, "0")}`}
                onChange={(e) => {
                  const [y, m, d] = e.target.value.split("-").map(Number);
                  setDate(wallTimeToInstant(y, m, d, wall.hour, wall.minute, timezone));
                }}
                className="bg-transparent outline-none"
              />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <label className="font-mono text-[10px] uppercase tracking-wider text-black/55">TZ</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="flex-1 rounded border border-black/10 bg-white/70 px-2 py-1 text-[11px]"
            >
              {(
                (Intl as any).supportedValuesOf
                  ? (Intl as any).supportedValuesOf("timeZone")
                  : [timezone, "UTC", "Europe/Bucharest", "Europe/London", "America/Los_Angeles", "Asia/Tokyo"]
              ).map((tz: string) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <button
              onClick={() => setTimezone(detectTimezone())}
              className="rounded border border-black/10 bg-white/70 px-2 py-1 text-[10px] font-medium text-[#1B4332] hover:bg-white"
              title="Use browser timezone"
            >
              Auto
            </button>
          </div>
          <label className="mt-2 flex items-center gap-2 text-[11px] text-[#1B4332]">
            <input type="checkbox" checked={debug} onChange={(e) => setDebug(e.target.checked)} />
            Debug overlay (ENU axes + Cesium-sync ray)
          </label>
        </Section>

        {/* Greenhouse */}
        <Section title="Greenhouse">
          {!greenhouse ? (
            <button
              onClick={() => setPlacing(true)}
              className={`flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium ${
                placing
                  ? "border-[#1B4332] bg-[#1B4332] text-white"
                  : "border-black/10 bg-white/70 text-[#1B4332] hover:bg-white"
              }`}
            >
              <House size={14} /> {placing ? "Click map to place…" : "Place greenhouse"}
            </button>
          ) : (
            <div className="space-y-2">
              <Row label="Rotation">
                <input
                  type="range"
                  min={0}
                  max={359}
                  value={greenhouse.rotation}
                  onChange={(e) =>
                    setGreenhouse({ ...greenhouse, rotation: Number(e.target.value) })
                  }
                  className="flex-1 accent-[#1B4332]"
                />
                <span className="w-10 font-mono text-[11px]">{greenhouse.rotation}°</span>
              </Row>
              <Row label="Width">
                <input
                  type="number"
                  value={greenhouse.width}
                  min={4}
                  max={40}
                  onChange={(e) => setGreenhouse({ ...greenhouse, width: Number(e.target.value) })}
                  className="w-16 rounded border border-black/10 bg-white/70 px-2 py-0.5 text-xs"
                />
                <span className="text-[11px] text-black/50">m</span>
              </Row>
              <Row label="Length">
                <input
                  type="number"
                  value={greenhouse.length}
                  min={4}
                  max={60}
                  onChange={(e) =>
                    setGreenhouse({ ...greenhouse, length: Number(e.target.value) })
                  }
                  className="w-16 rounded border border-black/10 bg-white/70 px-2 py-0.5 text-xs"
                />
                <span className="text-[11px] text-black/50">m</span>
              </Row>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => {
                    // Optimal: glass roof faces equator. In N hemisphere rotation 0 makes length along N-S.
                    // We want long roof axis E-W so panels point south → rotation = 90.
                    const opt = pin.lat >= 0 ? 90 : 270;
                    setGreenhouse({ ...greenhouse, rotation: opt });
                  }}
                  className="flex-1 rounded-md border border-black/10 bg-white/70 px-2 py-1 text-[11px] font-medium text-[#1B4332] hover:bg-white"
                >
                  <Compass size={11} className="mr-1 inline" /> Optimal
                </button>
                <button
                  onClick={() => setGreenhouse(null)}
                  className="flex-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                >
                  <Trash size={11} className="mr-1 inline" /> Remove
                </button>
              </div>
            </div>
          )}
        </Section>

        {/* Weather */}
        {weather && (
          <Section title="Weather">
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <Stat k="Temp" v={`${weather.temperature_2m?.toFixed(1)}°C`} />
              <Stat k="Humidity" v={`${weather.relative_humidity_2m}%`} />
              <Stat k="Wind" v={`${weather.wind_speed_10m?.toFixed(1)} m/s`} />
              <Stat k="UV" v={`${weather.uv_index ?? "—"}`} />
            </div>
          </Section>
        )}

        <div className="pt-2 text-[9px] font-mono uppercase tracking-wider text-black/40">
          Solar: Cesium + suncalc3 · Weather: Open-Meteo · Geocode: Nominatim
        </div>
      </aside>

      {/* Bottom bar */}
      <div className="pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full border border-black/10 bg-[rgba(250,248,245,0.9)] px-2 py-1.5 shadow-lg backdrop-blur-xl">
        <BarBtn onClick={() => zoom(0.3)} label="Zoom in">
          <Plus size={13} />
        </BarBtn>
        <BarBtn onClick={() => zoom(-0.3)} label="Zoom out">
          <Minus size={13} />
        </BarBtn>
        <BarBtn onClick={resetCamera} label="Reset">
          <ArrowCounterClockwise size={13} />
        </BarBtn>
        <div className="ml-2 font-mono text-[10px] text-black/50">
          Click map to set pin · Place greenhouse to cast shadows
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#1B4332]">
        {title}
      </div>
      {children}
    </div>
  );
}
function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-white/60 px-2 py-1 shadow-inner">
      <span className="text-black/55">{k}</span>
      <span className="text-[#1B4332]">{v}</span>
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 font-mono text-[10px] uppercase tracking-wider text-black/55">
        {label}
      </span>
      {children}
    </div>
  );
}
function BarBtn({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="grid h-8 w-8 place-items-center rounded-full text-[#1B4332] transition hover:bg-black/5 active:scale-95"
    >
      {children}
    </button>
  );
}
