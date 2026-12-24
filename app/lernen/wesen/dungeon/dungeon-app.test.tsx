import "fake-indexeddb/auto";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NEW_DUNGEON,
  type DungeonProgress,
} from "../../../../src/domain/companion/dungeon/progress";
import { TEST_WORDS } from "../../../../src/domain/companion/dungeon/test-player";
import { createRandomLearnerProfile } from "../../../../src/domain/learner-profile";
import { dungeonRepository } from "../../../../src/storage/dungeon";
import { learnerProfileRepository } from "../../../../src/storage/learner-profile";
import { ownCompanionRepository } from "../../../../src/storage/own-companion";
import {
  PersonalLearningDatabase,
  createLearningWordProgressRepository,
} from "../../../../src/storage/personal-learning-events";
import { DungeonApp } from "./dungeon-app";

const words = TEST_WORDS;
const stored = () => dungeonRepository.read(dungeonRepository.snapshot())!;
const show = () => render(<DungeonApp words={words} packageTitles={{}} />);

async function practise(count: number) {
  const store = createLearningWordProgressRepository();
  for (const { word } of words.slice(0, count)) {
    await store.recordAttempt({
      words: [word],
      correct: true,
      usedHelp: false,
      selfCorrected: false,
      stage: 4,
      roundId: "ueben",
      attemptId: word,
    });
  }
}

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  learnerProfileRepository.save(createRandomLearnerProfile());
});

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  const database = new PersonalLearningDatabase();
  await database.learningEvents.clear();
  await database.learningWordProgress.clear();
  database.close();
});

describe("Dungeon", () => {
  it("bleibt zu, solange das Wesen im Ei ist", async () => {
    show();
    expect(await screen.findByText(/noch im Ei/)).toBeVisible();
    expect(screen.queryByRole("button", { name: /Lauf starten/ })).toBeNull();
  });

  it("speichert Antworten als Lernstand, bringt damit aber keine Münzen", async () => {
    const user = userEvent.setup();
    await practise(12);
    show();
    expect(await screen.findByText("1 Münze")).toBeVisible();
    await user.click(screen.getByText("Mit einem Code spielen"));
    const code = screen.getByLabelText(/Code vom Ende/);
    await user.type(code, "AB0");
    await user.click(screen.getByRole("button", { name: /Diesen Dungeon/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Ein Code hat 4");
    await user.clear(code);
    await user.type(code, "ab23");
    await user.click(screen.getByRole("button", { name: /Diesen Dungeon/ }));
    expect(stored()).toMatchObject({ freeRunUsed: true, spent: [] });

    // Ein Raum mit Schreibaufgabe, damit die Antwort im Lernstand landet.
    act(() => {
      const progress = stored();
      const map = progress.run!.map;
      const [first] = map.stations[0]!;
      dungeonRepository.save({
        ...progress,
        run: {
          ...progress.run!,
          map: {
            ...map,
            stations: [
              [{ ...first, form: "write" } as typeof first],
              ...map.stations.slice(1),
            ] as unknown as typeof map.stations,
          },
        },
      });
    });
    await user.click(screen.getByRole("button", { name: /3 Aufgaben/ }));
    const { task } = stored().run!;
    await user.click(screen.getByRole("button", { name: /Verdecken/ }));
    expect(screen.queryByText(task!.word)).toBeNull();
    const field = screen.getByRole("textbox", { name: "Schreib das Wort" });
    expect(field).toHaveFocus();
    await user.type(field, "falsch{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("Du hast „falsch“");
    const store = createLearningWordProgressRepository();
    await waitFor(async () => {
      const [event] = await store.roundEvents("dungeon-");
      expect(event).toMatchObject({
        learningObjectId: task!.wordId,
        assessment: { writing: "incorrect" },
      });
    });
    const progress = await store.list();
    expect(progress.find(({ id }) => id === task!.wordId)?.box).toBe(1);

    // Neu geöffnet geht es an derselben Stelle weiter.
    cleanup();
    show();
    expect(await screen.findByText(/Aufgabe 1 von 3/)).toBeVisible();
  });

  it("legt den Fund aus der Truhe an und nimmt danach eine Münze", async () => {
    const user = userEvent.setup();
    await practise(12);
    const view = show();
    await user.click(await screen.findByRole("button", { name: /Lauf start/ }));
    act(() => {
      const progress: DungeonProgress = stored();
      dungeonRepository.save({
        ...progress,
        run: { ...progress.run!, phase: "chest", chest: ["kopf-krone"] },
      });
    });
    await user.click(screen.getByRole("button", { name: /Krone/ }));
    expect(stored().treasures).toEqual(["kopf-krone"]);
    expect(
      ownCompanionRepository.read(ownCompanionRepository.snapshot())?.look
        .addons,
    ).toMatchObject({ kopf: "kopf-krone" });
    await user.click(screen.getByRole("button", { name: "Fertig" }));
    await user.click(screen.getByRole("button", { name: /1 Münze betreten/ }));
    expect(stored().spent).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Lauf abbrechen" }));
    await user.click(screen.getByRole("button", { name: "Ja, abbrechen" }));
    expect(stored().run).toBeNull();
    expect(screen.getByText("0 Münzen")).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Münzen verdienen/ }),
    ).toHaveAttribute("href", "/frei/german/kernwoerter");
    view.unmount();
  });

  it("lässt nach einer Niederlage neu kämpfen und trifft den gewählten Gegner", async () => {
    const user = userEvent.setup();
    await practise(12);
    show();
    await user.click(await screen.findByRole("button", { name: /Lauf start/ }));
    act(() => {
      const progress = stored();
      dungeonRepository.save({
        ...progress,
        run: {
          ...progress.run!,
          phase: "fight-lost",
          door: { type: "fight", monsters: ["spanling", "spanling"] },
        },
      });
    });
    expect(screen.getByText(/Beim nächsten Versuch/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Noch einmal/ }));

    const enemies = () => screen.queryAllByRole("button", { name: /^Plant/ });
    expect(enemies()).toHaveLength(2);
    await user.click(enemies()[1]!);
    expect(enemies()[1]).toHaveAttribute("aria-pressed", "true");
    const life = () => stored().run!.battle!.enemies.map(({ hp }) => hp);
    const [first, second] = life() as [number, number];

    // Solange die Aufgabe offen ist, steht das Ziel fest.
    await user.click(screen.getByRole("button", { name: /Klecks/ }));
    expect(enemies()).toHaveLength(0);
    // Der Satz macht die Lücke eindeutig: „Ra_“ allein wäre Rad oder Rat.
    const { solution, sentence, word, spot } = stored().run!.task!;
    const start = sentence.indexOf(word);
    expect(document.body).toHaveTextContent(
      `${sentence.slice(0, start + spot.index)}Lücke${sentence.slice(start + spot.index + spot.letters.length)}`,
    );
    await user.click(screen.getByRole("button", { name: solution }));
    expect(life()).toEqual([first, second - 2]);
  });

  it("meldet einen gesperrten Speicher, statt still weiterzuspielen", async () => {
    const user = userEvent.setup();
    await practise(12);
    dungeonRepository.save(NEW_DUNGEON);
    show();
    const start = await screen.findByRole("button", { name: /Lauf start/ });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("voll");
    });
    await user.click(start);
    expect(screen.getByRole("alert")).toHaveTextContent("nicht gespeichert");
  });
});
