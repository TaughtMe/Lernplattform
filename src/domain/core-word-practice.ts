import type { ContentPackage, CoreWordsPackage } from "./content-package";
import type {
  CoreWordEntry,
  CoreWordSpot,
  SpellingPhenomenon,
} from "./core-word";
import { SPELLING_STRATEGY_LABELS } from "./core-word";
import { checkWord } from "./sentence-practice";

/**
 * Übungen mit Kernwörtern (R20-6, R20-7; Bericht 20, 4.3 Weg 1, Schritt 6).
 *
 * - Kontrastrunde (R20-6): Das Wort steht mit einer Lücke an der schwierigen
 *   Stelle, das Kind entscheidet zwischen der richtigen Schreibung und der
 *   erwarteten Verwechslung (Hun_: d oder t?). Etwa ein Drittel der Wörter
 *   sind Kontrastwörter (Bericht 20, 7.2), damit die Regel nicht kippt.
 * - Erst Beweiswort, dann Wort (R20-7, Red-Team-Kürzung): Das Kind hört und
 *   schreibt zuerst das Beweiswort (Hunde), dann das Wort (Hund).
 * - Hören und schreiben (Entscheidung 105): Das Kind hört das Wort,
 *   sieht nichts davon und schreibt es ganz.
 *
 * Freies Üben: Die Antworten zählen für den Lernstand der Wörter, heben die
 * Box aber nie (W-1 bis W-8, Entscheidung 102).
 */

/** Seite der Kernwortübungen (Freigabebereich `kernwoerter`). */
export const CORE_WORDS_PATH = "/frei/german/kernwoerter";

export type CoreWordFormat = "listen" | "contrast" | "proof";

export const CORE_WORD_FORMATS: readonly CoreWordFormat[] = [
  "listen",
  "contrast",
  "proof",
];

export const CORE_WORD_FORMAT_LABELS: Record<CoreWordFormat, string> = {
  listen: "Hören und schreiben",
  contrast: "Entscheide im Wort",
  proof: "Erst Beweiswort, dann Wort",
};

export const CORE_WORD_FORMAT_HINTS: Record<CoreWordFormat, string> = {
  listen: "Hör zu und schreib das ganze Wort.",
  contrast: "Welche Buchstaben gehören in die Lücke?",
  proof: "Hör zu und schreib zuerst das Beweiswort, dann das Wort.",
};

/** Wörter je Runde. */
export const CORE_WORD_ROUND_SIZE = 10;

/** Anteil der Kontrastwörter in einer Runde (Bericht 20, 7.2: etwa ein Drittel). */
export const CONTRAST_SHARE = 1 / 3;

export function isCoreWordsPackage(
  pkg: ContentPackage,
): pkg is CoreWordsPackage {
  return pkg.kind === "core-words";
}

/** Das Phänomen, das im Paket am häufigsten vorkommt (z. B. „auslaut“). */
export function mainPhenomenon(
  pkg: Pick<CoreWordsPackage, "entries">,
): SpellingPhenomenon | undefined {
  const counts = new Map<SpellingPhenomenon, number>();
  for (const entry of pkg.entries) {
    for (const spot of entry.spots) {
      counts.set(spot.phenomenon, (counts.get(spot.phenomenon) ?? 0) + 1);
    }
  }
  let best: SpellingPhenomenon | undefined;
  for (const [phenomenon, count] of counts) {
    if (best === undefined || count > counts.get(best)!) best = phenomenon;
  }
  return best;
}

/**
 * Phänomene, die ein Kontrastwort an der geübten Stelle tragen darf, wenn es
 * nicht das Hauptphänomen hat: Kino (i ohne e) steht neben Biene (ie).
 */
const CONTRAST_PHENOMENA: Partial<
  Record<SpellingPhenomenon, readonly SpellingPhenomenon[]>
> = {
  "langes-i": ["i-ohne-e"],
};

/**
 * Die geübte Stelle eines Wortes: die erste Stelle des Hauptphänomens, die
 * das Format braucht (Verwechslung für die Kontrastrunde, Beweiswort für den
 * Zweischritt; beim Hören genügt jede). Kontrastwörter dürfen stattdessen ein Gegenphänomen tragen
 * (`CONTRAST_PHENOMENA`). Ohne passende Stelle taugt das Wort nicht für das
 * Format.
 */
