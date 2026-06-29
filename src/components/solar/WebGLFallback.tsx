import { useSolarStore } from "@/store/solarStore";
import { sunPosition, sunTimes } from "@/lib/sun";

export function WebGLFallback() {
  const lat = useSolarStore((s) => s.lat);
  const lng = useSolarStore((s) => s.lng);
  const date = useSolarStore((s) => s.date);
  const sp = sunPosition(date, lat, lng);
  const times = sunTimes(date, lat, lng);

  return (
    <div className="rounded-2xl bg-surface p-8 shadow-card">
      <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
        WebGL unavailable
      </div>
      <h3 className="mt-2 font-sans text-2xl font-medium tracking-[-0.02em]">
        Numeric sun readout
      </h3>
      <p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">
        Your browser or device can't render the 3D globe. The sun engine still runs — here are
        the live values for your site.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Stat k="Latitude" v={`${lat.toFixed(3)}°`} />
        <Stat k="Longitude" v={`${lng.toFixed(3)}°`} />
        <Stat k="Azimuth" v={`${sp.azimuth.toFixed(1)}°`} />
        <Stat k="Altitude" v={`${sp.altitude.toFixed(1)}°`} />
        <Stat k="Sunrise" v={times.sunrise?.toLocaleTimeString() ?? "—"} />
        <Stat k="Sunset" v={times.sunset?.toLocaleTimeString() ?? "—"} />
      </div>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-background/40 px-4 py-3 shadow-border">
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {k}
      </span>
      <span className="font-sans text-lg font-medium tracking-[-0.02em]">{v}</span>
    </div>
  );
}
