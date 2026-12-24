import { normalizeWordCharacters } from "./answer-normalization";
import { isWithinOneEdit } from "./spelling-tolerance";

/**
 * Ein Wort oder ein Satzzeichen. `index` zählt innerhalb der eigenen Art:
 * das n-te Wort bzw. das n-te Satzzeichen des Textes.
 */
export type TextToken = { kind: "word" | "punct"; text: string; index: number };

export type WordResultKind =
  "richtig" | "falsch" | "gross-klein" | "fehlt" | "zusaetzlich";

export type WordResult = {
  kind: WordResultKind;
  expected?: string | undefined;
  actual?: string | undefined;
  expectedIndex?: number | undefined;
  /** „fast richtig“: genau ein Buchstabe Abstand, zählt trotzdem als Fehler. */
  nearMiss: boolean;
};

export type RoundScore = {
  percent: number;
  correct: number;
  total: number;
  extra: number;
  byKind: Record<WordResultKind, number>;
  punctuationHints: number;
};

export const WORD_RESULT_KINDS: readonly WordResultKind[] = [
  "richtig",
  "falsch",
  "gross-klein",
  "fehlt",
  "zusaetzlich",
];

// Wort = Buchstaben/Ziffern; Bindestrich und Apostroph zählen nur zwischen
// zwei Wortzeichen dazu („E-Mail“, „geht’s“), auch in ihren typografischen
// Varianten (U+2010/2011, ‘ ʼ ´ ` ′; G-002).
const TOKEN_PATTERN =
  /[\p{L}\p{N}\p{M}]+(?:[-'’‘ʼ´`′\u2010\u2011][\p{L}\p{N}\p{M}]+)*|[^\s\p{L}\p{N}\p{M}]/gu;
const WORD_START = /^[\p{L}\p{N}\p{M}]/u;

/** Token mit der Angabe, ob im Original ein Leerraum davor stand (für die Anzeige). */
export type LayoutToken = TextToken & { spaceBefore: boolean };

export function layoutText(text: string): LayoutToken[] {
  const normalized = text.normalize("NFC");
  const tokens: LayoutToken[] = [];
  let words = 0;
  let punctuation = 0;
  for (const match of normalized.matchAll(TOKEN_PATTERN)) {
    const value = match[0];
    const start = match.index ?? 0;
    const spaceBefore = start > 0 && /\s/u.test(normalized[start - 1] ?? "");
    if (WORD_START.test(value)) {
      tokens.push({ kind: "word", text: value, index: words, spaceBefore });
      words += 1;
    } else {
      tokens.push({
        kind: "punct",
        text: value,
        index: punctuation,
        spaceBefore,
      });
      punctuation += 1;
    }
  }
  return tokens;
}

export function tokenizeText(text: string): TextToken[] {
  return layoutText(text).map(({ kind, text: value, index }) => ({
    kind,
    text: value,
    index,
  }));
}

export function wordsOf(tokens: readonly TextToken[]): string[] {
  return tokens.filter((t) => t.kind === "word").map((t) => t.text);
}

/** Wortnummern, vor denen unmittelbar ein Komma steht (ab 1). */
export function commaPositions(text: string): number[] {
  const tokens = layoutText(text);
  return tokens.flatMap((token, position) =>
    token.kind === "word" && tokens[position - 1]?.text === ","
      ? [token.index]
      : [],
  );
}

/** Höchstlänge einer gespeicherten Eingabe; verglichen wird das ganze Wort. */
export const MAX_STORED_INPUT_LENGTH = 100;

function clip(value: string) {
  const letters = Array.from(value);
  return letters.length > MAX_STORED_INPUT_LENGTH
    ? letters.slice(0, MAX_STORED_INPUT_LENGTH).join("")
    : value;
}

function lower(value: string) {
  return value.toLocaleLowerCase("de");
}

/** Gleiches Wort, auch wenn nur Apostroph oder Bindestrich anders getippt ist. */
function sameWord(actual: string, expected: string) {
  return normalizeWordCharacters(actual) === normalizeWordCharacters(expected);
}

function differentWord(
  actual: string,
  expected: string,
  expectedIndex: number,
): WordResult {
  if (
    lower(normalizeWordCharacters(actual)) ===
    lower(normalizeWordCharacters(expected))
  ) {
    return {
      kind: "gross-klein",
      expected,
      actual: clip(actual),
      expectedIndex,
      nearMiss: false,
    };
  }
  return {
    kind: "falsch",
    expected,
    actual: clip(actual),
    expectedIndex,
    nearMiss: isWithinOneEdit(actual, expected),
  };
}

/** Kosten einer Ersetzung: ähnliche Wörter werden bevorzugt zugeordnet. */
function substitutionCost(actual: string, expected: string) {
  if (sameWord(actual, expected)) return 0;
  if (
    lower(normalizeWordCharacters(actual)) ===
    lower(normalizeWordCharacters(expected))
  ) {
    return 0.5;
  }
  return isWithinOneEdit(actual, expected) ? 0.75 : 1;
}

/**
 * Levenshtein-Ausrichtung auf Wortebene. Bei gleichen Kosten gewinnt die
 * Ersetzung, damit ein falsch geschriebenes Wort nicht als „fehlt“ plus
 * „zusätzlich“ zählt.
 */
export function alignWords(expected: string[], actual: string[]): WordResult[] {
  const rows = expected.length;
  const cols = actual.length;
  const cost: number[][] = Array.from({ length: rows + 1 }, () =>
    new Array<number>(cols + 1).fill(0),
  );
  for (let i = 1; i <= rows; i += 1) cost[i]![0] = i;
  for (let j = 1; j <= cols; j += 1) cost[0]![j] = j;
  for (let i = 1; i <= rows; i += 1) {
    for (let j = 1; j <= cols; j += 1) {
      cost[i]![j] = Math.min(
        cost[i - 1]![j - 1]! +
          substitutionCost(actual[j - 1]!, expected[i - 1]!),
        cost[i - 1]![j]! + 1,
        cost[i]![j - 1]! + 1,
      );
    }
  }

  const results: WordResult[] = [];
  let i = rows;
  let j = cols;
  while (i > 0 || j > 0) {
    const here = cost[i]![j]!;
    if (
      i > 0 &&
      j > 0 &&
      here ===
        cost[i - 1]![j - 1]! +
          substitutionCost(actual[j - 1]!, expected[i - 1]!)
    ) {
      const want = expected[i - 1]!;
      const got = actual[j - 1]!;
      results.push(
        sameWord(got, want)
          ? {
              kind: "richtig",
              expected: want,
              actual: clip(got),
              expectedIndex: i - 1,
              nearMiss: false,
            }
          : differentWord(got, want, i - 1),
      );
      i -= 1;
      j -= 1;
    } else if (i > 0 && here === cost[i - 1]![j]! + 1) {
      results.push({
        kind: "fehlt",
        expected: expected[i - 1]!,
        expectedIndex: i - 1,
        nearMiss: false,
      });
      i -= 1;
    } else {
      results.push({
        kind: "zusaetzlich",
        actual: clip(actual[j - 1]!),
        nearMiss: false,
      });
      j -= 1;
    }
  }
  return results.reverse();
}

/** Lückentext: Eingabe `i` gehört zum erwarteten Wort `i`. Leer heißt „fehlt“. */
export function compareGaps(
  expected: string[],
  inputs: string[],
): WordResult[] {
  return expected.map((want, index) => {
    const got = (inputs[index] ?? "").normalize("NFC").trim();
    if (got === "") {
      return {
        kind: "fehlt",
        expected: want,
        expectedIndex: index,
        nearMiss: false,
      };
    }
    if (sameWord(got, want)) {
      return {
        kind: "richtig",
        expected: want,
        actual: clip(got),
        expectedIndex: index,
        nearMiss: false,
      };
    }
    return differentWord(got, want, index);
  });
}

/**
 * Anzahl der Satzzeichen-Hinweise (fehlt, falsch oder zusätzlich). Die
 * Satzzeichen werden als Folge verglichen; sie fließen nicht in die Wertung.
 */
export function comparePunctuation(
  expected: TextToken[],
  actual: TextToken[],
): number {
  const want = expected.filter((t) => t.kind === "punct").map((t) => t.text);
  const got = actual.filter((t) => t.kind === "punct").map((t) => t.text);
  let previous = Array.from({ length: got.length + 1 }, (_, j) => j);
  for (let i = 1; i <= want.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= got.length; j += 1) {
      row[j] = Math.min(
        previous[j - 1]! + (want[i - 1] === got[j - 1] ? 0 : 1),
        previous[j]! + 1,
        row[j - 1]! + 1,
      );
    }
    previous = row;
  }
  return previous[got.length]!;
}

/**
 * Prozentwert: (richtig − zusätzlich) ÷ Wörter im Original, auf ganze Prozent
 * gerundet und auf 0–100 begrenzt. Satzzeichen zählen nicht.
 */
export function scoreWords(
  results: WordResult[],
  total: number,
  punctuationHints = 0,
): RoundScore {
  const byKind: Record<WordResultKind, number> = {
    richtig: 0,
    falsch: 0,
    "gross-klein": 0,
    fehlt: 0,
    zusaetzlich: 0,
  };
  for (const result of results) byKind[result.kind] += 1;
  const correct = byKind.richtig;
  const extra = byKind.zusaetzlich;
  const raw = total > 0 ? ((correct - extra) / total) * 100 : 0;
  return {
    percent: Math.min(100, Math.max(0, Math.round(raw))),
    correct,
    total,
    extra,
    byKind,
    punctuationHints,
  };
}

/**
 * Ergebnisse von Durchgang 4 als Fließtext: jedes Wort mit den Satzzeichen, die
 * im Original direkt folgen. Die Satzzeichen hängen am Wort des Originals
 * (`expectedIndex`); zusätzlich geschriebene Wörter bekommen keine.
 */
export function reviewSequence(
  tokens: readonly LayoutToken[],
  words: readonly WordResult[],
): { result: WordResult; trailing: string }[] {
  const trailingByWord = new Map<number, string>();
  let lastWord: number | undefined;
  for (const token of tokens) {
    if (token.kind === "word") {
      lastWord = token.index;
    } else if (lastWord !== undefined && !token.spaceBefore) {
      trailingByWord.set(
        lastWord,
        (trailingByWord.get(lastWord) ?? "") + token.text,
      );
    } else {
      lastWord = undefined;
    }
  }
  return words.map((result) => ({
    result,
    trailing:
      result.expectedIndex === undefined
        ? ""
        : (trailingByWord.get(result.expectedIndex) ?? ""),
  }));
}