export function practiceSpot(
  entry: CoreWordEntry,
  phenomenon: SpellingPhenomenon,
  format: CoreWordFormat,
): CoreWordSpot | undefined {
  const suits = (spot: CoreWordSpot) => {
    if (format === "contrast") return spot.confusion.length > 0;
    return format === "listen" || Boolean(spot.proof);
  };
  const main = entry.spots.find(
    (spot) => spot.phenomenon === phenomenon && suits(spot),
  );
  if (main || entry.role !== "contrast") return main;
  const counter = CONTRAST_PHENOMENA[phenomenon] ?? [];
  return entry.spots.find(
    (spot) => counter.includes(spot.phenomenon) && suits(spot),
  );
}

export type CoreWordTask = {
  entry: CoreWordEntry;
  spot: CoreWordSpot;
};

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const pool = [...items];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [pool[index], pool[other]] = [pool[other]!, pool[index]!];
  }
  return pool;
}

/**
 * Bis zu zehn Aufgaben: zwei Drittel Zielwörter, ein Drittel Kontrastwörter,
 * gemischt. Reichen die Wörter einer Rolle nicht, füllt die andere auf.
 */
export function pickCoreWordRound(
  pkg: Pick<CoreWordsPackage, "entries">,
  format: CoreWordFormat,
  random: () => number = Math.random,
  size = CORE_WORD_ROUND_SIZE,
): CoreWordTask[] {
  const phenomenon = mainPhenomenon(pkg);
  if (!phenomenon) return [];
  const tasks = pkg.entries.flatMap((entry) => {
    const spot = practiceSpot(entry, phenomenon, format);
    return spot ? [{ entry, spot }] : [];
  });
  const targets = shuffle(
    tasks.filter((task) => task.entry.role === "target"),
    random,
  );
  const contrasts = shuffle(
    tasks.filter((task) => task.entry.role === "contrast"),
    random,
  );
  const wantContrasts = Math.min(
    contrasts.length,
    Math.max(size - targets.length, Math.round(size * CONTRAST_SHARE)),
  );
  const chosen = [
    ...contrasts.slice(0, wantContrasts),
    ...targets.slice(0, size - wantContrasts),
  ];
  return shuffle(chosen, random);
}

/** Formate, für die das Paket mindestens eine Aufgabe hat. */
export function availableCoreWordFormats(
  pkg: Pick<CoreWordsPackage, "entries">,
): CoreWordFormat[] {
  const phenomenon = mainPhenomenon(pkg);
  if (!phenomenon) return [];
  return CORE_WORD_FORMATS.filter((format) =>
    pkg.entries.some((entry) => practiceSpot(entry, phenomenon, format)),
  );
}

/** Wort mit Lücke an der Stelle, z. B. „Hun_“; die Lücke verrät die Länge nicht. */
export function wordWithGap(
  word: string,
  spot: Pick<CoreWordSpot, "index" | "letters">,
): { before: string; after: string } {
  return {
    before: word.slice(0, spot.index),
    after: word.slice(spot.index + spot.letters.length),
  };
}

/**
 * Die zwei Wahlmöglichkeiten der Kontrastrunde, alphabetisch sortiert, damit
 * die Reihenfolge nichts verrät. Eine leere Verwechslung (Buchstabe fehlt)
 * kommt nicht in die Kontrastrunde.
 */
export function contrastOptions(spot: CoreWordSpot): [string, string] {
  const options = [spot.letters, spot.confusion].sort((a, b) =>
    a.localeCompare(b, "de-DE"),
  );
  return [options[0]!, options[1]!];
}

/** Phänomene, bei denen der Vokal davor die Schreibung entscheidet. */
const VOWEL_LENGTH_PHENOMENA: ReadonlySet<SpellingPhenomenon> = new Set([
  "ck",
  "tz",
  "doppelkonsonant",
]);

const DIPHTHONGS = ["au", "äu", "eu", "ei", "ai"];

/**
 * Der Grund bei ck, tz und Doppelkonsonant (Entscheidung 100): kurzer Vokal
 * davor, dann ck, tz oder doppelt; langer Vokal, Zwielaut oder l, m, n, r
 * davor, dann k, z oder einfach. Ohne erkennbaren Vokal kein Grund.
 */
export function vowelLengthReason(
  word: string,
  spot: Pick<CoreWordSpot, "index" | "letters" | "phenomenon">,
): string | undefined {
  if (!VOWEL_LENGTH_PHENOMENA.has(spot.phenomenon) || spot.index < 1) {
    return undefined;
  }
  const before = word.slice(0, spot.index).toLocaleLowerCase("de-DE");
  const last = before.at(-1)!;
  const doubled = spot.letters.length > 1;
  if ("lmnr".includes(last)) {
    return `Nach ${last} steht nie ${
      spot.phenomenon === "doppelkonsonant"
        ? "ein doppelter Buchstabe"
        : spot.phenomenon
    }.`;
  }
  const diphthong = DIPHTHONGS.find((pair) => before.endsWith(pair));
  if (diphthong) return `Nach ${diphthong} schreibst du ${spot.letters}.`;
  if (!"aeiouäöü".includes(last)) return undefined;
  return doubled
    ? `Kurzes ${last}, darum ${spot.letters}.`
    : `Langes ${last}, darum ${spot.letters}.`;
}

