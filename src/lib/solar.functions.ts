import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const PointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

const IrradianceInput = PointSchema.extend({
  tilt: z.number().min(0).max(90).default(30),
  azimuth: z.number().min(0).max(360).default(180),
});

export type IrradianceResult = {
  annualKWhPerM2: number;
  monthly: { month: number; kWh: number }[];
  source: "nasa-power" | "fallback";
  dailyAverage: number;
};

// NASA POWER monthly climatology — free, no key, global. ALLSKY_SFC_SW_DWN is GHI (kWh/m²/day avg).
export const getIrradiance = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => IrradianceInput.parse(d))
  .handler(async ({ data }): Promise<IrradianceResult> => {
    const { lat, lng, tilt, azimuth } = data;
    const url = `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&longitude=${lng.toFixed(4)}&latitude=${lat.toFixed(4)}&format=JSON`;
    try {
      const res = await fetch(url, { headers: { accept: "application/json" } });
      if (!res.ok) throw new Error(`NASA POWER ${res.status}`);
      const j = (await res.json()) as {
        properties: { parameter: { ALLSKY_SFC_SW_DWN: Record<string, number> } };
      };
      const params = j.properties.parameter.ALLSKY_SFC_SW_DWN;
      const monthKeys = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
      const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      // Geometric tilt correction (simple): factor based on lat vs tilt + azimuth deviation from solar south.
      const optimalTilt = Math.abs(lat);
      const tiltFactor = Math.cos(((tilt - optimalTilt) * Math.PI) / 180);
      const azDelta = Math.min(Math.abs(azimuth - (lat >= 0 ? 180 : 0)), 360 - Math.abs(azimuth - (lat >= 0 ? 180 : 0)));
      const azFactor = Math.cos((azDelta * Math.PI) / 180);
      const correction = Math.max(0.6, tiltFactor * (0.85 + 0.15 * azFactor));

      const monthly = monthKeys.map((k, i) => {
        const ghiDaily = params[k] ?? 0;
        const kWh = ghiDaily * daysInMonth[i] * correction;
        return { month: i + 1, kWh: Math.round(kWh * 10) / 10 };
      });
      const annual = monthly.reduce((a, m) => a + m.kWh, 0);
      const dailyAverage = annual / 365;
      return {
        annualKWhPerM2: Math.round(annual * 10) / 10,
        monthly,
        dailyAverage: Math.round(dailyAverage * 100) / 100,
        source: "nasa-power",
      };
    } catch {
      // Fallback: Liu-Jordan-ish estimate from latitude.
      const baseAnnual = Math.max(900, 1800 - Math.abs(lat) * 12);
      const monthly = Array.from({ length: 12 }, (_, i) => {
        const seasonal = lat >= 0
          ? 1 + 0.45 * Math.cos(((i - 5) * 2 * Math.PI) / 12)
          : 1 + 0.45 * Math.cos(((i + 1) * 2 * Math.PI) / 12);
        return { month: i + 1, kWh: Math.round((baseAnnual / 12) * seasonal * 10) / 10 };
      });
      const annual = monthly.reduce((a, m) => a + m.kWh, 0);
      return {
        annualKWhPerM2: Math.round(annual),
        monthly,
        dailyAverage: Math.round((annual / 365) * 100) / 100,
        source: "fallback",
      };
    }
  });

const WeatherInput = PointSchema;

export type WeatherSnapshot = {
  current: {
    tempC: number;
    humidity: number;
    windKmh: number;
    cloudPct: number;
    weatherCode: number;
  } | null;
  daily: { date: string; tMax: number; tMin: number; precip: number; uvMax: number; sunHours: number }[];
};

export const getWeather = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => WeatherInput.parse(d))
  .handler(async ({ data }): Promise<WeatherSnapshot> => {
    const { lat, lng } = data;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,cloud_cover,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,uv_index_max,sunshine_duration&forecast_days=14&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return { current: null, daily: [] };
    const j = (await res.json()) as {
      current?: {
        temperature_2m: number;
        relative_humidity_2m: number;
        wind_speed_10m: number;
        cloud_cover: number;
        weather_code: number;
      };
      daily?: {
        time: string[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_sum: number[];
        uv_index_max: number[];
        sunshine_duration: number[];
      };
    };
    return {
      current: j.current
        ? {
            tempC: j.current.temperature_2m,
            humidity: j.current.relative_humidity_2m,
            windKmh: j.current.wind_speed_10m,
            cloudPct: j.current.cloud_cover,
            weatherCode: j.current.weather_code,
          }
        : null,
      daily:
        j.daily?.time.map((t, i) => ({
          date: t,
          tMax: j.daily!.temperature_2m_max[i],
          tMin: j.daily!.temperature_2m_min[i],
          precip: j.daily!.precipitation_sum[i],
          uvMax: j.daily!.uv_index_max[i],
          sunHours: Math.round((j.daily!.sunshine_duration[i] / 3600) * 10) / 10,
        })) ?? [],
    };
  });

const MetarInput = z.object({ station: z.string().min(3).max(5) });

export const getMetar = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => MetarInput.parse(d))
  .handler(async ({ data }) => {
    const url = `https://aviationweather.gov/api/data/metar?ids=${encodeURIComponent(data.station)}&format=json&hours=2`;
    try {
      const res = await fetch(url);
      if (!res.ok) return { raw: null as string | null, station: data.station };
      const j = (await res.json()) as Array<{ rawOb?: string; temp?: number; dewp?: number; wspd?: number }>;
      const first = j[0];
      return {
        raw: first?.rawOb ?? null,
        tempC: first?.temp ?? null,
        dewpointC: first?.dewp ?? null,
        windKt: first?.wspd ?? null,
        station: data.station,
      };
    } catch {
      return { raw: null as string | null, station: data.station };
    }
  });
