import { z } from "zod";
import {
  buildMentalMathTask,
  generateMentalMathTasks,
  mathNumbersEqual,
  parseMathAnswer,
  parseMentalMathExpression,
  parseMentalMathTask,
  type MentalMathTask,
} from "./mental-math";
import { mathTaskFeature, type MathTaskFeature } from "./mental-math-features";
import { MATH_KINDS, generateMathKindTasks } from "./mental-math-kinds";
import type { LearningEventV1 } from "./learning-bundle";
import { REPETITION_RULES, reviewRepetition } from "./spaced-repetition";

export const mathOptionsSchema = z
  .object({
    operations: z
      .array(z.enum(["add", "subtract", "multiply", "divide"]))
      .min(1)
      .max(4),
    minValue: z.number().int().min(-1000000).max(1000000).optional(),
    maxValue: z.number().int().min(1).max(1000000),
    count: z.number().int().min(1).max(50),
    allowNegativeResults: z.boolean().optional(),
    excludeZeroOperand: z.boolean().optional(),
    excludeZeroResult: z.boolean().optional(),
    multiplicationTables: z
      .array(z.number().int().min(1).max(10))
      .max(10)
      .optional(),
    gapMode: z.boolean().optional(),
    gapSlots: z
      .array(z.enum(["left", "right", "result"]))
      .max(50)
      .optional(),
    /** Gewählte Aufgabenarten der Mittelschule (MA-11); fehlt bei älteren Daten. */
    kinds: z.array(z.enum(MATH_KINDS)).max(MATH_KINDS.length).optional(),
  })
  .strict()
  .refine(
    (value) => (value.minValue ?? 0) <= value.maxValue,
    "Der Zahlenraum ist ungültig.",
  );

export const mathTaskSchema = z
  .object({
    id: z.string().min(1).max(2200),
    prompt: z.string().min(1).max(2000),
    source: z.string().min(1).max(2000),
    answer: z.number().finite(),
    skillId: z.string().min(1).max(200),
    operation: z.enum([
      "add",
      "subtract",
      "multiply",
      "divide",
      "mixed-expression",
    ]),
    gap: z.enum(["left", "right", "result"]).optional(),
    /** Aufgabenart der Mittelschule (MA-11); fehlt bei älteren Daten. */
    kind: z.enum(MATH_KINDS).optional(),
  })
  .strict();

export const mathAttemptSchema = z
  .object({
    task: mathTaskSchema,
    options: mathOptionsSchema,
    answer: z.string().max(2000),
  })
  .strict();
export type MathOptions = z.infer<typeof mathOptionsSchema>;
export type MathPracticeTask = MentalMathTask & { practiceKey?: string };
export type MathReview = {
  id: string;
  task: MentalMathTask;
  options: MathOptions;
  dueAt: string;
  /** Wiederholungsstufe: 0 = fällig nach Fehler, 1–4 = Abstand `MATH_REVIEW_DAYS[step - 1]`. */
  step: number;
  /** Nach der sauberen Antwort auf Stufe 4 gefestigt; `mathReviews` liefert solche Posten nicht mehr. */
  mastered: boolean;
  errors: number;
  lastRound: string;
};

/** Abstände in Tagen für die Stufen 1 bis 4 nach einer sauberen Antwort. */
export const MATH_REVIEW_DAYS = [1, 3, 7, 14] as const;

/** Recover simple gaps; keep complex teacher expressions as exact retries. */
export function mathTaskFromPrompt(
  prompt: string,
  answer: string,
  index = 0,
): MentalMathTask | null {
  // Die Lösung der Lehrkraft wird wie eine Schülerantwort streng gelesen.
  const value = parseMathAnswer(answer);
  if (value === null) return null;
  const plain = prompt.replace(/\((-?\d+(?:[.,]\d+)?)\)/g, "$1");
  const gap = plain.includes("_")
    ? plain.split("=")[0]!.includes("_")
      ? plain.trim().startsWith("_")
        ? "left"
        : "right"
      : "result"
    : undefined;
  const restored = plain.replace("_", String(value));
  const expression = parseMentalMathExpression(restored.split("=")[0]!);
  if (expression) {
    const task = buildMentalMathTask(expression, index, gap);
    const equationResult = restored.includes("=")
      ? parseMathAnswer(restored.split("=")[1]!)
      : expression.result;
    if (
      equationResult !== null &&
      mathNumbersEqual(task.answer, value) &&
      mathNumbersEqual(equationResult, expression.result)
    )
      return task;
  }
  const parsed = parseMentalMathTask(plain, index);
  return parsed && mathNumbersEqual(parsed.answer, value)
    ? parsed
    : {
        id: `math-expression-${index}`,
        prompt,
        source: prompt,
        answer: value,
        skillId: "math:mixed-expression",
        operation: "mixed-expression",
      };
}

