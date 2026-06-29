export type PlannerTemplate = {
  slug: string;
  name: string;
  nameRO: string;
  description: string;
  plantings: Array<{ bed: "A" | "B"; slug: string; quantity: number }>;
};

export const TEMPLATES: PlannerTemplate[] = [
  {
    slug: "beginner",
    name: "Beginner",
    nameRO: "Solar începător",
    description: "Four crops, forgiving care, roughly 70% of theoretical yield.",
    plantings: [
      { bed: "A", slug: "cherry-tomato", quantity: 12 },
      { bed: "A", slug: "basil", quantity: 6 },
      { bed: "B", slug: "lettuce", quantity: 20 },
      { bed: "B", slug: "spinach", quantity: 14 },
    ],
  },
  {
    slug: "max-revenue",
    name: "Max Revenue",
    nameRO: "Venit maxim",
    description: "Dense plan, 5–7 cycles per year across both beds.",
    plantings: [
      { bed: "A", slug: "cherry-tomato", quantity: 16 },
      { bed: "A", slug: "basil", quantity: 8 },
      { bed: "B", slug: "cucumber", quantity: 18 },
      { bed: "B", slug: "bell-pepper", quantity: 8 },
    ],
  },
  {
    slug: "year-round-salad",
    name: "Year-Round Salad",
    nameRO: "Salată tot anul",
    description: "Leaf and herb focus with continuous succession.",
    plantings: [
      { bed: "A", slug: "lettuce", quantity: 24 },
      { bed: "A", slug: "spinach", quantity: 16 },
      { bed: "B", slug: "kale", quantity: 10 },
      { bed: "B", slug: "basil", quantity: 12 },
    ],
  },
  {
    slug: "veg-specialist",
    name: "Vegetable Specialist",
    nameRO: "Specialist în legume",
    description: "Premium beefsteak, peppers and cucumbers.",
    plantings: [
      { bed: "A", slug: "beefsteak-lacrima", quantity: 10 },
      { bed: "A", slug: "marigold", quantity: 6 },
      { bed: "B", slug: "bell-pepper", quantity: 10 },
      { bed: "B", slug: "cucumber", quantity: 8 },
    ],
  },
  {
    slug: "custom",
    name: "Custom",
    nameRO: "Personalizat",
    description: "Blank canvas. Build it yourself.",
    plantings: [],
  },
];
