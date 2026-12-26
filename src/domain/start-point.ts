import { getLearningWordCollection } from "./german-learning-content";
import type { LearningWordStage } from "./learning-word";
import { compareGaps } from "./text-compare";
import {
  checkMentalMathAnswer,
  parseMentalMathTask,
  type MentalMathOperation,
  type MentalMathTask,
} from "./mental-math";
import {
  MATH_KIND_LABELS,
  buildPercentTask,
  groupedNumber,
  minusSigns,
  parsePercentTask,
  withKind,
  type MathKindId,
} from "./mental-math-kinds";

/**
 * Startpunkt statt Test (Umsetzungsplan Welle 3, D2-1 und D2-2; Vision
 * Etappe 2: F30-6, I31-8, MA-4, L25-2; Entscheidung 90).
 *
 * Ein freiwilliger Einstieg je Kernbereich (Rechtschreibung, Kopfrechnen) mit
 * einer gemeinsamen Regel (F30-6):
 *
 * 1. Zuerst eine leichte Aufwärmaufgabe (I31-8). Sie zählt nicht für den
 *    Vorschlag.
 * 2. Dann beginnt der Einstieg in der Mitte der Stufen (Kopfrechnen: bei den
 *    Geteilt-Aufgaben, Entscheidung 110).
 * 3. Zwei richtige Aufgaben auf einer Stufe: eine Stufe höher. Ist es die
 *    oberste, endet der Einstieg dort.
 * 4. Die erste Aufgabe einer Stufe falsch: eine Stufe tiefer, bis eine Stufe
 *    ganz gelingt. Vorgeschlagen wird die Stufe darüber, an der es hakte.
 * 5. Erst die zweite Aufgabe einer Stufe falsch: Vorschlag ist diese Stufe.
 *
 * Das Ergebnis ist nur ein Startvorschlag (Wortbox und Merkstufe bzw.
 * Rechenart und Zahlenraum): keine Prozentzahl, kein Etikett, keine Note. Die
 * Startseite stellt die Übung damit ein (L25-2); das Kind startet selbst.
 *
 * Die Antworten laufen als gewöhnliche Lernereignisse durch den
 * Wiederholungskern (Fehler werden fällig); diese Datei kennt nur die Folge der
 * Aufgaben und die Regel, wann sie endet.
 */

/** Aufgaben je Stufe. */
export const START_POINT_TASKS_PER_LEVEL = 2;

export type StartPointSubject = "spelling" | "math";

export type StartPointTask<Payload> = {
  /** Eindeutig in der Folge, z. B. `spelling:2:1`. */
  id: string;
  /** Stufe, null-basiert, aufsteigend schwerer. Die Aufwärmaufgabe hat -1. */
  level: number;
  /** Hier beginnt der Einstieg; ohne Angabe in der Mitte der Stufen. */
  entry?: boolean | undefined;
  payload: Payload;
};

export type StartPointAnswer = {
  taskId: string;
  correct: boolean;
};

/**
 * Warum der Vorschlag auf diese Stufe fällt:
 * - `stopped`: die erste Aufgabe der Stufe ging schief (mit Hilfen anfangen),
 * - `single-error`: eine von zwei Aufgaben ging schief,
 * - `all-correct`: die oberste Stufe ging ganz.
 */
export type StartPointReason = "stopped" | "single-error" | "all-correct";

export type StartPointTarget = { level: number; reason: StartPointReason };

export type StartPointProgress<Payload> =
  | {
      status: "running";
      /** Beantwortete Aufgaben, die Aufwärmaufgabe mitgezählt. */
      answered: number;
      /** Davon richtig. */
      correct: number;
      /** Nächste Aufgabe. */
      next: StartPointTask<Payload>;
    }
  | {
      status: "finished";
      answered: number;
      correct: number;
      target: StartPointTarget;
    };

/** Stufe, bei der der Einstieg beginnt: die Mitte (bei gerader Zahl die untere). */
export function startPointStartLevel(levelCount: number) {
  return Math.max(0, Math.floor((levelCount - 1) / 2));
}

/**
 * Stand des Einstiegs nach der gemeinsamen Regel (siehe oben). Die Antworten
 * gehören der Reihe nach zu den gezeigten Aufgaben; nach dem Ende zählen
 * weitere Antworten nicht mehr.
 */