/**
 * Ein Satz, der Strategie und Beweis nennt: „Verlängern: Hunde. Darum
 * schreibst du d.“ Beim Silbieren ohne Beweiswort zeigen die Silben den
 * Beweis („Silbieren: Bie-ne.“), wenn das Wort mehr als eine hat. Bei ck, tz
 * und Doppelkonsonant nennt er den Vokal davor („Ja-cke. Kurzes a, darum ck.“).
 */
export function strategyHint(
  spot: CoreWordSpot,
  entry?: Pick<CoreWordEntry, "syllables" | "word">,
): string {
  const label = SPELLING_STRATEGY_LABELS[spot.strategy];
  const reason = entry ? vowelLengthReason(entry.word, spot) : undefined;
  const evidence =
    spot.proof ??
    (spot.strategy === "silbieren" && entry?.syllables?.includes("-")
      ? entry.syllables
      : undefined);
  if (evidence) {
    return `${label}: ${evidence}. ${reason ?? `Darum schreibst du ${spot.letters}.`}`;
  }
  if (reason) return `${label}: ${reason}`;
  return `${label}: Hier schreibst du ${spot.letters}.`;
}

/** Das Wort mit Artikel für die Anzeige („der Hund“). */
export function wordWithArticle(entry: CoreWordEntry): string {
  return entry.article ? `${entry.article} ${entry.word}` : entry.word;
}

export type ProofStep = "proof" | "word";

/** Prüft einen Schritt des Zweischritts; Groß- und Kleinschreibung zählt. */
export function checkProofStep(
  task: CoreWordTask,
  step: ProofStep,
  answer: string,
): boolean {
  const expected = step === "proof" ? task.spot.proof! : task.entry.word;
  return checkWord(expected, answer) === "richtig";
}

/** Prüft das gehörte Wort; Groß- und Kleinschreibung zählt. */
export function checkHeardWord(task: CoreWordTask, answer: string): boolean {
  return checkWord(task.entry.word, answer) === "richtig";
}

/**
 * Steht die geübte Stelle in der Antwort richtig (Hut, aber nicht Hutt)? Ein
 * Fehler davor oder dahinter stört nicht: Es genügt, dass die Stelle mit dem
 * Wortanfang oder mit dem Wortende zusammenpasst (Hond: das d stimmt).
 */
function spotIsRight(task: CoreWordTask, answer: string): boolean {
  const { index, letters, confusion } = task.spot;
  const lower = (text: string) => text.toLocaleLowerCase("de-DE");
  const typed = lower(answer.trim());
  const before = lower(task.entry.word.slice(0, index));
  const after = lower(task.entry.word.slice(index + letters.length));
  const fits = (part: string) =>
    typed.startsWith(before + lower(part)) ||
    typed.endsWith(lower(part) + after);
  // „tt“ enthält „t“: Die längere Verwechslung zählt nicht als richtig.
  if (confusion.length > letters.length && fits(confusion)) return false;
  return fits(letters);
}

/**
 * Der Beispielsatz mit Lücke. Nur gehört sind bunt und Bund oder Mann und man
 * gleich, auch die Großschreibung ist nicht zu hören; der Satz klärt beides.
 */
export function sentenceWithGap(
  entry: Pick<CoreWordEntry, "sentence" | "word">,
): { before: string; after: string } {
  const at = entry.sentence.indexOf(entry.word);
  return {
    before: entry.sentence.slice(0, at),
    after: entry.sentence.slice(at + entry.word.length),
  };
}

/**
 * Hinweis nach dem Hören: Das Kind schreibt das ganze Wort, der Fehler kann
 * also auch neben der geübten Stelle liegen. Dann passt die Strategie nicht.
 */
export function heardWordHint(task: CoreWordTask, answer: string): string {
  const check = checkWord(task.entry.word, answer);
  if (check === "gross-klein") {
    return "Fast! Nur die Groß- und Kleinschreibung stimmt nicht.";
  }
  if (check === "falsch" && spotIsRight(task, answer)) {
    return `„${task.spot.letters}“ stimmt. Ein anderer Teil im Wort ist noch falsch.`;
  }
  return strategyHint(task.spot, task.entry);
}
