/**
 * Strategie am Fehlerort (R20-5; Bericht 20, 4.3 und 4.4).
 *
 * Nach einem Fehler sagt die Rückmeldung, was das Kind an der Stelle tun kann,
 * statt nur „ein Buchstabe ist anders“. Die Regel braucht keinen Lernstand und
 * keine Auszeichnung des Wortes; sie wirkt deshalb auf jedem Gerät.
 *
 * Bewusst schmal: Ein Hinweis erscheint nur, wenn sich Eingabe und Wort an
 * **genau einer** Stelle durch eine typische Verwechslung unterscheiden (d
 * statt t am Ende, e statt ä, i statt ie, ein fehlender Doppelkonsonant …).
 * Alles andere bekommt keinen Hinweis; eine falsche Strategie wäre schlimmer
 * als keine. Die genaue Fehlerdeutung über ausgezeichnete Kernwörter (R20-2,
 * R20-4) folgt später und ersetzt diese Vermutung.
 *
 * Die Sätze stehen gesammelt in `SPELLING_STRATEGY_TEXTS`; die Lehrkraft prüft
 * sie fachlich (Inhaltsprüfung „S“, etwa 15 Sätze).
 */

export type SpellingStrategyKind =
  | "verlaengern"
  | "ableiten"
  | "silbieren"
  | "merken"
  | "gross-klein"
  | "mitsprechen";

export type SpellingStrategyHint = {
  kind: SpellingStrategyKind;
  /** Kurzer Name der Strategie für die Überschrift („Verlängern“). */
  title: string;
  /** Ein bis zwei Sätze in Kinderworten. */
  text: string;
};

type Rule =
  | "auslaut"
  | "ae-statt-e"
  | "ae-merkwort"
  | "e-statt-ae"
  | "ie-fehlt"
  | "ie-zuviel"
  | "doppel-fehlt"
  | "ck"
  | "tz"
  | "ss-statt-s"
  | "sz-statt-ss"
  | "dehnungs-h-fehlt"
  | "dehnungs-h-zuviel"
  | "gross"
  | "klein"
  | "vertauscht";

/** Alle Sätze an einer Stelle, zur fachlichen Prüfung. `{a}`/`{b}`: Buchstaben. */
export const SPELLING_STRATEGY_TEXTS: Readonly<
  Record<Rule, { kind: SpellingStrategyKind; title: string; text: string }>
> = {
  auslaut: {
    kind: "verlaengern",
    title: "Verlängern",
    text: "Am Wortende hörst du {a} und {b} gleich. Verlängere das Wort, zum Beispiel Hund – Hun-de. Dann hörst du, was am Ende steht.",
  },
  "ae-statt-e": {
    kind: "ableiten",
    title: "Ableiten",
    text: "Suche ein verwandtes Wort mit {b}, zum Beispiel Hände – Hand oder Bäume – Baum. Gibt es eins, schreibst du {a}.",
  },
  "ae-merkwort": {
    kind: "merken",
    title: "Merken",
    text: "Zu diesem Wort findest du kein verwandtes Wort mit {b}, das dir hilft. Merke dir das Wortbild mit {a}.",
  },
  "e-statt-ae": {
    kind: "ableiten",
    title: "Ableiten",
    text: "Findest du kein verwandtes Wort mit a oder au, schreibst du meistens {a}.",
  },
  "ie-fehlt": {
    kind: "silbieren",
    title: "Silbieren",
    text: "Sprich das Wort in Silben, zum Beispiel Bie-ne. Klingt das i lang, schreibst du meistens ie. Kurze Wörter verlängerst du zuerst: Tier – Tie-re.",
  },
  "ie-zuviel": {
    kind: "merken",
    title: "Merken",
    text: "Hier steht nur i. Ist das i kurz, kommt kein e dazu. Klingt es lang, ist es ein Merkwort wie Kino oder Tiger.",
  },
  "doppel-fehlt": {
    kind: "silbieren",
    title: "Silbieren",
    text: "Sprich das Wort in Silben, zum Beispiel Son-ne. Nach einem kurzen Vokal hörst du {a} an beiden Silben. Kurze Wörter verlängerst du zuerst: Fluss – Flüs-se.",
  },
  ck: {
    kind: "silbieren",
    title: "Silbieren",
    text: "Nach einem kurzen Vokal schreibst du ck statt kk, zum Beispiel Ja-cke oder Zu-cker.",
  },
  tz: {
    kind: "silbieren",
    title: "Silbieren",
    text: "Nach einem kurzen Vokal schreibst du tz statt zz, zum Beispiel Kat-ze oder Müt-ze.",
  },
  "ss-statt-s": {
    kind: "silbieren",
    title: "Silbieren",
    text: "Ist der Vokal vor dem s-Laut kurz, schreibst du meistens ss, zum Beispiel Was-ser oder Nuss – Nüs-se.",
  },
  "sz-statt-ss": {
    kind: "merken",
    title: "Merken",
    text: "Ist der Vokal vor dem s-Laut lang oder steht ein Zwielaut davor, kommt ß oder s, zum Beispiel Fuß oder heiß. Die Wortfamilie hilft: Fuß – Fü-ße.",
  },
  "dehnungs-h-fehlt": {
    kind: "merken",
    title: "Merken",
    text: "Das h hörst du nicht. Merke dir das Wort. Oft hilft die Wortfamilie: fahren – Fahrrad.",
  },
  "dehnungs-h-zuviel": {
    kind: "merken",
    title: "Merken",
    text: "Hier steht kein h. Die meisten Wörter mit langem Vokal haben kein h. Merke dir das Wortbild.",
  },
  gross: {
    kind: "gross-klein",
    title: "Großschreibung",
    text: "Passt der, die oder das davor? Dann ist es ein Nomen und du schreibst es groß.",
  },
  klein: {
    kind: "gross-klein",
    title: "Kleinschreibung",
    text: "Passt kein der, die oder das davor, ist es kein Nomen. Dann schreibst du es klein.",
  },
  vertauscht: {
    kind: "mitsprechen",
    title: "Mitsprechen",
    text: "Zwei Buchstaben sind vertauscht. Sprich das Wort langsam und schreib Laut für Laut mit.",
  },
};

