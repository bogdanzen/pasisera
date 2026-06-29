export type CompanionRelation = "companion" | "antagonist";
export type CompanionStrength = "strong" | "moderate" | "weak";

export type CompanionPair = {
  a: string;
  b: string;
  relation: CompanionRelation;
  strength: CompanionStrength;
  reason: string;
  optimalDistanceCm: number | null;
};

export const COMPANIONS: CompanionPair[] = [
  { a: "cherry-tomato", b: "basil", relation: "companion", strength: "strong", reason: "Basil repels aphids, spider mites, whiteflies and is said to improve tomato flavour.", optimalDistanceCm: 30 },
  { a: "beefsteak-lacrima", b: "basil", relation: "companion", strength: "strong", reason: "Basil repels aphids, spider mites and whiteflies — useful around dense tomato canopies.", optimalDistanceCm: 30 },
  { a: "cherry-tomato", b: "marigold", relation: "companion", strength: "strong", reason: "Marigold roots secrete compounds that suppress root-knot nematodes.", optimalDistanceCm: 40 },
  { a: "beefsteak-lacrima", b: "marigold", relation: "companion", strength: "strong", reason: "Marigold roots suppress nematodes around heavy-fruited tomatoes.", optimalDistanceCm: 40 },
  { a: "cherry-tomato", b: "nasturtium", relation: "companion", strength: "moderate", reason: "Nasturtium acts as a trap crop, drawing aphids away from tomatoes.", optimalDistanceCm: 50 },
  { a: "cherry-tomato", b: "onion", relation: "companion", strength: "moderate", reason: "Allium scent confuses several tomato pests.", optimalDistanceCm: 30 },
  { a: "cherry-tomato", b: "carrot", relation: "companion", strength: "weak", reason: "Different root depths share the bed efficiently.", optimalDistanceCm: 20 },
  { a: "cherry-tomato", b: "fennel", relation: "antagonist", strength: "strong", reason: "Fennel releases allelopathic compounds that inhibit tomato growth.", optimalDistanceCm: null },
  { a: "beefsteak-lacrima", b: "fennel", relation: "antagonist", strength: "strong", reason: "Fennel inhibits tomato growth via allelopathic compounds.", optimalDistanceCm: null },
  { a: "lettuce", b: "radish", relation: "companion", strength: "moderate", reason: "Radish loosens the soil for shallow lettuce roots.", optimalDistanceCm: 15 },
  { a: "lettuce", b: "carrot", relation: "companion", strength: "moderate", reason: "Different root depths mean no nutrient competition.", optimalDistanceCm: 20 },
  { a: "bell-pepper", b: "basil", relation: "companion", strength: "strong", reason: "Basil repels thrips, aphids and spider mites from peppers.", optimalDistanceCm: 30 },
  { a: "bell-pepper", b: "spinach", relation: "companion", strength: "moderate", reason: "Low spinach canopy uses early-season space under pepper plants.", optimalDistanceCm: 25 },
  { a: "cucumber", b: "nasturtium", relation: "companion", strength: "strong", reason: "Repels cucumber beetle and aphids.", optimalDistanceCm: 40 },
  { a: "cucumber", b: "beans", relation: "companion", strength: "moderate", reason: "Beans fix atmospheric nitrogen that benefits cucumbers.", optimalDistanceCm: 40 },
  { a: "cucumber", b: "marigold", relation: "companion", strength: "moderate", reason: "Marigolds repel cucumber beetles and nematodes.", optimalDistanceCm: 40 },
  { a: "onion", b: "carrot", relation: "companion", strength: "strong", reason: "Onion masks carrot scent from carrot fly.", optimalDistanceCm: 15 },
  { a: "onion", b: "beans", relation: "antagonist", strength: "moderate", reason: "Alliums inhibit nitrogen fixation in legumes.", optimalDistanceCm: null },
  { a: "strawberry", b: "spinach", relation: "companion", strength: "moderate", reason: "Spinach groundcover keeps soil cool and weed-free for strawberries.", optimalDistanceCm: 25 },
];

export function findRelations(slug: string) {
  return COMPANIONS.filter((c) => c.a === slug || c.b === slug).map((c) => ({
    other: c.a === slug ? c.b : c.a,
    relation: c.relation,
    strength: c.strength,
    reason: c.reason,
    optimalDistanceCm: c.optimalDistanceCm,
  }));
}

export function relationBetween(slugA: string, slugB: string) {
  return COMPANIONS.find(
    (c) =>
      (c.a === slugA && c.b === slugB) || (c.a === slugB && c.b === slugA),
  );
}
