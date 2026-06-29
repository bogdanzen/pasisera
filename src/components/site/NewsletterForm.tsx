import { useState } from "react";
import { ArrowRight } from "@phosphor-icons/react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
      setState("err");
      return;
    }
    // TODO: wire to server fn once Lovable Cloud is enabled
    setState("ok");
    setEmail("");
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setState("idle");
        }}
        placeholder="you@domain.com"
        className="w-full rounded-lg bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground shadow-border outline-none focus:shadow-[var(--shadow-border),0_0_0_2px_oklch(0.72_0.17_155/0.35)]"
      />
      <button
        type="submit"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground transition-transform duration-300 ease-[var(--ease-spring-out)] active:scale-[0.94]"
        aria-label="Subscribe"
      >
        <ArrowRight weight="bold" size={16} />
      </button>
      {state === "ok" && (
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-primary">
          subscribed
        </span>
      )}
      {state === "err" && (
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-destructive">
          invalid
        </span>
      )}
    </form>
  );
}