const VOWELS = new Set(["a", "e", "i", "o", "u", "ä", "ö", "ü"]);
const DOUBLE_LETTERS = new Set([
  "b",
  "d",
  "f",
  "g",
  "l",
  "m",
  "n",
  "p",
  "r",
  "s",
  "t",
]);
/** Vorsilben, an deren Ende ein Doppelkonsonant als Fuge entsteht. */
const PREFIXES = [
  "ab",
  "an",
  "auf",
  "aus",
  "um",
  "ver",
  "zer",
  "er",
  "her",
  "hin",
  "mit",
  "un",
  "dis",
];
const AUSLAUT_PAIRS: Readonly<Record<string, string>> = {
  d: "t",
  t: "d",
  g: "k",
  k: "g",
  b: "p",
  p: "b",
};
/** Wörter, die sich nicht verlängern lassen; dort hilft „Verlängern“ nicht. */
const NO_EXTENSION = new Set([
  "und",
  "ob",
  "ab",
  "sind",
  "seid",
  "wird",
  "jemand",
  "niemand",
  "irgend",
  "weg",
]);

/**
 * Wörter mit ä oder äu ohne hilfreiches verwandtes Wort mit a oder au. Dort
 * führte „Ableiten“ zum falschen e („Kefer“). Gilt auch in Zusammensetzungen
 * („Marienkäfer“, „Verspätung“).
 */
const NO_DERIVATION =
  /käfer|käfig|käse|säge|mädchen|märchen|märz|känguru|spät|kapitän|lärm|träne|während|gähn|dämmer|mähne|gerät|krähe|schräg|fähig|ähnlich|allmählich|erwähn|schädel|säule|knäuel|sträub|präsen|tät$|bär(?:en)?$|^zäh(?:e[mnrs]?)?$/gu;

function letters(value: string) {
  return Array.from(value.normalize("NFC").trim());
}

function isVowel(letter: string | undefined) {
  return letter !== undefined && VOWELS.has(letter.toLocaleLowerCase("de-DE"));
}

/** Ersetzt in `word` an `at` genau `length` Buchstaben durch `by`. */
function splice(
  word: readonly string[],
  at: number,
  length: number,
  by: string,
) {
  return [
    ...word.slice(0, at),
    ...letters(by),
    ...word.slice(at + length),
  ].join("");
}

/** Alle Stellen, an denen `part` in `word` beginnt. */
function positions(word: readonly string[], part: string) {
  const want = letters(part);
  const found: number[] = [];
  for (let at = 0; at + want.length <= word.length; at += 1) {
    if (want.every((letter, offset) => word[at + offset] === letter)) {
      found.push(at);
    }
  }
  return found;
}

/** Wird `actual`, wenn man in `expected` an einer Stelle `from` durch `to` ersetzt? */
function oneReplacement(
  expected: readonly string[],
  actual: string,
  from: string,
  to: string,
  accept: (at: number) => boolean = () => true,
) {
  return positions(expected, from).some(
    (at) =>
      accept(at) && splice(expected, at, letters(from).length, to) === actual,
  );
}

