import { motion, useReducedMotion } from "motion/react";
import {
  HouseLine,
  Plant,
  Drop,
  Bug,
  Thermometer,
  Robot,
  ArrowUpRight,
} from "@phosphor-icons/react";
import { useT } from "@/i18n";

export function Tiers() {
  const reduce = useReducedMotion();
  const { t } = useT();
  const spring = { type: "spring" as const, duration: 0.45, bounce: 0 };

  const enter = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.2 },
          transition: { ...spring, delay: i * 0.08 },
        };

  const smartFeatures = [
    { Icon: Plant, label: t("tiers.smart.f1") },
    { Icon: Bug, label: t("tiers.smart.f2") },
    { Icon: Drop, label: t("tiers.smart.f3") },
    { Icon: Thermometer, label: t("tiers.smart.f4") },
  ];

  return (
    <section id="tiers" className="relative bg-background py-32 md:py-48">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="mb-16 max-w-3xl">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            {t("tiers.eyebrow")}
          </div>
          <h2
            className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
            style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
          >
            {t("tiers.title")}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:grid-rows-2 md:gap-px md:bg-border">
          {/* Core */}
          <motion.article
            {...enter(0)}
            className="md:col-span-4 md:row-span-1 group flex flex-col gap-6 rounded-2xl bg-surface p-8 shadow-card md:rounded-none md:shadow-none transition-transform duration-300 ease-[var(--ease-spring-out)] hover:scale-[1.01]"
          >
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                {t("tiers.core.kicker")}
              </div>
              <HouseLine weight="light" size={28} className="text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-3xl font-medium tracking-[-0.02em]">{t("tiers.core.name")}</h3>
              <div className="mt-1 font-mono text-xs text-muted-foreground">
                {t("tiers.core.price")}
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{t("tiers.core.body")}</p>
            <ul className="mt-auto space-y-2 text-sm">
              {["f1", "f2", "f3", "f4"].map((f) => (
                <li key={f} className="text-foreground/80">
                  {t(`tiers.core.${f}`)}
                </li>
              ))}
            </ul>
            <button className="mt-4 inline-flex w-fit items-center gap-2 text-sm text-foreground hover:text-primary">
              {t("tiers.core.cta")}
              <ArrowUpRight weight="bold" size={14} />
            </button>
          </motion.article>

          {/* Smart (dominant) */}
          <motion.article
            {...enter(1)}
            className="md:col-span-8 md:row-span-2 group relative flex flex-col gap-8 overflow-hidden rounded-2xl bg-surface p-10 shadow-card md:rounded-none md:shadow-none transition-transform duration-300 ease-[var(--ease-spring-out)] hover:scale-[1.005]"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  "radial-gradient(ellipse at top left, oklch(0.72 0.17 155 / 0.18), transparent 55%)",
              }}
            />
            <div className="relative flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                {t("tiers.smart.kicker")}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                {t("tiers.smart.flag")}
              </div>
            </div>
            <div className="relative">
              <h3
                className="font-medium tracking-[-0.03em]"
                style={{ fontSize: "clamp(2.5rem, 5vw, 4rem)" }}
              >
                {t("tiers.smart.name")}
              </h3>
              <div className="mt-1 font-mono text-xs text-muted-foreground">
                {t("tiers.smart.price")}
              </div>
            </div>
            <p className="relative max-w-[55ch] text-base text-muted-foreground">
              {t("tiers.smart.body")}
            </p>
            <ul className="relative mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {smartFeatures.map(({ Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-3 rounded-xl bg-background/40 px-4 py-3 shadow-border"
                >
                  <Icon weight="light" size={22} className="text-primary" />
                  <span className="text-sm text-foreground">{label}</span>
                </li>
              ))}
            </ul>
            <a
              href="#request"
              className="group/btn relative mt-auto inline-flex w-fit items-center gap-3 rounded-full bg-primary py-3 pl-6 pr-2 text-sm font-medium text-primary-foreground transition-transform duration-300 ease-[var(--ease-spring-out)] active:scale-[0.97]"
            >
              {t("tiers.smart.cta")}
              <span className="grid h-8 w-8 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[var(--ease-spring-out)] group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5">
                <ArrowUpRight weight="bold" size={14} />
              </span>
            </a>
          </motion.article>

          {/* Autonomous */}
          <motion.article
            {...enter(2)}
            className="md:col-span-4 md:row-span-1 group flex flex-col gap-6 rounded-2xl bg-surface p-8 shadow-card md:rounded-none md:shadow-none transition-transform duration-300 ease-[var(--ease-spring-out)] hover:scale-[1.01]"
          >
            <div className="flex items-center justify-between">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                {t("tiers.auto.kicker")}
              </div>
              <Robot weight="light" size={28} className="text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-3xl font-medium tracking-[-0.02em]">{t("tiers.auto.name")}</h3>
              <div className="mt-1 font-mono text-xs text-muted-foreground">{t("tiers.auto.price")}</div>
            </div>
            <p className="text-sm text-muted-foreground">{t("tiers.auto.body")}</p>
            <ul className="mt-auto space-y-2 text-sm">
              {["f1", "f2", "f3", "f4"].map((f) => (
                <li key={f} className="text-foreground/80">
                  {t(`tiers.auto.${f}`)}
                </li>
              ))}
            </ul>
            <button className="mt-4 inline-flex w-fit items-center gap-2 text-sm text-foreground hover:text-primary">
              {t("tiers.auto.cta")}
              <ArrowUpRight weight="bold" size={14} />
            </button>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
