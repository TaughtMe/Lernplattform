import { answerMatches } from "./answer-normalization";
import {
  contentEntryKey,
  type ContentPackage,
  type WordPairEntry,
  type WordPairsPackage,
} from "./content-package";
import {
  LEARNING_BUNDLE_VERSION,
  parseLearningBundleV1,
  type LearningBundleV1,
} from "./learning-bundle";
import type { CatalogPackage, CatalogPair } from "./vocabulary-catalog";

/**
 * Mitgelieferte Vokabelthemen frei üben und in die LernBox übernehmen (R23-4).
 *
 * Frei üben speichert nichts (fremdes Gerät, Bericht 41). „In meine LernBox“
 * nutzt den vorhandenen Bundle-Import: Kennung und Revision kommen aus dem
 * Inhaltspaket, ein zweites Übernehmen legt keine Dubletten an.
 */

export function isWordPairsPackage(
  pkg: ContentPackage,
): pkg is WordPairsPackage {
  return pkg.kind === "word-pairs";
}

/** Quelle in der LernBox; der Präfix `core:` trennt sie von Lehrerpaketen. */
export function coreLearningBoxSource(pkg: Pick<ContentPackage, "id">): {
  kind: "import";
  sourceId: string;
} {
  return { kind: "import", sourceId: `core:${pkg.id}` };
}

/** Ein Thema als Lernpaket: Deutsch vorne, Fremdsprache hinten. */
export function corePackageToBundle(
  pkg: WordPairsPackage,
  now: string,
): LearningBundleV1 {
  const vocabulary = pkg.entries.map((entry) => {
    const id = contentEntryKey(pkg, entry);
    return {
      kind: "vocabulary" as const,
      id,
      sourceId: id,
      sourceRevision: pkg.revision,
      prompt: {
        text: entry.prompt,
        locale: pkg.promptLocale,
        ...(entry.promptAlternatives?.length
          ? { alternatives: entry.promptAlternatives }
          : {}),
      },
      answer: {
        text: entry.answer,
        locale: pkg.answerLocale,
        ...(entry.answerAlternatives?.length
          ? { alternatives: entry.answerAlternatives }
          : {}),
      },
      tagIds: [],
      createdAt: now,
      updatedAt: now,
    };
  });
  return parseLearningBundleV1({
    schemaVersion: LEARNING_BUNDLE_VERSION,
    id: `core:${pkg.id}`,
    revision: pkg.revision,
    createdAt: now,
    source: { kind: "import", id: `core:${pkg.id}` },
    vocabulary,
    stacks: [
      {
        id: `core:${pkg.id}`,
        title: pkg.title,
        itemIds: vocabulary.map((item) => item.id),
        tagIds: [],
      },
    ],
  });
}

/** Prüft eine getippte Antwort (Deutsch → Fremdsprache) samt Alternativen. */
export function checkCoreAnswer(
  pkg: Pick<WordPairsPackage, "answerLocale">,
  entry: Pick<WordPairEntry, "answer" | "answerAlternatives">,
  input: string,
): boolean {
  return answerMatches(
    [entry.answer, ...(entry.answerAlternatives ?? [])],
    input,
    { locale: pkg.answerLocale },
  );
}

/**
 * Reihenfolge einer freien Runde: erst alle Einträge, dann jeder Fehler noch
 * einmal, bis er sitzt („Fehler wiederholen“, Bericht 23, 4.1). Nach einer
 * Antwort fällt die erste Position heraus (richtig) oder kommt ans Ende.
 */
export function advanceCoreRound(
  queue: readonly number[],
  correct: boolean,
): number[] {
  const [current, ...rest] = queue;
  if (current === undefined) return [];
  return correct ? rest : [...rest, current];
}

/**
 * Mitgelieferte Themen als Quelle im Auswahldialog des Live-Raums (R23-19):
 * „Grundwortschatz · Schule“ steht neben den Paketen der Ablage. Die Lehrkraft
 * wählt Thema und Wörter selbst; nichts startet ohne den Einstellungsschritt
 * (Entscheidung 86). Links die Fremdsprache, rechts Deutsch, wie die Pakete
 * der Lehrkraft („apple;Apfel“); die Abfragerichtung stellt der Modus-Schritt.
 */
export function coreVocabularyCatalog(
  packages: readonly ContentPackage[],
): CatalogPackage[] {
  return packages.filter(isWordPairsPackage).map((pkg) => {
    const id = `core:${pkg.id}`;
    const pairs: CatalogPair[] = pkg.entries.map((entry, index) => ({
      key: `${id}:${index}`,
      pair: {
        id: contentEntryKey(pkg, entry),
        left: {
          primary: entry.answer,
          alternatives: [...(entry.answerAlternatives ?? [])],
        },
        right: {
          primary: entry.prompt,
          alternatives: [...(entry.promptAlternatives ?? [])],
        },
      },
    }));
    return {
      id,
      title: `${CORE_CATALOG_PREFIX}${pkg.title}`,
      promptLocale: pkg.answerLocale,
      answerLocale: pkg.promptLocale,
      updatedAt: pkg.review ? `${pkg.review.at}T00:00:00.000Z` : "",
      count: pairs.length,
      groups: [{ tag: null, pairs }],
    };
  });
}

/** Titelanfang mitgelieferter Themen im Auswahldialog. */
export const CORE_CATALOG_PREFIX = "Grundwortschatz · ";

/** Gehört der Katalogeintrag zu einem mitgelieferten Thema? */
export function isCoreCatalogId(id: string): boolean {
  return id.startsWith("core:");
}
