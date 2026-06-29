import { useState } from "react";
import { useSolarStore, type Quality, type Units } from "@/store/solarStore";
import { encodeShareState } from "@/lib/share-state";
import { Gear, Share, Check } from "@phosphor-icons/react";

export function SettingsPanel() {
  const quality = useSolarStore((s) => s.quality);
  const units = useSolarStore((s) => s.units);
  const showBuildings = useSolarStore((s) => s.showBuildings);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const showCompass = useSolarStore((s) => s.showCompass);
  const showShadows = useSolarStore((s) => s.showShadows);
  const setQuality = useSolarStore((s) => s.setQuality);
  const setUnits = useSolarStore((s) => s.setUnits);
  const toggle = useSolarStore((s) => s.toggle);

  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  function share() {
    const st = useSolarStore.getState();
    const hash = encodeShareState({
      lat: st.lat,
      lng: st.lng,
      t: st.date.getTime(),
      r: st.greenhouseRotation,
      q: st.quality,
      u: st.units,
      p: st.panels,
    });
    const url = `${window.location.origin}${window.location.pathname}#s=${hash}`;
    history.replaceState(null, "", `#s=${hash}`);
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  }

  return (
    <div className="rounded-2xl bg-surface p-5 shadow-card">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          Settings
        </span>
        <Gear size={14} weight="duotone" className="text-muted-foreground" />
      </button>

      {open && (
        <div className="mt-4 flex flex-col gap-3">
          <Row label="Quality">
            <Seg
              value={quality}
              options={["low", "medium", "high"] as Quality[]}
              onChange={setQuality}
            />
          </Row>
          <Row label="Units">
            <Seg
              value={units}
              options={["metric", "imperial"] as Units[]}
              onChange={setUnits}
            />
          </Row>

          <div className="mt-1 grid grid-cols-2 gap-2">
            <Check2 label="Sun arc" value={showSunPath} onChange={() => toggle("showSunPath")} />
            <Check2 label="Compass" value={showCompass} onChange={() => toggle("showCompass")} />
            <Check2 label="Buildings" value={showBuildings} onChange={() => toggle("showBuildings")} />
            <Check2 label="Shadows" value={showShadows} onChange={() => toggle("showShadows")} />
          </div>

          <button
            onClick={share}
            className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-primary-foreground shadow-border transition-colors hover:bg-primary/90"
          >
            {copied ? <Check size={12} weight="bold" /> : <Share size={12} weight="bold" />}
            {copied ? "Link copied" : "Copy share link"}
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-md bg-background/40 p-0.5 shadow-border">
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={`rounded px-2 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
            value === o ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Check2({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: () => void;
}) {
  return (
    <button
      onClick={onChange}
      className={`flex items-center justify-between rounded-md px-3 py-2 font-mono text-[10px] uppercase tracking-wider shadow-border transition-colors ${
        value ? "bg-primary/15 text-foreground" : "bg-background/40 text-muted-foreground"
      }`}
    >
      <span>{label}</span>
      <span
        className={`h-2 w-2 rounded-full ${value ? "bg-primary" : "bg-muted-foreground/40"}`}
      />
    </button>
  );
}
