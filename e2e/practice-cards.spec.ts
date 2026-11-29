import { expect, test } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";

// Übungskarten (L25-4, Entscheidung 63): Die Lehrkraft druckt QR-Karten für
// mitgelieferte Übungen; die Karte öffnet die Übung eingestellt, ohne sie zu
// starten. Der Bereich `uebungskarten` steht auf `vorschau`; die Tests schalten
// die Vorschau über das Cookie ein.

const ORIGIN = "http://localhost:3000";

test.beforeEach(async ({ page }) => {
  await page
    .context()
    .addCookies([{ name: "lernraum-vorschau", value: "1", url: ORIGIN }]);
});

test("Lehrkraft stellt einen Bogen zusammen; die Karte öffnet die Wortbox mit Stufe", async ({
  page,
}) => {
  await page.goto("/lehrer/uebungskarten", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Übungskarten", level: 1 }),
  ).toBeVisible();
  const spelling = page.getByRole("group", { name: "Rechtschreibung" });
  await spelling.getByLabel("Wortbox").selectOption("s-ss-sz");
  await spelling.getByLabel("Stufe").selectOption("3");
  await spelling.getByRole("button", { name: "Karte hinzufügen" }).click();

  const card = page
    .getByRole("list", { name: "Bogen" })
    .getByRole("article", { name: "Rechtschreibung: s, ss und ß" });
  await expect(card).toContainText("Stufe 3");
  await expect(
    card.getByRole("img", { name: "QR-Code für s, ss und ß" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Bogen drucken" }),
  ).toBeEnabled();

  const results = await analyzeAccessibility(page);
  expect(results.violations).toEqual([]);

  // Dieselbe Adresse, die der QR-Code trägt.
  await page.goto("/frei/german/lernwoerter?sammlung=s-ss-sz&stufe=3", {
    waitUntil: "networkidle",
  });
  const sheet = page.getByRole("dialog", { name: "s, ss und ß" });
  await expect(sheet.getByRole("button", { name: /^Stufe 3/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("eine Kopfrechen-Karte stellt die Runde ein, startet aber nicht", async ({
  page,
}) => {
  await page.goto("/frei/mathematics?vorgabe=einmaleins-6-9", {
    waitUntil: "networkidle",
  });
  await expect(
    page.getByText("Eingestellt von der Übungskarte: Einmaleins: 6er bis 9er"),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Mal/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("textbox", { name: "Dein Ergebnis" }),
  ).toHaveCount(0);
});
