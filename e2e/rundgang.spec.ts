import { analyzeAccessibility } from "./accessibility-helpers";
import { expect, test } from "./fixtures";
import { markOwnDevice } from "./teacher-device-helpers";

// Wie beim allerersten Besuch: Der Rundgang ist noch nicht gesehen.
test.use({ onboarding: "neu" });

test("Kinder sehen beim ersten Besuch den Rundgang, danach nicht mehr", async ({
  page,
}) => {
  await page.goto("/lernen");
  const tour = page.getByRole("dialog", { name: "Willkommen im Lernraum!" });
  await expect(tour).toBeVisible();
  await expect(tour.locator(".ui-tour__badge")).toContainText(
    /Schritt 1 von \d+$/,
  );
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await tour.getByRole("button", { name: "Weiter" }).click();
  await expect(
    page.getByRole("dialog", { name: "Das ist dein Tintenwesen" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.reload();
  await expect(
    page.getByRole("link", { name: "Profil-Einstellungen" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();

  // In „Profil“ lässt er sich wieder aufrufen.
  await page.goto("/lernen/einstellungen");
  await page.getByRole("button", { name: "Rundgang ansehen" }).click();
  await expect(
    page.getByRole("dialog", { name: "Willkommen im Lernraum!" }),
  ).toBeVisible();
});

test("Lehrkräfte sehen beim ersten Besuch den Überblick", async ({
  page,
  context,
}) => {
  await markOwnDevice(context);
  await page.goto("/lehrer");
  const tour = page.getByRole("dialog", {
    name: "Willkommen im Lehrerbereich",
  });
  await expect(tour).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await tour.getByRole("button", { name: "Überspringen" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Neues Laufdiktat" }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Neues Laufdiktat" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("Nach dem alten Rundgang fragt der Lernraum nur nach der Stimme", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (localStorage.getItem("lernraum-rundgang-schueler") === null)
      localStorage.setItem("lernraum-rundgang-schueler", "1");
  });
  await page.goto("/lernen");
  const tour = page.getByRole("dialog", { name: "Eine schönere Stimme" });
  await expect(tour).toBeVisible();
  await expect(tour.locator(".ui-tour__badge")).toContainText(
    /Schritt 1 von 1$/,
  );
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  // „Nein“ lädt nichts und schaltet die Lernraum-Stimme auf dem Gerät aus.
  await tour.getByRole("button", { name: "Nein", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(
    await page.evaluate(() => localStorage.getItem("lernraum:vorlesen-modell")),
  ).toBe("0");

  await page.reload();
  await expect(
    page.getByRole("link", { name: "Profil-Einstellungen" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
});
