import type { TaskForm } from "./tasks";

/**
 * Regelkarten. Eine Karte ist reine Beschreibung: Neue Karten entstehen aus
 * den vorhandenen Wirkungen, ohne neue Spiellogik. Jede Karte wirkt bei allen
 * Wesen gleich; der Zusatz des Wesens steht in `traits.ts`.
 */
export type CardEffect =
  | {
      type: "damage";
      amount: number;
      target: "one" | "all";
      /** Geht durch Schild. */
      pierce?: true;
      /** Schaden, wenn in dieser Runde schon ein Angriff gespielt wurde. */
      afterAttack?: number;
      /** Zusätzlicher Schaden am selben Gegner zu Beginn der nächsten Runde. */
      later?: number;
    }
  | { type: "shield"; amount: number }
  /** Der nächste Angriff der Gegner trifft um so viel schwächer. */
  | { type: "weaken"; amount: number }
  | { type: "draw"; count: number }
  /** Tauscht die übrigen Handkarten gegen neue. */
  | { type: "swapHand" };

export type CardKind = "basic" | "attack" | "defence" | "trick";

export type CardDefinition = {
  name: string;
  kind: CardKind;
  cost: number;
  text: string;
  /**
   * Aufgabe, die der Schüler löst, um die Karte zu spielen. Das Wort kommt aus
   * dem Paket der Karte; starke Karten verlangen das ganze Wort.
   */
  challenge: TaskForm;
  effects: readonly CardEffect[];
  /** Kernwort-Paket, zu dem die Karte gehört. */
  packageId?: string;
  /** Kommt erst dazu, wenn die Hälfte des Pakets sicher ist (Silber). */
  unlock?: "silver";
};

export const CARDS = {
  klecks: {
    name: "Klecks",
    kind: "basic",
    cost: 0,
    text: "2 Schaden",
    challenge: "gap",
    effects: [{ type: "damage", amount: 2, target: "one" }],
  },
  haken: {
    name: "Doppelhaken",
    kind: "attack",
    cost: 2,
    text: "2 Treffer mit je 3 Schaden",
    challenge: "write",
    effects: [{ type: "damage", amount: 6, target: "one" }],
    packageId: "de-kern-doppelkonsonant",
  },
  blitz: {
    name: "Blitz",
    kind: "attack",
    cost: 2,
    text: "4 Schaden, geht durch Schild",
    challenge: "write",
    effects: [{ type: "damage", amount: 4, target: "one", pierce: true }],
    packageId: "de-kern-tz",
  },
  arm: {
    name: "Langer Arm",
    kind: "attack",
    cost: 2,
    text: "4 Schaden an alle Gegner",
    challenge: "sentence",
    effects: [{ type: "damage", amount: 4, target: "all" }],
    packageId: "de-kern-auslaut",
  },
  spurt: {
    name: "Endspurt",
    kind: "attack",
    cost: 3,
    text: "9 Schaden",
    challenge: "sentence",
    effects: [{ type: "damage", amount: 9, target: "one" }],
    packageId: "de-kern-ig-lich",
  },
  echo: {
    name: "Echo",
    kind: "attack",
    cost: 1,
    text: "2 Schaden, nach einem Angriff 4",
    challenge: "strategy",
    effects: [{ type: "damage", amount: 2, target: "one", afterAttack: 4 }],
    packageId: "de-kern-doppelvokal",
  },
  dehn: {
    name: "Dehnschild",
    kind: "defence",
    cost: 2,
    text: "6 Schild",
    challenge: "write",
    effects: [{ type: "shield", amount: 6 }],
    packageId: "de-kern-dehnungs-h",
  },
  zisch: {
    name: "Zischer",
    kind: "defence",
    cost: 1,
    text: "Diese Runde 3 Schaden weniger",
    challenge: "gap",
    effects: [{ type: "weaken", amount: 3 }],
    packageId: "de-kern-s-laut",
  },
  atem: {
    name: "Langer Atem",
    kind: "attack",
    cost: 2,
    text: "3 Schaden, nächste Runde noch 4",
    challenge: "sentence",
    effects: [{ type: "damage", amount: 3, target: "one", later: 4 }],
    packageId: "de-kern-langes-i",
    unlock: "silver",
  },
  trick: {
    name: "Trick",
    kind: "trick",
    cost: 1,
    text: "2 Karten ziehen",
    challenge: "strategy",
    effects: [{ type: "draw", count: 2 }],
    packageId: "de-kern-ck",
    unlock: "silver",
  },
  wandel: {
    name: "Verwandlung",
    kind: "trick",
    cost: 0,
    text: "Übrige Karten neu ziehen",
    challenge: "gap",
    effects: [{ type: "swapHand" }],
    packageId: "de-kern-umlaut",
    unlock: "silver",
  },
} as const satisfies Record<string, CardDefinition>;

export type CardId = keyof typeof CARDS;

export const CARD_IDS = Object.keys(CARDS) as CardId[];

export function card(id: CardId): CardDefinition {
  return CARDS[id];
}

/** Karten, die jeder von Anfang an im Stapel hat (ohne den Klecks). */
export const STARTER_DECK: readonly CardId[] = CARD_IDS.filter(
  (id) => card(id).kind !== "basic" && !card(id).unlock,
);

/** Karte liegt in jeder Hand und kostet nichts: Niemand steckt fest. */
export const BASIC_CARD: CardId = "klecks";

/** Handkarten je Runde ohne den Klecks. */
export const HAND_SIZE = 3;

export type CardTier = "none" | "bronze" | "silver" | "gold";

/** Silber ab der Hälfte sicherer Wörter, Gold beim sicheren Paket. */
export const SILVER_SHARE = 0.5;
export const GOLD_SHARE = 0.8;

export function cardTier(progress: {
  practised: boolean;
  secure: number;
  total: number;
}): CardTier {
  if (!progress.practised || progress.total === 0) return "none";
  const share = progress.secure / progress.total;
  if (share >= GOLD_SHARE) return "gold";
  return share >= SILVER_SHARE ? "silver" : "bronze";
}

/** Der Stapel eines Schülers: die Startkarten, dazu freigespielte Karten. */
export function buildDeck(
  tiers: Readonly<Partial<Record<CardId, CardTier>>>,
): CardId[] {
  return CARD_IDS.filter((id) => {
    if (id === BASIC_CARD) return false;
    if (!card(id).unlock) return true;
    const tier = tiers[id];
    return tier === "silver" || tier === "gold";
  });
}
