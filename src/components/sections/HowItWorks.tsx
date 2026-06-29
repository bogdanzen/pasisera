import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "motion/react";
import { MapPin, GridFour as GridIcon, Eye, Basket } from "@phosphor-icons/react";
import { useT } from "@/i18n";

gsap.registerPlugin(ScrollTrigger);

type Step = {
  key: "s1" | "s2" | "s3" | "s4";
  Icon: typeof MapPin;
  accent: string[];
};

const STEPS: Step[] = [
  { key: "s1", Icon: MapPin, accent: ["LAT 44.43", "AZIMUTH 178°", "AVG SUN 6.4h/d"] },
  { key: "s2", Icon: GridIcon, accent: ["PLANTS 184", "COVERAGE 87%", "EST. YIELD 142kg/yr"] },
  { key: "s3", Icon: Eye, accent: ["HUM 68%", "CO₂ 612ppm", "PEST 0"] },
  { key: "s4", Icon: Basket, accent: ["WEEK 27", "READY 12.4kg", "ROT FAMILY +1"] },
];

export function HowItWorks() {
  const wrap = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce || !wrap.current || !track.current) return;
    const ctx = gsap.context(() => {
      const distance = () => track.current!.scrollWidth - window.innerWidth;
      gsap.to(track.current, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: wrap.current!,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
    }, wrap);
    return () => ctx.revert();
  }, [reduce]);

  if (reduce) {
    return (
      <section id="how" className="bg-background py-32 md:py-48">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <Heading />
          <div className="mt-16 grid gap-12">
            {STEPS.map((s) => (
              <StepCard key={s.key} step={s} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="how" ref={wrap} className="relative overflow-hidden bg-background">
      <div ref={track} className="flex h-[100dvh] items-stretch">
        <div className="flex h-[100dvh] w-screen shrink-0 items-center px-5 md:px-10">
          <div className="mx-auto max-w-3xl">
            <Heading />
          </div>
        </div>
        {STEPS.map((s) => (
          <div
            key={s.key}
            className="flex h-[100dvh] w-screen shrink-0 items-center px-5 md:px-10"
          >
            <StepCard step={s} />
          </div>
        ))}
      </div>
    </section>
  );
}

function Heading() {
  const { t } = useT();
  return (
    <div>
      <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
        {t("how.eyebrow")}
      </div>
      <h2
        className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
        style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
      >
        {t("how.title")}
      </h2>
      <p className="mt-6 max-w-[55ch] text-base text-muted-foreground">{t("how.lede")}</p>
    </div>
  );
}

function StepCard({ step }: { step: Step }) {
  const { t } = useT();
  const { Icon, key, accent } = step;
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 lg:grid-cols-2 lg:items-center">
      <div>
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
          <Icon weight="light" size={18} />
          {t(`how.${key}.eyebrow`)}
        </div>
        <h3
          className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
          style={{ fontSize: "clamp(2rem, 4.5vw, 3.5rem)" }}
        >
          {t(`how.${key}.title`)}
        </h3>
        <p className="mt-6 max-w-[50ch] text-base text-muted-foreground">{t(`how.${key}.body`)}</p>
      </div>
      <div className="relative aspect-[4/3] rounded-2xl bg-surface shadow-card overflow-hidden">
        <div
          className="absolute inset-0 opacity-50"
          style={{
            background:
              "radial-gradient(ellipse at 30% 20%, oklch(0.72 0.17 155 / 0.18), transparent 60%)",
          }}
        />
        <div className="absolute inset-0 grid grid-cols-12 grid-rows-8 gap-px p-1">
          {Array.from({ length: 96 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[2px] bg-background/40"
              style={{ opacity: Math.random() > 0.6 ? 0.9 : 0.3 }}
            />
          ))}
        </div>
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
          {accent.map((a) => (
            <span
              key={a}
              className="rounded-md bg-background/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-foreground shadow-border"
            >
              {a}
            </span>
          ))}
        </div>
        <Icon
          weight="light"
          size={64}
          className="absolute right-6 top-6 text-foreground/30"
        />
      </div>
    </div>
  );
}
