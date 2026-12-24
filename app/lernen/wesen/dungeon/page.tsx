import type { Metadata } from "next";
import { dungeonWords } from "../../../../src/domain/companion/dungeon/words";
import { deliveredCorePackages } from "../../../../src/domain/core-content";
import { isCoreWordsPackage } from "../../../../src/domain/core-word-practice";
import { DungeonApp } from "./dungeon-app";

export const metadata: Metadata = { title: "Dungeon" };

export default function Page() {
  const packages = deliveredCorePackages().filter(isCoreWordsPackage);
  return (
    <DungeonApp
      words={dungeonWords(packages)}
      packageTitles={Object.fromEntries(
        packages.map(({ id, title }) => [id, title]),
      )}
    />
  );
}
