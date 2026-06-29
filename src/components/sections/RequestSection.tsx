import { useState } from "react";
import { ArrowUpRight, CheckCircle } from "@phosphor-icons/react";
import { useT } from "@/i18n";

export function RequestSection() {
  const { t } = useT();
  const [state, setState] = useState<"idle" | "sent">("idle");
  const [form, setForm] = useState({
    name: "",
    email: "",
    location: "",
    tier: "Smart",
    notes: "",
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email || !form.name) return;
    setState("sent");
  }

  return (
    <section id="request" className="bg-background py-32 md:py-48">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              {t("req.eyebrow")}
            </div>
            <h2
              className="mt-4 font-sans font-medium tracking-[-0.03em] leading-[1]"
              style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            >
              {t("req.title")}
            </h2>
            <p className="mt-6 max-w-[45ch] text-base text-muted-foreground">{t("req.lede")}</p>
            <div className="mt-10 space-y-2 font-mono text-xs text-muted-foreground">
              <div>{t("req.city")}</div>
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
          </div>
          <form
            onSubmit={submit}
            className="grid gap-4 rounded-2xl bg-surface p-6 shadow-card md:p-8"
          >
            <Field
              label={t("req.name")}
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
            />
            <Field
              label={t("req.email")}
              type="email"
              value={form.email}
              onChange={(v) => setForm({ ...form, email: v })}
            />
            <Field
              label={t("req.location")}
              value={form.location}
              onChange={(v) => setForm({ ...form, location: v })}
            />
            <label className="flex flex-col gap-2 text-xs text-muted-foreground">
              {t("req.tier")}
              <div className="inline-flex rounded-full bg-background/60 p-1 shadow-border">
                {["Core", "Smart", "Autonomous"].map((tName) => (
                  <button
                    key={tName}
                    type="button"
                    onClick={() => setForm({ ...form, tier: tName })}
                    className="flex-1 rounded-full px-4 py-2 text-sm transition-colors duration-200"
                    style={{
                      backgroundColor:
                        form.tier === tName ? "var(--color-primary)" : "transparent",
                      color:
                        form.tier === tName
                          ? "var(--color-primary-foreground)"
                          : "var(--color-foreground)",
                    }}
                  >
                    {tName}
                  </button>
                ))}
              </div>
            </label>
            <label className="flex flex-col gap-2 text-xs text-muted-foreground">
              {t("req.notes")}
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={4}
                className="rounded-lg bg-background/60 px-3 py-2 text-sm text-foreground shadow-border outline-none focus:shadow-[var(--shadow-border),0_0_0_2px_oklch(0.72_0.17_155/0.35)]"
              />
            </label>
            <button
              type="submit"
              className="group mt-2 inline-flex w-fit items-center gap-3 rounded-full bg-primary py-3 pl-6 pr-2 text-sm font-medium text-primary-foreground transition-transform duration-300 ease-[var(--ease-spring-out)] active:scale-[0.97] disabled:opacity-60"
              disabled={state === "sent"}
            >
              {state === "sent" ? (
                <>
                  {t("req.sent")}
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-background/15">
                    <CheckCircle weight="bold" size={16} />
                  </span>
                </>
              ) : (
                <>
                  {t("req.send")}
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-background/15">
                    <ArrowUpRight weight="bold" size={14} />
                  </span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="flex flex-col gap-2 text-xs text-muted-foreground">
      {label}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="rounded-lg bg-background/60 px-3 py-2 text-sm text-foreground shadow-border outline-none focus:shadow-[var(--shadow-border),0_0_0_2px_oklch(0.72_0.17_155/0.35)]"
      />
    </label>
  );
}
