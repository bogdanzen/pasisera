import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Translate } from "@phosphor-icons/react";

export type Lang = "en" | "ro";

type Dict = Record<string, string>;

// Flat, namespaced keys. Add a new entry to BOTH locales when introducing copy.
const EN: Dict = {
  "nav.greenhouses": "Greenhouses",
  "nav.planner": "Planner",
  "nav.solar": "Solar",
  "nav.knowledge": "Knowledge",
  "nav.shop": "Shop",
  "nav.community": "Community",
  "nav.cta": "Request assessment",
  "nav.open": "Open menu",
  "nav.close": "Close menu",
  "nav.lang": "Language",

  "footer.cta": "Start your greenhouse.",
  "footer.tagline":
    "Greenhouses that think. From physical structure to fully autonomous growing systems.",
  "footer.contact": "Contact",
  "footer.city": "Bucharest",
  "footer.newsletter": "Newsletter",
  "footer.company": "Company",
  "footer.about": "About",
  "footer.services": "Services",
  "footer.blog": "Blog",
  "footer.contacts": "Contacts",
  "footer.status": "status: operational",

  "kb.eyebrow": "Knowledge book",
  "kb.title": "Field-tested notes on growing under glass.",
  "kb.search": "Search",
  "kb.categories": "Categories",
  "kb.cat.all": "All",
  "kb.cat.crops": "Crops",
  "kb.cat.pests": "Pests",
  "kb.cat.soil": "Soil",
  "kb.cat.climate": "Climate",
  "kb.cat.tools": "Tools",
  "kb.empty": "No matches.",

  "cp.stage": "Stage 02 · Crop selection",
  "cp.title": "Pick what grows at",
  "cp.lede":
    "Ranked by climatic fit. Each crop carries a confidence band and a short reason. Pick a tier and dial density to see live yield, revenue, and water scenarios.",
  "cp.tier": "Tier",
  "cp.density": "Area density",
  "cp.density.loose": "loose",
  "cp.density.balanced": "balanced",
  "cp.density.intensive": "intensive",
  "cp.spread": "spread",
  "cp.condensed": "condensed",
  "cp.recs": "Recommendations for this region",
  "cp.viable": "viable",
  "cp.conf.high": "High",
  "cp.conf.med": "Medium",
  "cp.conf.low": "Low",
  "cp.prevision": "Annual prevision",
  "cp.live": "live",
  "cp.pickToSee": "Select crops to see a yield, revenue, and water forecast.",
  "cp.yield": "Yield",
  "cp.revenue": "Revenue",
  "cp.water": "Water",
  "cp.net": "Net after tier opex",
  "cp.scenarios": "Scenarios",
  "cp.save": "Save scenario",
  "cp.clear": "Clear",
  "cp.compare": "Live comparison",
  "cp.compare.lede":
    "Yield, revenue, and water across saved density scenarios for the current tier and crops.",
  "cp.noScenarios": "Save the current setup to build a comparison.",
  "cp.next": "Next · Layout",
  "cp.climateProxy": "Climate proxy",

  "sm.engineSync": "Engine sync",
  "sm.alt": "Altitude",
  "sm.az": "Azimuth",

  "hero.eyebrow": "Agritech · Bucharest",
  "hero.title1": "Greenhouses",
  "hero.title2": "that think.",
  "hero.lede1": "From a passive growing shell to an autonomous system that seeds, waters, and harvests.",
  "hero.lede2": "Three tiers,",
  "hero.lede3": "one platform.",
  "hero.cta.chat": "Start a chat",
  "hero.cta.pitch": "Watch the pitch",
  "hero.hint": "Drag · Scroll · Explore",
  "hero.scroll": "Scroll to enter",

  "hero.fact1.kicker": "Tier 01 · Core",
  "hero.fact1.title": "A passive shell, engineered.",
  "hero.fact1.body": "Sunken concrete walls and a monopitch glass roof. The greenhouse holds its own climate before a single sensor is added.",
  "hero.fact1.statLabel": "heating energy vs. polytunnel",
  "hero.fact2.kicker": "Tier 02 · Smart",
  "hero.fact2.title": "Vision that watches the leaves.",
  "hero.fact2.body": "Solar, batteries, and computer-vision cameras catch pests, plant stress, and irrigation needs before you do.",
  "hero.fact2.statLabel": "canopy monitoring",
  "hero.fact3.kicker": "Tier 03 · Autonomous",
  "hero.fact3.title": "From seed to harvest, by itself.",
  "hero.fact3.body": "Robot arms seed, tend, and harvest on a rotation calendar tuned to your region's climate.",
  "hero.fact3.statLabel": "yield per square meter",

  "tiers.eyebrow": "Greenhouses",
  "tiers.title": "Pick the depth of automation that fits your land.",
  "tiers.core.kicker": "Structure",
  "tiers.core.name": "Core",
  "tiers.core.price": "FROM €X · ONE-TIME",
  "tiers.core.body": "Physical greenhouse, blackbox architecture. Ready for sensors, power, water.",
  "tiers.core.f1": "Modular A-frame structure",
  "tiers.core.f2": "Pre-piped water lines",
  "tiers.core.f3": "Sensor and power conduits ready",
  "tiers.core.f4": "Insulated foundation",
  "tiers.core.cta": "Request specs",
  "tiers.smart.kicker": "Intelligence",
  "tiers.smart.flag": "Recommended",
  "tiers.smart.name": "Smart",
  "tiers.smart.price": "CORE + €X / MO",
  "tiers.smart.body": "Solar, battery bank, and computer vision cameras turn the shell into an observant partner that learns your beds and acts when conditions slip.",
  "tiers.smart.f1": "Plant-health computer vision",
  "tiers.smart.f2": "Pest detection and alerts",
  "tiers.smart.f3": "Autonomous watering triggers",
  "tiers.smart.f4": "Humidity, CO₂, temp guidance",
  "tiers.smart.cta": "Request assessment",
  "tiers.auto.kicker": "Robotics",
  "tiers.auto.name": "Autonomous",
  "tiers.auto.price": "WAITLIST",
  "tiers.auto.body": "Robot arms seed, water, and harvest on a closed loop. End-to-end automation pipeline.",
  "tiers.auto.f1": "Robotic seeding arm",
  "tiers.auto.f2": "Automated harvest pipeline",
  "tiers.auto.f3": "Continuous yield logging",
  "tiers.auto.f4": "Closed-loop nutrient dosing",
  "tiers.auto.cta": "Join waitlist",

  "gal.eyebrow": "The building",
  "gal.title": "A wedge that catches the sun.",
  "gal.lede": "A monopitch concrete shell with a glazed southern face. The geometry is the climate system. The PV apron handles the rest.",
  "gal.t1.label": "Monopitch shell",
  "gal.t1.note": "Concrete mass · south glazing",
  "gal.t2.label": "Citrus under glass",
  "gal.t2.note": "Raised bed · gravel walk",
  "gal.t3.label": "Field installation",
  "gal.t3.note": "Ground anchored · zero excavation",
  "gal.t4.label": "Solar wing",
  "gal.t4.note": "Integrated PV apron",

  "how.eyebrow": "How it works",
  "how.title": "Plan, plant, watch, harvest.",
  "how.lede": "Four steps from empty plot to full annual coverage. Scroll to walk through them.",
  "how.s1.eyebrow": "Place",
  "how.s1.title": "Drop a pin where it grows.",
  "how.s1.body": "We compute sun azimuth across seasons, surface ten-year weather normals, and recommend the long-axis orientation that maximises winter light.",
  "how.s2.eyebrow": "Configure",
  "how.s2.title": "Lay out the seedbeds.",
  "how.s2.body": "Pick crops and quantities. The planner places them at minimum spacing or optimal spacing, with companion rules baked in.",
  "how.s3.eyebrow": "Monitor",
  "how.s3.title": "Watch what the cameras see.",
  "how.s3.body": "Computer vision flags pests, scores plant health weekly, and triggers watering when soil moisture drops below crop-specific thresholds.",
  "how.s4.eyebrow": "Harvest",
  "how.s4.title": "Pick, log, rotate.",
  "how.s4.body": "Calendar view forecasts yield density week by week. A rotation engine chains crops so the greenhouse never sits idle.",

  "dash.eyebrow": "Inside a working greenhouse",
  "dash.title": "Atmosphere, soil, and crops on one panel.",
  "dash.lede": "METAR weather, soil moisture, camera health, and the weekly plant score live side by side. Correlate any of them with yield once you start logging harvests.",
  "dash.streaming": "streaming",
  "dash.sample": "sample greenhouse · Cluj",
  "dash.t1.k": "CAMERAS",
  "dash.t1.sub": "all nodes online",
  "dash.t2.k": "SOIL RH",
  "dash.t2.sub": "bed 1, depth 15cm",
  "dash.t3.k": "HEALTH SCORE",
  "dash.t3.sub": "weekly composite",
  "dash.t4.k": "ENRICHMENT",
  "dash.t4.sub": "vs control",
  "dash.yield": "Yield · last 26 weeks",
  "dash.yield.delta": "+18% vs prior 26",
  "dash.next": "Next action",
  "dash.nextBody": "Sow lettuce succession #3 in bed segment B by week 24 to keep coverage above 95%.",
  "dash.openPlanner": "Open the planner",

  "com.eyebrow": "Community",
  "com.title": "Follow growers. Apply their blueprint.",
  "com.open": "Open the community",
  "com.leaderboard": "Yield efficiency · kg / m² / yr",
  "com.feed": "Live feed",
  "com.tier": "tier",

  "req.eyebrow": "Assessment",
  "req.title": "Tell us about the plot.",
  "req.lede": "We respond within two working days with a site assessment, a recommended tier, and a quote. No charge for the first conversation.",
  "req.city": "BUCHAREST · ROMANIA",
  "req.name": "Name",
  "req.email": "Email",
  "req.location": "Plot location",
  "req.tier": "Interested tier",
  "req.notes": "Anything else",
  "req.send": "Send request",
  "req.sent": "Request sent",
};

