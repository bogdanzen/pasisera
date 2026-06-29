import { useEffect, useMemo, useRef, useState } from "react";

/**
 * SunCalc-style helpers without the dependency: solar position approximation.
 * Good enough for layout overlays (not navigation).
 */
function solarPosition(date: Date, lat: number, lon: number) {
  const rad = Math.PI / 180;
  const dayOfYear =
    Math.floor((Number(date) - Number(new Date(date.getFullYear(), 0, 0))) / 864e5);
  const decl = 23.45 * Math.sin(((360 / 365) * (dayOfYear - 81)) * rad);
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + lon / 15;
  const hourAngle = (hours - 12) * 15;
  const altitude =
    Math.asin(
      Math.sin(lat * rad) * Math.sin(decl * rad) +
        Math.cos(lat * rad) * Math.cos(decl * rad) * Math.cos(hourAngle * rad),
    ) / rad;
  const azimuth =
    (Math.atan2(
      -Math.sin(hourAngle * rad),
      Math.tan(decl * rad) * Math.cos(lat * rad) -
        Math.sin(lat * rad) * Math.cos(hourAngle * rad),
    ) /
      rad +
      360) %
    360;
  return { altitude, azimuth };
}

const noonAzimuthSolarNoon = (lat: number) => (lat >= 0 ? 180 : 0);

export function PlacementMap() {
  const wrap = useRef<HTMLDivElement>(null);
  const [pin, setPin] = useState<{ lat: number; lon: number }>({
    lat: 44.4268,
    lon: 26.1025,
  });
  const [time, setTime] = useState(() => new Date());

  // OpenStreetMap tile preview (no token). Centered on pin via static tile math.
  const zoom = 14;
  const tileX = Math.floor(((pin.lon + 180) / 360) * Math.pow(2, zoom));
  const tileY = Math.floor(
    ((1 -
      Math.log(
        Math.tan((pin.lat * Math.PI) / 180) + 1 / Math.cos((pin.lat * Math.PI) / 180),
      ) /
        Math.PI) /
      2) *
      Math.pow(2, zoom),
  );

  const tiles = useMemo(() => {
    const arr: { dx: number; dy: number; x: number; y: number }[] = [];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        arr.push({ dx, dy, x: tileX + dx, y: tileY + dy });
    return arr;
  }, [tileX, tileY]);

  const sun = solarPosition(time, pin.lat, pin.lon);
  const optimalAxis = noonAzimuthSolarNoon(pin.lat); // long-axis perpendicular: 90° offset

  function handleClick(e: React.MouseEvent) {
    if (!wrap.current) return;
    const r = wrap.current.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width - 0.5;
    const fy = (e.clientY - r.top) / r.height - 0.5;
    // Approx degrees per pixel at zoom 14
    const degPerPx = 360 / Math.pow(2, zoom) / 256;
    setPin({
      lat: pin.lat - fy * r.height * degPerPx,
      lon: pin.lon + fx * r.width * degPerPx,
    });
  }

  // Sun arc - sample altitude through day
  const arc = useMemo(() => {
    const pts: string[] = [];
    for (let h = 4; h <= 21; h += 0.5) {
      const d = new Date(time);
      d.setUTCHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0);
      const s = solarPosition(d, pin.lat, pin.lon);
      if (s.altitude < 0) continue;
      const x = (s.azimuth / 360) * 100;
      const y = 100 - Math.max(0, s.altitude) * 1.1;
      pts.push(`${x},${y}`);
    }
    return pts.join(" ");
  }, [pin, time]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div
        ref={wrap}
        onClick={handleClick}
        className="relative aspect-[16/10] cursor-crosshair overflow-hidden rounded-2xl bg-surface shadow-card"
      >
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
          {tiles.map((t) => (
            <img
              key={`${t.dx}_${t.dy}`}
              src={`https://tile.openstreetmap.org/${zoom}/${t.x}/${t.y}.png`}
              alt=""
              className="h-full w-full object-cover opacity-70"
              style={{ filter: "grayscale(0.7) brightness(0.7) contrast(1.1)" }}
              loading="lazy"
            />
          ))}
        </div>

        {/* Sun arc overlay */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <defs>
            <linearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="oklch(0.78 0.09 70 / 0)" />
              <stop offset="50%" stopColor="oklch(0.78 0.09 70 / 0.9)" />
              <stop offset="100%" stopColor="oklch(0.78 0.09 70 / 0)" />
            </linearGradient>
          </defs>
          <polyline points={arc} fill="none" stroke="url(#arc)" strokeWidth="0.6" />
          {/* Long-axis indicator (perpendicular to solar noon) */}
          <g transform="translate(50 50)">
            <line
              x1={-20}
              y1={0}
              x2={20}
              y2={0}
              stroke="oklch(0.72 0.17 155)"
              strokeWidth="0.6"
              strokeDasharray="2 1"
              transform={`rotate(${optimalAxis - 90})`}
            />
          </g>
        </svg>

        {/* Pin */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="h-3 w-3 rounded-full bg-primary shadow-[0_0_0_4px_oklch(0.72_0.17_155/0.25)]" />
        </div>

        <div className="pointer-events-none absolute left-3 top-3 flex gap-2">
          <span className="rounded-md bg-background/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-border">
            OSM
          </span>
          <span className="rounded-md bg-background/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-border">
            ZOOM {zoom}
          </span>
        </div>
        <div className="pointer-events-none absolute bottom-3 right-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          click to move pin
        </div>
      </div>

      <aside className="flex flex-col gap-3 rounded-2xl bg-surface p-5 shadow-card">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          Placement
        </div>
        <div className="space-y-2 font-mono text-xs">
          <Row k="LAT" v={pin.lat.toFixed(4)} />
          <Row k="LON" v={pin.lon.toFixed(4)} />
          <Row k="SOLAR ALT" v={`${sun.altitude.toFixed(1)}°`} />
          <Row k="SOLAR AZ" v={`${sun.azimuth.toFixed(0)}°`} />
          <Row k="LONG-AXIS" v={`${(optimalAxis - 90 + 360) % 360}° (E-W)`} />
        </div>
        <label className="mt-2 flex flex-col gap-2 text-xs text-muted-foreground">
          Hour of day
          <input
            type="range"
            min={0}
            max={23}
            value={time.getUTCHours()}
            onChange={(e) => {
              const d = new Date(time);
              d.setUTCHours(Number(e.target.value));
              setTime(d);
            }}
            className="accent-primary"
          />
        </label>
        <p className="mt-2 text-xs text-muted-foreground">
          Free tier renders on OpenStreetMap. Add a Mapbox token to swap in satellite imagery and a
          live azimuth overlay.
        </p>
      </aside>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-background/40 px-3 py-2 shadow-border">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-foreground">{v}</span>
    </div>
  );
}
