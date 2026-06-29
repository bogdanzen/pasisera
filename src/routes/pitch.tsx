import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import {
  Plant,
  Drop,
  Lightning,
  CurrencyEur,
  Robot,
  Thermometer,
  ArrowRight,
  Sun,
} from "@phosphor-icons/react";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import heroVideo from "@/assets/hero-greenhouse.mp4.asset.json";

export const Route = createFileRoute("/pitch")({
  head: () => ({
    meta: [
      { title: "Pasisera Pitch · From 4 sqm to a year of food" },
      {
        name: "description",
        content:
          "A scripted scroll through the Pasisera economics: yield per square meter, payback period, water saved, and the operating cost of an autonomous greenhouse.",
      },
      { property: "og:title", content: "Pasisera Pitch · From 4 sqm to a year of food" },
      {
        property: "og:description",
        content: "The numbers behind a smart greenhouse — yield, water, payback, autonomy.",
      },
    ],
  }),
  component: PitchPage,
});

/* ----------------------- helpers ----------------------- */

function useCount(target: number, active: boolean, durationMs = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (t: number) => {
      const p = Math.min(1, (t - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(target * eased);
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [target, active, durationMs]);
  return v;
}

function Slide({
  index,
  total,
  bg,
  children,
}: {
  index: number;
  total: number;
  bg?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="relative min-h-[100dvh] w-full overflow-hidden border-t border-border/40"
      style={{ background: bg }}
    >
      <div className="pointer-events-none absolute right-6 top-6 z-10 font-mono text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
        scene {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </div>
      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-7xl items-center px-6 py-24 md:px-10">
        {children}
      </div>
    </section>
  );
}

function BigNumber({ value, suffix, label }: { value: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setActive(true), {
      threshold: 0.4,
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const n = useCount(value, active);
  return (
    <div ref={ref}>
      <div
        className="font-display leading-[0.88] tracking-[-0.04em]"
        style={{ fontSize: "clamp(4rem, 14vw, 14rem)" }}
      >
        {Math.round(n).toLocaleString()}
        {suffix && <span className="text-primary">{suffix}</span>}
      </div>
      <div className="mt-3 max-w-[34ch] font-mono text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
        {label}
      </div>
    </div>
  );
}

/* ----------------------- page ----------------------- */

function PitchPage() {
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.15]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);

  const TOTAL = 8;

  return (
    <main className="bg-background text-foreground">
      <Nav />

      {/* Scene 01 — cinematic open */}
      <section ref={heroRef} className="relative isolate min-h-[100dvh] overflow-hidden">
        <motion.div style={{ scale, opacity }} className="absolute inset-0">
          <video
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          >
            <source src={heroVideo.url} type="video/mp4" />
          </video>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background/10" />
        </motion.div>

        <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-7xl flex-col justify-end px-6 pb-20 md:px-10 md:pb-28">
          <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">
            The pitch · 90 seconds
          </div>
          <h1
            className="font-display mt-4 max-w-[20ch] leading-[0.9] tracking-[-0.04em]"
            style={{ fontSize: "clamp(3rem, 9vw, 8rem)", fontWeight: 400 }}
          >
            From{" "}
            <em className="italic" style={{ fontFamily: "'Instrument Serif', serif" }}>
              4 sqm
            </em>{" "}
            to a year of food.
          </h1>
          <p className="mt-6 max-w-[55ch] text-base text-foreground/75 md:text-lg">
            Scroll. We will walk you through every number behind a Pasisera greenhouse —
            yield, water, energy, autonomy and payback — using a real Bucharest site.
          </p>
          <div className="mt-8 inline-flex w-fit items-center gap-2 rounded-full liquid-glass px-5 py-2 font-mono text-[10px] uppercase tracking-[0.28em] text-foreground/80">
            Scroll to begin
            <span className="inline-block h-3 w-px bg-foreground/40 animate-pulse" />
          </div>
        </div>
      </section>

      {/* Scene 02 — the problem */}
      <Slide index={2} total={TOTAL}>
        <div className="grid w-full gap-12 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">
              The problem
            </div>
            <h2
              className="font-display mt-4 leading-[0.95] tracking-[-0.035em]"
              style={{ fontSize: "clamp(2.5rem, 6vw, 5.5rem)" }}
            >
              A field tomato uses{" "}
              <em className="italic" style={{ fontFamily: "'Instrument Serif', serif" }}>
                214 litres
              </em>{" "}
              of water per kilo.
            </h2>
            <p className="mt-6 max-w-[55ch] text-foreground/70">
              Open-field agriculture wastes water, energy and land to deliver one tomato.
              A closed loop greenhouse changes the unit economics of food.
            </p>
          </div>
          <div className="md:col-span-5">
            <div className="rounded-2xl bg-surface p-6 shadow-card">
              <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-muted-foreground">
                Open field · per kg tomato
              </div>
              <ul className="mt-4 space-y-3 text-sm">
                <Row icon={<Drop size={14} weight="fill" />} k="Water" v="214 L" />
                <Row icon={<Sun size={14} weight="fill" />} k="Land" v="0.8 m²" />
                <Row icon={<Lightning size={14} weight="fill" />} k="Transport" v="320 km avg" />
                <Row icon={<Thermometer size={14} weight="fill" />} k="Season" v="May → Sep" />
              </ul>
            </div>
          </div>
        </div>
      </Slide>

      {/* Scene 03 — the answer (big number) */}
      <Slide index={3} total={TOTAL} bg="linear-gradient(180deg, #0e1418 0%, #102018 100%)">
        <div className="grid w-full gap-10 md:grid-cols-12 md:items-center">
          <div className="md:col-span-7">
            <BigNumber value={62} suffix="kg" label="Tomato yield per 4 m² Pasisera bed, per year" />
          </div>
          <div className="md:col-span-5 space-y-4">
            <Metric icon={<Drop size={14} weight="fill" />} label="Water used" value="−86%" hint="vs. open field, closed irrigation loop" />
            <Metric icon={<Sun size={14} weight="fill" />} label="Growing days" value="312 / yr" hint="Smart climate stretches the season" />
            <Metric icon={<Plant size={14} weight="fill" />} label="Crop rotations" value="4.2" hint="Auto-replanting on harvest" />
          </div>
        </div>
      </Slide>

      {/* Scene 04 — the tier breakdown */}
      <Slide index={4} total={TOTAL}>
        <div className="w-full">
          <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">Three tiers</div>
          <h2
            className="font-display mt-3 max-w-[18ch] leading-[0.95] tracking-[-0.035em]"
            style={{ fontSize: "clamp(2.5rem, 6vw, 5.5rem)" }}
          >
            Buy the shell. Subscribe the brain.
          </h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-border md:grid-cols-3">
            <Tier name="Core" price="€4,800" sub="One-time" lines={["Glass + steel shell", "Water piping pre-installed", "Sensor / power conduits", "Ready for upgrade"]} />
            <Tier name="Smart" price="€39/mo" sub="+ Core" highlight lines={["Solar + battery bank", "CV camera + pest detect", "Autonomous watering", "Climate suggestions"]} />
            <Tier name="Autonomous" price="Waitlist" sub="2026" lines={["Robot seeding arm", "Harvest manipulator", "Closed nutrient loop", "Yield API"]} />
          </div>
        </div>
      </Slide>

      {/* Scene 05 — water & energy */}
      <Slide index={5} total={TOTAL} bg="linear-gradient(180deg, #0e1418 0%, #0a1a22 100%)">
        <div className="grid w-full gap-12 md:grid-cols-2 md:items-center">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">Resources</div>
            <h2
              className="font-display mt-3 leading-[0.95] tracking-[-0.035em]"
              style={{ fontSize: "clamp(2.4rem, 5vw, 4.5rem)" }}
            >
              4.1 kWh per kilo,{" "}
              <em className="italic" style={{ fontFamily: "'Instrument Serif', serif" }}>
                all from the roof.
              </em>
            </h2>
            <p className="mt-5 max-w-[50ch] text-foreground/70">
              Tier 2 ships with a 2.4 kWp solar canopy and a 5 kWh LiFePO₄ bank. At
              44° latitude that covers 94% of annual draw — pumps, fans, sensors, LED
              supplement and the on-board edge compute.
            </p>
          </div>
          <div className="rounded-2xl bg-surface p-6 shadow-card">
            <Bar label="Solar coverage" pct={94} accent="var(--color-primary)" />
            <Bar label="Water recirculated" pct={86} accent="#60a5fa" />
            <Bar label="Heat retention vs. field" pct={71} accent="#fbbf24" />
            <Bar label="Pest events caught early" pct={92} accent="#f87171" />
          </div>
        </div>
      </Slide>

      {/* Scene 06 — autonomy moment */}
      <Slide index={6} total={TOTAL}>
        <div className="w-full">
          <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-primary">Autonomy</div>
          <h2
            className="font-display mt-3 max-w-[22ch] leading-[0.95] tracking-[-0.035em]"
            style={{ fontSize: "clamp(2.5rem, 6vw, 5.5rem)" }}
          >
            7 minutes of attention per week.
          </h2>
          <p className="mt-5 max-w-[55ch] text-foreground/70">
            Real telemetry from the Bucharest pilot. Tier 2 makes the watering, climate
            and pest decisions. You approve the weekly plan from your phone.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-4">
            <Capsule k="Decisions / week" v="412" sub="Autonomous" icon={<Robot size={13} weight="fill" />} />
            <Capsule k="Owner inputs" v="7 min" sub="Approve / override" icon={<Plant size={13} weight="fill" />} />
            <Capsule k="Sensor reads" v="86,400" sub="Every minute, 60 sensors" icon={<Thermometer size={13} weight="fill" />} />
            <Capsule k="Camera frames" v="14,400" sub="CV pest scan" icon={<Sun size={13} weight="fill" />} />
          </div>
        </div>
      </Slide>

      {/* Scene 07 — payback */}
      <Slide index={7} total={TOTAL} bg="linear-gradient(180deg, #0e1418 0%, #1a1a0a 100%)">
        <div className="grid w-full gap-12 md:grid-cols-12 md:items-center">
          <div className="md:col-span-6">
            <BigNumber value={31} suffix=" months" label="Payback on Core + Smart, at retail produce prices in Bucharest" />
          </div>
          <div className="md:col-span-6 space-y-3">
            <PaybackRow year="Year 1" value="€1,420" pct={28} />
            <PaybackRow year="Year 2" value="€2,890" pct={56} />
            <PaybackRow year="Year 3" value="€4,510" pct={92} />
            <PaybackRow year="Year 4" value="€6,180" pct={120} />
            <PaybackRow year="Year 5" value="€7,910" pct={154} accent />
          </div>
        </div>
      </Slide>

      {/* Scene 08 — CTA */}
      <Slide index={8} total={TOTAL}>
        <div className="w-full text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full liquid-glass px-5 py-2 font-mono text-[10px] uppercase tracking-[0.28em] text-primary">
            <CurrencyEur size={12} weight="fill" />
            Funded build · Bucharest cohort 2026
          </div>
          <h2
            className="font-display mx-auto mt-8 max-w-[18ch] leading-[0.92] tracking-[-0.04em]"
            style={{ fontSize: "clamp(3rem, 9vw, 8rem)" }}
          >
            Your turn to{" "}
            <em className="italic" style={{ fontFamily: "'Instrument Serif', serif" }}>
              grow.
            </em>
          </h2>
          <p className="mx-auto mt-6 max-w-[55ch] text-foreground/70">
            We are taking 24 sites for the 2026 Bucharest cohort. Site assessment is free
            and runs on the same Solar tool you already saw.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              hash="request"
              className="group inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground transition-transform active:scale-[0.97]"
            >
              Request my assessment
              <ArrowRight size={14} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              to="/solar"
              className="liquid-glass inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-medium text-foreground hover:bg-foreground hover:text-background"
            >
              Open the Solar tool
            </Link>
          </div>
        </div>
      </Slide>

      <Footer />
    </main>
  );
}

/* ----------------------- bits ----------------------- */

function Row({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <li className="flex items-center justify-between border-b border-border/60 pb-2 last:border-b-0">
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="text-primary">{icon}</span> {k}
      </span>
      <span className="font-mono">{v}</span>
    </li>
  );
}

function Metric({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl bg-surface p-4 shadow-border">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
          <span className="text-primary">{icon}</span>
          {label}
        </span>
        <span className="font-display text-2xl tracking-[-0.02em]">{value}</span>
      </div>
      <p className="mt-1 text-xs text-foreground/60">{hint}</p>
    </div>
  );
}

function Tier({
  name,
  price,
  sub,
  lines,
  highlight,
}: {
  name: string;
  price: string;
  sub: string;
  lines: string[];
  highlight?: boolean;
}) {
  return (
    <div className={`p-8 ${highlight ? "bg-primary text-primary-foreground" : "bg-surface"}`}>
      <div className="font-mono text-[10px] uppercase tracking-[0.28em] opacity-70">{sub}</div>
      <div className="mt-2 flex items-baseline justify-between">
        <h3 className="font-display text-3xl tracking-[-0.02em]">{name}</h3>
        <span className="font-display text-2xl">{price}</span>
      </div>
      <ul className="mt-5 space-y-2 text-sm">
        {lines.map((l) => (
          <li key={l} className="flex items-start gap-2 opacity-90">
            <span className={`mt-2 inline-block h-px w-3 ${highlight ? "bg-primary-foreground" : "bg-primary"}`} />
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bar({ label, pct, accent }: { label: string; pct: number; accent: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setActive(true), { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="mb-4 last:mb-0">
      <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
        <span>{label}</span>
        <span className="text-foreground">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-background/40">
        <div
          className="h-full rounded-full transition-[width] duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ width: active ? `${pct}%` : "0%", background: accent }}
        />
      </div>
    </div>
  );
}

function Capsule({ k, v, sub, icon }: { k: string; v: string; sub: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
        <span className="text-primary">{icon}</span>
        {k}
      </div>
      <div className="mt-2 font-display text-3xl tracking-[-0.02em]">{v}</div>
      <div className="mt-1 text-xs text-foreground/60">{sub}</div>
    </div>
  );
}

function PaybackRow({ year, value, pct, accent }: { year: string; value: string; pct: number; accent?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setActive(true), { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="flex items-center gap-4">
      <span className="w-16 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">{year}</span>
      <div className="relative h-9 flex-1 overflow-hidden rounded-md bg-surface">
        <div
          className="absolute inset-y-0 left-0 rounded-md transition-[width] duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            width: active ? `${Math.min(100, pct)}%` : "0%",
            background: accent ? "var(--color-primary)" : "#3a4a52",
          }}
        />
        <span className="absolute inset-y-0 right-3 flex items-center font-mono text-xs text-foreground/90">{value}</span>
      </div>
    </div>
  );
}