export function startPointProgress<Payload>(
  tasks: readonly StartPointTask<Payload>[],
  answers: readonly StartPointAnswer[],
): StartPointProgress<Payload> {
  const warmUp = tasks.find((task) => task.level < 0);
  const byLevel: StartPointTask<Payload>[][] = [];
  for (const task of tasks) {
    if (task.level < 0) continue;
    (byLevel[task.level] ??= []).push(task);
  }
  const levelCount = byLevel.length;
  let answered = 0;
  let correct = 0;
  const take = () => {
    const answer = answers[answered];
    if (answer) {
      answered += 1;
      if (answer.correct) correct += 1;
    }
    return answer;
  };
  const running = (next: StartPointTask<Payload>) =>
    ({ status: "running", answered, correct, next }) as const;
  const finished = (target: StartPointTarget) =>
    ({ status: "finished", answered, correct, target }) as const;

  if (warmUp && !take()) return running(warmUp);

  const startLevel =
    tasks.find((task) => task.entry)?.level ?? startPointStartLevel(levelCount);
  let level = startLevel;
  let descending = false;
  for (;;) {
    const [first, second] = byLevel[level] ?? [];
    if (!first || !second) return finished({ level, reason: "stopped" });
    const a = take();
    if (!a) return running(first);
    if (!a.correct) {
      // Abwärts, solange es tiefer geht; aufwärts endet der Einstieg hier.
      if (level === 0 || (level > startLevel && !descending)) {
        return finished({ level, reason: "stopped" });
      }
      descending = true;
      level -= 1;
      continue;
    }
    const b = take();
    if (!b) return running(second);
    if (!b.correct) return finished({ level, reason: "single-error" });
    if (descending) return finished({ level: level + 1, reason: "stopped" });
    if (level === levelCount - 1) {
      return finished({ level, reason: "all-correct" });
    }
    level += 1;
  }
}

/** Vorschlag-Stufe, sobald der Einstieg beendet ist; sonst null. */
export function startPointLevel(
  progress: StartPointProgress<unknown>,
): StartPointTarget | null {
  return progress.status === "finished" ? progress.target : null;
}

// ---------------------------------------------------------------------------
// Rechtschreibung

export type SpellingLevel = {
  /** Feste Wortbox des Wortspeichers (`LEARNING_WORD_COLLECTIONS`). */
  collectionId: string;
  /** Zwei Wörter aus dieser Wortbox, das leichtere zuerst. */
  words: readonly [string, string];
};

/**
 * Stufen der Rechtschreibung, aufsteigend, auf den Kernwörtern (Entscheidung
 * 102). „Dehnungs-h“, „aa, ee, oo“ und „Merkwörter“ fehlen bewusst: Für sie gibt es keine Regel, die man ableiten kann; ein
 * Fehler dort sagt nichts über die Startstufe.
 */
export const SPELLING_LEVELS: readonly SpellingLevel[] = [
  // I31-6 (Entscheidung 97): unterste Stufe „lautgetreu und Silbe“.
  { collectionId: "basics", words: ["Tomate", "Elefant"] },
  { collectionId: "kern-langes-i", words: ["Biene", "Spiegel"] },
  { collectionId: "kern-doppelkonsonant", words: ["Sonne", "Mutter"] },
  { collectionId: "kern-ck", words: ["Jacke", "Zucker"] },
  { collectionId: "kern-tz", words: ["Katze", "Mütze"] },
  { collectionId: "kern-auslaut", words: ["Hund", "Berg"] },
  { collectionId: "kern-umlaut", words: ["Bäume", "Hände"] },
  { collectionId: "kern-s-laut", words: ["Straße", "Fluss"] },
];

export type SpellingTask = { word: string; collectionId: string };

/** Aufwärmwort (I31-8): kurz, lautgetreu bis auf das lange i, aus Stufe 1. */
export const SPELLING_WARM_UP = {
  collectionId: "kern-langes-i",
  word: "Tier",
} as const;

/**
 * Die Aufgaben der Rechtschreibung (ohne Zufall): zuerst das Aufwärmwort,
 * dann zwei Wörter je Stufe. Welche davon gezeigt werden, regelt
 * `startPointProgress`.
 */
export function buildSpellingStartPoint(): StartPointTask<SpellingTask>[] {
  return [
    {
      id: "spelling:warm-up",
      level: -1,
      payload: { ...SPELLING_WARM_UP },
    },
    ...SPELLING_LEVELS.flatMap((level, levelIndex) =>
      level.words.map((word, index) => ({
        id: `spelling:${levelIndex}:${index}`,
        level: levelIndex,
        payload: { word, collectionId: level.collectionId },
      })),
    ),
  ];
}

