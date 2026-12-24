/**
 * Schwierigkeit des Spiels. Sie ändert nur die Gegner, nie die Aufgaben: Die
 * kommen aus dem Lernstand.
 */
export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export const DIFFICULTIES: Readonly<
  Record<DifficultyLevel, { name: string; hp: number; attack: number }>
> = {
  1: { name: "Skizze", hp: 0.75, attack: 1.2 },
  2: { name: "Entwurf", hp: 0.8, attack: 1.4 },
  3: { name: "Reinschrift", hp: 0.85, attack: 1.55 },
  4: { name: "Meisterstück", hp: 0.95, attack: 1.65 },
  5: { name: "Albtraumheft", hp: 1.05, attack: 1.8 },
};

export type DifficultyState = {
  level: DifficultyLevel;
  /** Siege hintereinander. */
  wins: number;
  /** Niederlagen hintereinander. */
  losses: number;
};

export const START_DIFFICULTY: DifficultyState = {
  level: 1,
  wins: 0,
  losses: 0,
};
export const WINS_TO_RISE = 3;
export const LOSSES_TO_FALL = 2;

function clampLevel(level: number): DifficultyLevel {
  return Math.min(5, Math.max(1, level)) as DifficultyLevel;
}

/** Drei Siege hintereinander: stärkere Gegner. Zwei Niederlagen: schwächere. */
export function afterFight(
  state: DifficultyState,
  outcome: "won" | "lost",
): DifficultyState {
  if (outcome === "won") {
    const wins = state.wins + 1;
    return wins >= WINS_TO_RISE
      ? { level: clampLevel(state.level + 1), wins: 0, losses: 0 }
      : { ...state, wins, losses: 0 };
  }
  const losses = state.losses + 1;
  return losses >= LOSSES_TO_FALL
    ? { level: clampLevel(state.level - 1), wins: 0, losses: 0 }
    : { ...state, wins: 0, losses };
}

/**
 * So viel vom Leben der Gegner bleibt beim nächsten Versuch nach jeder
 * Niederlage: Niemand hängt an einem Kampf fest.
 */
export const RETRY_FACTOR = 0.8;

/** So viele geschriebene Aufgaben braucht ein verlässlicher Durchschnitt. */
export const PACE_SAMPLE = 10;
export const SLOW_SECONDS = 14;
export const SHORT_RUN_FACTOR = 0.75;

/**
 * Eingabetempo: Wer langsam tippt, bekommt Gegner mit weniger Leben, also
 * weniger Aufgaben, damit ein Lauf für alle etwa gleich lange dauert. Mehr
 * bewirkt das Tempo nicht; schnell sein bringt keinen Vorteil.
 */
export function paceFactor(secondsPerWrittenTask: readonly number[]): number {
  const recent = secondsPerWrittenTask.slice(-PACE_SAMPLE);
  if (recent.length < PACE_SAMPLE) return 1;
  const sorted = [...recent].sort((left, right) => left - right);
  const median = sorted[Math.floor(sorted.length / 2)]!;
  return median > SLOW_SECONDS ? SHORT_RUN_FACTOR : 1;
}
