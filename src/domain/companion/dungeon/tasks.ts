import { pick, shuffle, type Rng } from "../random";

/**
 * Aufgaben im Dungeon. Das Spiel kennt keine Pakete und keine Boxen, sondern
 * nur `PracticeWord` und `WordStanding`; beides liefert `words.ts` aus den
 * Kernwörtern und dem Lernstand.
 */
export const STRATEGIES = {
  verlaengern: "Verlängern: eine längere Form bilden",
  ableiten: "Ableiten: ein verwandtes Wort suchen",
  silbieren: "Silben sprechen: Ist der Vokal kurz oder lang?",
  merken: "Merken: Hier hilft keine Regel",
} as const;

export type StrategyId = keyof typeof STRATEGIES;

/**
 * Falsche Tricks zur Auswahl; je Aufgabe kommt eines der Paare. „Silben
 * sprechen“ und „Verlängern“ stehen nie nebeneinander, weil bei Wörtern wie
 * „Bett“ beides hilft. Jeder Trick ist mal richtig und mal falsch: Sonst wäre
 * die Lösung an der Auswahl zu erkennen.
 */
const OTHER_STRATEGIES: Readonly<
  Record<StrategyId, readonly (readonly [StrategyId, StrategyId])[]>
> = {
  verlaengern: [["ableiten", "merken"]],
  silbieren: [["ableiten", "merken"]],
  ableiten: [
    ["verlaengern", "merken"],
    ["silbieren", "merken"],
  ],
  merken: [
    ["verlaengern", "ableiten"],
    ["silbieren", "ableiten"],
  ],
};

export type PracticeWord = {
  id: string;
  word: string;
  packageId: string;
  /** Schwierige Stelle: ab `index` stehen `letters`, verwechselt mit `confusion`. */
  spot: { index: number; letters: string; confusion: string };
  /** Trick, der hier hilft; fehlt, wenn keiner der vier passt. */
  strategy?: StrategyId | undefined;
  /** Strategie und Beweis in einem Satz, als Rückmeldung nach der Aufgabe. */
  hint: string;
  sentence: string;
};

export type WordStanding = {
  wordId: string;
  due: boolean;
  /** Ein Fehler ist noch offen. */
  mistake: boolean;
  /** So oft hat das Wort schon gezählt, jeweils nach seiner Wartezeit. */
  counted: number;
  /** Erst kürzlich geschafft: zählt vor Ablauf der Wartezeit nicht wieder. */
  resting: boolean;
};

export const TASK_FORMS = {
  gap: { name: "Lücke im Wort", written: false },
  strategy: { name: "Trick finden", written: false },
  write: { name: "Einprägen und schreiben", written: true },
  sentence: { name: "Wort im Satz ergänzen", written: true },
} as const;

export type TaskForm = keyof typeof TASK_FORMS;
export const TASK_FORM_IDS = Object.keys(TASK_FORMS) as TaskForm[];

export type Task = {
  wordId: string;
  word: string;
  form: TaskForm;
  /** Früheres Fehlerwort: bringt im Kampf Tinte zurück. */
  mistake: boolean;
  spot: PracticeWord["spot"];
  hint: string;
  sentence: string;
  /** Auswahl bei „gap“ und „strategy“, sonst leer. */
  options: string[];
  solution: string;
};

/** So viele Aufgaben kommt dasselbe Wort nicht noch einmal. */
export const REPEAT_DISTANCE = 4;

/** Ab so vielen bekannten Wörtern gilt ein Paket als geübt: eine halbe Runde. */
const PRACTISED_WORDS = 5;

/**
 * Die Wörter, die drankommen dürfen: geübte und neue aus geübten Paketen. Die
 * `starters` springen ein, solange noch kein Paket geübt ist, und bei „Trick
 * finden“, wenn sonst immer derselbe Trick richtig wäre.
 */
function openWords(
  words: readonly PracticeWord[],
  isKnown: (word: PracticeWord) => boolean,
  starters: readonly string[],
  form: TaskForm,
): PracticeWord[] {
  const counts = new Map<string, number>();
  for (const { packageId } of words.filter(isKnown)) {
    counts.set(packageId, (counts.get(packageId) ?? 0) + 1);
  }
  const isPractised = ({ packageId }: PracticeWord) =>
    (counts.get(packageId) ?? 0) >= PRACTISED_WORDS;
  const isOpen = (word: PracticeWord) => isKnown(word) || isPractised(word);
  const open = words.filter(isOpen);
  const tricks = new Set(open.flatMap(({ strategy }) => strategy ?? []));
  if (open.some(isPractised) && (form !== "strategy" || tricks.size > 1)) {
    return open;
  }
  return words.filter((word) => isOpen(word) || starters.includes(word.id));
}

