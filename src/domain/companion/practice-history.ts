import type { LearningEventV1 } from "../learning-bundle";
import { localDayKey } from "../local-day";
import {
  canStartNextRound,
  gainPoints,
  startNextRound,
  type RoundState,
} from "./rounds";
import {
  ENDURANCE_TASKS,
  NO_POINTS,
  valueGain,
  type ValuePoints,
  type ValuePractice,
} from "./values";

/**
 * Wie weit ein Wesen ist, folgt allein aus dem persönlichen Lernverlauf. Es
 * gibt keinen zweiten Punktestand: Wer schon geübt hat, bringt alles mit, und
 * eine wiederhergestellte Sicherung stellt auch das Wesen wieder her.
 */
export type PracticeHistory = {
  /** Punkte in zeitlicher Reihenfolge. */
  steps: ReadonlyArray<{ at: string; gain: Partial<ValuePoints> }>;
  /** Lokale Tage mit mindestens zehn geschafften Aufgaben, aufsteigend. */
  days: readonly string[];
};

export const EMPTY_HISTORY: PracticeHistory = { steps: [], days: [] };

/**
 * Tage bis eine geschaffte Aufgabe wieder zählt, nach jedem Zählen länger.
 * Dieselbe Aufgabe zehnmal am Tag bringt also einmal Punkte.
 */
export const WAIT_DAYS = [1, 3, 7, 14, 30] as const;

/** Ein Text oder eine Lektion ist so viel Arbeit wie mehrere Wörter. */
const LONG_EXERCISE_TASKS = 5;

const DAY_MS = 86_400_000;
const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

function isDone({ assessment, help }: LearningEventV1): boolean {
  if (help === "solution") return false;
  return assessment.knowledge === "not-assessed"
    ? assessment.writing === "correct"
    : assessment.knowledge === "correct";
}

const isLong = (event: LearningEventV1) =>
  event.source === "typing" || event.source === "textbox";

/** Welcher Wert wächst; `count` zählt, wie oft die Aufgabe schon Punkte gab. */
function practiceOf(
  event: LearningEventV1,
  count: number,
): ValuePractice | null {
  if (event.source === "textbox") {
    return { type: "text", pass: Math.min(4, count + 1) as 1 | 2 | 3 | 4 };
  }
  switch (event.learningArea) {
    case "typing":
      // Eine Lektion zählt einmal; Wiederholen bringt weiter Übungstage.
      return count === 0 ? { type: "typing-lesson" } : null;
    case "mathematics":
      return { type: "math-review" };
    case "german":
      return { type: "word", status: count === 0 ? "new" : "due" };
    default:
      // Ältere Ereignisse ohne Bereich stammen aus der LernBox.
      return { type: "vocabulary" };
  }
}

/** Geschaffte Aufgaben in zeitlicher Reihenfolge. */
export function doneEvents(events: readonly LearningEventV1[]) {
  return events
    .filter(isDone)
    .map((event) => ({ event, time: Date.parse(event.occurredAt) }))
    .sort((left, right) => left.time - right.time);
}

/**
 * Merkt sich, wann eine Aufgabe zuletzt gezählt hat. Der Aufruf liefert, wie
 * oft sie davor schon zählte, oder `null` vor Ablauf der Wartezeit.
 */
export function createWaitlist() {
  const paid = new Map<string, { count: number; day: number }>();
  return (id: string, day: string): number | null => {
    const last = paid.get(id);
    const count = last?.count ?? 0;
    const wait = WAIT_DAYS[Math.min(count, WAIT_DAYS.length) - 1] ?? 0;
    if (last && dayNumber(day) - last.day < wait) return null;
    paid.set(id, { count: count + 1, day: dayNumber(day) });
    return count;
  };
}

export function practiceHistory(
  events: readonly LearningEventV1[],
): PracticeHistory {
  const countedBefore = createWaitlist();
  const tasks = new Map<string, number>();
  const days: string[] = [];
  const steps: Array<{ at: string; gain: Partial<ValuePoints> }> = [];

  for (const { event, time } of doneEvents(events)) {
    const at = new Date(time).toISOString();
    const day = localDayKey(time);
    const count = countedBefore(event.learningObjectId, day);
    const practice = count === null ? null : practiceOf(event, count);
    if (practice) steps.push({ at, gain: valueGain(practice) });
    const before = tasks.get(day) ?? 0;
    const after = before + (isLong(event) ? LONG_EXERCISE_TASKS : 1);
    tasks.set(day, after);
    if (before < ENDURANCE_TASKS && after >= ENDURANCE_TASKS) {
      days.push(day);
      steps.push({ at, gain: valueGain({ type: "practice-day" }) });
    }
  }
  return { steps, days };
}

/**
 * Spielt den Verlauf nach. `restarts` sind die Zeitpunkte, zu denen das Kind
 * den nächsten Durchlauf begonnen hat.
 */
export function replayRounds(
  { steps }: PracticeHistory,
  restarts: readonly string[],
): RoundState {
  let state: RoundState = {
    round: 1,
    points: { ...NO_POINTS },
    saved: { ...NO_POINTS },
  };
  const open = [...restarts].sort();
  const restartUntil = (at: string | null) => {
    while (open[0] !== undefined && (at === null || open[0] <= at)) {
      open.shift();
      if (canStartNextRound(state)) state = startNextRound(state);
    }
  };
  for (const step of steps) {
    restartUntil(step.at);
    state = gainPoints(state, step.gain);
  }
  restartUntil(null);
  return state;
}
