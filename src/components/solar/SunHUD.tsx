import { useMemo } from "react";
import { useSolarStore } from "@/store/solarStore";
import { sunPosition, sunTimes, sunPathDay, analemma, daylightHours } from "@/lib/sun";

const fmtTime = (d?: Date) =>
  d
    ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
    : "—";

export function SunHUD() {
  const { lat, lng, date } = useSolarStore();

  const pos = useMemo(() => sunPosition(date, lat, lng), [date, lat, lng]);
  const times = useMemo(() => sunTimes(date, lat, lng), [date, lat, lng]);
  const path = useMemo(() => sunPathDay(date, lat, lng, 10), [date, lat, lng]);
  const ana = useMemo(() => analemma(date, lat, lng), [date, lat, lng]);
  const daylight = useMemo(() => daylightHours(date, lat, lng), [date, lat, lng]);

  // Project sun positions to a half-dome SVG: x = az/360 * 360°, y = altitude
  const w = 240;
  const h = 240;
  const cx = w / 2;
  const cy = h / 2;
  const r = 100;

  const toXY = (az: number, alt: number) => {
    // Stereographic-ish projection: visible if altitude > -5°
    const a = (az - 90) * (Math.PI / 180);
    const rad = r * (1 - Math.max(alt, 0) / 90);
    return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
  };

  const pathStr = path
    .filter((p) => p.altitude > -3)
    .map((p, i) => {
      const { x, y } = toXY(p.azimuth, p.altitude);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const anaStr = ana
    .filter((p) => p.altitude > -3)
    .map((p, i) => {
      const { x, y } = toXY(p.azimuth, p.altitude);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const sunXY = toXY(pos.azimuth, Math.max(pos.altitude, 0));

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Sun</div>
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-4">
        <div className="space-y-1.5 font-mono text-xs">
          <Row k="AZIMUTH" v={`${pos.azimuth.toFixed(0)}°`} />
          <Row k="ALTITUDE" v={`${pos.altitude.toFixed(1)}°`} />
          <Row k="SUNRISE" v={fmtTime(times.sunrise)} />
          <Row k="SUNSET" v={fmtTime(times.sunset)} />
          <Row k="NOON" v={fmtTime(times.solarNoon)} />
          <Row k="DAYLIGHT" v={`${daylight.toFixed(2)} h`} />
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[180px] w-[180px]">
          <defs>
            <radialGradient id="dome" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="oklch(0.78 0.09 70 / 0.20)" />
              <stop offset="100%" stopColor="oklch(0.78 0.09 70 / 0)" />
            </radialGradient>
          </defs>
          <circle cx={cx} cy={cy} r={r} fill="url(#dome)" stroke="oklch(0.97 0.005 90 / 0.08)" />
          <circle cx={cx} cy={cy} r={r * 0.66} fill="none" stroke="oklch(0.97 0.005 90 / 0.05)" />
          <circle cx={cx} cy={cy} r={r * 0.33} fill="none" stroke="oklch(0.97 0.005 90 / 0.05)" />
          {/* compass ticks */}
          {["N", "E", "S", "W"].map((c, i) => {
            const a = (i * 90 - 90) * (Math.PI / 180);
            return (
              <text
                key={c}
                x={cx + Math.cos(a) * (r + 12)}
                y={cy + Math.sin(a) * (r + 12) + 4}
                textAnchor="middle"
                fontSize="9"
                fontFamily="var(--font-mono)"
                fill="oklch(0.72 0.02 240)"
              >
                {c}
              </text>
            );
          })}
          {/* analemma faintly */}
          <path d={anaStr} stroke="oklch(0.72 0.17 155 / 0.4)" strokeWidth="0.8" fill="none" />
          {/* day path */}
          <path d={pathStr} stroke="oklch(0.78 0.13 70 / 0.85)" strokeWidth="1.5" fill="none" />
          {/* sun */}
          {pos.altitude > -3 && (
            <>
              <line
                x1={cx}
                y1={cy}
                x2={sunXY.x}
                y2={sunXY.y}
                stroke="oklch(0.78 0.13 70 / 0.4)"
                strokeWidth="0.5"
                strokeDasharray="2 2"
              />
              <circle cx={sunXY.x} cy={sunXY.y} r={5} fill="oklch(0.85 0.18 80)" />
              <circle cx={sunXY.x} cy={sunXY.y} r={9} fill="oklch(0.85 0.18 80 / 0.25)" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-background/40 px-3 py-1.5 shadow-border">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-foreground">{v}</span>
    </div>
  );
}
