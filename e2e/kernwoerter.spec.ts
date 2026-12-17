import { expect, test } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";

// R20-6/7: Kernwortübungen als Vorschau. Die Runden im Detail prüft
// `app/frei/german/kernwoerter/core-words-app.test.tsx`.

test("mit Vorschau: vom Wortspeicher zur Kontrastrunde und eine Antwort ohne Barrieren", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "lernraum-vorschau", value: "1", url: baseURL! },
  ]);
  await page.goto("/frei/german/lernwoerter");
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
});
