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
  await expect(tour.getByText(/^Schritt 1 von \d+$/)).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await tour.getByRole("button", { name: "Weiter" }).click();
  await expect(
    page.getByRole("dialog", { name: "Das ist dein Tier" }),
  ).toBeVisible();
  // Der Lichtkegel liegt genau auf „Profil“ in der Navigation.
  const hole = await page.locator(".ui-tour__hole").boundingBox();
  const profile = await page
    .getByRole("link", { name: "Profileinstellungen" })
    .boundingBox();
  expect(hole && profile).toBeTruthy();
  expect(
    Math.abs(hole!.x + hole!.width / 2 - (profile!.x + profile!.width / 2)),
  ).toBeLessThan(2);
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.reload();
  await expect(
    page.getByRole("link", { name: "Profileinstellungen" }),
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
