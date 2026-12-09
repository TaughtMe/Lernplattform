import { expect, test } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";

// Entscheidung 91: Satzformate als Vorschau. Das Paket „das oder dass“ ist
// noch ungeprüft; die Seite zeigt deshalb den Leerzustand. Die Runden selbst
// prüft `app/frei/german/saetze/sentences-app.test.tsx`. Ohne Vorschau ist der
// Bereich aus (`src/domain/sentence-practice.test.ts`); im Entwicklungsmodus
// gilt die Vorschau immer, deshalb lässt sich das hier nicht zeigen.

test("mit Vorschau: Wortspeicher führt zu „Sätze üben“ ohne Barrieren", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "lernraum-vorschau", value: "1", url: baseURL! },
  ]);
  await page.goto("/frei/german/lernwoerter");
  await page.getByRole("link", { name: "Sätze üben" }).click();
  await expect(page).toHaveURL(/\/frei\/german\/saetze$/);
  await expect(page.getByRole("heading", { name: "Sätze üben" })).toBeVisible();
  await expect(
    page.getByText("Die Sätze werden gerade geprüft."),
  ).toBeVisible();
  const results = await analyzeAccessibility(page);
  expect(results.violations).toEqual([]);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
});
