import type { PersonalBackupDevice } from "../domain/personal-backup";
import { dungeonRepository } from "./dungeon";
import { ownCompanionRepository } from "./own-companion";
import type { PersonalBackupRestoreResult } from "./personal-backup";

type DeviceEntry = {
  snapshot(): string | null;
  read(text: string | null): unknown;
  restore(text: string): boolean;
};

function deviceEntry<T>(repository: {
  snapshot(): string | null;
  read(text: string | null): T | null;
  save(value: T): void;
}): DeviceEntry {
  return {
    snapshot: repository.snapshot,
    read: repository.read,
    restore(text) {
      const value = repository.read(text);
      if (value === null) return false;
      repository.save(value);
      return true;
    },
  };
}

const ENTRIES = {
  companion: deviceEntry(ownCompanionRepository),
  dungeon: deviceEntry(dungeonRepository),
} as const satisfies Record<keyof PersonalBackupDevice, DeviceEntry>;

const NAMES = Object.keys(ENTRIES) as (keyof typeof ENTRIES)[];

/** Lesbare Einträge dieses Geräts; Unlesbares bleibt nur auf dem Gerät. */
export function readDeviceEntries(): PersonalBackupDevice {
  const device: Record<string, unknown> = {};
  for (const name of NAMES) {
    const value = ENTRIES[name].read(ENTRIES[name].snapshot());
    if (value !== null) device[name] = value;
  }
  return device as PersonalBackupDevice;
}

/**
 * Füllt nur leere Plätze. Ein vorhandener Eintrag bleibt: Eine alte Sicherung
 * soll weder das Wesen zurücksetzen noch ausgegebene Münzen zurückbringen.
 */
export function restoreDeviceEntries(
  device: PersonalBackupDevice | undefined,
  result: PersonalBackupRestoreResult,
): PersonalBackupRestoreResult {
  const next = {
    ...result,
    conflicts: [...result.conflicts],
    skipped: [...result.skipped],
  };
  for (const name of NAMES) {
    const incoming = device?.[name];
    if (incoming === undefined) continue;
    const entry = ENTRIES[name];
    const text = JSON.stringify(incoming);
    const current = entry.snapshot();
    if (current !== null) {
      if (
        JSON.stringify(entry.read(current)) === JSON.stringify(entry.read(text))
      )
        next.unchanged += 1;
      else next.conflicts.push({ collection: name, id: name });
    } else if (entry.restore(text)) {
      next.added += 1;
    } else {
      next.skipped.push({ table: name, id: name });
    }
  }
  return next;
}
