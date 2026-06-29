import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "@phosphor-icons/react";
import { NewsletterForm } from "./NewsletterForm";
import { useT } from "@/i18n";

export function Footer() {
  const { t } = useT();
  const company = [
    { label: t("footer.about"), to: "/" },
    { label: t("footer.services"), to: "/" },
    { label: t("footer.blog"), to: "/knowledge" },
    { label: t("footer.contacts"), to: "/" },
  ];

  return (
    <footer className="border-t border-border bg-background">
      <section className="mx-auto max-w-7xl px-5 md:px-10 py-24 md:py-40">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <h2
            className="font-sans font-medium tracking-[-0.03em] leading-[0.95] max-w-[14ch]"
            style={{ fontSize: "clamp(2.5rem, 6vw, 5.5rem)" }}
          >
            {t("footer.cta")}
          </h2>
          <Link
            to="/"
            hash="request"
            className="group inline-flex w-fit items-center gap-3 rounded-full bg-primary py-4 pl-7 pr-3 text-base font-medium text-primary-foreground transition-[transform,background-color] duration-300 ease-[var(--ease-spring-out)] hover:bg-primary-strong active:scale-[0.97]"
          >
            {t("nav.cta")}
            <span className="grid h-10 w-10 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[var(--ease-spring-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight weight="bold" size={18} />
            </span>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 md:px-10 pb-16">
        <div className="grid gap-12 md:grid-cols-3">
          <div>
            <div className="font-sans text-base font-medium tracking-[-0.02em]">pasisera</div>
            <p className="mt-3 max-w-[28ch] text-sm text-muted-foreground">
              {t("footer.tagline")}
            </p>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {t("footer.contact")}
            </div>
            <div className="mt-3 space-y-1 text-sm">
              <div className="text-foreground">{t("footer.city")}</div>
              <a href="tel:+40741594143" className="block text-foreground hover:text-primary">
                +40 741 594 143
              </a>
              <a
                href="mailto:office@pasisera.com"
                className="block text-foreground hover:text-primary"
              >
                office@pasisera.com
              </a>
            </div>
            <div className="mt-8">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {t("footer.newsletter")}
              </div>
              <div className="mt-3">
                <NewsletterForm />
              </div>
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {t("footer.company")}
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              {company.map((c) => (
                <li key={c.label}>
                  <Link to={c.to} className="text-foreground hover:text-primary">
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 md:px-10 py-5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          <span>© 2026 Pasisera</span>
          <span>{t("footer.status")}</span>
        </div>
      </div>
    </footer>
  );
}
