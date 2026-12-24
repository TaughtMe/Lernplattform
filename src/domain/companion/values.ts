import type { SpeciesId } from "./creatures";

/**
 * Der Wertebogen: sechs Werte, für alle Wesen gleich. Fünf Grundwerte wachsen
 * durch Üben im passenden Bereich; ein Kombi-Wert steigt von selbst mit zwei
 * Grundwerten. Jede Stufe verändert das Aussehen.
 *
 * Punkte gibt es für geschaffte Aufgaben, nie für Minuten oder Schnelligkeit,
 * und für dieselbe Aufgabe erst nach einer Wartezeit wieder
 * (`practice-history.ts`). Punkte gehen nie verloren.
 */
export const BASE_VALUES = {
  blick: {
    name: "Blick",
    from: "Rechtschreibung und Wortspeicher",
    look: "Die Augen bekommen zwei Pupillen, später wachsen neue dazu",
  },
  gehirn: {
    name: "Gehirn",
    from: "Wiederholen, Texte auswendig, Kopfrechnen",
    look: "Glutbüschel, Blitz oder Kristalle wachsen und leuchten",
  },
  ausdauer: {
    name: "Ausdauer",
    from: "Regelmäßig üben, auch mit Pausen dazwischen",
    look: "Muskeln wachsen, dann werden sie zu Robotergliedern",
  },
  tempo: {
    name: "Tempo",
    from: "Tastschreiben",
    look: "Flammen, Flossen oder Kristalle an den Füßen wachsen",
  },
  sprache: {
    name: "Sprache",
    from: "Englisch",
    look: "Maul und Zähne werden größer",
  },
} as const;

export type BaseValueId = keyof typeof BASE_VALUES;
export const BASE_VALUE_IDS = Object.keys(BASE_VALUES) as BaseValueId[];

/** Kombi-Werte: Ihre Stufe ist die niedrigere der beiden Grundwerte. */
export const COMBO_VALUES = {
  logik: {
    name: "Logik",
    from: "Steigt mit Gehirn und Blick",
    look: "Leuchtstreifen ziehen sich über den Kopf",
    parts: ["gehirn", "blick"],
  },
} as const satisfies Record<
  string,
  {
    name: string;
    from: string;
    look: string;
    parts: readonly [BaseValueId, BaseValueId];
  }
>;

export type ComboValueId = keyof typeof COMBO_VALUES;
export const COMBO_VALUE_IDS = Object.keys(COMBO_VALUES) as ComboValueId[];

export type ValueId = BaseValueId | ComboValueId;
export const VALUES = { ...BASE_VALUES, ...COMBO_VALUES };
export const VALUE_IDS: readonly ValueId[] = [
  ...BASE_VALUE_IDS,
  ...COMBO_VALUE_IDS,
];

export type ValuePoints = Record<BaseValueId, number>;
export const NO_POINTS: Readonly<ValuePoints> = {
  blick: 0,
  gehirn: 0,
  ausdauer: 0,
  tempo: 0,
  sprache: 0,
};

/**
 * Punkte bis zur jeweiligen Stufe; Startwerte für die Erprobung. Die zweite
 * kommt am ersten oder zweiten Übungstag, die fünfte gegen Ende eines
 * Durchlaufs (`rounds.ts`).
 */
export const LEVEL_POINTS = [0, 20, 160, 420, 800] as const;
export type ValueLevel = 1 | 2 | 3 | 4 | 5;
export const MAX_LEVEL: ValueLevel = 5;

export function valueLevel(points: number): ValueLevel {
  return LEVEL_POINTS.filter((from) => points >= from).length as ValueLevel;
}

export type ValueLevels = Record<ValueId, ValueLevel>;

export function valueLevels(points: ValuePoints): ValueLevels {
  const base = Object.fromEntries(
    BASE_VALUE_IDS.map((value) => [value, valueLevel(points[value])]),
  ) as Record<BaseValueId, ValueLevel>;
  const combos = Object.fromEntries(
    COMBO_VALUE_IDS.map((value) => {
      const [first, second] = COMBO_VALUES[value].parts;
      return [value, Math.min(base[first], base[second])];
    }),
  ) as Record<ComboValueId, ValueLevel>;
  return { ...base, ...combos };
}

export type ValuePractice =
  /** Ein Wort richtig geschrieben; `new` zum ersten Mal, `due` wiederholt. */
  | { type: "word"; status: "new" | "due" }
  | { type: "text"; pass: 1 | 2 | 3 | 4 }
  /** Eine Rechenaufgabe richtig gelöst. */
  | { type: "math-review" }
  | { type: "typing-lesson" }
  /** Eine Vokabel gewusst. */
  | { type: "vocabulary" }
  /** Übungstag geschafft: einmal am Tag, ab `ENDURANCE_TASKS` Aufgaben. */
  | { type: "practice-day" };

/** So viele richtige Aufgaben machen einen Übungstag. */
export const ENDURANCE_TASKS = 10;

const TEXT_POINTS = { 1: 5, 2: 10, 3: 15, 4: 25 } as const;

export function valueGain(practice: ValuePractice): Partial<ValuePoints> {
  switch (practice.type) {
    case "word":
      // Wer nach der Wartezeit wiederholt, trainiert zusätzlich das Gehirn.
      return practice.status === "due" ? { blick: 1, gehirn: 1 } : { blick: 1 };
    case "text":
      return { gehirn: TEXT_POINTS[practice.pass] };
    case "math-review":
      return { gehirn: 1 };
    case "typing-lesson":
      return { tempo: 20 };
    case "vocabulary":
      return { sprache: 2 };
    case "practice-day":
      return { ausdauer: 10 };
  }
}

export function addValues(
  points: ValuePoints,
  gain: Partial<ValuePoints>,
): ValuePoints {
  return Object.fromEntries(
    BASE_VALUE_IDS.map((value) => [value, points[value] + (gain[value] ?? 0)]),
  ) as ValuePoints;
}

/**
 * Entwicklungspfad: Ab Level 10 wählt der Schüler, welcher geübte Wert Gestalt
 * und Namen prägt. Bis dahin und ohne Wahl gilt der stärkste.
 */
export const FORM_NAMES: Readonly<
  Record<SpeciesId, Readonly<Record<BaseValueId, string>>>
> = {
  glut: {
    blick: "Spähfeuer",
    ausdauer: "Schlackenpanzer",
    gehirn: "Flammenhirn",
    tempo: "Funkenjäger",
    sprache: "Feuerschlund",
  },
  sturm: {
    blick: "Wetterauge",
    ausdauer: "Wolkenwall",
    gehirn: "Gewitterhirn",
    tempo: "Böenjäger",
    sprache: "Donnermaul",
  },
  stein: {
    blick: "Kristallauge",
    ausdauer: "Bollwerk",
    gehirn: "Runenhirn",
    tempo: "Lawinenläufer",
    sprache: "Felsenschlund",
  },
};

export function strongestValue(points: ValuePoints): BaseValueId {
  return BASE_VALUE_IDS.reduce((best, value) =>
    points[value] > points[best] ? value : best,
  );
}