const RO: Dict = {
  "nav.greenhouses": "Sere",
  "nav.planner": "Planificator",
  "nav.solar": "Solar",
  "nav.knowledge": "Cunoștințe",
  "nav.shop": "Magazin",
  "nav.community": "Comunitate",
  "nav.cta": "Cere evaluare",
  "nav.open": "Deschide meniul",
  "nav.close": "Închide meniul",
  "nav.lang": "Limbă",

  "footer.cta": "Pornește-ți sera.",
  "footer.tagline":
    "Sere care gândesc. De la structură fizică la sisteme de cultivare complet autonome.",
  "footer.contact": "Contact",
  "footer.city": "București",
  "footer.newsletter": "Newsletter",
  "footer.company": "Companie",
  "footer.about": "Despre",
  "footer.services": "Servicii",
  "footer.blog": "Blog",
  "footer.contacts": "Contacte",
  "footer.status": "stare: operațional",

  "kb.eyebrow": "Carte de cunoștințe",
  "kb.title": "Note testate în câmp despre cultivarea sub sticlă.",
  "kb.search": "Caută",
  "kb.categories": "Categorii",
  "kb.cat.all": "Toate",
  "kb.cat.crops": "Culturi",
  "kb.cat.pests": "Dăunători",
  "kb.cat.soil": "Sol",
  "kb.cat.climate": "Climă",
  "kb.cat.tools": "Unelte",
  "kb.empty": "Nicio potrivire.",

  "cp.stage": "Etapa 02 · Selecția culturilor",
  "cp.title": "Alege ce crește la",
  "cp.lede":
    "Clasate după potrivirea climatică. Fiecare cultură are un nivel de încredere și o scurtă justificare. Alege un nivel și ajustează densitatea pentru a vedea scenarii live de producție, venit și apă.",
  "cp.tier": "Nivel",
  "cp.density": "Densitate pe suprafață",
  "cp.density.loose": "rară",
  "cp.density.balanced": "echilibrată",
  "cp.density.intensive": "intensivă",
  "cp.spread": "spațiată",
  "cp.condensed": "densă",
  "cp.recs": "Recomandări pentru această regiune",
  "cp.viable": "viabile",
  "cp.conf.high": "Ridicată",
  "cp.conf.med": "Medie",
  "cp.conf.low": "Scăzută",
  "cp.prevision": "Previziune anuală",
  "cp.live": "live",
  "cp.pickToSee": "Selectează culturi pentru a vedea producția, venitul și apa estimată.",
  "cp.yield": "Producție",
  "cp.revenue": "Venit",
  "cp.water": "Apă",
  "cp.net": "Net după opex nivel",
  "cp.scenarios": "Scenarii",
  "cp.save": "Salvează scenariul",
  "cp.clear": "Șterge",
  "cp.compare": "Comparație live",
  "cp.compare.lede":
    "Producție, venit și apă pentru scenariile de densitate salvate la nivelul și culturile curente.",
  "cp.noScenarios": "Salvează setarea curentă pentru a construi o comparație.",
  "cp.next": "Următorul · Plan",
  "cp.climateProxy": "Proxy climatic",

  "sm.engineSync": "Sincronizare motor",
  "sm.alt": "Altitudine",
  "sm.az": "Azimut",

  "hero.eyebrow": "Agritech · București",
  "hero.title1": "Sere",
  "hero.title2": "care gândesc.",
  "hero.lede1": "De la o carcasă pasivă de cultivare la un sistem autonom care seamănă, udă și recoltează.",
  "hero.lede2": "Trei niveluri,",
  "hero.lede3": "o singură platformă.",
  "hero.cta.chat": "Începe o discuție",
  "hero.cta.pitch": "Vezi prezentarea",
  "hero.hint": "Trage · Derulează · Explorează",
  "hero.scroll": "Derulează pentru a intra",

  "hero.fact1.kicker": "Nivel 01 · Core",
  "hero.fact1.title": "O carcasă pasivă, inginerie curată.",
  "hero.fact1.body": "Pereți de beton îngropați și acoperiș monopantă de sticlă. Sera își ține propriul climat înainte de a adăuga un singur senzor.",
  "hero.fact1.statLabel": "energie de încălzire vs. solar tunel",
  "hero.fact2.kicker": "Nivel 02 · Smart",
  "hero.fact2.title": "Viziune care urmărește frunzele.",
  "hero.fact2.body": "Panouri solare, baterii și camere de viziune computerizată detectează dăunătorii, stresul plantelor și nevoile de irigare înaintea ta.",
  "hero.fact2.statLabel": "monitorizare a coronamentului",
  "hero.fact3.kicker": "Nivel 03 · Autonomous",
  "hero.fact3.title": "De la sămânță la recoltă, singură.",
  "hero.fact3.body": "Brațe robotizate seamănă, îngrijesc și recoltează după un calendar de rotație adaptat climatului regiunii tale.",
  "hero.fact3.statLabel": "recoltă pe metru pătrat",

  "tiers.eyebrow": "Sere",
  "tiers.title": "Alege gradul de automatizare potrivit terenului tău.",
  "tiers.core.kicker": "Structură",
  "tiers.core.name": "Core",
  "tiers.core.price": "DE LA €X · O SINGURĂ DATĂ",
  "tiers.core.body": "Seră fizică, arhitectură blackbox. Pregătită pentru senzori, electricitate, apă.",
  "tiers.core.f1": "Structură modulară în A",
  "tiers.core.f2": "Conducte de apă pre-instalate",
  "tiers.core.f3": "Canale pentru senzori și curent",
  "tiers.core.f4": "Fundație izolată termic",
  "tiers.core.cta": "Cere specificații",
  "tiers.smart.kicker": "Inteligență",
  "tiers.smart.flag": "Recomandat",
  "tiers.smart.name": "Smart",
  "tiers.smart.price": "CORE + €X / LUNĂ",
  "tiers.smart.body": "Panouri solare, baterii și camere de viziune transformă carcasa într-un partener atent care îți învață straturile și acționează când condițiile se schimbă.",
  "tiers.smart.f1": "Viziune computerizată pentru sănătatea plantelor",
  "tiers.smart.f2": "Detecție dăunători și alerte",
  "tiers.smart.f3": "Declanșatoare autonome de irigare",
  "tiers.smart.f4": "Ghidare umiditate, CO₂, temperatură",
  "tiers.smart.cta": "Cere evaluare",
  "tiers.auto.kicker": "Robotică",
  "tiers.auto.name": "Autonomous",
  "tiers.auto.price": "LISTĂ DE AȘTEPTARE",
  "tiers.auto.body": "Brațe robotizate seamănă, udă și recoltează în buclă închisă. Pipeline de automatizare complet.",
  "tiers.auto.f1": "Braț robotizat pentru semănat",
  "tiers.auto.f2": "Pipeline automatizat de recoltare",
  "tiers.auto.f3": "Înregistrare continuă a recoltei",
  "tiers.auto.f4": "Dozare nutrienți în circuit închis",
  "tiers.auto.cta": "Înscrie-te pe listă",

  "gal.eyebrow": "Construcția",
  "gal.title": "O pană care prinde soarele.",
  "gal.lede": "O carcasă monopantă din beton cu fața sudică vitrată. Geometria este sistemul climatic. Șorțul fotovoltaic se ocupă de rest.",
  "gal.t1.label": "Carcasă monopantă",
  "gal.t1.note": "Masă de beton · vitraj sudic",
  "gal.t2.label": "Citrice sub sticlă",
  "gal.t2.note": "Strat înălțat · alee de pietriș",
  "gal.t3.label": "Instalare pe câmp",
  "gal.t3.note": "Ancorată la sol · zero excavare",
  "gal.t4.label": "Aripă solară",
  "gal.t4.note": "Șorț fotovoltaic integrat",

  "how.eyebrow": "Cum funcționează",
  "how.title": "Planifică, plantează, urmărește, recoltează.",
  "how.lede": "Patru pași de la teren gol la acoperire anuală completă. Derulează pentru a parcurge.",
  "how.s1.eyebrow": "Plasează",
  "how.s1.title": "Pune un pin acolo unde crește.",
  "how.s1.body": "Calculăm azimutul soarelui pe sezoane, afișăm media meteo pe zece ani și recomandăm orientarea axei lungi care maximizează lumina de iarnă.",
  "how.s2.eyebrow": "Configurează",
  "how.s2.title": "Aranjează straturile.",
  "how.s2.body": "Alege culturile și cantitățile. Planificatorul le plasează la distanța minimă sau optimă, cu reguli de asociere incluse.",
  "how.s3.eyebrow": "Monitorizează",
  "how.s3.title": "Vezi ce văd camerele.",
  "how.s3.body": "Viziunea computerizată semnalează dăunători, dă note săptămânale plantelor și declanșează irigarea când umiditatea solului scade sub pragul fiecărei culturi.",
  "how.s4.eyebrow": "Recoltează",
  "how.s4.title": "Culege, înregistrează, rotește.",
  "how.s4.body": "Calendarul prognozează densitatea recoltei săptămână cu săptămână. Un motor de rotație înlănțuie culturile, astfel încât sera nu rămâne niciodată goală.",

  "dash.eyebrow": "Într-o seră în funcțiune",
  "dash.title": "Atmosferă, sol și culturi într-un singur panou.",
  "dash.lede": "Meteo METAR, umiditatea solului, sănătatea camerelor și scorul săptămânal al plantelor, unul lângă altul. Corelează-le cu recolta odată ce începi să o înregistrezi.",
  "dash.streaming": "streaming",
  "dash.sample": "seră demo · Cluj",
  "dash.t1.k": "CAMERE",
  "dash.t1.sub": "toate nodurile online",
  "dash.t2.k": "UMID. SOL",
  "dash.t2.sub": "strat 1, adâncime 15cm",
  "dash.t3.k": "SCOR SĂNĂTATE",
  "dash.t3.sub": "compozit săptămânal",
  "dash.t4.k": "ÎMBOGĂȚIRE",
  "dash.t4.sub": "vs. control",
  "dash.yield": "Recoltă · ultimele 26 săptămâni",
  "dash.yield.delta": "+18% față de 26 anterioare",
  "dash.next": "Acțiunea următoare",
  "dash.nextBody": "Semănă succesiunea de salată #3 în segmentul B până în săptămâna 24 pentru a păstra acoperirea peste 95%.",
  "dash.openPlanner": "Deschide planificatorul",

  "com.eyebrow": "Comunitate",
  "com.title": "Urmărește cultivatori. Aplică-le planul.",
  "com.open": "Deschide comunitatea",
  "com.leaderboard": "Eficiență recoltă · kg / m² / an",
  "com.feed": "Flux live",
  "com.tier": "nivel",

  "req.eyebrow": "Evaluare",
  "req.title": "Spune-ne despre teren.",
  "req.lede": "Răspundem în două zile lucrătoare cu o evaluare a sitului, un nivel recomandat și o ofertă. Prima discuție este gratuită.",
  "req.city": "BUCUREȘTI · ROMÂNIA",
  "req.name": "Nume",
  "req.email": "Email",
  "req.location": "Locația terenului",
  "req.tier": "Nivel dorit",
  "req.notes": "Altceva",
  "req.send": "Trimite cererea",
  "req.sent": "Cerere trimisă",
};

const DICTS: Record<Lang, Dict> = { en: EN, ro: RO };

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, fallback?: string) => string;
};

const I18nContext = createContext<Ctx>({
  lang: "en",
  setLang: () => {},
  t: (k, f) => f ?? k,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pasisera.lang");
      if (saved === "en" || saved === "ro") setLangState(saved);
    } catch {}
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("pasisera.lang", l);
      document.documentElement.setAttribute("lang", l);
    } catch {}
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) =>
      DICTS[lang][key] ?? DICTS.en[key] ?? fallback ?? key,
    [lang],
  );

  const value = useMemo<Ctx>(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT() {
  return useContext(I18nContext);
}

export function LanguageSelector({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { lang, setLang, t } = useT();
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full bg-background/10 px-1 py-1 text-foreground"
      role="group"
      aria-label={t("nav.lang")}
    >
      <Translate size={12} weight="bold" className="ml-1 opacity-70" />
      {(["en", "ro"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
            lang === l
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          } ${compact ? "" : ""}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
