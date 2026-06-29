import { useState } from "react";
import { plantBySlug } from "@/data/plants";
import { ChatCircle, X, PaperPlaneRight } from "@phosphor-icons/react";

type Msg = { role: "user" | "ai"; text: string };

function answer(q: string): string {
  const s = q.toLowerCase();
  if (/(yellow|îngălben)/.test(s)) {
    return "Yellow tomato leaves usually point to nitrogen deficiency, overwatering, or low temperature. Optimal range is 22–28°C day, 16–18°C night. Verify drip uniformity — irregular watering also leaches nutrients.";
  }
  if (/(pepper|ardei).*(when|cand|când|sow|seman)/.test(s)) {
    return "Bell peppers need 7–9 weeks of seedling time. For Cycle 1 sow in December–January and transplant February–March. Night temperatures must stay above 18°C.";
  }
  if (/(cucumber|castravet).*(bitter|amar)/.test(s)) {
    return "Bitterness comes from water stress or temperatures above 32°C. Move to daily irrigation during fruiting and add ventilation to keep the canopy below 30°C.";
  }
  if (/(rotat|rotation)/.test(s)) {
    return "Nightshades (tomato, pepper) need a three-year break in the same bed. Cucurbits and brassicas need two years. Follow nightshades with legumes or alliums to restore the soil.";
  }
  if (/(crack|crăp)/.test(s)) {
    return "Fruit cracking in beefsteak tomatoes is the number-one risk from uneven watering. Switch to more frequent, smaller doses and never let the bed fully dry.";
  }
  if (/(companion|vecin)/.test(s)) {
    return "Plant basil with tomatoes or peppers to repel aphids and thrips. Marigold suppresses nematodes around tomato roots. Avoid placing fennel near tomatoes.";
  }
  const candidates = ["cherry-tomato", "beefsteak-lacrima", "bell-pepper", "cucumber"];
  for (const slug of candidates) {
    const p = plantBySlug(slug);
    if (p && (s.includes(p.name.toLowerCase()) || s.includes(p.nameRO.toLowerCase()))) {
      return `${p.name}: ${p.waterNote}`;
    }
  }
  return "I can answer questions about cherry tomatoes, beefsteak 'Lacrima fetei', bell peppers and cucumbers — watering, temperatures, rotation, companions, common disorders.";
}

export function AskPasisera() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "ai", text: "Ask me anything about your crops. I draw on the four Romanian research papers for tomato, pepper and cucumber." },
  ]);
  const [text, setText] = useState("");

  function send() {
    if (!text.trim()) return;
    const q = text.trim();
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "ai", text: answer(q) }]);
    setText("");
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute bottom-4 right-4 z-30 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-primary-foreground shadow-card active:scale-[0.97]"
      >
        <ChatCircle size={13} weight="fill" /> Ask PasiSera
      </button>
    );
  }
  return (
    <div className="absolute bottom-4 right-4 z-30 flex h-[420px] w-[340px] flex-col rounded-2xl bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border/40 px-3 py-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Ask PasiSera</div>
        <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
          <X size={12} weight="bold" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <ul className="space-y-2">
          {msgs.map((m, i) => (
            <li key={i} className={m.role === "user" ? "text-right" : ""}>
              <span
                className={`inline-block max-w-[85%] rounded-lg px-2.5 py-1.5 text-[12px] leading-snug ${
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-background/60"
                }`}
              >
                {m.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex gap-1 border-t border-border/40 p-2"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask about a crop or care…"
          className="flex-1 rounded-md bg-background/60 px-2 py-1.5 text-[12px] focus:outline-none"
        />
        <button
          type="submit"
          className="grid h-8 w-8 place-items-center rounded-md bg-primary text-primary-foreground"
        >
          <PaperPlaneRight size={12} weight="bold" />
        </button>
      </form>
    </div>
  );
}
