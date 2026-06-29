import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { articleBySlug, articles } from "@/data/knowledge";
import { ArrowLeft } from "@phosphor-icons/react";

export const Route = createFileRoute("/knowledge/$slug")({
  loader: ({ params }) => {
    const article = articleBySlug(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const { article } = Route.useLoaderData() as { article: import("@/data/knowledge").Article };
  const related = articles
    .filter((a) => a.category === article.category && a.slug !== article.slug)
    .slice(0, 3);

  return (
    <main className="bg-background text-foreground">
      <Nav />
      <article className="pt-40 pb-24">
        <div className="mx-auto max-w-3xl px-5 md:px-10">
          <Link
            to="/knowledge"
            className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft weight="bold" size={12} />
            Knowledge
          </Link>
          <div className="mt-6 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            {article.category} · {article.read}
          </div>
          <h1
            className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1.02]"
            style={{ fontSize: "clamp(2rem, 5vw, 3.75rem)" }}
          >
            {article.title}
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">{article.excerpt}</p>
          <div className="prose prose-invert mt-12 max-w-none">
            {article.body.map((p, i) => (
              <p
                key={i}
                className="mb-6 text-base leading-[1.75] text-foreground/85"
                style={{ fontSize: "1.0625rem" }}
              >
                {p}
              </p>
            ))}
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="pb-32">
          <div className="mx-auto max-w-7xl px-5 md:px-10">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Related reading
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {related.map((a) => (
                <Link
                  key={a.slug}
                  to="/knowledge/$slug"
                  params={{ slug: a.slug }}
                  className="block rounded-2xl bg-surface p-6 shadow-card transition-transform duration-300 ease-[var(--ease-spring-out)] hover:scale-[1.01]"
                >
                  <div className="font-mono text-[10px] uppercase tracking-wider text-primary">
                    {a.category}
                  </div>
                  <div className="mt-3 text-lg font-medium tracking-[-0.02em]">{a.title}</div>
                  <p className="mt-2 text-sm text-muted-foreground">{a.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </main>
  );
}