/**
 * Wählt das nächste Wort: zuerst fällige, dann offene Fehler, dann übrige
 * geübte, danach neue (siehe `openWords`) und zuletzt eben erst geschaffte.
 */
export function chooseWord(input: {
  words: ReadonlyMap<string, PracticeWord>;
  standings: readonly WordStanding[];
  /** Kennungen der Einstiegswörter aus `starterWords`. */
  starters: readonly string[];
  form: TaskForm;
  recent: readonly string[];
  /** In diesem Lauf schon richtig: kommt erst wieder, wenn sonst nichts da ist. */
  solved?: ReadonlySet<string>;
  /** Raumregel „Echo“: offene Fehler vor allem anderen. */
  mistakesFirst?: boolean;
  /** Paket einer Karte: Seine Wörter gehen vor. */
  packageId?: string | undefined;
  rng: Rng;
}): { word: PracticeWord; mistake: boolean } {
  const blocked = new Set(input.recent.slice(-REPEAT_DISTANCE));
  const known = new Map(
    input.standings.map((standing) => [standing.wordId, standing]),
  );
  const words = [...input.words.values()];
  const candidates = openWords(
    words,
    ({ id }) => known.has(id),
    input.starters,
    input.form,
  ).filter(({ id }) => !blocked.has(id));
  const isSolved = (word: PracticeWord) => input.solved?.has(word.id) ?? false;
  const own = candidates.filter(
    (word) => word.packageId === input.packageId && !isSolved(word),
  );
  const all = own.length > 0 ? own : candidates.length > 0 ? candidates : words;
  // „Trick finden“ zählt nicht für den Lernstand, ein fälliges Wort wäre dort
  // vertan. Gemischte Wörter sorgen außerdem für wechselnde Tricks.
  const mixed = input.form === "strategy" && !input.mistakesFirst;
  const rank = (word: PracticeWord) => {
    if (isSolved(word)) return 5;
    const standing = known.get(word.id);
    if (!standing || mixed) return 3;
    if (standing.mistake) return input.mistakesFirst ? 0 : 1;
    if (standing.resting) return 4;
    if (standing.due) return input.mistakesFirst ? 1 : 0;
    return 2;
  };
  const suited = all.filter((word) => suitsForm(word, input.form));
  // Die Aufgabenform darf ein fälliges Wort nicht verdrängen.
  const pool =
    suited.length > 0 && best(suited, rank) <= best(all, rank) ? suited : all;
  const top = best(pool, rank);
  const word = pick(
    input.rng,
    pool.filter((entry) => rank(entry) === top),
  );
  return { word, mistake: known.get(word.id)?.mistake ?? false };
}

function best(
  words: readonly PracticeWord[],
  rank: (word: PracticeWord) => number,
): number {
  return Math.min(...words.map(rank));
}

export function buildTask(input: {
  word: PracticeWord;
  mistake: boolean;
  form: TaskForm;
  rng: Rng;
}): Task {
  const { word, rng } = input;
  const form = usableForm(word, input.form);
  const base = {
    wordId: word.id,
    word: word.word,
    form,
    mistake: input.mistake,
    spot: word.spot,
    hint: word.hint,
    sentence: word.sentence,
  };
  if (form === "gap") {
    return {
      ...base,
      options: shuffle(rng, [word.spot.letters, word.spot.confusion]),
      solution: word.spot.letters,
    };
  }
  if (form === "strategy" && word.strategy) {
    const others = pick(rng, OTHER_STRATEGIES[word.strategy]);
    return {
      ...base,
      options: shuffle(rng, [word.strategy, ...others]).map(
        (id) => STRATEGIES[id],
      ),
      solution: STRATEGIES[word.strategy],
    };
  }
  return { ...base, options: [], solution: word.word };
}

/** Eignet sich das Wort für die Form? Sonst wird es ganz geschrieben. */
export function suitsForm(word: PracticeWord, form: TaskForm): boolean {
  if (form === "gap") return word.spot.confusion !== "";
  if (form === "strategy") return word.strategy !== undefined;
  return true;
}

function usableForm(word: PracticeWord, form: TaskForm): TaskForm {
  return suitsForm(word, form) ? form : "write";
}

/** Groß- und Kleinschreibung zählt, wie im Wortspeicher. */
export function isTaskCorrect(task: Task, answer: string): boolean {
  const given = task.options.length > 0 ? answer : answer.trim();
  return given.normalize("NFC") === task.solution;
}

/** Tinte zurück, wenn ein altes Fehlerwort eine Karte gelingen lässt. */
export const MISTAKE_INK_BACK = 1;
