import SunCalc from "suncalc3";

export type SunPos = {
  azimuth: number; // 0-360, 0=N, clockwise
  altitude: number; // -90..90
};

// suncalc returns azimuth from south in radians; normalize to 0=N clockwise degrees.
function normalizeAzimuth(azRadFromSouth: number): number {
  let az = (azRadFromSouth * 180) / Math.PI + 180;
  az = ((az % 360) + 360) % 360;
  return az;
}

export function sunPosition(date: Date, lat: number, lng: number): SunPos {
  const p = SunCalc.getPosition(date, lat, lng);
  return {
    azimuth: normalizeAzimuth(p.azimuth),
    altitude: (p.altitude * 180) / Math.PI,
  };
}

export function sunTimes(date: Date, lat: number, lng: number) {
  const t = SunCalc.getTimes(date, lat, lng, 0);
  return {
    sunrise: t.sunrise?.value as Date | undefined,
    sunset: t.sunset?.value as Date | undefined,
    solarNoon: t.solarNoon?.value as Date | undefined,
    goldenHour: t.goldenHour?.value as Date | undefined,
  };
}

// Sun path samples for a given day, every `stepMinutes` minutes.
export function sunPathDay(date: Date, lat: number, lng: number, stepMinutes = 15): SunPos[] {
  const out: SunPos[] = [];
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  for (let t = start.getTime(); t < end.getTime(); t += stepMinutes * 60_000) {
    out.push(sunPosition(new Date(t), lat, lng));
  }
  return out;
}

// Analemma: sun position at the same clock time across the year.
export function analemma(date: Date, lat: number, lng: number): SunPos[] {
  const out: SunPos[] = [];
  const ref = new Date(date);
  for (let d = 0; d < 365; d += 5) {
    const t = new Date(ref.getFullYear(), 0, 1 + d, ref.getHours(), ref.getMinutes());
    out.push(sunPosition(t, lat, lng));
  }
  return out;
}

// Solstice & equinox dates for a given year (approximate, fine for UI jumps).
export function seasonalDates(year: number) {
  return {
    springEquinox: new Date(year, 2, 20, 12),
    summerSolstice: new Date(year, 5, 21, 12),
    autumnEquinox: new Date(year, 8, 22, 12),
    winterSolstice: new Date(year, 11, 21, 12),
  };
}

// Daylight hours for the given day.
export function daylightHours(date: Date, lat: number, lng: number): number {
  const t = sunTimes(date, lat, lng);
  if (!t.sunrise || !t.sunset) return 0;
  return (t.sunset.getTime() - t.sunrise.getTime()) / 3_600_000;
}
