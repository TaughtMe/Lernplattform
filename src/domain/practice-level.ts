import * as z from "zod";
import { exerciseCardHref } from "./exercise-card";
import { getLearningWordCollection } from "./german-learning-content";
import { homophoneHint } from "./homophones";
import type { LearningEventV1 } from "./learning-bundle";
import { LEARNING_WORD_STAGES, type LearningWordStage } from "./learning-word";
import { learningWordId } from "./learning-word-progress";
import { mathFeatureOfTask } from "./math-practice";
import type { MentalMathTask } from "./mental-math";
import { generateMathTasks } from "./mental-math-kinds";
import {
  MATH_LEVELS,
  SPELLING_LEVELS,
  type MathLevel,
  type StartPointSubject,
} from "./start-point";

/**
 * Der Startpunkt steigt beim Üben mit (Entscheidung 106).
 *
 * Je Bereich (Rechtschreibung, Kopfrechnen) merkt sich das Gerät, bei welchem
 * Schritt der Stufenfolge des Startpunkts das Kind ist. Der Startpunkt legt nur
 * den Anfang fest:
 *
 * 1. Sind neun der letzten zehn Aufgaben dieses Schritts auf Anhieb richtig,
 *    bietet Lernraum zwei Probeaufgaben des nächsten Schritts an.
 * 2. Stimmen beide, rückt das Kind auf. Sonst bleibt es, und zehn neue
 *    Aufgaben zählen.
 * 3. Die App stuft nie zurück; ein neuer Startpunkt kann nur anheben.
 *
 * Gezählt wird aus den vorhandenen Lernereignissen; gespeichert wird nur der
 * Schritt selbst. Rein und ohne Speicherzugriff.
 */

/** So viele Aufgaben zählen: die letzten; bei Wörtern verschiedene. */
export const LEVEL_WINDOW = 10;
/** So viele davon müssen auf Anhieb richtig sein. */
export const LEVEL_CLEAN_NEEDED = 9;
/** Probeaufgaben des nächsten Schritts; alle müssen stimmen. */
export const PROBE_TASKS = 2;
/** Merkstufe nach einem Aufstieg: Das Kind schreibt die Wörter schon frei. */
export const STAGE_AFTER_PROBE: LearningWordStage = 4;
/** Kontrastwörter stehen in den Kernwortboxen am Ende (Entscheidung 102). */
const CONTRAST_WORDS_PER_BOX = 10;

/** Runden des Startpunkts und der Probe beginnen so; sie zählen nicht als Üben. */
export const START_POINT_ROUND_PREFIX = "startpunkt-";

export const practiceLevelSchema = z
  .object({
    id: z.enum(["spelling", "math"]),
    /** Kennung des Schritts: Wortbox bzw. `MathLevel.id`, nie die Position. */
    levelId: z.string().trim().min(1).max(100),
    /** Ab hier zählen Aufgaben für den nächsten Schritt. */
    since: z.iso.datetime({ offset: true }),
    /** Nur Rechtschreibung: Merkstufe, mit der das Kind hier begonnen hat. */
    stage: z
      .union(
        LEARNING_WORD_STAGES.map((stage) => z.literal(stage)) as [
          z.ZodLiteral<1>,
          z.ZodLiteral<2>,
          z.ZodLiteral<3>,
          z.ZodLiteral<4>,
          z.ZodLiteral<5>,
          z.ZodLiteral<6>,
        ],
      )
      .optional(),
  })
  .strict();
export type PracticeLevel = z.infer<typeof practiceLevelSchema>;

function levelIds(subject: StartPointSubject): string[] {
  return subject === "spelling"
    ? SPELLING_LEVELS.map((level) => level.collectionId)
    : MATH_LEVELS.map((level) => level.id);
}

/** Position in der Stufenfolge; -1, wenn es den Schritt nicht (mehr) gibt. */
export function levelPosition(level: Pick<PracticeLevel, "id" | "levelId">) {
  return levelIds(level.id).indexOf(level.levelId);
}

/** „Schritt 4 von 9“: Platz in der Stufenfolge; `undefined` bei unbekanntem Schritt. */
export function levelStep(level: Pick<PracticeLevel, "id" | "levelId">) {
  const position = levelPosition(level);
  return position < 0
    ? undefined
    : { step: position + 1, total: levelIds(level.id).length };
}

/** Der nächste Schritt; beim letzten `undefined`. */
export function nextLevelId(
  level: Pick<PracticeLevel, "id" | "levelId">,
): string | undefined {
  const position = levelPosition(level);
  return position < 0 ? undefined : levelIds(level.id)[position + 1];
}

