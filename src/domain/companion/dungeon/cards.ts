import type { TaskForm } from "./tasks";

/** Level einer Karte; sie steigt mit den Wörtern ihrer Regel. */
export type CardLevel = 1 | 2 | 3 | 4 | 5;
export const CARD_LEVELS = [1, 2, 3, 4, 5] as const;
/** Geschaffte Wörter, die eine Karte für ihr Level braucht. */
export const LEVEL_POINTS: readonly number[] = [0, 5, 15, 35, 70];
/** Ab hier kommen die übrigen Karten in den Stapel. */
export const SILVER_LEVEL = 3;
/** Ab hier öffnet eine Karte geheime Türen. */
export const GOLD_LEVEL = 4;

/** Wert je Level, von Level 1 bis 5. */
type ByLevel = readonly [number, number, number, number, number];

/**
 * Regelkarten. Eine Karte ist reine Beschreibung: Neue Karten entstehen aus
 * den vorhandenen Wirkungen, ohne neue Spiellogik. Jede Karte wirkt bei allen
 * Wesen gleich; der Zusatz des Wesens steht in `traits.ts`.
 */
type Effect<Amount> =
  | {
      type: "damage";
      amount: Amount;
      target: "one" | "all";
      /** Geht durch Schild. */
      pierce?: true;
      /** Schaden, wenn in dieser Runde schon ein Angriff gespielt wurde. */
      afterAttack?: Amount;
      /** Zusätzlicher Schaden am selben Gegner zu Beginn der nächsten Runde. */
      later?: Amount;
    }
  | { type: "shield"; amount: Amount }
  /** Der nächste Angriff der Gegner trifft um so viel schwächer. */
  | { type: "weaken"; amount: Amount }
  | { type: "draw"; amount: Amount }
  | { type: "ink"; amount: Amount }
  /** Tauscht die übrigen Handkarten gegen neue und zieht `amount` dazu. */
  | { type: "swapHand"; amount: Amount };

export type CardEffect = Effect<number>;

export type CardKind = "basic" | "attack" | "defence" | "trick";

export type CardDefinition = {
  name: string;
  kind: CardKind;
  cost: number;
  /**
   * Aufgabe, die der Schüler löst, um die Karte zu spielen. Das Wort kommt aus
   * dem Paket der Karte; starke Karten verlangen das ganze Wort.
   */
  challenge: Exclude<TaskForm, "strategy">;
  effects: readonly Effect<number | ByLevel>[];
  /** Kernwort-Paket, zu dem die Karte gehört. */
  packageId?: string;
  /** Kommt erst ab `SILVER_LEVEL` in den Stapel. */
  unlock?: true;
};

