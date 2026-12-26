import {
  learningWordProgressSchema,
  textboxSessionSchema,
  typingProgressSchema,
  typingStatsSchema,
} from "./progress-schema";
import type { DailyPlan } from "../domain/daily-plan";
import type { PracticeLevel } from "../domain/practice-level";
import type { PersonalBackupRecoveryRecord } from "../domain/personal-backup";
import type { TextboxSession } from "../domain/textbox-session";
import { getLearningWordCollection } from "../domain/german-learning-content";
import {
  UNTERRICHT_BOX_ID,
  UNTERRICHT_BOX_TITLE,
  WORD_BOX_LIMITS,
  addWords,
  copyCollection,
  isValidWordBoxTitle,
  isValidWordBoxWord,
  removeWord,
  renameWord,
  wordBoxSchema,
  wordKey,
  wordListBoxId,
  type WordBox,
  type WordBoxWordSource,
} from "../domain/word-box";
import {
  wordRoundSchema,
  type WordRoundRecord,
} from "../domain/word-store-progress";
import {
  learningEventV1Schema,
  normalizeVocabularyText,
} from "../domain/learning-bundle";
import { learningBoxEventFields } from "../domain/learning-box-replay";
import { readOneTolerant, readTolerant } from "../domain/tolerant-read";
import { learningEventIdentity } from "./learning-event-identity";
import Dexie, { type Table } from "dexie";
import type { LearningEventV1 } from "../domain/learning-bundle";
import type { LearningWordStage } from "../domain/learning-word";
import type {
  LearningWordMode,
  LearningWordProgress,
} from "../domain/learning-word-progress";
import {
  isLearningWordDue,
  learningWordId,
  learningWordEvidence,
  updateLearningWordProgress,
} from "../domain/learning-word-progress";
import type {
  LearningBoxCard,
  LearningBoxDeck,
  LearningBoxFolder,
  LearningBoxImportRow,
  LearningBoxDirection,
  LearningBoxMode,
  LearningBoxSource,
  LearningBoxSourceLink,
} from "../domain/learning-box";
import {
  createLearningBoxCard,
  createLearningBoxDeck,
  createLearningBoxFolder,
  editLearningBoxCard,
  learningBoxFingerprint,
  placeLiveVocabularyCard,
} from "../domain/learning-box";
import type { LiveVocabularyOutcome } from "../domain/live-vocabulary-placement";
import type { LearningBundleV1 } from "../domain/learning-bundle";
import {
  LOCAL_DATA_AREAS,
  type LocalRepository,
} from "./local-data-boundaries";
import type { TypingLessonProgress } from "../tastschreiben/typing-progress";
import { updateTypingProgress } from "../tastschreiben/typing-progress";
import type { TypingStats } from "../tastschreiben/typing-stats";

export class PersonalLearningDatabase extends Dexie {
  learningEvents!: Table<LearningEventV1, string>;
  learningBoxDecks!: Table<LearningBoxDeck, string>;
  learningBoxCards!: Table<LearningBoxCard, string>;
  learningBoxFolders!: Table<LearningBoxFolder, string>;
  learningWordProgress!: Table<LearningWordProgress, string>;
  typingProgress!: Table<TypingLessonProgress, string>;
  textboxSessions!: Table<TextboxSession, string>;
  wordBoxes!: Table<WordBox, string>;
  wordRounds!: Table<WordRoundRecord, string>;
  /** Tagesportion je lokalem Tag; kurzlebig und nicht Teil der Sicherung. */
  dailyPlans!: Table<DailyPlan, string>;
  /** Gemerkter Startpunkt je Bereich (`spelling`, `math`). */
  practiceLevels!: Table<PracticeLevel, string>;
  /** Unverstandene Sicherungs-Originale; niemals im Lernbetrieb auswerten. */
  backupRecovery!: Table<PersonalBackupRecoveryRecord & { id: string }, string>;

  constructor(name: string = LOCAL_DATA_AREAS.personal) {
    super(name);
    this.version(1).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
    });
    this.version(2).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
      learningBoxDecks: "id, title, createdAt, source.kind, source.sourceId",
      learningBoxCards:
        "id, deckId, fingerprint, [deckId+fingerprint], nextReview, reverseNextReview, createdAt, source.kind, source.sourceId",
    });
    this.version(3).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
      learningBoxDecks: "id, title, createdAt, source.kind, source.sourceId",
      learningBoxCards:
        "id, deckId, fingerprint, [deckId+fingerprint], nextReview, reverseNextReview, createdAt, source.kind, source.sourceId",
      learningWordProgress: "id, dueAt, stage, box, lastPracticedAt",
      typingProgress: "id, completed, lastPracticedAt",
    });
    // Ordner für Stapel (z. B. „Buch Klasse 5“).
    this.version(4).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
      learningBoxDecks:
        "id, title, createdAt, folderId, source.kind, source.sourceId",
      learningBoxCards:
        "id, deckId, fingerprint, [deckId+fingerprint], nextReview, reverseNextReview, createdAt, source.kind, source.sourceId",
      learningBoxFolders: "id, title, createdAt",
      learningWordProgress: "id, dueAt, stage, box, lastPracticedAt",
      typingProgress: "id, completed, lastPracticedAt",
    });
    // Textbox: eine Trainingseinheit je Datensatz.
    this.version(5).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
      learningBoxDecks:
        "id, title, createdAt, folderId, source.kind, source.sourceId",
      learningBoxCards:
        "id, deckId, fingerprint, [deckId+fingerprint], nextReview, reverseNextReview, createdAt, source.kind, source.sourceId",
      learningBoxFolders: "id, title, createdAt",
      learningWordProgress: "id, dueAt, stage, box, lastPracticedAt",
      typingProgress: "id, completed, lastPracticedAt",
      textboxSessions: "id, textId, status, completedAt",
    });
    // Wortspeicher: eigene Wortboxen und abgeschlossene Runden.
    this.version(6).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
      learningBoxDecks:
        "id, title, createdAt, folderId, source.kind, source.sourceId",
      learningBoxCards:
        "id, deckId, fingerprint, [deckId+fingerprint], nextReview, reverseNextReview, createdAt, source.kind, source.sourceId",
      learningBoxFolders: "id, title, createdAt",
      learningWordProgress: "id, dueAt, stage, box, lastPracticedAt",
      typingProgress: "id, completed, lastPracticedAt",
      textboxSessions: "id, textId, status, completedAt",
      wordBoxes: "id, kind, updatedAt",
      wordRounds: "id, boxId, stage, completedAt",
    });
    // Tagesportion: ein Plan je lokalem Tag.
    this.version(7).stores({
      learningEvents: "id, learningObjectId, occurredAt, roundId",
      learningBoxDecks:
        "id, title, createdAt, folderId, source.kind, source.sourceId",
      learningBoxCards:
        "id, deckId, fingerprint, [deckId+fingerprint], nextReview, reverseNextReview, createdAt, source.kind, source.sourceId",
      learningBoxFolders: "id, title, createdAt",
      learningWordProgress: "id, dueAt, stage, box, lastPracticedAt",
      typingProgress: "id, completed, lastPracticedAt",
      textboxSessions: "id, textId, status, completedAt",
      wordBoxes: "id, kind, updatedAt",
      wordRounds: "id, boxId, stage, completedAt",
      dailyPlans: "day",
    });
    this.version(8).stores({ backupRecovery: "id, table, recordId" });
    // Gemerkter Startpunkt je Bereich (Entscheidung 106); nur eine neue Tabelle.
    this.version(9).stores({ practiceLevels: "id" });
  }
}