function matchRule(
  expected: string,
  actual: string,
): { rule: Rule; a?: string; b?: string } | undefined {
  const word = letters(expected);
  const typed = letters(actual).join("");
  if (word.length === 0 || typed.length === 0 || word.join("") === typed) {
    return undefined;
  }
  const lower = word.join("").toLocaleLowerCase("de-DE");

  // Groß- und Kleinschreibung am Wortanfang, sonst alles gleich.
  const first = word[0]!;
  const flipped =
    first === first.toLocaleUpperCase("de-DE")
      ? first.toLocaleLowerCase("de-DE")
      : first.toLocaleUpperCase("de-DE");
  if (flipped !== first && splice(word, 0, 1, flipped) === typed) {
    return {
      rule: first === flipped.toLocaleLowerCase("de-DE") ? "klein" : "gross",
    };
  }

  // Auslaut: d/t, g/k, b/p als letzter Buchstabe.
  const last = word[word.length - 1]!;
  const partner = AUSLAUT_PAIRS[last];
  if (
    partner &&
    !NO_EXTENSION.has(lower) &&
    word.length >= 3 &&
    splice(word, word.length - 1, 1, partner) === typed
  ) {
    return { rule: "auslaut", a: last, b: partner };
  }

  // ä/e und äu/eu.
  // Die Ausnahme gilt nur für ihren Wortteil: In „Sägeblätter“ hilft bei
  // „-bletter“ weiter das Blatt.
  const underivable = (at: number) =>
    [...lower.matchAll(NO_DERIVATION)].some(
      (match) => at >= match.index && at < match.index + match[0].length,
    );
  for (const [from, to, related] of [
    ["äu", "eu", "au"],
    ["ä", "e", "a"],
  ] as const) {
    if (oneReplacement(word, typed, from, to, underivable))
      return { rule: "ae-merkwort", a: from, b: related };
    if (oneReplacement(word, typed, from, to))
      return { rule: "ae-statt-e", a: from, b: related };
  }
  if (oneReplacement(word, typed, "eu", "äu"))
    return { rule: "e-statt-ae", a: "eu" };
  if (oneReplacement(word, typed, "e", "ä"))
    return { rule: "e-statt-ae", a: "e" };

  // ie und i.
  if (oneReplacement(word, typed, "ie", "i")) return { rule: "ie-fehlt" };
  if (oneReplacement(word, typed, "i", "ie", (at) => word[at + 1] !== "e")) {
    return { rule: "ie-zuviel" };
  }

  // ck und tz.
  if (
    oneReplacement(word, typed, "ck", "k") ||
    oneReplacement(word, typed, "ck", "kk")
  ) {
    return { rule: "ck" };
  }
  if (
    oneReplacement(word, typed, "tz", "z") ||
    oneReplacement(word, typed, "tz", "zz")
  ) {
    return { rule: "tz" };
  }

  // Doppelung nach kurzem Vokal: genau ein Vokal davor (kein Zwielaut wie
  // in „auffallen“) und keine Vorsilbe, die mit dem Buchstaben endet
  // („abbauen“, „aussuchen“). Sonst lässt sich die Regel nicht begründen.
  const afterShortVowel = (at: number) =>
    isVowel(word[at - 1]) &&
    !isVowel(word[at - 2]) &&
    word[at + 2] !== word[at] &&
    !PREFIXES.some(
      (prefix) =>
        lower.startsWith(prefix) && at === Array.from(prefix).length - 1,
    );

  // s-Schreibung.
  if (
    oneReplacement(word, typed, "ss", "s", afterShortVowel) ||
    oneReplacement(word, typed, "ss", "ß", afterShortVowel)
  ) {
    return { rule: "ss-statt-s" };
  }
  if (
    oneReplacement(word, typed, "ß", "ss") ||
    oneReplacement(word, typed, "ß", "s")
  ) {
    return { rule: "sz-statt-ss" };
  }

  // Doppelkonsonant fehlt: nur nach kurzem Vokal (s. o.), nie in einer Fuge
  // („Fahrrad“: vor rr steht h) und nie bei drei gleichen Buchstaben.
  for (const letter of DOUBLE_LETTERS) {
    const hit = oneReplacement(
      word,
      typed,
      `${letter}${letter}`,
      letter,
      afterShortVowel,
    );
    if (hit) return { rule: "doppel-fehlt", a: letter };
  }

  // Dehnungs-h vor l, m, n, r nach einem Vokal.
  const beforeH = (at: number) =>
    isVowel(word[at - 1]) && ["l", "m", "n", "r"].includes(word[at + 1] ?? "");
  if (oneReplacement(word, typed, "h", "", beforeH))
    return { rule: "dehnungs-h-fehlt" };
  const typedLetters = letters(typed);
  for (let at = 1; at < typedLetters.length - 1; at += 1) {
    if (
      typedLetters[at] === "h" &&
      isVowel(typedLetters[at - 1]) &&
      ["l", "m", "n", "r"].includes(typedLetters[at + 1]!) &&
      splice(typedLetters, at, 1, "") === word.join("")
    ) {
      return { rule: "dehnungs-h-zuviel" };
    }
  }

  // Zwei Nachbarbuchstaben vertauscht.
  for (let at = 0; at < word.length - 1; at += 1) {
    if (word[at] === word[at + 1]) continue;
    if (splice(word, at, 2, `${word[at + 1]}${word[at]}`) === typed) {
      return { rule: "vertauscht" };
    }
  }
  return undefined;
}

/** Strategie zum Fehler oder `undefined`, wenn die Stelle keine klare Verwechslung ist. */
export function spellingStrategyHint(
  expected: string,
  actual: string,
): SpellingStrategyHint | undefined {
  const match = matchRule(expected, actual);
  if (!match) return undefined;
  const entry = SPELLING_STRATEGY_TEXTS[match.rule];
  const text = entry.text
    .replaceAll("{a}", match.a ?? "")
    .replaceAll("{b}", match.b ?? "");
  return { kind: entry.kind, title: entry.title, text };
}
