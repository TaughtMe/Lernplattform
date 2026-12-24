// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { defaultCompanion } from "../domain/companion/own-companion";
import {
  parsePersonalLearningBackup,
  serializePersonalLearningBackup,
} from "../domain/personal-backup";
import {
  buildPersonalBackup,
  restorePersonalBackupFromFile,
} from "../integrations/backup/personal-backup-storage";
import { DUNGEON_KEY } from "./local-data-boundaries";
import { OWN_COMPANION_KEY, ownCompanionRepository } from "./own-companion";
import { serializePersonalLearningBackupFromDatabase } from "./personal-backup";
import { PersonalLearningDatabase } from "./personal-learning-events";

const database = () =>
  new PersonalLearningDatabase(`device-backup-${crypto.randomUUID()}`);
const file = (text: string) => new File([text], "sicherung.json");
const companion = (name: string) => ({ ...defaultCompanion("kind-1"), name });

describe("Tintenwesen und Dungeon in der Sicherungsdatei", () => {
  beforeEach(() => window.localStorage.clear());

  it("bringt das Wesen auf ein leeres Gerät zurück", async () => {
    ownCompanionRepository.save(companion("Funke"));
    const backup = await buildPersonalBackup(database());
    expect(backup.schemaVersion).toBe(3);
    const text = serializePersonalLearningBackup(backup);
    window.localStorage.clear();

    const result = await restorePersonalBackupFromFile(file(text), database());

    expect(result.added).toBe(1);
    expect(
      ownCompanionRepository.read(ownCompanionRepository.snapshot()),
    ).toEqual(companion("Funke"));
  });

  it("lässt ein vorhandenes Wesen stehen", async () => {
    ownCompanionRepository.save(companion("Alt"));
    const text = serializePersonalLearningBackup(
      await buildPersonalBackup(database()),
    );
    ownCompanionRepository.save(companion("Neu"));

    const result = await restorePersonalBackupFromFile(file(text), database());

    expect(result.conflicts).toEqual([
      { collection: "companion", id: "companion" },
    ]);
    expect(window.localStorage.getItem(OWN_COMPANION_KEY)).toContain("Neu");
  });

  it("überspringt einen unlesbaren Dungeon-Stand und zählt ihn", async () => {
    const backup = await buildPersonalBackup(database());
    const text = JSON.stringify({
      ...backup,
      schemaVersion: 3,
      device: { dungeon: { falsch: true } },
    });

    const result = await restorePersonalBackupFromFile(file(text), database());

    expect(result.skipped).toEqual([{ table: "dungeon", id: "dungeon" }]);
    expect(window.localStorage.getItem(DUNGEON_KEY)).toBeNull();
  });

  it("bleibt ohne Geräteeinträge bei Version 2", async () => {
    const backup = await buildPersonalBackup(database());
    expect(backup.schemaVersion).toBe(2);
    expect(parsePersonalLearningBackup(backup)).not.toHaveProperty("device");
  });

  it("gibt den Namen des Wesens nicht an den Cloud-Abgleich", async () => {
    ownCompanionRepository.save(companion("Funke"));
    expect(
      await serializePersonalLearningBackupFromDatabase(database()),
    ).not.toContain("Funke");
  });
});
