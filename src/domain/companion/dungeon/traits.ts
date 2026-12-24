import type { SpeciesId } from "../creatures";

/** Eigenart je Wesen im Kampf; die Karten selbst sind für alle gleich. */
export const TRAITS = {
  glut: {
    trait: "Brand",
    text: "Angriffe zünden den Gegner an. Deine nächsten 2 Angriffskarten machen je 3 Schaden mehr.",
    short: "Brand: nächste 2 Angriffe +3",
  },
  sturm: {
    trait: "Schwung",
    text: "Nach einem Angriff kostet deine nächste Karte 1 Tinte weniger.",
    short: "Schwung: nächste Karte −1 Tinte",
  },
  stein: {
    trait: "Schild",
    text: "Jeder Angriff baut zusätzlich 2 Schild auf.",
    short: "Schild: dazu 2 Schild",
  },
} as const satisfies Record<
  SpeciesId,
  { trait: string; text: string; short: string }
>;

export const BURN_CHARGES = 2;
export const BURN_DAMAGE = 3;
export const MOMENTUM_DISCOUNT = 1;
export const STONE_SHIELD = 2;

export const BASE_HP = 20;
/** So viel Tinte hat das Wesen in jeder Runde. */
export const BASE_INK = 4;
