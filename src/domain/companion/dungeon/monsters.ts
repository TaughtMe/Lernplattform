/**
 * Monster aus Schulsachen. Jedes zeigt vorher, was es tut (`plan`, wiederholt
 * sich), und bringt höchstens eine Besonderheit mit (`split` oder ein Netz im
 * Plan). Werte gelten für Schwierigkeit 2 (`difficulty.ts`).
 */
export type Intent = {
  attack: number;
  /** Baut nach dem Angriff Schild auf. */
  shield?: number;
  /** Netz: In der nächsten Runde kostet die erste Karte so viel mehr. */
  web?: number;
};

export type MonsterDefinition = {
  name: string;
  hp: number;
  plan: readonly Intent[];
  /** Bricht bei halbem Leben in zwei Stücke dieser Art. */
  split?: MonsterId;
};

export type MonsterId =
  | "radierfuessler"
  | "geodreieck"
  | "bruchstueck"
  | "splitter"
  | "spanling"
  | "zirkelspinne";

export const MONSTERS: Readonly<Record<MonsterId, MonsterDefinition>> = {
  radierfuessler: {
    name: "Radierfüßler",
    hp: 42,
    plan: [{ attack: 6 }, { attack: 4, shield: 5 }, { attack: 9 }],
  },
  geodreieck: {
    name: "Winkelkroko",
    hp: 34,
    plan: [{ attack: 7 }, { attack: 10 }],
    split: "bruchstueck",
  },
  bruchstueck: {
    name: "Kieferstück",
    hp: 15,
    plan: [{ attack: 5 }],
    split: "splitter",
  },
  splitter: { name: "Splitter", hp: 7, plan: [{ attack: 3 }] },
  spanling: {
    name: "Spanling",
    hp: 13,
    plan: [{ attack: 3 }, { attack: 2 }, { attack: 4 }],
  },
  zirkelspinne: {
    name: "Zirkelspinne",
    hp: 40,
    plan: [{ attack: 6 }, { attack: 5, web: 1 }, { attack: 9 }],
  },
};

/** Mehr passt auf dem Handy nicht übersichtlich auf die Bühne. */
export const MAX_ENEMIES = 4;

export const GUARDIANS = [
  "radierfuessler",
  "geodreieck",
  "zirkelspinne",
] as const satisfies readonly MonsterId[];

export type GuardianId = (typeof GUARDIANS)[number];

/** Gruppen für den kleinen Kampf unterwegs. */
export const PACKS: readonly (readonly MonsterId[])[] = [
  ["spanling", "spanling"],
  ["bruchstueck"],
  ["spanling", "splitter", "splitter"],
];
