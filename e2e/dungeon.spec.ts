import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fixtures";

/**
 * Ein ganzer Lauf durch den Dungeon mit Kernwörtern. Der gespeicherte Stand
 * verrät dem Test nur die Lösung; bedient wird allein die Oberfläche.
 */
const DUNGEON_KEY = "lernraum:personal:dungeon:v1";

type StoredRun = {
  phase: string;
  station: number;
  task: { form: string; solution: string } | null;
  result: object | null;
};

const storedRun = (page: Page) =>
  page.evaluate(
    (key) =>
      (JSON.parse(localStorage.getItem(key) ?? "{}").run ??
        null) as StoredRun | null,
    DUNGEON_KEY,
  );

/** Zehn richtige Kernwörter: Das Wesen schlüpft, eine Münze ist verdient. */
async function practise(page: Page) {
  await page.goto("/lernen/wesen/dungeon");
  await expect(page.getByText(/noch im Ei/)).toBeVisible();
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("lernraum:personal:v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("learningEvents", "readwrite");
    for (let index = 0; index < 10; index += 1) {
      transaction.objectStore("learningEvents").put({
        id: `vorher-${index}`,
        learningObjectId: `wort-${index}`,
        occurredAt: new Date(Date.now() - 86_400_000 + index).toISOString(),
        source: "learning-word",
        learningArea: "german",
        roundId: "vorher",
        direction: "prompt-to-answer",
        answerMode: "typed",
        help: "none",
        assessment: {
          knowledge: "correct",
          writing: "correct",
          selfCorrected: false,
        },
      });
    }
    await new Promise((resolve) => (transaction.oncomplete = resolve));
    database.close();
  });
  await page.reload();
}

async function expectAccessible(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}

async function answer(page: Page, run: StoredRun) {
  const { form, solution } = run.task!;
  if (form === "gap" || form === "strategy") {
    await page.getByRole("button", { name: solution, exact: true }).click();
    return;
  }
  await page.getByRole("button", { name: "Verdecken und schreiben" }).click();
  await page.getByRole("textbox", { name: "Schreib das Wort" }).fill(solution);
  await page.keyboard.press("Enter");
}

async function step(page: Page, run: StoredRun) {
  switch (run.phase) {
    case "doors":
      await page
        .getByRole("button", { name: /Aufgaben|Wächter/ })
        .first()
        .click();
      return;
    case "room":
    case "fight-challenge":
      if (run.result) {
        await page.getByRole("button", { name: /^(Weiter|Halb)/ }).click();
      } else await answer(page, run);
      return;
    case "fight-cards": {
      const cards = page.getByRole("button", {
        name: /Aufgabe: /,
        disabled: false,
      });
      if ((await cards.count()) > 0) await cards.last().click();
      else await page.getByRole("button", { name: "Runde beenden" }).click();
      return;
    }
    case "fight-lost":
      await page.getByRole("button", { name: "Noch einmal kämpfen" }).click();
      return;
    default:
      await page
        .getByRole("button")
        .filter({ has: page.locator("b") })
        .first()
        .click();
  }
}

test.describe("Dungeon", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(async ({ context, baseURL }) => {
    await context.addCookies([
      { name: "lernraum-vorschau", value: "1", url: baseURL! },
    ]);
  });

  test("a run leads through rooms and the guardian to a treasure that stays", async ({
    page,
  }) => {
    test.slow();
    await practise(page);
    await expect(page.getByText("1 Münze", { exact: true })).toBeVisible();
    await page.getByText("Deine Karten").click();
    await expectAccessible(page);
    await page.getByRole("button", { name: /Ersten Lauf starten/ }).click();

    const checked = new Set<string>();
    await expect(async () => {
      expect((await storedRun(page))?.phase).toBe("doors");
    }).toPass();
    for (let count = 0; count < 300; count += 1) {
      const run = (await storedRun(page))!;
      if (run.phase === "done") break;
      if (!checked.has(run.phase)) {
        checked.add(run.phase);
        await expectAccessible(page);
      }
      if (run.phase === "room" && !checked.has("neu geladen")) {
        // Der Lauf übersteht das Neuladen.
        checked.add("neu geladen");
        await page.reload();
        await expect(page.getByText(/Aufgabe 1 von 3/)).toBeVisible();
      }
      await step(page, run);
    }
    expect([...checked]).toEqual(
      expect.arrayContaining(["doors", "room", "fight-cards", "chest"]),
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Dungeon geschafft" }),
    ).toBeVisible();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Fertig" }).click();
    await expect(page.getByText(/Die Truhe von heute/)).toBeVisible();
    // Der freie Lauf hat keine Münze gekostet, und der Dungeon bringt keine.
    await expect(page.getByText("1 Münze", { exact: true })).toBeVisible();

    await page.goto("/lernen/wesen");
    await expect(page.getByText(", angelegt")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Zum Dungeon" })).toBeVisible();
  });
});
