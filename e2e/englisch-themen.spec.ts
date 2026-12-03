import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

// Die mitgelieferten Themen sind noch ungeprüft; die Seite zeigt den Leerzustand.
test("Englisch-Themen zeigt den Leerzustand ohne Barrieren", async ({
  page,
}) => {
  await page.goto("/frei/englisch");
  await expect(
    page.getByRole("heading", { name: "Englisch-Themen" }),
  ).toBeVisible();
  await expect(
    page.getByText("Die Englisch-Themen werden gerade geprüft."),
  ).toBeVisible();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
