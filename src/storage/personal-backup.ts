import type {
  PersonalLearningBackup,
  PersonalBackupRecoveryRecord,
} from "../domain/personal-backup";
import {
  createPersonalLearningBackup,
  personalBackupTableSchemas,
  personalLearningBackupSchema,
  personalBackupRecoveryKey,
  personalBackupRecoveryRecordSchema,
  readPersonalBackupRows,
  readPersonalLearningBackup,
  readPersonalLearningBackupText,
  serializePersonalLearningBackup,
  type PersonalBackupReadResult,
} from "../domain/personal-backup";
import type {
  LearningBoxCard,
  LearningBoxDeck,
  LearningBoxSourceLink,
} from "../domain/learning-box";
import { furtherLevel, practiceLevelSchema } from "../domain/practice-level";
import { readOneTolerant } from "../domain/tolerant-read";
import type { QuarantinedRecord } from "../domain/tolerant-read";
import { WORD_BOX_LIMITS, wordKey, type WordBox } from "../domain/word-box";
import { PersonalLearningDatabase } from "./personal-learning-events";

type PersonalBackupTableName = keyof typeof personalBackupTableSchemas;

export type PersonalBackupRestoreConflict = {
  collection:
    | "learningEvents"
    | "learningBoxDecks"
    | "learningBoxFolders"
    | "learningBoxCards"
    | "learningWordProgress"
    | "typingProgress"
    | "textboxSessions"
    | "wordBoxes"
    | "wordRounds"
    | "practiceLevels";
  id: string;
};

export type PersonalBackupRestoreResult = {
  added: number;
  updated: number;
  unchanged: number;
  conflicts: PersonalBackupRestoreConflict[];
  /** Einzelne Datensätze der Sicherung, die nicht lesbar waren und nicht eingespielt wurden. */
  skipped: QuarantinedRecord[];
  /** Originale bleiben separat gespeichert und werden erneut mitgesichert. */
  recoveryRetained: number;
};

function sourceLinkKey(link: LearningBoxSourceLink) {
  return [
    link.source.kind,
    link.source.sourceId ?? "",
    link.source.classId ?? "",
    link.itemId,
  ].join("\u001f");
}

function mergeSourceLinks(
  left: readonly LearningBoxSourceLink[] | undefined,
  right: readonly LearningBoxSourceLink[] | undefined,
) {
  const merged = new Map<string, LearningBoxSourceLink>();
  for (const link of [...(left ?? []), ...(right ?? [])]) {
    const key = sourceLinkKey(link);
    const current = merged.get(key);
    if (!current || link.revision > current.revision) merged.set(key, link);
  }
  return [...merged.values()];
}

function mergeCardSources(
  current: LearningBoxCard,
  incoming: LearningBoxCard,
): LearningBoxCard {
  const links = mergeSourceLinks(current.sourceLinks, incoming.sourceLinks);
  return links.length > 0 ? { ...current, sourceLinks: links } : current;
}

function withoutSourceLinks(card: LearningBoxCard) {
  const content = { ...card };
  delete content.sourceLinks;
  return content;
}

/**
 * Gleiche Id: Wörter beider Stände vereinigen (über `wordKey`), Titel und
 * Zeitstempel vom neueren Stand. Über der Wortgrenze gibt es keine Mischung.
 */
function mergeWordBoxes(current: WordBox, incoming: WordBox): WordBox | null {
  const known = new Set(current.words.map((word) => wordKey(word.text)));
  const words = [
    ...current.words,
    ...incoming.words.filter((word) => !known.has(wordKey(word.text))),
  ];
  if (words.length > WORD_BOX_LIMITS.wordsPerBox) return null;
  const newer = incoming.updatedAt > current.updatedAt ? incoming : current;
  return {
    ...current,
    title: newer.title,
    updatedAt: newer.updatedAt,
    createdAt:
      incoming.createdAt < current.createdAt
        ? incoming.createdAt
        : current.createdAt,
    words,
  };
}