export const CARDS = {
  klecks: {
    name: "Klecks",
    kind: "basic",
    cost: 0,
    challenge: "gap",
    effects: [{ type: "damage", amount: 2, target: "one" }],
  },
  haken: {
    name: "Doppelhaken",
    kind: "attack",
    cost: 2,
    challenge: "write",
    effects: [{ type: "damage", amount: [6, 7, 8, 9, 10], target: "one" }],
    packageId: "de-kern-doppelkonsonant",
  },
  blitz: {
    name: "Blitz",
    kind: "attack",
    cost: 2,
    challenge: "write",
    effects: [
      { type: "damage", amount: [4, 5, 6, 7, 8], target: "one", pierce: true },
    ],
    packageId: "de-kern-tz",
  },
  arm: {
    name: "Langer Arm",
    kind: "attack",
    cost: 2,
    challenge: "sentence",
    effects: [{ type: "damage", amount: [4, 5, 6, 7, 8], target: "all" }],
    packageId: "de-kern-auslaut",
  },
  spurt: {
    name: "Endspurt",
    kind: "attack",
    cost: 3,
    challenge: "sentence",
    effects: [{ type: "damage", amount: [9, 10, 12, 13, 15], target: "one" }],
    packageId: "de-kern-ig-lich",
  },
  echo: {
    name: "Echo",
    kind: "attack",
    cost: 1,
    challenge: "gap",
    effects: [
      {
        type: "damage",
        amount: [2, 3, 3, 4, 4],
        target: "one",
        afterAttack: [4, 4, 5, 5, 6],
      },
    ],
    packageId: "de-kern-doppelvokal",
  },
  dehn: {
    name: "Dehnschild",
    kind: "defence",
    cost: 2,
    challenge: "write",
    effects: [{ type: "shield", amount: [6, 7, 8, 9, 10] }],
    packageId: "de-kern-dehnungs-h",
  },
  zisch: {
    name: "Zischer",
    kind: "defence",
    cost: 1,
    challenge: "gap",
    effects: [{ type: "weaken", amount: [3, 4, 5, 6, 7] }],
    packageId: "de-kern-s-laut",
  },
  atem: {
    name: "Langer Atem",
    kind: "attack",
    cost: 2,
    challenge: "sentence",
    effects: [
      {
        type: "damage",
        amount: [3, 3, 3, 4, 4],
        target: "one",
        later: [4, 4, 4, 4, 5],
      },
    ],
    packageId: "de-kern-langes-i",
    unlock: true,
  },
  trick: {
    name: "Trick",
    kind: "trick",
    cost: 1,
    challenge: "gap",
    effects: [
      { type: "draw", amount: 2 },
      { type: "ink", amount: [0, 0, 0, 1, 2] },
    ],
    packageId: "de-kern-ck",
    unlock: true,
  },
  wandel: {
    name: "Verwandlung",
    kind: "trick",
    cost: 0,
    challenge: "gap",
    effects: [{ type: "swapHand", amount: [0, 0, 0, 1, 2] }],
    packageId: "de-kern-umlaut",
    unlock: true,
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

/** Stand einer Karte: Level und Weg bis zum nächsten. */
export type CardStanding = {
  level: CardLevel;
  /** Geschaffte Wörter seit dem letzten Aufstieg; `null` beim letzten Level. */
  next: { have: number; need: number } | null;
};

export function cardStanding(points: number): CardStanding {
  const level = CARD_LEVELS.findLast(
    (candidate) => points >= LEVEL_POINTS[candidate - 1]!,
  )!;
  const start = LEVEL_POINTS[level - 1]!;
  const goal = LEVEL_POINTS[level];
  return {
    level,
    next:
      goal === undefined ? null : { have: points - start, need: goal - start },
  };
}

/** Wirkung der Karte auf ihrem Level. */
export function cardEffects(id: CardId, level: CardLevel): CardEffect[] {
  const at = (amount: number | ByLevel) =>
    typeof amount === "number" ? amount : amount[level - 1]!;
  return card(id).effects.map((effect) =>
    effect.type === "damage"
      ? {
          type: effect.type,
          target: effect.target,
          amount: at(effect.amount),
          ...(effect.pierce ? { pierce: effect.pierce } : {}),
          ...(effect.afterAttack === undefined
            ? {}
            : { afterAttack: at(effect.afterAttack) }),
          ...(effect.later === undefined ? {} : { later: at(effect.later) }),
        }
      : { type: effect.type, amount: at(effect.amount) },
  );
}

function effectText(effect: CardEffect): string {
  const { amount } = effect;
  switch (effect.type) {
    case "damage":
      return [
        `${amount} Schaden`,
        effect.target === "all" ? " an alle Gegner" : "",
        effect.pierce ? ", geht durch Schild" : "",
        effect.afterAttack ? `, nach einem Angriff ${effect.afterAttack}` : "",
        effect.later ? `, nächste Runde noch ${effect.later}` : "",
      ].join("");
    case "shield":
      return `${amount} Schild`;
    case "weaken":
      return `Diese Runde ${amount} Schaden weniger`;
    case "draw":
      return `${amount} Karten ziehen`;
    case "ink":
      return amount > 0 ? `${amount} Tinte dazu` : "";
    case "swapHand":
      return `Übrige Karten neu ziehen${amount > 0 ? `, ${amount} mehr` : ""}`;
  }
}

/** Was die Karte auf diesem Level bewirkt, kurz genug für die Karte. */
export function cardText(id: CardId, level: CardLevel): string {
  return cardEffects(id, level).map(effectText).filter(Boolean).join(", ");
}

export type CardLevels = Readonly<Partial<Record<CardId, CardLevel>>>;

/** Der Stapel eines Schülers: die Startkarten, dazu freigespielte Karten. */
export function buildDeck(levels: CardLevels): CardId[] {
  return CARD_IDS.filter(
    (id) =>
      id !== BASIC_CARD &&
      (!card(id).unlock || (levels[id] ?? 1) >= SILVER_LEVEL),
  );
}
