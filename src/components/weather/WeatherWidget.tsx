import { useEffect, useState } from "react";
import { Sun, Cloud, Drop, Wind, Thermometer } from "@phosphor-icons/react";

/**
 * Compact METAR-style weather widget for the dashboard rail.
 * Calls Open-Meteo (no API key). Falls back gracefully.
 */
type Wx = {
  tempC: number;
  humidity: number;
  windKmh: number;
  cloudPct: number;
  code: number;
} | null;

const labelFor = (code: number) =>
  code === 0
    ? "CLR"
    : code < 3
      ? "FEW"
      : code < 50
        ? "SCT"
        : code < 70
          ? "RA"
          : code < 80
            ? "SN"
            : "TS";

export function WeatherWidget({
  lat = 44.4268,
  lon = 26.1025,
  station = "LRBS",
  label = "Bucharest Băneasa",
}: {
  lat?: number;
  lon?: number;
  station?: string;
  label?: string;
}) {
  const [wx, setWx] = useState<Wx>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let cancel = false;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,cloud_cover,weather_code`,
    )
      .then((r) => r.json())
      .then((j) => {
        if (cancel || !j?.current) return;
        setWx({
          tempC: Math.round(j.current.temperature_2m),
          humidity: Math.round(j.current.relative_humidity_2m),
          windKmh: Math.round(j.current.wind_speed_10m),
          cloudPct: Math.round(j.current.cloud_cover),
          code: j.current.weather_code,
        });
      })
      .catch(() => setErr(true));
    return () => {
      cancel = true;
    };
  }, [lat, lon]);

  const rows = [
    { Icon: Thermometer, k: "TMP", v: wx ? `${wx.tempC}°C` : "—" },
    { Icon: Drop, k: "RH", v: wx ? `${wx.humidity}%` : "—" },
    { Icon: Wind, k: "WND", v: wx ? `${wx.windKmh}km/h` : "—" },
    { Icon: Cloud, k: "CLD", v: wx ? `${wx.cloudPct}%` : "—" },
  ];

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            METAR · {station}
          </div>
          <div className="mt-1 text-sm text-foreground">{label}</div>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-background/50 px-3 py-1 shadow-border">
          <Sun weight="light" size={14} className="text-primary" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-foreground">
            {wx ? labelFor(wx.code) : err ? "OFFLINE" : "..."}
          </span>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {rows.map((r) => (
          <div
            key={r.k}
            className="flex items-center justify-between rounded-lg bg-background/40 px-3 py-2 shadow-border"
          >
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <r.Icon weight="light" size={12} />
              {r.k}
            </span>
            <span className="font-mono text-xs text-foreground">{r.v}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        Atmospheric snapshot · correlates with yield once logging begins
      </div>
    </div>
  );
}
