import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { productBySlug, products } from "@/data/products";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react";

export const Route = createFileRoute("/shop/$slug")({
  loader: ({ params }) => {
    const product = productBySlug(params.slug);
    if (!product) throw notFound();
    return { product };
  },
  component: ProductPage,
});

function ProductPage() {
  const { product } = Route.useLoaderData() as { product: import("@/data/products").Product };
  const others = products.filter((p) => p.slug !== product.slug).slice(0, 3);

  return (
    <main className="bg-background text-foreground">
      <Nav />

      {/* Hero */}
      <section className="pt-40 pb-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft weight="bold" size={12} />
            Pasishop
          </Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div
              className="aspect-[5/4] rounded-2xl shadow-card"
              style={{ background: product.hero }}
            />
            <div className="flex flex-col justify-end">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                {product.category} · {product.origin}
              </div>
              <h1
                className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1.02]"
                style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
              >
                {product.name}
              </h1>
              <div className="mt-3 font-mono text-xs text-muted-foreground">
                made by {product.maker}
              </div>
              <a
                href="#request"
                className="group mt-8 inline-flex w-fit items-center gap-3 rounded-full bg-primary py-3 pl-6 pr-2 text-sm font-medium text-primary-foreground transition-transform duration-300 ease-[var(--ease-spring-out)] active:scale-[0.97]"
              >
                Request a quote
                <span className="grid h-8 w-8 place-items-center rounded-full bg-background/15 transition-transform duration-300 ease-[var(--ease-spring-out)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight weight="bold" size={14} />
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial body */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
                Origin story
              </div>
              <div className="mt-6 space-y-6">
                {product.story.map((p, i) => (
                  <p
                    key={i}
                    className="text-foreground/85"
                    style={{ fontSize: "1.0625rem", lineHeight: 1.75 }}
                  >
                    {p}
                  </p>
                ))}
              </div>
            </div>
            <aside className="rounded-2xl bg-surface p-6 shadow-card h-fit">
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                Specifications
              </div>
              <dl className="mt-4 divide-y divide-border">
                {product.specs.map((s) => (
                  <div key={s.k} className="flex justify-between py-3 text-sm">
                    <dt className="text-muted-foreground">{s.k}</dt>
                    <dd className="text-foreground">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </div>
      </section>

      {/* Benchmark table */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            Pasisera benchmark
          </div>
          <h2
            className="mt-3 font-sans font-medium tracking-[-0.03em] leading-[1]"
            style={{ fontSize: "clamp(1.75rem, 4vw, 3rem)" }}
          >
            How it compares.
          </h2>
          <div className="mt-8 overflow-hidden rounded-2xl bg-surface shadow-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-4">Metric</th>
                  <th className="px-5 py-4 text-primary">Pasisera-approved</th>
                  <th className="px-5 py-4">Market average</th>
                  <th className="px-5 py-4">Unit</th>
                </tr>
              </thead>
              <tbody>
                {product.benchmark.map((b) => (
                  <tr key={b.metric} className="border-b border-border last:border-0">
                    <td className="px-5 py-4 text-foreground">{b.metric}</td>
                    <td className="px-5 py-4 font-mono text-foreground">{b.pasisera}</td>
                    <td className="px-5 py-4 font-mono text-muted-foreground">{b.market}</td>
                    <td className="px-5 py-4 font-mono text-muted-foreground">{b.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Other products */}
      <section className="py-24 pb-40">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Continue browsing
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {others.map((p) => (
              <Link
                key={p.slug}
                to="/shop/$slug"
                params={{ slug: p.slug }}
                className="block rounded-2xl bg-surface p-6 shadow-card transition-transform duration-300 ease-[var(--ease-spring-out)] hover:scale-[1.01]"
              >
                <div
                  className="aspect-[16/10] rounded-lg"
                  style={{ background: p.hero }}
                />
                <div className="mt-4 font-mono text-[10px] uppercase tracking-wider text-primary">
                  {p.category}
                </div>
                <div className="mt-2 text-lg font-medium tracking-[-0.02em]">{p.name}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