export type RunningDictationImportResult = {
  deckId: string;
  added: number;
  reused: number;
  /** Vorhandene Karten, die nach einer Unterrichtsrunde noch einmal geübt werden. */
  practiceAgain: number;
};

type LegacyDeck = {
  id?: number;
  name: string;
  front_lang?: string;
  back_lang?: string;
  createdAt: number;
};

type LegacyCard = {
  id?: number;
  deckId: number;
  question: string;
  answer: string;
  tag?: string;
  level: number;
  box?: number;
  interval?: number;
  nextReview: number;
  writingStreak?: number;
  reverseBox?: number;
  reverseInterval?: number;
  reverseNextReview?: number;
  reverseWritingStreak?: number;
  lastReviewed?: number;
  createdAt: number;
};

function asLearningBoxLevel(value: number | undefined) {
  return Math.min(5, Math.max(1, value ?? 1)) as 1 | 2 | 3 | 4 | 5;
}

function bundleItemId(item: LearningBundleV1["vocabulary"][number]): string {
  return item.sourceId ?? item.id;
}

function bundleItemRevision(
  item: LearningBundleV1["vocabulary"][number],
  bundle: LearningBundleV1,
): number {
  return item.sourceRevision ?? bundle.revision;
}

function bundleItemFingerprint(
  item: LearningBundleV1["vocabulary"][number],
): string {
  return JSON.stringify([
    item.prompt.locale.trim().toLocaleLowerCase("en-US"),
    normalizeVocabularyText(item.prompt.text, item.prompt.locale),
    item.answer.locale.trim().toLocaleLowerCase("en-US"),
    normalizeVocabularyText(item.answer.text, item.answer.locale),
  ]);
}

function sourceLinkMatches(
  link: LearningBoxSourceLink,
  source: LearningBoxSource,
  itemId: string,
): boolean {
  return (
    link.itemId === itemId &&
    link.source.kind === source.kind &&
    link.source.sourceId === source.sourceId &&
    link.source.classId === source.classId
  );
}

function createSourceLink(
  source: LearningBoxSource,
  item: LearningBundleV1["vocabulary"][number],
  bundle: LearningBundleV1,
): LearningBoxSourceLink {
  return {
    source: { ...source },
    itemId: bundleItemId(item),
    revision: bundleItemRevision(item, bundle),
    promptLocale: item.prompt.locale,
    answerLocale: item.answer.locale,
  };
}

export async function migrateLegacyLearningBox(
  database = new PersonalLearningDatabase(),
) {
  if (!(await Dexie.exists("LernBoxDB"))) return { decks: 0, cards: 0 };

  const legacy = new Dexie("LernBoxDB");
  legacy.version(2).stores({
    decks: "++id, name, createdAt",
    cards: "++id, deckId, level, nextReview, createdAt, [deckId+nextReview]",
  });

  try {
    const legacyDecks = await legacy.table<LegacyDeck>("decks").toArray();
    const legacyCards = await legacy.table<LegacyCard>("cards").toArray();
    let migratedDecks = 0;
    let migratedCards = 0;

    await database.transaction(
      "rw",
      database.learningBoxDecks,
      database.learningBoxCards,
      async () => {
        for (const legacyDeck of legacyDecks) {
          if (legacyDeck.id === undefined) continue;
          const sourceId = `legacy-lernbox:${legacyDeck.id}`;
          let deck = await database.learningBoxDecks
            .where("source.sourceId")
            .equals(sourceId)
            .first();
          if (!deck) {
            deck = createLearningBoxDeck({
              title: legacyDeck.name,
              frontLocale: legacyDeck.front_lang ?? "de-DE",
              backLocale: legacyDeck.back_lang ?? "en-US",
              source: { kind: "import", sourceId },
              now: legacyDeck.createdAt,
            });
            await database.learningBoxDecks.add(deck);
            migratedDecks += 1;
          }

          for (const oldCard of legacyCards.filter(
            (card) => card.deckId === legacyDeck.id,
          )) {
            const fingerprint = learningBoxFingerprint(
              oldCard.question,
              oldCard.answer,
            );
            const exists = await database.learningBoxCards
              .where("[deckId+fingerprint]")
              .equals([deck.id, fingerprint])
              .first();
            if (exists) continue;
            const card = createLearningBoxCard({
              deckId: deck.id,
              question: oldCard.question,
              answer: oldCard.answer,
              ...(oldCard.tag ? { tag: oldCard.tag } : {}),
              source: { kind: "import", sourceId },
              now: oldCard.createdAt,
            });
            const box = asLearningBoxLevel(oldCard.box ?? oldCard.level);
            await database.learningBoxCards.add({
              ...card,
              box,
              level: box,
              interval: oldCard.interval ?? 0,
              nextReview: oldCard.nextReview,
              writingStreak: oldCard.writingStreak ?? 0,
              reverseBox: asLearningBoxLevel(oldCard.reverseBox),
              reverseInterval: oldCard.reverseInterval ?? 0,
              reverseNextReview: oldCard.reverseNextReview ?? oldCard.createdAt,
              reverseWritingStreak: oldCard.reverseWritingStreak ?? 0,
              lastReviewed: oldCard.lastReviewed ?? oldCard.createdAt,
            });
            migratedCards += 1;
          }
        }
      },
    );
    return { decks: migratedDecks, cards: migratedCards };
  } finally {
    legacy.close();
  }
}