export function optionsForMathTask(task: MentalMathTask): MathOptions {
  if (task.kind) {
    return {
      operations: [
        task.operation === "mixed-expression" ? "add" : task.operation,
      ],
      minValue: 0,
      maxValue: Math.min(
        1000000,
        Math.max(1, Math.ceil(Math.abs(task.answer))),
      ),
      count: 5,
      kinds: [task.kind],
    };
  }
  const expression = parseMentalMathExpression(task.source);
  const numbers = expression
    ? [expression.left, expression.right, expression.result]
    : [task.answer];
  const max = Math.max(1, ...numbers.map(Math.abs));
  const table =
    expression &&
    (task.operation === "divide"
      ? expression.right
      : Math.min(expression.left, expression.right));
  return {
    operations: [
      task.operation === "mixed-expression" ? "add" : task.operation,
    ],
    minValue: Math.max(-1000000, Math.floor(Math.min(0, ...numbers))),
    maxValue: Math.min(
      1000000,
      Math.ceil(max <= 20 ? 20 : max <= 100 ? 100 : max),
    ),
    count: 5,
    allowNegativeResults: numbers.some((value) => value < 0),
    ...(table && Number.isInteger(table) && table >= 1 && table <= 10
      ? { multiplicationTables: [table] }
      : {}),
    gapMode: Boolean(task.gap),
    ...(task.gap ? { gapSlots: [task.gap] } : {}),
  };
}

/**
 * Wiederholungsposten aus den Matheereignissen (reine Projektion).
 *
 * - Ist die erste Antwort sauber (richtig, ohne Hilfe, nicht selbst korrigiert),
 *   entsteht kein Posten.
 * - Fehler, Hilfe oder Selbstkorrektur setzen `step = 0` und machen den Posten
 *   sofort fällig (`dueAt = occurredAt`); `errors` zählt mit.
 * - Eine saubere Antwort in einer neuen Runde ab `dueAt` hebt um eine Stufe
 *   (Abstände `MATH_REVIEW_DAYS`). Die saubere Antwort auf Stufe 4 festigt den
 *   Posten (`mastered`).
 * - Zu frühe saubere Antworten und weitere in derselben Runde sind Übung, aber
 *   kein Aufstieg.
 *
 * Box und Fälligkeit entscheidet der gemeinsame Kern (`REPETITION_RULES.mathe`):
 * Stufe 0 ist Box 1 mit offenem Fehler, Stufe k (1 bis 4) ist Box k.
 *
 * Gefestigte Posten filtert diese Funktion selbst heraus; Aufrufer sehen nur,
 * was noch gewiesen oder wiederholt werden muss. Ein neuer Fehler macht einen
 * gefestigten Posten wieder fällig. Die Rückgabe ist nach `dueAt` sortiert.
 */
export function mathReviews(events: readonly LearningEventV1[]): MathReview[] {
  const reviews = new Map<string, MathReview>();
  for (const event of [...events].sort(
    (a, b) =>
      a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id),
  )) {
    if (!event.math) continue;
    const previous = reviews.get(event.learningObjectId);
    const clean = isCleanMathAnswer(event);
    // Ein Posten entsteht erst durch einen Fehler.
    if (clean && !previous) continue;
    const base = {
      id: event.learningObjectId,
      task: previous?.task ?? event.math.task,
      options: previous?.options ?? event.math.options,
      lastRound: event.roundId,
    };
    // Ein gefestigter Posten bleibt es, bis ein neuer Fehler kommt.
    if (clean && previous?.mastered) {
      reviews.set(event.learningObjectId, { ...previous, ...base });
      continue;
    }
    // Box und Fälligkeit entscheidet der gemeinsame Kern
    // (`REPETITION_RULES.mathe`). Stufe 0 ist Box 1 mit offenem Fehler,
    // Stufe k (1 bis 4) ist Box k.
    const { state, decision } = reviewRepetition(
      previous && {
        box: Math.max(previous.step, 1),
        dueAt: Date.parse(previous.dueAt),
        introduced: true,
        awaitingRecovery: previous.step === 0,
        lastRoundId: previous.lastRound,
      },
      {
        now: Date.parse(event.occurredAt),
        correct: event.assessment.knowledge === "correct",
        usedHelp: event.help !== "none",
        selfCorrected: event.assessment.selfCorrected,
        firstAttempt: true,
        roundId: event.roundId,
        evidence: "written",
        scheduled: true,
      },
      REPETITION_RULES.mathe,
    );
    if (decision === "reset") {
      reviews.set(event.learningObjectId, {
        ...base,
        dueAt: event.occurredAt,
        step: 0,
        mastered: false,
        errors: (previous?.errors ?? 0) + 1,
      });
      continue;
    }
    const prior = previous!;
    // Saubere fällige Antwort an der höchsten Stufe: gefestigt, Termin bleibt.
    const mastered = decision === "repeated";
    reviews.set(event.learningObjectId, {
      ...base,
      dueAt:
        mastered || Object.is(state.dueAt, Date.parse(prior.dueAt))
          ? prior.dueAt
          : new Date(state.dueAt).toISOString(),
      step: mastered ? prior.step : state.awaitingRecovery ? 0 : state.box,
      mastered,
      errors: prior.errors,
    });
  }
  return [...reviews.values()]
    .filter((review) => !review.mastered)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

