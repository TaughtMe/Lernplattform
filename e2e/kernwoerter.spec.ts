import { expect, test } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";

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