/** Weitere richtige Antworten stehen wie im Editor mit „|“. */
function bundleAnswerText(item: {
  answer: { text: string; alternatives?: readonly string[] | undefined };
}): string {
  return [item.answer.text, ...(item.answer.alternatives ?? [])]
    .map((text) => text.trim())
    .filter(Boolean)
    .join(" | ");
}

export function createLearningBoxRepository(
  database = new PersonalLearningDatabase(),
) {
  return {
    listDecks: () =>
      database.learningBoxDecks.orderBy("createdAt").reverse().toArray(),
    getDeck: (id: string) => database.learningBoxDecks.get(id),
    putDeck: (deck: LearningBoxDeck) => database.learningBoxDecks.put(deck),
    createDeck: async (input: Parameters<typeof createLearningBoxDeck>[0]) => {
      const deck = createLearningBoxDeck(input);
      await database.learningBoxDecks.add(deck);
      return deck;
    },
    deleteDeck: async (id: string) => {
      await database.transaction(
        "rw",
        database.learningBoxDecks,
        database.learningBoxCards,
        async () => {
          await database.learningBoxCards.where("deckId").equals(id).delete();
          await database.learningBoxDecks.delete(id);
        },
      );
    },
    listCards: (deckId: string) =>
      database.learningBoxCards.where("deckId").equals(deckId).toArray(),
    getCard: (id: string) => database.learningBoxCards.get(id),
    putCard: (card: LearningBoxCard) => database.learningBoxCards.put(card),
    putCardAndEvent: async (input: {
      card: LearningBoxCard;
      correct: boolean;
      direction: LearningBoxDirection;
      mode: LearningBoxMode;
      roundId: string;
      now?: string;
    }) => {
      // Gleicher Zeitpunkt wie im Kartenstand, damit das Nachspielen exakt passt.
      const occurredAt =
        input.now ?? new Date(input.card.lastReviewed).toISOString();
      const eventId = await learningEventIdentity(
        "learning-box",
        input.roundId,
        input.card.id,
        input.direction,
      );
      await database.transaction(
        "rw",
        database.learningBoxCards,
        database.learningEvents,
        async () => {
          if (await database.learningEvents.get(eventId)) return;
          await database.learningBoxCards.put(input.card);
          await database.learningEvents.add(
            learningEventV1Schema.parse({
              id: eventId,
              learningObjectId: input.card.id,
              occurredAt,
              source: "learning-box",
              learningArea: "vocabulary",
              roundId: input.roundId,
              ...learningBoxEventFields(input),
            }),
          );
        },
      );
    },
    addCard: async (input: Parameters<typeof createLearningBoxCard>[0]) => {
      const fingerprint = learningBoxFingerprint(input.question, input.answer);
      const existing = await database.learningBoxCards
        .where("[deckId+fingerprint]")
        .equals([input.deckId, fingerprint])
        .first();
      if (existing) return { card: existing, added: false };
      const card = createLearningBoxCard(input);
      await database.learningBoxCards.add(card);
      return { card, added: true };
    },
    deleteCard: (id: string) => database.learningBoxCards.delete(id),

    // ---------- Ordner ----------
    listFolders: () =>
      database.learningBoxFolders.orderBy("createdAt").toArray(),
    createFolder: async (title: string) => {
      const folder = createLearningBoxFolder({ title });
      await database.learningBoxFolders.add(folder);
      return folder;
    },
    renameFolder: (id: string, title: string) =>
      database.learningBoxFolders.update(id, {
        title: title.trim(),
        updatedAt: Date.now(),
      }),
    /** Ordner löschen; seine Stapel bleiben erhalten und liegen danach lose. */
    deleteFolder: (id: string) =>
      database.transaction(
        "rw",
        database.learningBoxFolders,
        database.learningBoxDecks,
        async () => {
          const decks = await database.learningBoxDecks
            .where("folderId")
            .equals(id)
            .toArray();
          for (const deck of decks) {
            const next: LearningBoxDeck = { ...deck, updatedAt: Date.now() };
            delete next.folderId;
            await database.learningBoxDecks.put(next);
          }
          await database.learningBoxFolders.delete(id);
        },
      ),
    moveDeck: async (deckId: string, folderId: string | null) => {
      const deck = await database.learningBoxDecks.get(deckId);
      if (!deck) return;
      const next: LearningBoxDeck = { ...deck, updatedAt: Date.now() };
      if (folderId) next.folderId = folderId;
      else delete next.folderId;
      await database.learningBoxDecks.put(next);
    },
    renameDeck: (id: string, title: string) =>
      database.learningBoxDecks.update(id, {
        title: title.trim(),
        updatedAt: Date.now(),
      }),

    // ---------- Karten bearbeiten und Massenaktionen ----------
    listAllCards: () => database.learningBoxCards.toArray(),
    editCard: async (
      id: string,
      input: { question: string; answer: string; tag?: string | null },
    ) => {
      const card = await database.learningBoxCards.get(id);
      if (!card) return undefined;
      const next = editLearningBoxCard(card, input);
      await database.learningBoxCards.put(next);
      return next;
    },
    moveCards: (ids: readonly string[], deckId: string) =>
      database.transaction("rw", database.learningBoxCards, async () => {
        const now = Date.now();
        for (const id of ids) {
          await database.learningBoxCards.update(id, {
            deckId,
            updatedAt: now,
          });
        }
      }),
    /** Tag für mehrere Karten setzen; leer entfernt den Tag. */
    setCardsTag: (ids: readonly string[], tag: string) =>
      database.transaction("rw", database.learningBoxCards, async () => {
        for (const id of ids) {
          const card = await database.learningBoxCards.get(id);
          if (!card) continue;
          await database.learningBoxCards.put(
            editLearningBoxCard(card, {
              question: card.question,
              answer: card.answer,
              tag: tag.trim() || null,
            }),
          );
        }
      }),
    deleteCards: (ids: readonly string[]) =>
      database.learningBoxCards.bulkDelete([...ids]),
    /** Massenimport in einen Stapel; Doppelte werden übersprungen. */
    importCards: (deckId: string, rows: readonly LearningBoxImportRow[]) =>
      database.transaction("rw", database.learningBoxCards, async () => {
        let added = 0;
        let duplicates = 0;
        const seen = new Set(
          (
            await database.learningBoxCards
              .where("deckId")
              .equals(deckId)
              .toArray()
          ).map((card) => card.fingerprint),
        );
        for (const row of rows) {
          const fingerprint = learningBoxFingerprint(row.question, row.answer);
          if (seen.has(fingerprint)) {
            duplicates += 1;
            continue;
          }
          seen.add(fingerprint);
          await database.learningBoxCards.add(
            createLearningBoxCard({
              deckId,
              question: row.question,
              answer: row.answer,
              ...(row.tag ? { tag: row.tag } : {}),
            }),
          );
          added += 1;
        }
        return { added, duplicates };
      }),
    exportBackup: async () => ({
      decks: await database.learningBoxDecks.toArray(),
      cards: await database.learningBoxCards.toArray(),
      folders: await database.learningBoxFolders.toArray(),
    }),
    importBackup: async (input: {
      decks: LearningBoxDeck[];
      cards: LearningBoxCard[];
      folders?: LearningBoxFolder[];
    }) => {
      await database.transaction(
        "rw",
        database.learningBoxDecks,
        database.learningBoxCards,
        database.learningBoxFolders,
        async () => {
          for (const folder of input.folders ?? []) {
            await database.learningBoxFolders.put(folder);
          }
          for (const deck of input.decks) {
            await database.learningBoxDecks.put(deck);
          }
          for (const card of input.cards) {
            const existing = await database.learningBoxCards
              .where("fingerprint")
              .equals(card.fingerprint)
              .first();
            if (!existing) await database.learningBoxCards.put(card);
          }
        },
      );
    },
    ingestBundle: async (input: {
      bundle: LearningBundleV1;
      title: string;
      /** Frühere Titel desselben Stapels, damit kein zweiter Stapel entsteht. */
      alternativeTitles?: readonly string[];
      source: LearningBoxSource;
      /** Ergebnis je Bundle-Eintrag aus einer Unterrichtsrunde (Platzierung). */
      placements?: Readonly<Record<string, LiveVocabularyOutcome>>;
      /**
       * Eigener Tag für alle Einträge statt der Tags aus dem Paket; leer heißt
       * ohne Tag (vorhandene Tags bleiben). Ohne Angabe gelten die Paket-Tags.
       */
      tagOverride?: string;
    }): Promise<RunningDictationImportResult> =>
      database.transaction(
        "rw",
        database.learningBoxDecks,
        database.learningBoxCards,
        async () => {
          let deck = input.source.sourceId
            ? await database.learningBoxDecks
                .where("source.sourceId")
                .equals(input.source.sourceId)
                .first()
            : undefined;
          if (!deck) {
            deck = await database.learningBoxDecks
              .where("source.kind")
              .equals(input.source.kind)
              .filter(
                (candidate) =>
                  candidate.title === input.title ||
                  (input.alternativeTitles ?? []).includes(candidate.title),
              )
              .first();
          }
          if (!deck) {
            const first = input.bundle.vocabulary[0];
            deck = createLearningBoxDeck({
              title: input.title,
              source: input.source,
              // Sprachen aus dem Laufdiktat, damit Vorlesen und Anzeige passen.
              ...(first
                ? {
                    frontLocale: first.prompt.locale,
                    backLocale: first.answer.locale,
                  }
                : {}),
            });
            await database.learningBoxDecks.add(deck);
          }

          const cards = await database.learningBoxCards.toArray();
          let added = 0;
          let reused = 0;
          let practiceAgain = 0;
          const override = input.tagOverride?.trim();
          const tagOf = (item: { tagIds: readonly string[] }) =>
            input.tagOverride === undefined ? item.tagIds[0] : override;
          for (const item of input.bundle.vocabulary) {
            const itemId = bundleItemId(item);
            const incomingRevision = bundleItemRevision(item, input.bundle);
            const sourceLink = createSourceLink(
              input.source,
              item,
              input.bundle,
            );
            let existing = cards.find((card) =>
              (card.sourceLinks ?? []).some((link) =>
                sourceLinkMatches(link, input.source, itemId),
              ),
            );

            if (!existing) {
              const bundleFingerprint = bundleItemFingerprint(item);
              const legacyFingerprint = learningBoxFingerprint(
                item.prompt.text,
                item.answer.text,
              );
              existing = cards.find(
                (card) =>
                  card.fingerprint === bundleFingerprint ||
                  card.fingerprint === legacyFingerprint,
              );
            }

            if (existing) {
              const links = existing.sourceLinks ?? [];
              const matchingLink = links.find((link) =>
                sourceLinkMatches(link, input.source, itemId),
              );
              const isOlderRevision =
                matchingLink !== undefined &&
                incomingRevision < matchingLink.revision;

              if (input.source.kind === "running-dictation") {
                const now = Date.now();
                const nextLinks = matchingLink
                  ? links.map((link) =>
                      sourceLinkMatches(link, input.source, itemId)
                        ? {
                            ...link,
                            revision: Math.max(link.revision, incomingRevision),
                          }
                        : link,
                    )
                  : [...links, sourceLink];
                const outcome = input.placements?.[itemId];
                // Ohne Platzierung gilt das alte Verhalten: beide Richtungen fällig.
                const placement = outcome
                  ? placeLiveVocabularyCard(existing, outcome, now)
                  : { nextReview: now };
                if (outcome === "practice" || outcome === "reset")
                  practiceAgain += 1;
                const nextCard: LearningBoxCard = {
                  ...existing,
                  ...placement,
                  ...(outcome ? {} : { reverseNextReview: now }),
                  sourceLinks: nextLinks,
                  updatedAt: now,
                };
                await database.learningBoxCards.put(nextCard);
                Object.assign(existing, nextCard);
              } else if (!isOlderRevision && matchingLink) {
                const nextLinks = links.map((link) =>
                  sourceLinkMatches(link, input.source, itemId)
                    ? sourceLink
                    : link,
                );
                const nextCard: LearningBoxCard = {
                  ...existing,
                  question: item.prompt.text.trim(),
                  answer: bundleAnswerText(item),
                  fingerprint: bundleItemFingerprint(item),
                  sourceLinks: nextLinks,
                };
                const tag = tagOf(item);
                if (tag) nextCard.tag = tag;
                else if (input.tagOverride === undefined) delete nextCard.tag;
                await database.learningBoxCards.put(nextCard);
                Object.assign(existing, nextCard);
              } else if (!matchingLink) {
                const nextCard: LearningBoxCard = {
                  ...existing,
                  sourceLinks: [...links, sourceLink],
                };
                await database.learningBoxCards.put(nextCard);
                Object.assign(existing, nextCard);
              }
              reused += 1;
              continue;
            }

            const newOutcome = input.placements?.[itemId];
            const card: LearningBoxCard = {
              ...createLearningBoxCard({
                deckId: deck.id,
                question: item.prompt.text,
                answer: bundleAnswerText(item),
                ...(tagOf(item) ? { tag: tagOf(item) as string } : {}),
                source: input.source,
              }),
              fingerprint: bundleItemFingerprint(item),
              sourceLinks: [sourceLink],
              // Neue Karte: Platzierung nach Ergebnis, `reverse` startet in Box 1.
              ...(newOutcome
                ? placeLiveVocabularyCard(undefined, newOutcome)
                : {}),
            };
            await database.learningBoxCards.add(card);
            cards.push(card);
            added += 1;
          }
          return { deckId: deck.id, added, reused, practiceAgain };
        },
      ),
  };
}

