import { expect, test } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";

// Entscheidung 91: Satzformate als Vorschau. Die Runden im Detail prüft
// `app/frei/german/saetze/sentences-app.test.tsx`. Ohne Vorschau ist der
// Bereich aus (`src/domain/sentence-practice.test.ts`); im Entwicklungsmodus
// gilt die Vorschau immer, deshalb lässt sich das hier nicht zeigen.

test("mit Vorschau: vom Wortspeicher zu „das oder dass“ und eine Antwort ohne Barrieren", async ({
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
    page.getByRole("heading", { name: "das oder dass" }),
  ).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await page
    .getByRole("button", { name: "Entscheide im Satz: das oder dass" })
    .click();
  await expect(page.getByText("Noch 10 Sätze")).toBeVisible();
  await page.getByRole("button", { name: /^das$/i }).click();
  await expect(page.getByRole("button", { name: "Weiter" })).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBe(true);
});
