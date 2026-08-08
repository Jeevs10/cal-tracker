export type CompanionSpecies = "dino" | "corgi" | "rhino";

export type CompanionDefinition = {
  id: CompanionSpecies;
  name: string;
  tagline: string;
  unlockLevel: number;
};

export const COMPANIONS: CompanionDefinition[] = [
  { id: "corgi", name: "Corgi", tagline: "Short legs, big heart. Always thrilled to see you.", unlockLevel: 1 },
  { id: "dino", name: "Dino", tagline: "Tiny arms, huge appetite. Always ready for the next meal.", unlockLevel: 5 },
  { id: "rhino", name: "Rhino", tagline: "Gentle giant with a surprising amount of pep in its step.", unlockLevel: 10 },
];

export function isCompanionUnlocked(species: CompanionSpecies, level: number): boolean {
  const def = COMPANIONS.find((c) => c.id === species);
  return def ? level >= def.unlockLevel : false;
}

/** Per-species nicknames, e.g. {"dino": "Rex", "corgi": "Biscuit"}. */
export type CompanionNames = Partial<Record<CompanionSpecies, string>>;

/** The nickname for a species: the user's custom name if set, else the species' default display name. */
export function getCompanionName(companionNames: unknown, species: CompanionSpecies): string {
  const names = (companionNames ?? {}) as CompanionNames;
  const custom = names[species]?.trim();
  if (custom) return custom;
  return COMPANIONS.find((c) => c.id === species)?.name ?? species;
}