export function createPersonalLearningEventRepository(
  database = new PersonalLearningDatabase(),
): Omit<LocalRepository<LearningEventV1>, "remove"> {
  return {
    // Gelesen wird tolerant (Regel S-1): Zusatzfelder einer neueren App-Version
    // entfallen, unlesbare Ereignisse bleiben gespeichert und fehlen in der Liste.
    get: async (id) =>
      readOneTolerant(
        learningEventV1Schema,
        await database.learningEvents.get(id),
      ),
    list: async () =>
      readTolerant(
        learningEventV1Schema,
        await database.learningEvents.orderBy("occurredAt").reverse().toArray(),
        "learningEvents",
      ).items,
    put: async (value) => {
      const event = learningEventV1Schema.parse(value);
      await database.transaction("rw", database.learningEvents, async () => {
        const current = await database.learningEvents.get(event.id);
        if (current) {
          if (
            JSON.stringify(readOneTolerant(learningEventV1Schema, current)) !==
            JSON.stringify(event)
          ) {
            throw new Error(
              "Ein gespeichertes Lernereignis darf nicht verändert werden.",
            );
          }
          return;
        }
        await database.learningEvents.add(event);
      });
    },
  };
}

export function createLearningWordProgressRepository(
  database = new PersonalLearningDatabase(),
) {
  return {
    list: async () =>
      readTolerant(
        learningWordProgressSchema,
        await database.learningWordProgress.toArray(),
        "learningWordProgress",
      ).items,
    // Archivwörter (Box 6) sind nie regulär fällig (Regel A-2).
    listDue: async (now = new Date().toISOString()) =>
      readTolerant(
        learningWordProgressSchema,
        await database.learningWordProgress
          .where("dueAt")
          .belowOrEqual(now)
          .toArray(),
        "learningWordProgress",
      ).items.filter((word) => isLearningWordDue(word, now)),
    /** Antworten aller Runden, deren Kennung so beginnt (Vergleich, M24-5). */
    roundEvents: async (roundIdPrefix: string) =>
      readTolerant(
        learningEventV1Schema,
        await database.learningEvents
          .where("roundId")
          .startsWith(roundIdPrefix)
          .toArray(),
        "learningEvents",
      ).items,
    recordAttempt: async (input: {
      words: readonly string[];
      correct: boolean;
      usedHelp: boolean;
      selfCorrected: boolean;
      stage: LearningWordStage;
      roundId: string;
      attemptId: string;
      /** „due“ nur in der fälligen Wiederholung („Trainingswörter heute“). */
      mode?: LearningWordMode;
      /** Erster Versuch an dem Wort in dieser Runde; ohne Angabe: ja. */
      firstAttempt?: boolean;
      /** „choice“ für die Auswahl in der Kontrastrunde; sonst geschrieben. */
      answerMode?: "typed" | "choice";
      now?: string;
    }) => {
      const now = input.now ?? new Date().toISOString();
      const eventIds = await Promise.all(
        input.words.map((word) =>
          learningEventIdentity(
            "learning-word",
            input.roundId,
            input.attemptId,
            wordKey(word),
          ),
        ),
      );
      await database.transaction(
        "rw",
        database.learningWordProgress,
        database.learningEvents,
        async () => {
          for (const [wordIndex, word] of input.words.entries()) {
            const id = learningWordId(word);
            const eventId = eventIds[wordIndex]!;
            if (await database.learningEvents.get(eventId)) continue;
            const stored = await database.learningWordProgress.get(id);
            const current =
              stored === undefined
                ? undefined
                : learningWordProgressSchema.parse(stored);
            const attempt = {
              word,
              correct: input.correct,
              usedHelp: input.usedHelp,
              selfCorrected: input.selfCorrected,
              stage: input.stage,
              now,
              mode: input.mode ?? "free",
              firstAttempt: input.firstAttempt ?? true,
            } as const;
            await database.learningWordProgress.put(
              updateLearningWordProgress(current, attempt),
            );
            await database.learningEvents.add(
              learningEventV1Schema.parse({
                id: eventId,
                learningObjectId: id,
                occurredAt: now,
                source: "learning-word",
                learningArea: "german",
                roundId: input.roundId,
                direction: "prompt-to-answer",
                answerMode: input.answerMode ?? "typed",
                help: input.usedHelp ? "hint" : "none",
                evidence: learningWordEvidence(current, attempt),
                assessment: {
                  knowledge: input.correct ? "correct" : "incorrect",
                  writing:
                    input.answerMode === "choice"
                      ? "not-assessed"
                      : input.correct
                        ? "correct"
                        : "incorrect",
                  selfCorrected: input.selfCorrected,
                },
              }),
            );
          }
        },
      );
    },
  };
}

