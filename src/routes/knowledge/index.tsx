import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { articles } from "@/data/knowledge";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { useT } from "@/i18n";

export const Route = createFileRoute("/knowledge/")({
  component: KnowledgeIndex,
});

const CATEGORY_KEYS = ["All", "Crops", "Pests", "Soil", "Climate", "Tools"] as const;
type Cat = (typeof CATEGORY_KEYS)[number];

function KnowledgeIndex() {
  const { t } = useT();
  const [cat, setCat] = useState<Cat>("All");
  const [q, setQ] = useState("");
  const filtered = articles.filter(
    (a) =>
      (cat === "All" || a.category === cat) &&
      (a.title + a.excerpt + a.category).toLowerCase().includes(q.toLowerCase()),
  );

  const catLabel = (c: Cat) =>
    ({
      All: t("kb.cat.all"),
      Crops: t("kb.cat.crops"),
      Pests: t("kb.cat.pests"),
      Soil: t("kb.cat.soil"),
      Climate: t("kb.cat.climate"),
      Tools: t("kb.cat.tools"),
    })[c];

  return (
    <main className="bg-background text-foreground">
      <Nav />
      <section className="pt-40 pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            {t("kb.eyebrow")}
          </div>
          <h1
            className="mt-4 max-w-[20ch] font-sans font-medium tracking-[-0.03em] leading-[1]"
            style={{ fontSize: "clamp(2.25rem, 6vw, 5rem)" }}
          >
            {t("kb.title")}
          </h1>
        </div>
      </section>

      <section className="pb-32">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
            <aside className="space-y-6">
              <div className="relative">
                <MagnifyingGlass
                  weight="regular"
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("kb.search")}
                  className="w-full rounded-lg bg-surface py-2 pl-9 pr-3 text-sm text-foreground shadow-border outline-none focus:shadow-[var(--shadow-border),0_0_0_2px_oklch(0.72_0.17_155/0.35)]"
                />
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                  {t("kb.categories")}
                </div>
                <ul className="mt-3 space-y-1">
                  {CATEGORY_KEYS.map((c) => (
                    <li key={c}>
                      <button
                        onClick={() => setCat(c)}
                        className="block w-full rounded-md px-3 py-1.5 text-left text-sm transition-colors duration-150"
                        style={{
                          color:
                            cat === c
                              ? "var(--color-foreground)"
                              : "var(--color-muted-foreground)",
                          backgroundColor:
                            cat === c ? "var(--color-surface)" : "transparent",
                          boxShadow: cat === c ? "var(--shadow-border)" : "none",
                        }}
                      >
                        {catLabel(c)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            <div className="divide-y divide-border">
              {filtered.map((a) => (
                <Link
                  key={a.slug}
                  to="/knowledge/$slug"
                  params={{ slug: a.slug }}
                  className="group block py-8 first:pt-0"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="max-w-[36ch] text-xl font-medium tracking-[-0.02em] transition-colors group-hover:text-primary md:text-2xl">
                      {a.title}
                    </h2>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      {catLabel(a.category as Cat)} · {a.read}
                    </span>
                  </div>
                  <p className="mt-3 max-w-[60ch] text-sm text-muted-foreground">{a.excerpt}</p>
                </Link>
              ))}
              {filtered.length === 0 && (
                <div className="py-8 text-sm text-muted-foreground">{t("kb.empty")}</div>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
