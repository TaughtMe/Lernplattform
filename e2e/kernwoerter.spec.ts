import { expect, test } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";
import { fakeSpeech } from "./speech-helpers";

// R20-6/7 und Entscheidung 102: Kernwörter sind frei und zählen für den
// Lernstand. Die Runden im Detail prüft
// `app/frei/german/kernwoerter/core-words-app.test.tsx`.

test("vom Wortspeicher zur Kontrastrunde: eine Antwort ohne Barrieren zählt in „Mein Stand“", async ({
  page,
}) => {
  await page.goto("/frei/german/lernwoerter");
  await expect(
    page
      .getByRole("list", { name: /^Wortboxen/ })
      .getByRole("button", { name: /^ck oder k/ }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: /^Große Wortboxen/ })
      .getByRole("button", { name: /^ck und tz/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Kernwörter üben" }).click();
  await expect(page).toHaveURL(/\/frei\/german\/kernwoerter$/);
  await expect(
    page.getByRole("heading", { name: "Kernwörter üben" }),
  ).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await page
    .getByRole("button", {
      name: "Entscheide im Wort: d oder t, g oder k, b oder p am Ende",
    })
    .click();
  await expect(page.getByText("Noch 10 Wörter")).toBeVisible();
  await page
    .getByRole("group", { name: "Was gehört in die Lücke?" })
    .getByRole("button")
    .first()
    .click();
  await expect(page.getByRole("button", { name: "Weiter" })).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);

  await page.goto("/lernen/profil");
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "d oder t, g oder k, b oder p am Ende" })
      .getByText("im Aufbau"),
  ).toBeVisible();
});

test("nur hören, dann schreiben: nichts vom Wort ist zu sehen (Entscheidung 105)", async ({
  page,
}) => {
  await fakeSpeech(page, "local");
  await page.goto("/frei/german/kernwoerter");
  await page
    .getByRole("button", { name: "Hören und schreiben: ck oder k" })
    .click();
  const input = page.getByRole("textbox", { name: "Das Wort" });
  await expect(input).toBeFocused();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await input.fill("xyz");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.getByText(/^Richtig ist: /)).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
});

test("ohne Stimme bleibt die Lücke mit Auswahl (Entscheidung 105)", async ({
  page,
}) => {
  await fakeSpeech(page, "none");
  await page.goto("/frei/german/kernwoerter");
  await expect(
    page.getByText(/brauchen eine Stimme auf diesem Gerät/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Hören und schreiben/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Entscheide im Wort: ck oder k" }),
  ).toBeEnabled();
});
