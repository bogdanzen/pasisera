import { motion, useReducedMotion } from "motion/react";
import ext1 from "@/assets/sera-exterior-01.jpg.asset.json";
import ext2 from "@/assets/sera-exterior-02.jpg.asset.json";
import extWide from "@/assets/sera-exterior-wide.jpg.asset.json";
import interior from "@/assets/sera-interior.jpg.asset.json";
import { useT } from "@/i18n";

export function Gallery() {
  const reduce = useReducedMotion();
  const { t } = useT();
  const tiles = [
    { src: ext1.url, label: t("gal.t1.label"), note: t("gal.t1.note"), span: "lg:col-span-2 lg:row-span-2" },
    { src: interior.url, label: t("gal.t2.label"), note: t("gal.t2.note"), span: "lg:col-span-2" },
    { src: extWide.url, label: t("gal.t3.label"), note: t("gal.t3.note"), span: "lg:col-span-2" },
    { src: ext2.url, label: t("gal.t4.label"), note: t("gal.t4.note"), span: "lg:col-span-4" },
  ];
  return (
    <section className="bg-background py-32 md:py-48">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="mb-14 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("gal.eyebrow")}
            </div>
            <h2
              className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
              style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            >
              {t("gal.title")}
            </h2>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">{t("gal.lede")}</p>
        </div>

        <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[260px]">
          {tiles.map((tile, i) => (
            <motion.figure
              key={tile.src}
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ type: "spring", duration: 0.5, bounce: 0, delay: i * 0.05 }}
              className={`group relative overflow-hidden bg-surface ${tile.span ?? ""}`}
            >
              <img
                src={tile.src}
                alt={tile.label}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-spring-out)] group-hover:scale-[1.04]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/20 to-transparent p-4 pt-12">
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                  {tile.note}
                </div>
                <figcaption className="mt-1 font-display text-base text-white">
                  {tile.label}
                </figcaption>
              </div>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