/** Name des Schritts für das Kind, z. B. „ck oder k“. */
export function levelTitle(subject: StartPointSubject, levelId: string) {
  return subject === "spelling"
    ? (getLearningWordCollection(levelId)?.title ?? levelId)
    : (MATH_LEVELS.find((level) => level.id === levelId)?.label ?? levelId);
}

/** Übung des Schritts, fertig eingestellt wie vom Startpunkt (L25-2). */
export function levelPracticeHref(
  level: Pick<PracticeLevel, "id" | "levelId" | "stage">,
  /** Merkstufe, auf der die meisten Wörter der Wortbox inzwischen stehen. */
  reachedStage?: LearningWordStage,
): string {
  if (level.id === "spelling") {
    return exerciseCardHref(
      {
        kind: "wortbox",
        collectionId: level.levelId,
        stage: Math.max(
          level.stage ?? 1,
          reachedStage ?? 1,
        ) as LearningWordStage,
      },
      "startpunkt",
    );
  }
  const practice = MATH_LEVELS.find(({ id }) => id === level.levelId)?.practice;
  return practice
    ? exerciseCardHref({ kind: "kopfrechnen", ...practice }, "startpunkt")
    : "/frei/mathematics";
}

/**
 * Startpunkt gefunden: Ein neuer Startpunkt hebt nur an. Beim selben Schritt
 * bleibt das schon Geübte erhalten.
 */
export function levelAfterStartPoint(
  current: PracticeLevel | undefined,
  found: Pick<PracticeLevel, "id" | "levelId" | "stage">,
  now: string,
): PracticeLevel {
  if (current && levelPosition(current) >= levelPosition(found)) return current;
  return { ...found, since: now };
}

/** Nach den Probeaufgaben: aufrücken oder mit neuer Zählung bleiben. */
export function levelAfterProbe(
  current: PracticeLevel,
  passed: boolean,
  now: string,
): PracticeLevel {
  const next = passed ? nextLevelId(current) : undefined;
  if (!next) return { ...current, since: now };
  return {
    id: current.id,
    levelId: next,
    since: now,
    ...(current.id === "spelling" ? { stage: STAGE_AFTER_PROBE } : {}),
  };
}

/** Beim Einspielen einer Sicherung gilt der weitere Schritt, sonst der neuere. */
export function furtherLevel(a: PracticeLevel, b: PracticeLevel) {
  const difference = levelPosition(a) - levelPosition(b);
  if (difference !== 0) return difference > 0 ? a : b;
  return Date.parse(b.since) > Date.parse(a.since) ? b : a;
}

/** Gehört die Rechenaufgabe zum Schritt? Leichtere Einstellungen zählen nicht. */
function countsForMath(level: MathLevel, event: LearningEventV1): boolean {
  const { math } = event;
  if (!math || event.source !== "lesson") return false;
  const { options, task } = math;
  const { practice } = level;
  if ("mathKinds" in practice) {
    return (
      task.kind !== undefined &&
      practice.mathKinds.includes(task.kind) &&
      Boolean(options.kinds?.includes(task.kind))
    );
  }
  return (
    !options.kinds?.length &&
    // Nur einzelne Reihen oder nur eine von zwei Rechenarten ist leichter.
    !options.multiplicationTables?.length &&
    options.maxValue >= practice.max &&
    practice.operations.every((entry) => options.operations.includes(entry)) &&
    (practice.operations as readonly string[]).includes(task.operation)
  );
}

function countingRule(
  level: PracticeLevel,
): ((event: LearningEventV1) => boolean) | undefined {
  if (level.id === "math") {
    const math = MATH_LEVELS.find(({ id }) => id === level.levelId);
    return math && ((event) => countsForMath(math, event));
  }
  const words = getLearningWordCollection(level.levelId)?.words;
  if (!words) return undefined;
  const ids = new Set(words.map(learningWordId));
  return (event) =>
    event.source === "learning-word" &&
    ids.has(event.learningObjectId) &&
    // Abschreiben, Lücken und Auswahl zeigen das Wort noch (Merkstufe 1 bis 3).
    (event.evidence === "recall" ||
      event.evidence === "spaced-recall" ||
      event.evidence === "aided");
}

export type LevelProgress = {
  /** Gezählte Aufgaben seit `since`, höchstens zehn. */
  counted: number;
  /** Davon auf Anhieb und ohne Hilfe richtig. */
  clean: number;
  /** Bereit für die Probeaufgaben des nächsten Schritts. */
  ready: boolean;
};

