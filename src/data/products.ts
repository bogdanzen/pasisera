export type Product = {
  slug: string;
  name: string;
  maker: string;
  category: "Solar" | "Battery" | "Sensors" | "Robotics" | "Materials";
  origin: string;
  story: string[];
  hero: string;
  specs: { k: string; v: string }[];
  benchmark: {
    metric: string;
    pasisera: string;
    market: string;
    unit: string;
  }[];
};

const grain =
  "linear-gradient(135deg, oklch(0.24 0.008 240), oklch(0.18 0.008 240))";

export const products: Product[] = [
  {
    slug: "helios-3kw-array",
    name: "Helios 3kW Roof Array",
    maker: "Helios Energie, Cluj",
    category: "Solar",
    origin: "Cluj-Napoca, Romania",
    story: [
      "Helios Energie was started in 2017 by two ex-aerospace engineers who wanted greenhouse-grade thermal cycling baked into every panel they shipped.",
      "Their 3kW array is the standard fit for a Tier 2 Pasisera. It mounts directly to our roof rails and powers the camera grid, pumps, and night-time battery top-up.",
    ],
    hero: grain,
    specs: [
      { k: "Peak output", v: "3.2 kW" },
      { k: "Annual yield (44°N)", v: "4 200 kWh" },
      { k: "Panel efficiency", v: "21.8%" },
      { k: "Cycle warranty", v: "25 years" },
      { k: "Footprint", v: "16 m²" },
    ],
    benchmark: [
      { metric: "Efficiency", pasisera: "21.8", market: "19.5", unit: "%" },
      { metric: "Degradation / yr", pasisera: "0.3", market: "0.7", unit: "%" },
      { metric: "Price / Wp", pasisera: "0.62", market: "0.55", unit: "€" },
      { metric: "Warranty", pasisera: "25", market: "12", unit: "yr" },
    ],
  },
  {
    slug: "stratis-12kwh-pack",
    name: "Stratis 12kWh LFP Pack",
    maker: "Stratis Power, Brașov",
    category: "Battery",
    origin: "Brașov, Romania",
    story: [
      "LFP chemistry, modular slices, and a thermal envelope designed for greenhouse temperature swings between -10°C and +45°C.",
      "Each slice can be replaced field-side without specialised tooling. The BMS exposes a Modbus feed so the Pasisera dashboard can correlate yield with stored energy.",
    ],
    hero: grain,
    specs: [
      { k: "Capacity", v: "12 kWh" },
      { k: "Chemistry", v: "LiFePO₄" },
      { k: "Cycles to 80%", v: "6 500" },
      { k: "Round-trip eff.", v: "96%" },
      { k: "Operating range", v: "-10°C to +45°C" },
    ],
    benchmark: [
      { metric: "Cycle life", pasisera: "6500", market: "3500", unit: "cyc" },
      { metric: "Round-trip", pasisera: "96", market: "92", unit: "%" },
      { metric: "Cost / kWh", pasisera: "480", market: "420", unit: "€" },
      { metric: "Warranty", pasisera: "10", market: "5", unit: "yr" },
    ],
  },
  {
    slug: "lumen-cv-grid",
    name: "Lumen CV Camera Grid (8 nodes)",
    maker: "Lumen Optics, Timișoara",
    category: "Sensors",
    origin: "Timișoara, Romania",
    story: [
      "Eight low-light cameras pre-calibrated to the Pasisera bed grid. On-device inference runs the pest detection and plant-health models without sending imagery off-site.",
      "Lumen ships every node with a sealed silica enclosure rated for 100% humidity.",
    ],
    hero: grain,
    specs: [
      { k: "Nodes", v: "8 cameras" },
      { k: "Resolution", v: "4K @ 15fps" },
      { k: "Inference", v: "on-device NPU" },
      { k: "Detection latency", v: "< 800ms" },
      { k: "Power draw", v: "26 W total" },
    ],
    benchmark: [
      { metric: "Detection F1", pasisera: "0.94", market: "0.81", unit: "" },
      { metric: "Latency", pasisera: "0.8", market: "2.4", unit: "s" },
      { metric: "Power", pasisera: "26", market: "55", unit: "W" },
      { metric: "Price", pasisera: "1850", market: "1400", unit: "€" },
    ],
  },
  {
    slug: "ostara-seed-arm",
    name: "Ostara Seeding Arm",
    maker: "Ostara Robotics, Iași",
    category: "Robotics",
    origin: "Iași, Romania",
    story: [
      "A 4-axis arm built specifically for greenhouse beds. Sized to clear a 2.2m ridge and to interchange seeding, watering, and harvest end-effectors without recalibration.",
      "Ships with a calibration jig that uses the Pasisera floor grid for spatial reference.",
    ],
    hero: grain,
    specs: [
      { k: "Reach", v: "1.4 m" },
      { k: "Payload", v: "2 kg" },
      { k: "Accuracy", v: "± 0.4 mm" },
      { k: "End-effectors", v: "3 included" },
      { k: "Power", v: "200 W peak" },
    ],
    benchmark: [
      { metric: "Accuracy", pasisera: "0.4", market: "1.2", unit: "mm" },
      { metric: "Cycle time", pasisera: "3.1", market: "6.0", unit: "s/seed" },
      { metric: "Uptime", pasisera: "99.4", market: "94.0", unit: "%" },
      { metric: "Price", pasisera: "11400", market: "9800", unit: "€" },
    ],
  },
  {
    slug: "verde-hemp-panels",
    name: "Verde Hemp Insulation Panels",
    maker: "Verde Materials, Sibiu",
    category: "Materials",
    origin: "Sibiu, Romania",
    story: [
      "Carbon-negative wall and roof insulation made from Romanian hemp hurd bonded with a lime binder.",
      "The panels regulate humidity inside the greenhouse passively, smoothing the diurnal RH curve.",
    ],
    hero: grain,
    specs: [
      { k: "Thermal cond.", v: "0.039 W/m·K" },
      { k: "Density", v: "120 kg/m³" },
      { k: "Embodied carbon", v: "-1.2 kgCO₂/kg" },
      { k: "Fire class", v: "B-s1, d0" },
      { k: "Thickness", v: "100-200 mm" },
    ],
    benchmark: [
      { metric: "Embodied CO₂", pasisera: "-1.2", market: "+3.4", unit: "kg/kg" },
      { metric: "Thermal cond.", pasisera: "0.039", market: "0.035", unit: "W/m·K" },
      { metric: "Lifespan", pasisera: "80", market: "40", unit: "yr" },
      { metric: "Price", pasisera: "42", market: "28", unit: "€/m²" },
    ],
  },
];

export const productBySlug = (slug: string) => products.find((p) => p.slug === slug);
