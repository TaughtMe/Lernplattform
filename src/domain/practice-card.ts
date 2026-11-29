/**
 * Übungskarten (L25-4, Entscheidung 63): Ein gedruckter QR-Code öffnet eine
 * mitgelieferte Übung eingestellt. Die Karte trägt nur Kennungen – Wortbox und
 * Stufe, eine Rechenvorgabe oder eine Text-ID –, nie eigene Wörter der
 * Lehrkraft (Entscheidung 60). Sie öffnet die Einstellung bzw. das Startblatt;
 * das Kind startet selbst (Entscheidung 86: kein Start ohne Einstellungsschritt).
 * Es gibt keine Jahrgangsvorauswahl.
 *
 * Reine Logik ohne Oberfläche und Speicher. Adressen werden beim Lesen geprüft:
 * Unbekannte Kennungen ergeben keine Vorbelegung.
 */
import * as z from "zod";
import {
  LEARNING_WORD_COLLECTIONS,
  getLearningWordCollection,
} from "./german-learning-content";
import { LEARNING_WORD_STAGES, type LearningWordStage } from "./learning-word";
import type { MathOptions } from "./math-practice";
import type { MathKindId } from "./mental-math-kinds";
import { getTextboxText } from "./textbox-library";

export const PRACTICE_CARD_PATHS = {
  wortbox: "/frei/german/lernwoerter",
  kopfrechnen: "/frei/mathematics",
  text: "/frei/german/textbox",
} as const;

/** Adressparameter, die eine Übungskarte setzt. */
export const PRACTICE_CARD_PARAMS = {
  collection: "sammlung",
  stage: "stufe",
  preset: "vorgabe",
  text: "text",
} as const;

/** Einstellung des Kopfrechnens, die eine Vorgabe festlegt (ohne Anzahl). */
export type MathCardSettings = Pick<
  MathOptions,
  "operations" | "minValue" | "maxValue" | "multiplicationTables"
> & { kinds?: readonly MathKindId[] };

export type MathCardPreset = {
  id: string;
  label: string;
  settings: MathCardSettings;
};

const plusMinus = ["add", "subtract"] as MathOptions["operations"];
const timesDivide = ["multiply", "divide"] as MathOptions["operations"];

/**
 * Rechenvorgaben für Übungskarten. Die Kennung steht im gedruckten QR-Code:
 * Eine Kennung darf deshalb nie umbenannt oder neu belegt werden; eine
 * entfernte Vorgabe öffnet nur noch die normale Einstellung.
 */
export const MATH_CARD_PRESETS: readonly MathCardPreset[] = [
  {
    id: "plus-minus-20",
    label: "Plus und Minus bis 20",
    settings: { operations: plusMinus, minValue: 0, maxValue: 20 },
  },
  {
    id: "plus-minus-100",
    label: "Plus und Minus bis 100",
    settings: { operations: plusMinus, minValue: 0, maxValue: 100 },
  },
  {
    id: "plus-minus-1000",
    label: "Plus und Minus bis 1000",
    settings: { operations: plusMinus, minValue: 0, maxValue: 1000 },
  },
  {
    id: "einmaleins",
    label: "Einmaleins (alle Reihen)",
    settings: { operations: timesDivide, minValue: 0, maxValue: 100 },
  },
  {
    id: "einmaleins-2-5-10",
    label: "Einmaleins: 2er, 5er, 10er",
    settings: {
      operations: timesDivide,
      minValue: 0,
      maxValue: 100,
      multiplicationTables: [2, 5, 10],
    },
  },
  {
    id: "einmaleins-3-4",
    label: "Einmaleins: 3er, 4er",
    settings: {
      operations: timesDivide,
      minValue: 0,
      maxValue: 100,
      multiplicationTables: [3, 4],
    },
  },
  {
    id: "einmaleins-6-9",
    label: "Einmaleins: 6er bis 9er",
    settings: {
      operations: timesDivide,
      minValue: 0,
      maxValue: 100,
      multiplicationTables: [6, 7, 8, 9],
    },
  },
  {
    id: "zehnereinmaleins",
    label: "Zehnereinmaleins",
    settings: {
      operations: timesDivide,
      minValue: 0,
      maxValue: 100,
      kinds: ["tens"],
    },
  },
  {
    id: "grosse-zahlen",
    label: "Große Zahlen",
    settings: {
      operations: plusMinus,
      minValue: 0,
      maxValue: 100,
      kinds: ["big"],
    },
  },
  {
    id: "runden",
    label: "Runden",
    settings: {
      operations: plusMinus,
      minValue: 0,
      maxValue: 100,
      kinds: ["round"],
    },
  },
  {
    id: "komma-geld",
    label: "Komma und Geld",
    settings: {
      operations: plusMinus,
      minValue: 0,
      maxValue: 100,
      kinds: ["decimal"],
    },
  },
  {
    id: "groessen",
    label: "Größen umrechnen",
    settings: {
      operations: plusMinus,
      minValue: 0,
      maxValue: 100,
      kinds: ["units"],
    },
  },
];