export function createTypingProgressRepository(
  database = new PersonalLearningDatabase(),
) {
  return {
    list: async () =>
      readTolerant(
        typingProgressSchema,
        await database.typingProgress.toArray(),
        "typingProgress",
      ).items,
    recordAttempt: async (
      lessonId: string,
      stats: TypingStats,
      roundId: string,
      now = new Date().toISOString(),
    ) => {
      const checkedStats = typingStatsSchema.parse(stats);
      const eventId = await learningEventIdentity("typing", roundId, lessonId);
      return database.transaction(
        "rw",
        database.typingProgress,
        database.learningEvents,
        async () => {
          const stored = await database.typingProgress.get(lessonId);
          const current =
            stored === undefined
              ? undefined
              : typingProgressSchema.parse(stored);
          if (await database.learningEvents.get(eventId)) {
            if (!current) throw new Error("Der gespeicherte Lernstand fehlt.");
            return current;
          }
          const progress = updateTypingProgress(
            current,
            lessonId,
            checkedStats,
            now,
          );
          await database.typingProgress.put(progress);
          await database.learningEvents.add(
            learningEventV1Schema.parse({
              id: eventId,
              learningObjectId: `typing:${lessonId}`,
              occurredAt: now,
              source: "typing",
              learningArea: "typing",
              roundId,
              direction: "prompt-to-answer",
              answerMode: "typed",
              help: "none",
              assessment: {
                knowledge: "not-assessed",
                writing: stats.accuracy >= 90 ? "correct" : "incorrect",
                selfCorrected: stats.corrections > 0,
              },
            }),
          );
          return progress;
        },
      );
    },
  };
}

