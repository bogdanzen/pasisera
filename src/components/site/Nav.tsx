import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { List, X, ArrowUpRight } from "@phosphor-icons/react";
import { LanguageSelector, useT } from "@/i18n";

export function Nav() {
  const { scrollY } = useScroll();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const { t } = useT();

  const links = [
    { to: "/", label: t("nav.greenhouses") },
    { to: "/planner", label: t("nav.planner") },
    { to: "/solar", label: t("nav.solar") },
    { to: "/knowledge", label: t("nav.knowledge") },
    { to: "/shop", label: t("nav.shop") },
    { to: "/community", label: t("nav.community") },
  ];

  // Pill morph driven by scroll — condensed footprint at rest and pinned.
  const width = useTransform(scrollY, [0, 160], ["100%", "min(760px, 92vw)"]);
  const top = useTransform(scrollY, [0, 160], ["0px", "14px"]);
  const radius = useTransform(scrollY, [0, 160], ["0px", "999px"]);
  const blur = useTransform(scrollY, [0, 160], [0, 20]);
  const bg = useTransform(
    scrollY,
    [0, 160],
    ["oklch(0.16 0.01 240 / 0)", "oklch(0.20 0.008 240 / 0.6)"],
  );
  const borderOpacity = useTransform(scrollY, [0, 160], [0, 0.08]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <motion.header
        style={
          reduce
            ? undefined
            : {
                width,
                top,
                borderRadius: radius,
                backgroundColor: bg,
                backdropFilter: useTransform(blur, (b) => `blur(${b}px) saturate(160%)`),
                WebkitBackdropFilter: useTransform(blur, (b) => `blur(${b}px) saturate(160%)`),
                boxShadow: useTransform(
                  borderOpacity,
                  (o) =>
                    `0 0 0 1px oklch(0.97 0.005 90 / ${o}), 0 10px 30px -10px oklch(0 0 0 / ${o * 6})`,
                ),
              }
        }
        className="fixed left-1/2 z-50 -translate-x-1/2 max-w-[100vw]"
      >
        <div className="flex h-[52px] items-center justify-between gap-4 px-4 md:px-6">
          <Link
            to="/"
            className="font-sans text-[15px] font-medium tracking-[-0.02em] text-foreground"
          >
            pasisera
          </Link>
          <nav className="hidden items-center gap-5 lg:flex">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-foreground" }}
                activeOptions={{ exact: l.to === "/" }}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <LanguageSelector />
            <Link
              to="/"
              hash="request"
              className="group inline-flex items-center gap-2 rounded-full bg-primary py-1.5 pl-3.5 pr-1.5 text-[13px] font-medium text-primary-foreground transition-[transform,background-color] duration-300 ease-[var(--ease-spring-out)] hover:bg-primary-strong active:scale-[0.97]"
            >
              {t("nav.cta")}
              <span className="grid h-6 w-6 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[var(--ease-spring-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <ArrowUpRight weight="bold" size={12} />
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2 lg:hidden">
            <LanguageSelector compact />
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-full text-foreground"
              aria-label={t("nav.open")}
            >
              <List size={20} weight="regular" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile panel */}
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-xl lg:hidden"
        >
          <div className="flex items-center justify-between px-5 h-[64px]">
            <span className="font-sans text-lg font-medium tracking-[-0.02em]">pasisera</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-full"
              aria-label={t("nav.close")}
            >
              <X size={22} weight="regular" />
            </button>
          </div>
          <nav className="flex flex-col gap-1 px-5 pt-10">
            {links.map((l, i) => (
              <motion.div
                key={l.to}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.05, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="block py-3 text-4xl font-medium tracking-[-0.02em]"
                >
                  {l.label}
                </Link>
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10 flex items-center gap-3"
            >
              <Link
                to="/"
                hash="request"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 rounded-full bg-primary py-3 pl-5 pr-2 text-base font-medium text-primary-foreground"
              >
                {t("nav.cta")}
                <span className="grid h-8 w-8 place-items-center rounded-full bg-background/15">
                  <ArrowUpRight weight="bold" size={16} />
                </span>
              </Link>
              <LanguageSelector />
            </motion.div>
          </nav>
        </motion.div>
      )}
    </>
  );
}