/**
 * Stand für den nächsten Schritt aus den Lernereignissen. Es zählt immer der
 * erste Versuch. Je Wort zählt nur die letzte Runde: Dasselbe Wort zehnmal zu
 * schreiben, reicht nicht. Rechenaufgaben zieht der Zufall; im kleinen
 * Zahlenraum wiederholen sie sich in einer Runde und zählen einzeln.
 */
export function levelProgress(
  level: PracticeLevel,
  events: readonly LearningEventV1[],
): LevelProgress {
  const counts = countingRule(level);
  if (!counts) return { counted: 0, clean: 0, ready: false };
  const since = Date.parse(level.since);
  const relevant = events
    .filter(
      (event) =>
        Date.parse(event.occurredAt) > since &&
        !event.roundId.startsWith(START_POINT_ROUND_PREFIX) &&
        counts(event),
    )
    .sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));
  const seen = new Set<string>();
  const latest = new Map<string, boolean>();
  for (const event of relevant) {
    let task = event.learningObjectId;
    if (event.math) {
      // Weitere Versuche nach einem Fehler tragen `selfCorrected`.
      if (event.assessment.selfCorrected) continue;
      task = event.id;
    } else {
      const attempt = `${event.roundId}\u001f${task}`;
      if (seen.has(attempt)) continue;
      seen.add(attempt);
    }
    // Neu einreihen, damit die Reihenfolge der letzten Runde folgt.
    latest.delete(task);
    latest.set(
      task,
      event.assessment.knowledge === "correct" &&
        event.help === "none" &&
        !event.assessment.selfCorrected &&
        event.evidence !== "aided",
    );
  }
  const recent = [...latest.values()].slice(-LEVEL_WINDOW);
  const clean = recent.filter(Boolean).length;
  return {
    counted: recent.length,
    clean,
    ready:
      recent.length === LEVEL_WINDOW &&
      clean >= LEVEL_CLEAN_NEEDED &&
      nextLevelId(level) !== undefined,
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const pool = [...items];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [pool[index], pool[other]] = [pool[other]!, pool[index]!];
  }
  return pool;
}

/**
 * Zwei Zielwörter der Wortbox. Kontrastwörter prüfen die neue Regel nicht;
 * gleich klingende Wörter („Rad“ und „Rat“) sind nur gehört nicht eindeutig.
 */
export function spellingProbe(
  collectionId: string,
  random: () => number = Math.random,
): string[] {
  const words = getLearningWordCollection(collectionId)?.words ?? [];
  const targets = words
    .slice(0, -CONTRAST_WORDS_PER_BOX)
    .filter((word) => homophoneHint(word) === undefined);
  return shuffled(targets, random).slice(0, PROBE_TASKS);
}

/** Plus und Minus nur mit Übergang: 40 + 20 sagt wenig über „bis 100“. */
function isTellingTask(task: MentalMathTask) {
  return mathFeatureOfTask(task)?.bridge !== false;
}

/** Einmaleins ohne die leichten Reihen 1, 2, 5 und 10. */
const PROBE_TABLES = [3, 4, 6, 7, 8, 9];

/** Zwei Aufgaben des Schritts, bei zwei Rechenarten je eine. */
export function mathProbe(
  levelId: string,
  random: () => number = Math.random,
): MentalMathTask[] {
  const practice = MATH_LEVELS.find((level) => level.id === levelId)?.practice;
  if (!practice) return [];
  if ("mathKinds" in practice) {
    return generateMathTasks(
      {
        operations: ["add"],
        maxValue: 1000,
        count: PROBE_TASKS,
        kinds: [...practice.mathKinds],
      },
      random,
    );
  }
  const { operations, max } = practice;
  const tasks: MentalMathTask[] = [];
  for (let index = 0; index < PROBE_TASKS; index += 1) {
    const operation = operations[index % operations.length]!;
    const pool = generateMathTasks(
      {
        operations: [operation],
        minValue: 0,
        maxValue: max,
        count: 20,
        excludeZeroOperand: true,
        ...(operation === "multiply" || operation === "divide"
          ? { multiplicationTables: PROBE_TABLES }
          : {}),
      },
      random,
    ).filter((task) => tasks.every((other) => other.source !== task.source));
    const task = pool.find(isTellingTask) ?? pool[0];
    if (task) tasks.push(task);
  }
  return tasks;
}

/** Stand der Probe: Der erste Fehler beendet sie, alle richtig heißt aufrücken. */
export function probeResult(
  answers: readonly { correct: boolean }[],
  total: number,
): "running" | "passed" | "failed" {
  if (answers.some((answer) => !answer.correct)) return "failed";
  return answers.length >= total ? "passed" : "running";
}