/** Ab diesem Ergebnis in Durchgang 4 gilt die Schreibleistung als richtig (kalibrierbar). */
export const TEXTBOX_WRITING_THRESHOLD = 90;

export function createTextboxRepository(
  database = new PersonalLearningDatabase(),
) {
  // `parse` prüft streng (Schreiben), `read` liest tolerant (Regel S-1).
  const parse = (value: unknown) => textboxSessionSchema.parse(value);
  const read = (value: unknown) => readOneTolerant(textboxSessionSchema, value);
  const readAll = (values: readonly unknown[]) =>
    readTolerant(textboxSessionSchema, values, "textboxSessions").items;
  return {
    listCompleted: async () =>
      readAll(
        await database.textboxSessions
          .where("status")
          .equals("abgeschlossen")
          .toArray(),
      ),
    listByText: async (textId: string) =>
      readAll(
        await database.textboxSessions.where("textId").equals(textId).toArray(),
      ),
    getOpen: async (textId: string) => {
      const open = await database.textboxSessions
        .where("textId")
        .equals(textId)
        .filter((session) => session.status === "laufend")
        .toArray();
      const latest = readAll(open).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      )[0];
      return latest;
    },
    /** Speichert eine laufende Einheit; eine neue ersetzt die alte zum selben Text. */
    saveRound: async (session: TextboxSession) => {
      const checked = parse(session);
      if (checked.status !== "laufend") {
        throw new Error(
          "Nur laufende Einheiten lassen sich zwischenspeichern.",
        );
      }
      await database.transaction("rw", database.textboxSessions, async () => {
        const stored = await database.textboxSessions.get(checked.id);
        if (stored?.status === "abgeschlossen") {
          throw new Error("Abgeschlossene Einheiten sind unveränderlich.");
        }
        const others = await database.textboxSessions
          .where("textId")
          .equals(checked.textId)
          .filter(
            (entry) => entry.status === "laufend" && entry.id !== checked.id,
          )
          .primaryKeys();
        await database.textboxSessions.bulkDelete(others);
        await database.textboxSessions.put(checked);
      });
    },
    discard: async (trainingId: string) => {
      await database.transaction("rw", database.textboxSessions, async () => {
        const stored = await database.textboxSessions.get(trainingId);
        if (!stored) return;
        if (stored.status === "abgeschlossen") {
          throw new Error(
            "Abgeschlossene Einheiten lassen sich nicht verwerfen.",
          );
        }
        await database.textboxSessions.delete(trainingId);
      });
    },
    /** Schließt ab und schreibt in einer Transaktion genau ein Lernereignis. */
    complete: async (session: TextboxSession, now = new Date()) => {
      const checked = parse(session);
      if (
        checked.status !== "abgeschlossen" ||
        checked.finalPercent === undefined
      ) {
        throw new Error("Die Einheit ist noch nicht abgeschlossen.");
      }
      const eventId = await learningEventIdentity("textbox", checked.id);
      await database.transaction(
        "rw",
        database.textboxSessions,
        database.learningEvents,
        async () => {
          const stored = await database.textboxSessions.get(checked.id);
          if (stored?.status === "abgeschlossen") {
            if (JSON.stringify(read(stored)) !== JSON.stringify(checked)) {
              throw new Error("Abgeschlossene Einheiten sind unveränderlich.");
            }
          } else {
            await database.textboxSessions.put(checked);
          }
          if (await database.learningEvents.get(eventId)) return;
          await database.learningEvents.add(
            learningEventV1Schema.parse({
              id: eventId,
              learningObjectId: `textbox:${checked.textId}`,
              occurredAt: now.toISOString(),
              source: "textbox",
              learningArea: "german",
              roundId: checked.id,
              direction: "prompt-to-answer",
              answerMode: "typed",
              help: "none",
              assessment: {
                knowledge: "not-assessed",
                writing:
                  checked.finalPercent! >= TEXTBOX_WRITING_THRESHOLD
                    ? "correct"
                    : "incorrect",
                selfCorrected: false,
              },
            }),
          );
        },
      );
    },
  };
}

