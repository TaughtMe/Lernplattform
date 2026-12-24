import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixtures";

test("the profile shows the own creature and keeps the chosen room name", async ({
  page,
}) => {
  await page.goto("/lernen/einstellungen");
  const picker = page.getByRole("group", { name: "Raumname auswählen" });
  // Nach dem Laden ist ein (zufälliger) Name gewählt; erst dann ist die Seite bedienbar.
  await expect(picker.locator('[aria-pressed="true"]')).toHaveCount(1);
  const creature = await page
    .locator("section[aria-labelledby=profile-title] img")
    .getAttribute("src");
  const fox = picker.getByRole("button", { name: "Fuchs", exact: true });
  await fox.click();
  await expect(fox).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { level: 2, name: /in Räumen: Fuchs$/ }),
  ).toBeVisible();
  // Ein anderer Raumname ändert das eigene Wesen nicht.
  await expect(
    page.locator("section[aria-labelledby=profile-title] img"),
  ).toHaveAttribute("src", creature!);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("profile.png"),
    fullPage: true,
  });

  await page.reload();
  await expect(fox).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .getByRole("link", { name: "Profil-Einstellungen" })
      .filter({ visible: true }),
  ).toHaveAttribute("aria-current", "page");

  const koala = picker.getByRole("button", { name: "Koala", exact: true });
  await koala.focus();
  await koala.press("Enter");
  await expect(koala).toHaveAttribute("aria-pressed", "true");
  await expect(fox).toHaveAttribute("aria-pressed", "false");
  const box = await koala.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test("the creature can be named and styled, keeps it and stays private", async ({
  page,
}) => {
  await page.goto("/lernen/einstellungen");
  await page.getByRole("link", { name: "Ansehen und gestalten" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Dein Tintenwesen" }),
  ).toBeVisible();
  // Frisches Gerät: noch im Ei.
  await expect(page.getByText(/dann schlüpft dein Wesen/)).toBeVisible();
  await page.getByRole("textbox", { name: "Name" }).fill("Zacki");
  await page.getByRole("button", { name: "Sturm", exact: true }).click();
  const addon = page
    .getByRole("group", { name: "Add-ons" })
    .locator("button:has(img)")
    .first();
  await addon.click();
  await expect(addon).toHaveAttribute("aria-pressed", "true");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("wesen.png"),
    fullPage: true,
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 2, name: "Zacki" }),
  ).toBeVisible();
  await expect(addon).toHaveAttribute("aria-pressed", "true");
  // Auf der Startseite heißt es wie im Lernraum, ohne interne Kennung.
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Weiter als Zacki" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("wesen:");
});

test("an older profile with a figure still opens", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "lernraum:personal:profile:v1",
      JSON.stringify({
        version: 1,
        animal: "Fuchs",
        adjective: "Schnell",
        figuresUnlocked: true,
        figure: "guy-fawkes",
      }),
    );
  });
  await page.goto("/lernen/einstellungen");
  await expect(
    page.getByRole("button", { name: "Fuchs", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.goto("/lernen");
  await expect(page.locator("body")).not.toContainText("figur:");
});