/**
 * Zählt die Antwort für den Startvorschlag? Groß- und Kleinschreibung bleibt
 * außen vor: Wer „sonne“ schreibt, beherrscht den Doppelkonsonanten. Das
 * Ergebnis weist nur darauf hin.
 */
export function rateSpellingAnswer(word: string, input: string) {
  const kind = compareGaps([word], [input])[0]?.kind;
  return {
    correct: kind === "richtig" || kind === "gross-klein",
    caseSlip: kind === "gross-klein",
  };
}

/**
 * Richtig ist genau das Wort, mit Groß- und Kleinschreibung. So speichert der
 * Startpunkt das Lernereignis, wie im Wortspeicher.
 */
export function isSpellingAnswerCorrect(word: string, input: string) {
  return compareGaps([word], [input])[0]?.kind === "richtig";
}

export type SpellingSuggestion = {
  subject: "spelling";
  collectionId: string;
  collectionTitle: string;
  /** Merkstufe des Wortspeichers (1 Abschreiben bis 6 Hören und schreiben). */
  stage: LearningWordStage;
  reason: StartPointReason;
};

/** Merkstufe je Grund: mit Fehlern in der Wortbox mit Hilfen starten, ohne Fehler frei. */
const SPELLING_STAGE: Readonly<Record<StartPointReason, LearningWordStage>> = {
  stopped: 2,
  "single-error": 4,
  "all-correct": 6,
};

export function spellingSuggestion(
  tasks: readonly StartPointTask<SpellingTask>[],
  answers: readonly StartPointAnswer[],
): SpellingSuggestion | null {
  const target = startPointLevel(startPointProgress(tasks, answers));
  const level = target && SPELLING_LEVELS[target.level];
  if (!target || !level) return null;
  return {
    subject: "spelling",
    collectionId: level.collectionId,
    collectionTitle:
      getLearningWordCollection(level.collectionId)?.title ??
      level.collectionId,
    stage: SPELLING_STAGE[target.reason],
    reason: target.reason,
  };
}

// ---------------------------------------------------------------------------
// Kopfrechnen

export type MathLevel = {
  id: string;
  /** Kurzer Name für das Kind, z. B. „Plus und Minus bis 100“. */
  label: string;
  /**
   * Zwei feste, fachlich gewählte Aufgaben (MA-4), die leichtere zuerst.
   * Große Zahlen ohne Tausenderleerzeichen; die Anzeige ergänzt es.
   */
  tasks: readonly [string, string];
  /** Was die Startseite einstellt (L25-2). */
  practice:
    | {
        operations: readonly MentalMathOperation[];
        max: 10 | 20 | 100 | 1000;
      }
    | { mathKinds: readonly MathKindId[] };
};

/** Aufwärmaufgabe (I31-8): für alle sicher lösbar. */
export const MATH_WARM_UP = "5 + 4";

/**
 * Stufen des Kopfrechnens, aufsteigend: Zahlenräume und Einmaleins der
 * Grundschule, dann Arten der Mittelschule (MA-11). Die Aufgaben sind ein
 * Entwurf zur fachlichen Prüfung.
 */
