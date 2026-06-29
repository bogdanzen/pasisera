export type Article = {
  slug: string;
  title: string;
  category: "Crops" | "Pests" | "Soil" | "Climate" | "Tools";
  excerpt: string;
  read: string;
  body: string[];
};


export const articles: Article[] = [
  {
    slug: "tomato-spacing-airflow",
    title: "Why tomatoes want 60cm of breathing room",
    category: "Crops",
    excerpt:
      "Determinate Roma plants top out at 1.2m. Below 45cm spacing, airflow collapses and Botrytis takes hold.",
    read: "4 min",
    body: [
      "Tomato canopies trap humidity. In a closed greenhouse, relative humidity above 80% sustained for six hours invites Botrytis cinerea and powdery mildew.",
      "We recommend 60cm centre-to-centre for indeterminate varieties grown vertically. For Roma and other compact determinate cultivars, 45cm is the floor.",
      "Pair tight spacing with active dehumidification or scheduled venting during the dawn humidity peak between 04:00 and 07:00.",
    ],
  },
  {
    slug: "soil-cec-basics",
    title: "Reading a soil test: CEC, base saturation, OM",
    category: "Soil",
    excerpt:
      "Cation exchange capacity tells you how much fertiliser the soil can hold. Below 10 meq/100g, every irrigation leaches nutrients.",
    read: "6 min",
    body: [
      "Cation Exchange Capacity (CEC) measures the soil's ability to hold positively charged nutrients (Ca, Mg, K, NH4).",
      "Sandy soils run 3 to 8 meq/100g. Loams sit at 10 to 20. Heavy clays exceed 25.",
      "Pair CEC with base saturation: aim for 60-70% Ca, 10-15% Mg, 3-5% K. Imbalance shows up in leaves before yield.",
    ],
  },
  {
    slug: "aphids-early-detection",
    title: "Spotting aphids before the colony forms",
    category: "Pests",
    excerpt:
      "By the time leaves curl, you have 10,000 aphids. Computer vision catches the first ten under leaf surfaces.",
    read: "5 min",
    body: [
      "Aphids reproduce parthenogenetically. A single founder produces 50-80 nymphs over two weeks.",
      "Mount cameras at canopy underside angles. Tag the first sighting with a coloured marker. Spray within 48 hours.",
      "Biological control with Aphidius colemani works if released at first detection, not after curl is visible.",
    ],
  },
  {
    slug: "climate-veg-zone-shift",
    title: "Picking varieties for a 2°C warmer growing window",
    category: "Climate",
    excerpt:
      "Heritage varieties bolt earlier than they used to. Heat-tolerant cultivars buy back the lost spring weeks.",
    read: "7 min",
    body: [
      "Across Southern and Central Europe, the frost-free window has lengthened by 10-21 days since 1990.",
      "But peak summer heat now triggers bolting in spring lettuces three weeks earlier than the seed packets suggest.",
      "Swap Romaine for Jericho, Black-Seeded Simpson for Muir, and stagger sowings every 14 days from week 8.",
    ],
  },
  {
    slug: "co2-enrichment-thresholds",
    title: "CO2 enrichment: when it pays and when it does not",
    category: "Climate",
    excerpt:
      "Pushing CO2 to 900ppm boosts tomato yield 18% only when light and temperature also rise. Otherwise you are venting money.",
    read: "5 min",
    body: [
      "C3 crops (tomato, cucumber, lettuce) photosynthesise faster at elevated CO2, but only if PAR is above 300 µmol/m²/s.",
      "On cloudy winter days, supplemental CO2 has near-zero effect. Tie enrichment to a light-integral threshold, not a clock.",
      "Cap concentrations at 1000ppm. Beyond that, returns flatten and grower health risks rise.",
    ],
  },
  {
    slug: "scenario-density-tradeoffs",
    title: "Density scenarios: comparing yield, revenue, and water at a glance",
    category: "Tools",
    excerpt:
      "The crop planner now stacks saved density scenarios into a live chart so you can see when intensifying a bed stops paying back the extra water.",
    body: [
      "Each saved scenario captures the active tier, crop selection, and the density factor you dialled in. The chart renders yield, revenue, and water side by side per scenario, with the live preview drawn as a dashed bar so you can see what saving will add before committing.",
      "Density compounds non-linearly: above 1.0× we apply a competition penalty so per-plant yield drops as canopies start shading each other. A 1.3× density rarely returns 1.3× yield; the chart makes the curve obvious.",
      "Use scenarios to bracket a decision. Save 80%, 100%, and 120% for the same crop mix, then read off the water cost of the extra revenue. The bars are normalised within the chart so the tallest bar in each metric anchors the scale.",
      "Scenarios are stored locally in the browser. Clear them when you change site or greenhouse footprint — the comparison only holds for one location and one tier at a time.",
    ],
    read: "4 min",
  },
  {
    slug: "compass-camera-transforms",
    title: "Why the compass and crosshair share the map's camera",
    category: "Tools",
    excerpt:
      "The site reticle and 3D compass deform exactly like the underlying tiles because they apply the same perspective, pitch, and bearing transforms.",
    body: [
      "MapLibre projects the ground plane through a pinhole camera with three controls: bearing rotates the world around the vertical axis, pitch tilts it away from the viewer, and zoom scales linear distance by a factor of two per level.",
      "The crosshair is a screen-fixed element that has to feel pinned to the ground. We wrap it in a perspective container and apply rotateX(pitch), rotateZ(-bearing), and a zoom-derived scale. When you pitch the map down, the ring flattens into an ellipse with the same eccentricity as the tile grid beneath it.",
      "The 3D compass uses the same transform stack so the disc reads as a real horizon plane. Cardinal letters counter-rotate inside the disc, keeping N facing the camera even as the rose tilts and spins with the map.",
      "Altitude is encoded twice — by the needle's length on the disc and by an explicit 0–90° bar on the right — so elevation never collapses into a flat azimuth marker.",
    ],
    read: "3 min",
  },
];


export const articleBySlug = (slug: string) => articles.find((a) => a.slug === slug);