function newWordBoxId() {
  return `eigen-${crypto.randomUUID()}`;
}

export type WordBoxLessonImport = {
  /** Alle zu übernehmenden Wörter, falsch geschriebene zuerst. */
  words: string[];
  /** Falsch geschriebene Wörter: werden zusätzlich sofort fällig. */
  errorWords: string[];
  /** Die Runde, aus der die Wörter stammen (nur zur Nachvollziehbarkeit). */
  sourceId: string;
  now?: Date;
};

/** Eigene Wortboxen des Kindes, dauerhaft lokal gespeichert (Plan 2.2, 3.10). */
export function createWordBoxRepository(
  database = new PersonalLearningDatabase(),
) {
  // `parse` prüft streng (Schreiben), `read` liest tolerant (Regel S-1).
  const parse = (value: unknown) => wordBoxSchema.parse(value);
  const read = (value: unknown) => {
    const box = readOneTolerant(wordBoxSchema, value);
    if (!box) throw new Error("Diese Wortbox konnte nicht gelesen werden.");
    return box;
  };
  const ownCount = () =>
    database.wordBoxes.where("kind").equals("eigen").count();
  const load = async (id: string) => {
    const stored = await database.wordBoxes.get(id);
    if (!stored) throw new Error("Diese Wortbox gibt es nicht mehr.");
    return read(stored);
  };
  const assertTitle = (title: string) => {
    if (!isValidWordBoxTitle(title)) {
      throw new Error(
        `Der Titel braucht 1 bis ${WORD_BOX_LIMITS.titleMax} Zeichen.`,
      );
    }
  };
  const assertRoom = async () => {
    if ((await ownCount()) >= WORD_BOX_LIMITS.ownBoxes) {
      throw new Error(
        `Du kannst höchstens ${WORD_BOX_LIMITS.ownBoxes} eigene Wortboxen anlegen.`,
      );
    }
  };

  return {
    list: async () =>
      readTolerant(
        wordBoxSchema,
        await database.wordBoxes.toArray(),
        "wordBoxes",
      ).items,
    create: async (
      title: string,
      words: readonly string[] = [],
      source: WordBoxWordSource = "eigen",
      now = new Date(),
    ) => {
      assertTitle(title);
      const at = now.toISOString();
      return database.transaction("rw", database.wordBoxes, async () => {
        await assertRoom();
        const empty: WordBox = {
          id: newWordBoxId(),
          kind: "eigen",
          title: title.trim(),
          words: [],
          createdAt: at,
          updatedAt: at,
        };
        const box = parse(addWords(empty, words, source, at).box);
        await database.wordBoxes.add(box);
        return box;
      });
    },
    rename: async (id: string, title: string, now = new Date()) => {
      assertTitle(title);
      await database.transaction("rw", database.wordBoxes, async () => {
        const box = await load(id);
        await database.wordBoxes.put(
          parse({ ...box, title: title.trim(), updatedAt: now.toISOString() }),
        );
      });
    },
    addWords: async (
      id: string,
      words: readonly string[],
      source: WordBoxWordSource = "eigen",
      now = new Date(),
    ) =>
      database.transaction("rw", database.wordBoxes, async () => {
        const result = addWords(
          await load(id),
          words,
          source,
          now.toISOString(),
        );
        await database.wordBoxes.put(parse(result.box));
        return { added: result.added, skipped: result.skipped };
      }),
    renameWord: async (
      id: string,
      from: string,
      to: string,
      now = new Date(),
    ) => {
      await database.transaction("rw", database.wordBoxes, async () => {
        const box = await load(id);
        await database.wordBoxes.put(
          parse(renameWord(box, from, to, now.toISOString())),
        );
      });
    },
    removeWord: async (id: string, word: string, now = new Date()) => {
      await database.transaction("rw", database.wordBoxes, async () => {
        const box = await load(id);
        await database.wordBoxes.put(
          parse(removeWord(box, word, now.toISOString())),
        );
      });
    },
    /** Löscht die Wortbox; der Lernstand der Wörter bleibt erhalten. */
    remove: async (id: string) => {
      await database.wordBoxes.delete(id);
    },
    copyCollection: async (collectionId: string, now = new Date()) => {
      const collection = getLearningWordCollection(collectionId);
      if (!collection) throw new Error("Diese Wortbox gibt es nicht.");
      return database.transaction("rw", database.wordBoxes, async () => {
        await assertRoom();
        const box = parse(
          copyCollection(collection, newWordBoxId(), now.toISOString()),
        );
        await database.wordBoxes.add(box);
        return box;
      });
    },
    /**
     * Übernimmt eine Lernwortliste der Lehrkraft (D4) als eigene Wortbox mit dem
     * Titel als Namen. Die Id folgt aus dem Paket (`wordListBoxId`): dasselbe
     * Paket zweimal übernehmen legt keine zweite Wortbox an, sondern ergänzt
     * höchstens neue Wörter. Der Name einer vorhandenen Wortbox bleibt.
     */
    importWordList: async (input: {
      packageId: string;
      title: string;
      words: readonly string[];
      now?: Date;
    }) => {
      assertTitle(input.title);
      const at = (input.now ?? new Date()).toISOString();
      const id = wordListBoxId(input.packageId);
      return database.transaction("rw", database.wordBoxes, async () => {
        const stored = await database.wordBoxes.get(id);
        if (stored) {
          const result = addWords(read(stored), input.words, "eigen", at);
          if (result.added.length > 0) {
            await database.wordBoxes.put(parse(result.box));
          }
          return {
            box: result.box,
            existed: true,
            added: result.added.length,
            skipped: result.skipped.length,
          };
        }
        await assertRoom();
        const empty: WordBox = {
          id,
          kind: "eigen",
          title: input.title.trim(),
          words: [],
          createdAt: at,
          updatedAt: at,
        };
        const result = addWords(empty, input.words, "eigen", at);
        const box = parse(result.box);
        await database.wordBoxes.add(box);
        return {
          box,
          existed: false,
          added: result.added.length,
          skipped: result.skipped.length,
        };
      });
    },
    /**
     * Legt „Aus dem Unterricht“ an bzw. ergänzt sie und setzt die falsch
     * geschriebenen Wörter fällig (Plan 2.8). Alles in einer Transaktion, ohne
     * Lernereignis. Ist die Wortbox voll, gehen die Fehlerwörter vor.
     */
    importFromLesson: async (input: WordBoxLessonImport) => {
      const now = (input.now ?? new Date()).toISOString();
      const ordered = [...input.errorWords, ...input.words];
      return database.transaction(
        "rw",
        database.wordBoxes,
        database.learningWordProgress,
        async () => {
          const stored = await database.wordBoxes.get(UNTERRICHT_BOX_ID);
          const box: WordBox = stored
            ? read(stored)
            : {
                id: UNTERRICHT_BOX_ID,
                kind: "unterricht",
                title: UNTERRICHT_BOX_TITLE,
                words: [],
                createdAt: now,
                updatedAt: now,
              };
          const result = addWords(box, ordered, "laufdiktat", now);
          await database.wordBoxes.put(parse(result.box));

          const inBox = new Set(result.box.words.map((w) => wordKey(w.text)));
          const taken = (word: string) => inBox.has(wordKey(word));
          const added = [
            ...new Map(
              input.words.filter(taken).map((word) => [wordKey(word), word]),
            ).values(),
          ];
          // Voll heißt: gültige Wörter passten nicht mehr hinein.
          const full = input.words.some(
            (word) => isValidWordBoxWord(word) && !taken(word),
          );

          for (const word of input.errorWords.filter(taken)) {
            const id = learningWordId(word);
            const current = await database.learningWordProgress.get(id);
            await database.learningWordProgress.put(
              learningWordProgressSchema.parse(
                current
                  ? { ...current, box: 1, dueAt: now }
                  : {
                      id,
                      word: word.normalize("NFC").trim(),
                      stage: 1,
                      box: 1,
                      dueAt: now,
                      attempts: 0,
                      incorrectAttempts: 0,
                      helpUses: 0,
                      lastPracticedAt: now,
                    },
              ),
            );
          }
          return { added, full };
        },
      );
    },
  };
}

/** Abgeschlossene Runden des Wortspeichers; sie sind unveränderlich. */
export function createWordRoundRepository(
  database = new PersonalLearningDatabase(),
) {
  // `parse` prüft streng (Schreiben), `readAll` liest tolerant (Regel S-1).
  const parse = (value: unknown) => wordRoundSchema.parse(value);
  const readAll = (values: readonly unknown[]) =>
    readTolerant(wordRoundSchema, values, "wordRounds").items;
  return {
    list: async () => readAll(await database.wordRounds.toArray()),
    listByBox: async (boxId: string) =>
      readAll(await database.wordRounds.where("boxId").equals(boxId).toArray()),
    /** Idempotent über die Id; gleiche Id mit anderem Inhalt wirft. */
    save: async (round: WordRoundRecord) => {
      const checked = parse(round);
      await database.transaction("rw", database.wordRounds, async () => {
        const stored = await database.wordRounds.get(checked.id);
        if (stored) {
          if (
            JSON.stringify(readOneTolerant(wordRoundSchema, stored)) !==
            JSON.stringify(checked)
          ) {
            throw new Error("Abgeschlossene Runden sind unveränderlich.");
          }
          return;
        }
        await database.wordRounds.add(checked);
      });
    },
  };
}
