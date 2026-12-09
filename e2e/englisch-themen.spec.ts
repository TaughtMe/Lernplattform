import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

// Die mitgelieferten Themen sind geprüft (R23-2, Entscheidung 90); die Seite zeigt sie.
test("Englisch-Themen zeigt die geprüften Themen ohne Barrieren", async ({
  page,
}) => {
  await page.goto("/frei/englisch");
  await expect(
    page.getByRole("heading", { name: "Englisch-Themen" }),
  ).toBeVisible();
  const topics = page.getByRole("list", { name: "Themen" });
  await expect(topics.getByRole("listitem")).toHaveCount(10);
  await expect(
    page.getByRole("button", { name: "Üben: Essen und Trinken" }),
  ).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