export const MATH_LEVELS: readonly MathLevel[] = [
  {
    id: "bis-10",
    label: "Plus und Minus bis 10",
    tasks: ["6 + 3", "9 − 4"],
    practice: { operations: ["add", "subtract"], max: 10 },
  },
  {
    id: "bis-20",
    label: "Plus und Minus bis 20",
    tasks: ["8 + 7", "13 − 6"],
    practice: { operations: ["add", "subtract"], max: 20 },
  },
  {
    id: "bis-100",
    label: "Plus und Minus bis 100",
    tasks: ["47 + 8", "63 − 27"],
    practice: { operations: ["add", "subtract"], max: 100 },
  },
  {
    id: "mal",
    label: "Mal-Aufgaben (Einmaleins)",
    tasks: ["6 · 7", "8 · 9"],
    practice: { operations: ["multiply"], max: 100 },
  },
  {
    id: "geteilt",
    label: "Geteilt-Aufgaben (Einmaleins)",
    tasks: ["42 : 6", "56 : 8"],
    practice: { operations: ["divide"], max: 100 },
  },
  {
    id: "bis-1000",
    label: "Plus und Minus bis 1000",
    tasks: ["450 + 380", "702 − 98"],
    practice: { operations: ["add", "subtract"], max: 1000 },
  },
  {
    id: "zehnereinmaleins",
    label: MATH_KIND_LABELS.tens,
    tasks: ["30 · 4", "560 : 8"],
    practice: { mathKinds: ["tens"] },
  },
  {
    id: "grosse-zahlen",
    label: MATH_KIND_LABELS.big,
    tasks: ["3700 + 2500", "12000 − 4500"],
    practice: { mathKinds: ["big"] },
  },
  {
    id: "komma",
    label: MATH_KIND_LABELS.decimal,
    tasks: ["2,25 + 1,35", "7,5 − 2,8"],
    practice: { mathKinds: ["decimal"] },
  },
  {
    id: "rechenregeln",
    label: MATH_KIND_LABELS.order,
    tasks: ["4 + 3 · 6", "7 · (12 − 4)"],
    practice: { mathKinds: ["order"] },
  },
  {
    id: "komma-mal",
    label: MATH_KIND_LABELS.decimalTimes,
    tasks: ["0,6 · 7", "4,8 : 6"],
    practice: { mathKinds: ["decimalTimes"] },
  },
  {
    id: "negativ",
    label: MATH_KIND_LABELS.negative,
    tasks: ["-8 + 15", "6 − 14"],
    practice: { mathKinds: ["negative"] },
  },
  {
    id: "prozent",
    label: MATH_KIND_LABELS.percent,
    tasks: ["10 % von 70", "25 % von 80"],
    practice: { mathKinds: ["percent"] },
  },
];

/**
 * Der Einstieg bleibt bei den Geteilt-Aufgaben, auch wenn oben Stufen
 * dazukommen (Rechenregeln bis Prozent). Sonst begännen schwache
 * Kinder mit schwereren Aufgaben und machten mehr Fehler, bis es passt.
 */
const MATH_ENTRY_LEVEL_ID = "geteilt";

export type MathStartTask = { task: MentalMathTask; levelId: string };

/** Feste Aufgabe als Rechenaufgabe; Mittelschul-Arten tragen ihre Art. */
function fixedMathTask(source: string, index: number, level?: MathLevel) {
  const task = parseMentalMathTask(source, index);
  const kind =
    level && "mathKinds" in level.practice
      ? level.practice.mathKinds[0]
      : undefined;
  const percent = kind === "percent" && parsePercentTask({ source });
  if (percent) return buildPercentTask(percent.rate, percent.base, index);
  if (!task || (task.operation === "mixed-expression" && kind !== "order")) {
    throw new Error(`Startpunkt: Aufgabe „${source}“ ist ungültig.`);
  }
  if (!kind) return task;
  const prompt = minusSigns(task.prompt).replace(/\d{4,}/g, (digits) =>
    groupedNumber(Number(digits)),
  );
  return withKind(
    task,
    kind,
    kind === "decimal" ? "plain" : task.operation,
    prompt,
  );
}

/**
 * Die Aufgaben des Kopfrechnens (ohne Zufall): zuerst die Aufwärmaufgabe,
 * dann zwei feste Aufgaben je Stufe. Welche gezeigt werden, regelt
 * `startPointProgress`.
 */
export function buildMathStartPoint(): StartPointTask<MathStartTask>[] {
  return [
    {
      id: "math:warm-up",
      level: -1,
      payload: { task: fixedMathTask(MATH_WARM_UP, 0), levelId: "warm-up" },
    },
    ...MATH_LEVELS.flatMap((level, levelIndex) =>
      level.tasks.map((source, index) => ({
        id: `math:${levelIndex}:${index}`,
        level: levelIndex,
        ...(level.id === MATH_ENTRY_LEVEL_ID ? { entry: true } : {}),
        payload: {
          task: fixedMathTask(source, levelIndex * 2 + index + 1, level),
          levelId: level.id,
        },
      })),
    ),
  ];
}

export function isMathAnswerCorrect(task: MentalMathTask, input: string) {
  return checkMentalMathAnswer(task, input);
}

export type MathSuggestion = {
  subject: "math";
  levelId: string;
  label: string;
  practice: MathLevel["practice"];
  reason: StartPointReason;
};

export function mathSuggestion(
  tasks: readonly StartPointTask<MathStartTask>[],
  answers: readonly StartPointAnswer[],
): MathSuggestion | null {
  const target = startPointLevel(startPointProgress(tasks, answers));
  const level = target && MATH_LEVELS[target.level];
  if (!target || !level) return null;
  return {
    subject: "math",
    levelId: level.id,
    label: level.label,
    practice: level.practice,
    reason: target.reason,
  };
}