function sameJson(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

/**
 * Gespeicherten Datensatz so lesen wie die Sicherung: Zusatzfelder einer neueren
 * App-Version zählen beim Vergleich nicht. Unlesbare bleiben, wie sie sind.
 */
function stored<T>(table: PersonalBackupTableName, value: T) {
  return readOneTolerant(personalBackupTableSchemas[table], value) ?? value;
}

function withoutFolder(deck: LearningBoxDeck) {
  const next = { ...deck };
  delete next.folderId;
  return next;
}

function recoveryPayload(
  stored: PersonalBackupRecoveryRecord & { id: string },
) {
  const record: Record<string, unknown> = { ...stored };
  delete record["id"];
  return personalBackupRecoveryRecordSchema.parse(record);
}

export async function exportPersonalLearningBackup(
  database = new PersonalLearningDatabase(),
  exportedAt = new Date().toISOString(),
): Promise<PersonalLearningBackup> {
  const tables = Object.keys(
    personalBackupTableSchemas,
  ) as PersonalBackupTableName[];
  // Ein gemeinsamer Lesestand verhindert Sicherungen aus halb geschriebenen
  // Ordner-/Stapeländerungen. Originale werden nur in der Sicherung ergänzt.
  return database.transaction(
    "r",
    [...tables.map((table) => database.table(table)), database.backupRecovery],
    async () => {
      const data: Record<string, unknown[]> = {};
      const recovery: PersonalBackupRecoveryRecord[] = [];
      for (const table of tables) {
        const read = readPersonalBackupRows(
          table,
          await database.table(table).toArray(),
        );
        data[table] = read.items;
        recovery.push(...read.recovery);
      }
      for (const stored of await database.backupRecovery.toArray()) {
        recovery.push(recoveryPayload(stored));
      }
      return createPersonalLearningBackup(
        personalLearningBackupSchema.shape.data.parse(data),
        exportedAt,
        recovery,
      );
    },
  );
}

export async function serializePersonalLearningBackupFromDatabase(
  database = new PersonalLearningDatabase(),
  exportedAt = new Date().toISOString(),
) {
  return serializePersonalLearningBackup(
    await exportPersonalLearningBackup(database, exportedAt),
  );
}

export async function restorePersonalLearningBackup(
  value: unknown,
  database = new PersonalLearningDatabase(),
): Promise<PersonalBackupRestoreResult> {
  return restorePersonalLearningBackupRead(
    readPersonalLearningBackup(value),
    database,
  );
}

/** Spielt eine bereits tolerant gelesene Sicherung ein (Regel S-1, S-2). */
export async function restorePersonalLearningBackupRead(
  { backup, skipped }: PersonalBackupReadResult,
  database = new PersonalLearningDatabase(),
): Promise<PersonalBackupRestoreResult> {
  const result: PersonalBackupRestoreResult = {
    added: 0,
    updated: 0,
    unchanged: 0,
    conflicts: [],
    skipped: [...skipped],
    recoveryRetained: backup.recovery.length,
  };

  await database.transaction(
    "rw",
    [
      database.learningEvents,
      database.learningBoxDecks,
      database.learningBoxFolders,
      database.learningBoxCards,
      database.learningWordProgress,
      database.typingProgress,
      database.textboxSessions,
      database.wordBoxes,
      database.wordRounds,
      database.practiceLevels,
      database.backupRecovery,
    ],
    async () => {
      const existingRecovery = new Set(
        (await database.backupRecovery.toArray()).map((record) =>
          personalBackupRecoveryKey(recoveryPayload(record)),
        ),
      );
      // Ein neuerer eingehender Lernstand darf unbekannte lokale Zusatzdaten
      // nicht beim folgenden put() überschreiben. Auch diese Originale sichern.
      const recovery = [...backup.recovery];
      for (const table of Object.keys(
        personalBackupTableSchemas,
      ) as PersonalBackupTableName[]) {
        recovery.push(
          ...readPersonalBackupRows(
            table,
            await database.table(table).toArray(),
          ).recovery,
        );
      }
      for (const record of recovery) {
        const key = personalBackupRecoveryKey(record);
        if (!existingRecovery.has(key)) {
          await database.backupRecovery.add({
            ...record,
            id: crypto.randomUUID(),
          });
          existingRecovery.add(key);
        }
      }
      result.recoveryRetained = existingRecovery.size;
      for (const event of backup.data.learningEvents) {
        const current = await database.learningEvents.get(event.id);
        if (!current) {
          await database.learningEvents.add(event);
          result.added += 1;
        } else if (sameJson(stored("learningEvents", current), event)) {
          result.unchanged += 1;
        } else {
          result.conflicts.push({
            collection: "learningEvents",
            id: event.id,
          });
        }
      }

      for (const folder of backup.data.learningBoxFolders) {
        const current = await database.learningBoxFolders.get(folder.id);
        if (!current) {
          await database.learningBoxFolders.add(folder);
          result.added += 1;
        } else if (sameJson(stored("learningBoxFolders", current), folder)) {
          result.unchanged += 1;
        } else if (folder.updatedAt > current.updatedAt) {
          await database.learningBoxFolders.put(folder);
          result.updated += 1;
        } else {
          result.conflicts.push({
            collection: "learningBoxFolders",
            id: folder.id,
          });
        }
      }

      // Stapel in einem Ordner, den es nicht gibt, wären auf der Startseite
      // unsichtbar: Die Zuordnung entfällt, der Stapel liegt dann lose.
      const folderIds = new Set(
        await database.learningBoxFolders.toCollection().primaryKeys(),
      );
      for (const incoming of backup.data.learningBoxDecks) {
        const deck =
          incoming.folderId && !folderIds.has(incoming.folderId)
            ? withoutFolder(incoming)
            : incoming;
        const current = await database.learningBoxDecks.get(deck.id);
        if (!current) {
          await database.learningBoxDecks.add(deck);
          result.added += 1;
        } else if (sameJson(stored("learningBoxDecks", current), deck)) {
          result.unchanged += 1;
        } else if (deck.updatedAt > current.updatedAt) {
          await database.learningBoxDecks.put(deck);
          result.updated += 1;
        } else {
          result.conflicts.push({
            collection: "learningBoxDecks",
            id: deck.id,
          });
        }
      }

      for (const card of backup.data.learningBoxCards) {
        const current = await database.learningBoxCards.get(card.id);
        if (!current) {
          await database.learningBoxCards.add(card);
          result.added += 1;
          continue;
        }

        const mergedCurrent = mergeCardSources(current, card);
        const sourceChanged = !sameJson(
          current.sourceLinks ?? [],
          mergedCurrent.sourceLinks ?? [],
        );
        const localProgressIsNewer =
          current.lastReviewed > card.lastReviewed ||
          current.updatedAt > card.updatedAt;
        const incomingProgressIsNewer =
          card.lastReviewed > current.lastReviewed &&
          card.updatedAt >= current.updatedAt;

        if (sameJson(stored("learningBoxCards", current), card)) {
          result.unchanged += 1;
        } else if (incomingProgressIsNewer && !localProgressIsNewer) {
          const nextCard = { ...card };
          if (mergedCurrent.sourceLinks) {
            nextCard.sourceLinks = mergedCurrent.sourceLinks;
          }
          await database.learningBoxCards.put(nextCard);
          result.updated += 1;
        } else if (sourceChanged) {
          await database.learningBoxCards.put(mergedCurrent);
          result.updated += 1;
          if (
            !sameJson(withoutSourceLinks(current), withoutSourceLinks(card)) &&
            !incomingProgressIsNewer
          ) {
            result.conflicts.push({
              collection: "learningBoxCards",
              id: card.id,
            });
          }
        } else {
          result.conflicts.push({
            collection: "learningBoxCards",
            id: card.id,
          });
        }
      }

      for (const progress of backup.data.learningWordProgress) {
        const current = await database.learningWordProgress.get(progress.id);
        if (!current) {
          await database.learningWordProgress.add(progress);
          result.added += 1;
        } else if (
          sameJson(stored("learningWordProgress", current), progress)
        ) {
          result.unchanged += 1;
        } else if (progress.lastPracticedAt > current.lastPracticedAt) {
          await database.learningWordProgress.put(progress);
          result.updated += 1;
        } else {
          result.conflicts.push({
            collection: "learningWordProgress",
            id: progress.id,
          });
        }
      }

      for (const progress of backup.data.typingProgress) {
        const current = await database.typingProgress.get(progress.id);
        if (!current) {
          await database.typingProgress.add(progress);
          result.added += 1;
        } else if (sameJson(stored("typingProgress", current), progress)) {
          result.unchanged += 1;
        } else if (progress.lastPracticedAt > current.lastPracticedAt) {
          await database.typingProgress.put(progress);
          result.updated += 1;
        } else {
          result.conflicts.push({
            collection: "typingProgress",
            id: progress.id,
          });
        }
      }

      for (const session of backup.data.textboxSessions) {
        const current = await database.textboxSessions.get(session.id);
        if (!current) {
          await database.textboxSessions.add(session);
          result.added += 1;
        } else if (sameJson(stored("textboxSessions", current), session)) {
          result.unchanged += 1;
        } else if (
          current.status === "abgeschlossen" &&
          session.status === "abgeschlossen"
        ) {
          // Zwei abgeschlossene Einheiten sind unveränderlich: Inhalt weicht ab.
          result.conflicts.push({
            collection: "textboxSessions",
            id: session.id,
          });
        } else if (
          session.status === "abgeschlossen" ||
          (current.status === "laufend" &&
            session.updatedAt > current.updatedAt)
        ) {
          await database.textboxSessions.put(session);
          result.updated += 1;
        } else {
          // Lokal ist abgeschlossen oder neuer: nichts zu tun.
          result.unchanged += 1;
        }
      }

      for (const box of backup.data.wordBoxes) {
        const current = await database.wordBoxes.get(box.id);
        if (!current) {
          await database.wordBoxes.add(box);
          result.added += 1;
        } else if (sameJson(stored("wordBoxes", current), box)) {
          result.unchanged += 1;
        } else {
          const merged = mergeWordBoxes(current, box);
          if (!merged) {
            result.conflicts.push({ collection: "wordBoxes", id: box.id });
          } else if (sameJson(current, merged)) {
            result.unchanged += 1;
          } else {
            await database.wordBoxes.put(merged);
            result.updated += 1;
          }
        }
      }

      for (const round of backup.data.wordRounds) {
        const current = await database.wordRounds.get(round.id);
        if (!current) {
          await database.wordRounds.add(round);
          result.added += 1;
        } else if (sameJson(stored("wordRounds", current), round)) {
          result.unchanged += 1;
        } else {
          // Abgeschlossene Runden sind unveränderlich: Inhalt weicht ab.
          result.conflicts.push({ collection: "wordRounds", id: round.id });
        }
      }

      for (const level of backup.data.practiceLevels) {
        const current = readOneTolerant(
          practiceLevelSchema,
          await database.practiceLevels.get(level.id),
        );
        // Der weitere Schritt gilt; ein älterer Stand stuft nie zurück.
        if (!current) {
          await database.practiceLevels.put(level);
          result.added += 1;
        } else if (
          sameJson(current, level) ||
          furtherLevel(current, level) === current
        ) {
          result.unchanged += 1;
        } else {
          await database.practiceLevels.put(level);
          result.updated += 1;
        }
      }
    },
  );

  return result;
}

export async function restorePersonalLearningBackupText(
  text: string,
  database = new PersonalLearningDatabase(),
) {
  return restorePersonalLearningBackupRead(
    readPersonalLearningBackupText(text),
    database,
  );
}
