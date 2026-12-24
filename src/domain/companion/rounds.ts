import {
  BASE_VALUE_IDS,
  NO_POINTS,
  addValues,
  type ValuePoints,
} from "./values";

/**
 * Level und Durchläufe. Das Level folgt aus allen Punkten eines Durchlaufs
 * zusammen; die Werte (`values.ts`) zählen dieselben Punkte getrennt nach
 * Bereich. Ein Durchlauf hat 25 Level, alle fünf Level ändert sich der Körper.
 *
 * Danach beginnt der Schüler freiwillig den nächsten Durchlauf: Basis, Meister
 * (schwebt), Legende (glänzt). Die Gestalten bleiben dieselben, nur Material
 * und Bewegung sind neu. Name, Gestaltung, Add-ons und Lernstand bleiben.
 */
export const MAX_ROUND_LEVEL = 25;
/**
 * Punkte bis Level 25. Durchgerechnet: Wer an vier Tagen
 * je Woche rund 20 Aufgaben übt, braucht etwa 20 Schulwochen, an drei Tagen
 * etwa 26.
 */
export const ROUND_POINTS = 3000;
/** Größer als 1: Die ersten Level gehen schnell. */
const CURVE = 1.8;

export function pointsForLevel(level: number): number {
  return Math.round(
    ROUND_POINTS * ((level - 1) / (MAX_ROUND_LEVEL - 1)) ** CURVE,
  );
}

export function totalPoints(points: ValuePoints): number {
  return BASE_VALUE_IDS.reduce((sum, value) => sum + points[value], 0);
}

export function levelFor(points: ValuePoints): number {
  const total = totalPoints(points);
  let level = 1;
  while (level < MAX_ROUND_LEVEL && total >= pointsForLevel(level + 1)) {
    level += 1;
  }
  return level;
}

/** Punkte im laufenden Level; `null` auf dem letzten. */
export function roundProgress(
  points: ValuePoints,
): { have: number; need: number } | null {
  const level = levelFor(points);
  if (level === MAX_ROUND_LEVEL) return null;
  const from = pointsForLevel(level);
  return {
    have: totalPoints(points) - from,
    need: pointsForLevel(level + 1) - from,
  };
}

export type StageId =
  | "ei"
  | "schluepfling"
  | "jung"
  | "halbstark"
  | "koloss"
  | "hoechstform"
  | "vollendet";

export type Stage = {
  id: Exclude<StageId, "ei">;
  name: string;
  from: number;
  /** Was sich sichtbar ändert, für die Ankündigung. */
  text: string;
};

export const STAGES: readonly Stage[] = [
  {
    id: "schluepfling",
    name: "Schlüpfling",
    from: 1,
    text: "Frisch geschlüpft",
  },
  { id: "jung", name: "Jungwesen", from: 5, text: "Bekommt einen Körper" },
  {
    id: "halbstark",
    name: "Halbstark",
    from: 10,
    text: "Wächst und wählt seinen Entwicklungspfad",
  },
  { id: "koloss", name: "Koloss", from: 15, text: "Wird riesig" },
  {
    id: "hoechstform",
    name: "Höchstform",
    from: 20,
    text: "Leuchtlinien ziehen über den Körper",
  },
  {
    id: "vollendet",
    name: "Vollendet",
    from: 25,
    text: "Bereit für den nächsten Durchlauf",
  },
];

export function stageFor(level: number): Stage {
  return STAGES.findLast((stage) => level >= stage.from) ?? STAGES[0]!;
}

export function nextStage(level: number): Stage | null {
  return STAGES.find((stage) => stage.from > level) ?? null;
}

/** Ab diesem Level wählt der Schüler, welcher Wert die Gestalt prägt. */
export const PATH_LEVEL = 10;

export type RoundStyle = "basis" | "meister" | "legende";

/** Nach Legende geht es mit Nummer weiter, ohne neue Gestaltung. */
export function roundStyle(round: number): RoundStyle {
  return round <= 1 ? "basis" : round === 2 ? "meister" : "legende";
}

export function roundName(round: number): string {
  const names = { basis: "Basis", meister: "Meister", legende: "Legende" };
  const name = names[roundStyle(round)];
  return round > 3 ? `${name} ${round - 2}` : name;
}

export type RoundState = {
  round: number;
  points: ValuePoints;
  /** Punkte nach Level 25; damit startet der nächste Durchlauf. */
  saved: ValuePoints;
};

/** Punkte gehen nie verloren: Nach Level 25 sammeln sie sich für danach an. */
export function gainPoints(
  state: RoundState,
  gain: Partial<ValuePoints>,
): RoundState {
  return levelFor(state.points) === MAX_ROUND_LEVEL
    ? { ...state, saved: addValues(state.saved, gain) }
    : { ...state, points: addValues(state.points, gain) };
}

export function canStartNextRound(state: RoundState): boolean {
  return levelFor(state.points) === MAX_ROUND_LEVEL;
}

/**
 * Angesammelte Punkte füllen höchstens den neuen Durchlauf. Was darüber
 * hinausgeht, bleibt für den übernächsten liegen.
 */
export function startNextRound(state: RoundState): RoundState {
  if (!canStartNextRound(state)) return state;
  const { saved } = state;
  const share = Math.min(1, ROUND_POINTS / Math.max(1, totalPoints(saved)));
  const points = { ...NO_POINTS };
  const rest = { ...NO_POINTS };
  for (const value of BASE_VALUE_IDS) {
    points[value] = Math.ceil(saved[value] * share);
    rest[value] = saved[value] - points[value];
  }
  return { ...state, round: state.round + 1, points, saved: rest };
}