export type PracticeCard =
  | { kind: "wortbox"; collectionId: string; stage: LearningWordStage }
  | { kind: "kopfrechnen"; presetId: string }
  | { kind: "text"; textId: string };

const idSchema = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[A-Za-z0-9-]+$/);

export function getMathCardPreset(id: string): MathCardPreset | undefined {
  return MATH_CARD_PRESETS.find((preset) => preset.id === id);
}

/** `?vorgabe=` prüfen: nur bekannte Kennungen. */
export function parseMathPresetParam(
  raw: string | null | undefined,
): MathCardPreset | undefined {
  const parsed = idSchema.safeParse(raw);
  return parsed.success ? getMathCardPreset(parsed.data) : undefined;
}

/** `?stufe=` prüfen: nur 1 bis 6, als ganze Zahl ohne Zusatz. */
export function parseStageParam(
  raw: string | null | undefined,
): LearningWordStage | undefined {
  if (!raw || !/^[1-6]$/.test(raw)) return undefined;
  const stage = Number(raw);
  return (LEARNING_WORD_STAGES as readonly number[]).includes(stage)
    ? (stage as LearningWordStage)
    : undefined;
}

/** Stufe aus der Adresse einer Wortbox-Karte (`?stufe=`). */
export function parseCardStage(params: {
  get: (name: string) => string | null;
}): LearningWordStage | undefined {
  return parseStageParam(params.get(PRACTICE_CARD_PARAMS.stage));
}

/** `?text=` prüfen: nur Texte der mitgelieferten Textbox. */
export function parseTextParam(
  raw: string | null | undefined,
): string | undefined {
  const parsed = idSchema.safeParse(raw);
  return parsed.success && getTextboxText(parsed.data)
    ? parsed.data
    : undefined;
}

/** Ist die Karte noch gültig (Wortbox, Vorgabe oder Text vorhanden)? */
export function isPracticeCardValid(card: PracticeCard): boolean {
  switch (card.kind) {
    case "wortbox":
      return (
        Boolean(getLearningWordCollection(card.collectionId)) &&
        (LEARNING_WORD_STAGES as readonly number[]).includes(card.stage)
      );
    case "kopfrechnen":
      return Boolean(getMathCardPreset(card.presetId));
    case "text":
      return Boolean(getTextboxText(card.textId));
  }
}

/** Relative Adresse der Karte, z. B. `/frei/mathematics?vorgabe=einmaleins`. */
export function practiceCardPath(card: PracticeCard): string {
  const search = new URLSearchParams();
  switch (card.kind) {
    case "wortbox":
      search.set(PRACTICE_CARD_PARAMS.collection, card.collectionId);
      search.set(PRACTICE_CARD_PARAMS.stage, String(card.stage));
      return `${PRACTICE_CARD_PATHS.wortbox}?${search.toString()}`;
    case "kopfrechnen":
      search.set(PRACTICE_CARD_PARAMS.preset, card.presetId);
      return `${PRACTICE_CARD_PATHS.kopfrechnen}?${search.toString()}`;
    case "text":
      search.set(PRACTICE_CARD_PARAMS.text, card.textId);
      return `${PRACTICE_CARD_PATHS.text}?${search.toString()}`;
  }
}

/** Vollständige Adresse für den QR-Code. */
export function practiceCardUrl(card: PracticeCard, origin: string): string {
  return new URL(practiceCardPath(card), origin).toString();
}

export type PracticeCardText = {
  /** Fach in Kinderworten: „Rechtschreibung“, „Kopfrechnen“, „Lesen und Schreiben“. */
  subject: string;
  title: string;
  /** Zusatz wie „Stufe 3 · Viele Lücken“; fehlt bei Vorgaben ohne Stufe. */
  detail?: string;
};

/** Klartext der Karte, damit sie ohne Scannen lesbar ist. */
export function practiceCardText(
  card: PracticeCard,
  stageTitle: (stage: LearningWordStage) => string = () => "",
): PracticeCardText {
  switch (card.kind) {
    case "wortbox": {
      const collection = getLearningWordCollection(card.collectionId);
      const title = stageTitle(card.stage);
      return {
        subject: "Rechtschreibung",
        title: collection?.title ?? "Wortbox",
        detail: title
          ? `Stufe ${card.stage} · ${title}`
          : `Stufe ${card.stage}`,
      };
    }
    case "kopfrechnen":
      return {
        subject: "Kopfrechnen",
        title: getMathCardPreset(card.presetId)?.label ?? "Kopfrechnen",
      };
    case "text":
      return {
        subject: "Textbox",
        title: getTextboxText(card.textId)?.title ?? "Text",
      };
  }
}

/** Schlüssel für Listen und das Erkennen doppelter Karten. */
export function practiceCardKey(card: PracticeCard): string {
  return practiceCardPath(card);
}

/** Wortboxen, die auf einer Karte stehen können: alle mitgelieferten. */
export const PRACTICE_CARD_COLLECTIONS = LEARNING_WORD_COLLECTIONS;

/** Höchstzahl der Karten auf einem Bogen (zwei Seiten zu je acht). */
export const PRACTICE_CARD_SHEET_LIMIT = 16;
