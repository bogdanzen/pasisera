import { useEffect, useMemo } from "react";
import { useSolarStore } from "@/store/solarStore";
import { seasonalDates } from "@/lib/sun";
import { Play, Pause, ArrowCounterClockwise, Sun } from "@phosphor-icons/react";

export function TimeController() {
  const date = useSolarStore((s) => s.date);
  const setDate = useSolarStore((s) => s.setDate);
  const playing = useSolarStore((s) => s.playing);
  const togglePlaying = useSolarStore((s) => s.togglePlaying);

  // Playback: advance 5 minutes every 50ms
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const cur = useSolarStore.getState().date;
      const next = new Date(cur.getTime() + 5 * 60_000);
      setDate(next);
    }, 50);
    return () => clearInterval(id);
  }, [playing, setDate]);

  const dayOfYear = useMemo(() => {
    const start = new Date(date.getFullYear(), 0, 0);
    return Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  }, [date]);
  const minuteOfDay = date.getHours() * 60 + date.getMinutes();

  function setDOY(d: number) {
    const nd = new Date(date.getFullYear(), 0, d, date.getHours(), date.getMinutes());
    setDate(nd);
  }
  function setMOD(m: number) {
    const nd = new Date(date);
    nd.setHours(Math.floor(m / 60), m % 60, 0, 0);
    setDate(nd);
  }
  const seasons = seasonalDates(date.getFullYear());

  return (
    <div className="rounded-2xl bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Time</div>
        <div className="flex items-center gap-1.5">
          <IconBtn label="Now" onClick={() => setDate(new Date())}>
            <ArrowCounterClockwise weight="bold" size={12} />
          </IconBtn>
          <IconBtn label={playing ? "Pause" : "Play"} onClick={togglePlaying}>
            {playing ? <Pause weight="fill" size={12} /> : <Play weight="fill" size={12} />}
          </IconBtn>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-[10px]">
        <SeasonChip label="Spring eq" onClick={() => setDate(seasons.springEquinox)} />
        <SeasonChip label="Summer sol" onClick={() => setDate(seasons.summerSolstice)} />
        <SeasonChip label="Autumn eq" onClick={() => setDate(seasons.autumnEquinox)} />
        <SeasonChip label="Winter sol" onClick={() => setDate(seasons.winterSolstice)} />
      </div>

      <label className="mt-4 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        Day of year · {date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}
      </label>
      <input
        type="range"
        min={1}
        max={365}
        value={dayOfYear}
        onChange={(e) => setDOY(Number(e.target.value))}
        className="mt-1 w-full accent-primary"
      />

      <label className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>Time of day</span>
        <span className="text-foreground">
          {String(date.getHours()).padStart(2, "0")}:{String(date.getMinutes()).padStart(2, "0")}
        </span>
      </label>
      <input
        type="range"
        min={0}
        max={1439}
        value={minuteOfDay}
        onChange={(e) => setMOD(Number(e.target.value))}
        className="mt-1 w-full accent-primary"
      />
      <div className="mt-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        <Sun weight="light" size={12} className="text-primary" />
        {date.toUTCString().slice(5, 25)} UTC
      </div>
    </div>
  );
}

function IconBtn({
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
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-7 w-7 place-items-center rounded-full bg-background/60 text-foreground shadow-border transition-transform duration-200 ease-[var(--ease-spring-out)] hover:bg-background active:scale-[0.93]"
    >
      {children}
    </button>
  );
}

function SeasonChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md bg-background/40 px-2 py-1.5 text-left uppercase tracking-wider text-muted-foreground shadow-border transition-colors hover:text-foreground"
    >
      {label}
    </button>
  );
}