function isCleanMathAnswer(event: LearningEventV1) {
  return (
    event.assessment.knowledge === "correct" &&
    event.help === "none" &&
    !event.assessment.selfCorrected
  );
}

/**
 * Alle Aufgaben einer Runde als Übungsposten, auch saubere (für „Mehr üben“
 * nach einer Raumrunde). Keine Wiederholungsplanung: `step = 0`.
 */
export function mathRoundReviews(
  events: readonly LearningEventV1[],
): MathReview[] {
  const reviews = new Map<string, MathReview>();
  for (const event of [...events].sort(
    (a, b) =>
      a.occurredAt.localeCompare(b.occurredAt) || a.id.localeCompare(b.id),
  )) {
    if (!event.math) continue;
    const previous = reviews.get(event.learningObjectId);
    reviews.set(event.learningObjectId, {
      id: event.learningObjectId,
      task: previous?.task ?? event.math.task,
      options: previous?.options ?? event.math.options,
      dueAt: event.occurredAt,
      step: 0,
      mastered: false,
      errors: (previous?.errors ?? 0) + (isCleanMathAnswer(event) ? 0 : 1),
      lastRound: event.roundId,
    });
  }
  return [...reviews.values()].sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

/**
 * Merkmal einer Aufgabe: Übergang ja/nein und Stellenwertart (z. B. `ZE+E`).
 * Nur Plus und Minus mit ganzen Zahlen; sonst `null`. Wird aus dem Aufgabentext
 * berechnet, nicht gespeichert.
 */
export function mathFeatureOfTask(
  task: Pick<MentalMathTask, "source" | "operation" | "kind">,
): MathTaskFeature | null {
  // Aufgaben der Mittelschul-Arten (MA-11) haben ihre eigene Familie.
  if (task.kind) return null;
  if (task.operation !== "add" && task.operation !== "subtract") return null;
  const expression = parseMentalMathExpression(task.source);
  return expression
    ? mathTaskFeature(expression.left, expression.operator, expression.right)
    : null;
}

/**
 * Aufgabenfamilie eines Postens: Rechenart, Lückenposition und bei ×/÷ die
 * Einmaleinsreihe, sonst die Zahlenraum-Stufe (≤20, ≤100, ≤1000, größer).
 * Gemischte Ausdrücke bilden eine eigene Familie.
 *
 * Mit Merkmal siehe `mathFamilyKeyWithFeature`. Dieser Schlüssel bleibt wie
 * bisher, denn Tagesplan und Profil gruppieren danach.
 */
export function mathFamilyKey(
  review: Pick<MathReview, "task" | "options">,
): string {
  return baseMathFamilyKey(review);
}

/**
 * Familie mit Merkmal (MA-1): bei Plus und Minus kommt „mit Übergang“ oder
 * „ohne Übergang“ und die Stellenwertart dazu, z. B.
 * `add:normal:bis-100:uebergang:ZE+E`. Sonst derselbe Schlüssel wie
 * `mathFamilyKey`. Für die Regel „sicher“ je Merkmal (MA-5); Tagesplan und
 * Profil benutzen sie noch nicht.
 */
export function mathFamilyKeyWithFeature(
  review: Pick<MathReview, "task" | "options">,
): string {
  const key = baseMathFamilyKey(review);
  const feature = mathFeatureOfTask(review.task);
  return feature
    ? `${key}:${feature.bridge ? "uebergang" : "ohne-uebergang"}:${feature.placeValue}`
    : key;
}

/** Familien der Aufgabenarten; `mathFamilyLabel` übersetzt sie in Kinderworte. */
const MATH_KIND_FAMILY = {
  tens: "zehner",
  big: "gross",
  round: "runden",
  decimal: "komma",
  units: "groessen",
  order: "regeln",
  decimalTimes: "komma-mal",
  negative: "negativ",
  percent: "prozent",
} as const;

function baseMathFamilyKey(
  review: Pick<MathReview, "task" | "options">,
): string {
  const { task, options } = review;
  // Aufgabenarten der Mittelschule (MA-11): eine Familie je Art, ohne Zahlenraum.
  if (task.kind) return MATH_KIND_FAMILY[task.kind];
  if (task.operation === "mixed-expression") return "mixed-expression";
  const prefix = `${task.operation}:${task.gap ?? "normal"}`;
  if (task.operation === "multiply" || task.operation === "divide") {
    const expression = parseMentalMathExpression(task.source);
    const matching = expression
      ? options.multiplicationTables?.filter((table) =>
          task.operation === "divide"
            ? table === expression.right
            : table === expression.left || table === expression.right,
        )
      : undefined;
    const table = matching?.length
      ? Math.min(...matching)
      : optionsForMathTask(task).multiplicationTables?.[0];
    if (table !== undefined) return `${prefix}:reihe-${table}`;
  }
  const max = options.maxValue;
  const range =
    max <= 20
      ? "bis-20"
      : max <= 100
        ? "bis-100"
        : max <= 1000
          ? "bis-1000"
          : "darueber";
  return `${prefix}:${range}`;
}

export function buildMathReviewRound(
  reviews: readonly MathReview[],
  random: () => number = Math.random,
  includeOriginal = true,
): MathPracticeTask[] {
  if (!reviews.length) return [];
  const chosen = reviews.slice(0, 5);
  return chosen.flatMap((review, index) => {
    const original = {
      ...review.task,
      id: `review-${index}`,
      practiceKey: review.id,
    };
    // MA-11: Neue Aufgaben derselben Art; fehlt die Art an der Aufgabe (Zeilen
    // aus dem Live-Raum), gelten die gewählten Arten der Einstellung.
    const kinds = review.task.kind
      ? [review.task.kind]
      : review.task.operation === "mixed-expression"
        ? []
        : (review.options.kinds ?? []);
    if (kinds.length) {
      const variants = generateMathKindTasks(
        { kinds, count: Math.max(1, Math.floor(10 / chosen.length) - 1) },
        random,
      )
        .filter((task) => task.source !== review.task.source)
        .map((task, offset) => ({
          ...task,
          id: `variant-${index}-${offset}`,
          practiceKey: review.id,
        }));
      return includeOriginal ? [original, ...variants] : variants;
    }
    if (review.task.operation === "mixed-expression") return [original];
    const expression = parseMentalMathExpression(review.task.source);
    if (
      !expression ||
      ![expression.left, expression.right, expression.result].every(
        Number.isInteger,
      )
    )
      return [original];
    const inferred = optionsForMathTask(review.task);
    // MA-3: Ein Fehler mit Übergang bringt Aufgaben mit Übergang in derselben
    // Stellenwertart (und ohne Übergang entsprechend ohne).
    const focus = mathFeatureOfTask(review.task);
    const matchingTables = review.options.multiplicationTables?.filter(
      (table) =>
        review.task.operation === "divide"
          ? table === expression.right
          : table === expression.left || table === expression.right,
    );
    let generated: MentalMathTask[];
    try {
      generated = generateMentalMathTasks(
        {
          ...review.options,
          operations: [review.task.operation],
          count: Math.max(1, Math.floor(10 / chosen.length) - 1),
          maxValue: Math.max(
            review.options.maxValue,
            Math.abs(expression.left),
            Math.abs(expression.right),
            Math.abs(expression.result),
          ),
          ...(review.task.operation === "multiply" ||
          review.task.operation === "divide"
            ? {
                multiplicationTables: matchingTables?.length
                  ? matchingTables
                  : (inferred.multiplicationTables ??
                    review.options.multiplicationTables),
              }
            : {}),
          gapMode: Boolean(review.task.gap),
          ...(review.task.gap
            ? { gapSlots: Array(10).fill(review.task.gap) }
            : {}),
          ...(focus ? { focus } : {}),
        },
        random,
      );
    } catch {
      return [original];
    }
    const variants = generated.map((task, offset) => ({
      ...task,
      id: `variant-${index}-${offset}`,
      practiceKey: review.id,
    }));
    return includeOriginal ? [original, ...variants] : variants;
  });
}
