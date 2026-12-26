import { expect, test, type Page } from "./fixtures";
import { analyzeAccessibility } from "./accessibility-helpers";
import { hydrated } from "./hydration-helpers";

// D2 (Welle 3): Startpunkt, Tagestraining und Kompetenzprofil. Die Seiten
// liegen unter `/lernen` (Freigabebereich `lernen`).

async function expectNoHorizontalScroll(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
}

/**
 * Startet die Suche in der Karte „Rechtschreibung“ (0) oder „Kopfrechnen“ (1).
 * Erst nach der Hydration: Ein früherer Klick bleibt wirkungslos.
 */
async function startSearch(page: Page, card: 0 | 1) {
  await (
    await hydrated(
      page.getByRole("button", { name: "Startpunkt suchen" }).nth(card),
    )
  ).click();
}

async function answerWrong(page: Page, text = "9999") {
  await page.getByRole("textbox").fill(text);
  await page.getByRole("button", { name: "Weiter" }).click();
}

/**
 * Kopfrechnen ganz falsch (Entscheidung 94): Aufwärmaufgabe, dann von der
 * Mitte abwärts bis zur ersten Stufe, je eine Aufgabe.
 */
async function failMath(page: Page) {
  for (let index = 0; index < 6; index += 1) await answerWrong(page);
}

/** Ohne Stimme zeigt der Startpunkt das Wort zuerst, dann als Lückenwort. */
async function answerHiddenWord(page: Page, text: string) {
  const cover = page.getByRole("button", { name: "Wort verdecken" });
  const listen = page.getByRole("button", { name: "Anhören" });
  // Erst warten, bis die vorige Antwort gespeichert ist und das Wort da ist.
  await expect(cover.or(listen)).toBeVisible();
  if (await cover.isVisible()) await cover.click();
  await answerWrong(page, text);
}

test("Startpunkt Kopfrechnen: geht bei Fehlern abwärts und stellt die Übung ein", async ({
  page,
}) => {
  await page.goto("/lernen/startpunkt");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Wir suchen deinen Startpunkt",
    }),
  ).toBeVisible();
  await expect(page.getByText(/kein Test/)).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await startSearch(page, 1);
  await expect(page.getByText("Aufgabe 1", { exact: true })).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await answerWrong(page);
  await expect(page.getByText("Aufgabe 2", { exact: true })).toBeVisible();
  for (let index = 1; index < 6; index += 1) await answerWrong(page);

  // Bis zur ersten Stufe (Zahlenraum bis 10) falsch: Der Vorschlag setzt dort an.
  await expect(
    page.getByRole("heading", { name: "Plus und Minus bis 10" }),
  ).toBeVisible();
  // Keine Prozentzahl, kein Etikett.
  await expect(page.locator("#inhalt")).not.toContainText("%");
  // L25-2: „Los geht's“ öffnet die Übung eingestellt.
  await expect(page.getByRole("link", { name: "Los geht's" })).toHaveAttribute(
    "href",
    "/frei/mathematics?rechnen=plus,minus&bis=10&von=startpunkt",
  );
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);

  // Jederzeit wiederholbar.
  await page.getByRole("button", { name: "Noch einmal suchen" }).click();
  await expect(
    page.getByRole("button", { name: "Startpunkt suchen" }),
  ).toHaveCount(2);
});

test("Startpunkt Rechtschreibung: schlägt die Wortbox der Stufe mit den Fehlern vor", async ({
  page,
}) => {
  await page.goto("/lernen/startpunkt");
  await startSearch(page, 0);
  await expect(page.getByText("Aufgabe 1", { exact: true })).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await answerHiddenWord(page, "xx");
  await expect(page.getByText("Aufgabe 2", { exact: true })).toBeVisible();
  for (const text of ["yy", "zz", "ww", "vv"]) {
    await answerHiddenWord(page, text);
  }

  // Unterste Stufe seit I31-6: Grundlagen.
  await expect(
    page.getByRole("heading", {
      name: "Wortbox „Grundlagen: lautgetreu und Silbe“",
    }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Los geht's" })).toHaveAttribute(
    "href",
    "/frei/german/lernwoerter?sammlung=basics&stufe=2&von=startpunkt",
  );
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
});

test("Fehler aus dem Startpunkt erscheinen im Profil und im Tagestraining", async ({
  page,
}) => {
  await page.goto("/lernen/startpunkt");
  await startSearch(page, 1);
  await failMath(page);
  await expect(
    page.getByRole("heading", { name: "Plus und Minus bis 10" }),
  ).toBeVisible();

  // Kompetenzprofil: Die feste Wortbox ist neu, das Kopfrechnen ist begonnen.
  await page.goto("/lernen/profil");
  await expect(
    page.getByRole("heading", { level: 1, name: "Mein Stand" }),
  ).toBeVisible();
  const math = page.getByRole("region", { name: "Kopfrechnen" });
  await expect(math).toBeVisible();
  await expect(math.getByText("im Aufbau").first()).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Rechtschreibung" })
      .getByRole("link", { name: "Üben Doppelkonsonant oder nicht" }),
  ).toBeVisible();
  await expect(page.locator("#inhalt")).not.toContainText("%");
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);

  // Der gemerkte Schritt steht in der Ansicht für die Lehrkraft.
  await page.getByRole("button", { name: "Meinen Stand zeigen" }).click();
  await expect(
    page.getByRole("region", { name: "Mein Schritt" }),
  ).toContainText("Plus und Minus bis 10");
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);

  // Tagestraining: Die Fehler kommen zuerst.
  await page.goto("/lernen/training");
  await expect(
    page.getByRole("heading", { level: 1, name: "Dein Training" }),
  ).toBeVisible();
  const list = page.getByRole("list", { name: "Deine Aufgaben" });
  await expect(list.getByRole("listitem").first()).toContainText("Kopfrechnen");
  await expect(list.getByRole("listitem").first()).toContainText(
    "Nochmal üben",
  );
  await expect(
    list.getByRole("link", { name: /^Los, 1\. Kopfrechnen/ }),
  ).toHaveAttribute("href", "/frei/mathematics?heute=1");
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
});

test("Tagestraining: Dauer wählen, starten, aktive Zeit läuft", async ({
  page,
}) => {
  // Ohne Lernstand ist nichts dran; erst ein Fehler gibt dem Training Inhalt.
  await page.goto("/lernen/startpunkt");
  await startSearch(page, 1);
  await failMath(page);
  await expect(
    page.getByRole("heading", { name: "Plus und Minus bis 10" }),
  ).toBeVisible();

  await page.goto("/lernen/training");
  const ten = page.getByRole("button", { name: "10 Minuten" });
  const twenty = page.getByRole("button", { name: "20 Minuten" });
  await expect(ten).toHaveAttribute("aria-pressed", "true");
  await (await hydrated(twenty)).click();
  await expect(twenty).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Training starten" }).click();
  await expect(page.getByText("von 20:00")).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "Zeit im Training" }),
  ).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);
});

test("Kompetenzprofil und Training sind ohne Lernstand leer und erreichbar", async ({
  page,
}) => {
  await page.goto("/lernen/training");
  await expect(page.getByText("Heute ist noch nichts dran")).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);

  await page.goto("/lernen/profil");
  await expect(
    page.getByRole("region", { name: "Rechtschreibung" }),
  ).toBeVisible();
  await expect(
    page.getByText("Hier hast du noch nichts geübt.").first(),
  ).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
});

test("Üben und Mein Lernraum führen zu Startpunkt, Training und „Mein Stand“", async ({
  page,
}) => {
  await page.goto("/lernen");
  const home = page.getByRole("navigation", { name: "Mehr für dich" });
  // Erstkontakt: Startpunkt und Üben mit Uhr (L25-1).
  await expect(home.getByRole("link", { name: "Startpunkt" })).toHaveAttribute(
    "href",
    "/lernen/startpunkt",
  );
  await expect(
    home.getByRole("link", { name: "Üben mit Uhr" }),
  ).toHaveAttribute("href", "/lernen/startpunkt?uhr=10");
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);

  await page.goto("/ueben");
  const more = page.getByRole("navigation", { name: "Wo stehe ich?" });
  await expect(more.getByRole("link")).toHaveCount(3);
  for (const theme of ["light", "dark"] as const) {
    if (theme === "dark") {
      await (
        await hydrated(page.getByRole("button", { name: "Hell oder dunkel" }))
      ).click();
    }
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    expect((await analyzeAccessibility(page)).violations).toEqual([]);
    await expectNoHorizontalScroll(page);
  }
  await (
    await hydrated(more.getByRole("link", { name: /^Mein Stand/ }))
  ).click();
  await expect(page).toHaveURL(/\/lernen\/profil$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Mein Stand" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Kompetenzprofil");
});

test("Üben mit Uhr: Startpunkt stellt ein, dann läuft die Uhr in der Übung", async ({
  page,
}) => {
  await page.goto("/lernen/startpunkt?uhr=10");
  await startSearch(page, 1);
  await failMath(page);
  // Im Startpunkt läuft noch keine Uhr.
  await expect(page.getByRole("group", { name: "Übungsuhr" })).toHaveCount(0);
  await page.getByRole("link", { name: "Los geht's" }).click();

  await expect(page).toHaveURL(/\/frei\/mathematics\?.*uhr=10/);
  const clock = page.getByRole("group", { name: "Übungsuhr" });
  await expect(clock).toContainText("Noch 10 Minuten");
  await expect(page.getByTestId("card-note")).toContainText(
    "Von deinem Startpunkt: Plus und Minus bis 10",
  );
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);

  await clock.getByRole("button", { name: "Uhr beenden" }).click();
  await expect(clock).toHaveCount(0);
});

/** Rechnet „7 + 8 = _“ aus dem sichtbaren Aufgabentext aus. */
function solve(text: string) {
  const [, left, sign, right] = text.match(/(\d+)\s*([+−-])\s*(\d+)/)!;
  return String(
    sign === "+" ? Number(left) + Number(right) : Number(left) - Number(right),
  );
}

test("Startpunkt steigt mit: zehn Aufgaben, zwei Probeaufgaben, nächster Schritt bleibt gemerkt", async ({
  page,
}) => {
  test.slow();
  await page.goto("/lernen/startpunkt");
  await startSearch(page, 1);
  await failMath(page);
  await page.getByRole("link", { name: "Los geht's" }).click();

  // Eine ganze Runde in der eingestellten Übung, alles auf Anhieb richtig.
  await expect(page.getByTestId("card-note")).toBeVisible();
  await (
    await hydrated(page.getByRole("button", { name: "Runde starten" }))
  ).click();
  const result = page.getByRole("textbox", { name: "Dein Ergebnis" });
  for (let index = 1; index <= 10; index += 1) {
    await expect(page.getByText(`Aufgabe ${index} von 10`)).toBeVisible();
    await result.fill(solve(await page.locator("main").innerText()));
    await result.press("Enter");
  }
  const offer = page.getByRole("region", { name: "Nächster Schritt" });
  await expect(offer).toContainText("Plus und Minus bis 20");
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);
  await page.screenshot({
    path: test.info().outputPath("angebot.png"),
    fullPage: true,
  });
  await offer.getByRole("link", { name: "Nächsten Schritt probieren" }).click();

  const probe = page.getByRole("button", {
    name: "Nächsten Schritt probieren: Plus und Minus bis 20",
  });
  await expect(probe).toBeVisible();
  expect((await analyzeAccessibility(page)).violations).toEqual([]);
  await expectNoHorizontalScroll(page);
  await page.screenshot({
    path: test.info().outputPath("auswahl.png"),
    fullPage: true,
  });
  await probe.click();
  for (let index = 1; index <= 2; index += 1) {
    await expect(page.getByText(`Aufgabe ${index}`)).toBeVisible();
    await answerWrong(page, solve(await page.locator("main").innerText()));
  }
  await expect(
    page.getByRole("heading", { name: "Plus und Minus bis 20" }),
  ).toBeVisible();
  await expect(page.getByText(/Ab jetzt übst du hier weiter/)).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("geschafft.png"),
    fullPage: true,
  });

  // Gemerkt: auch nach dem Neuladen.
  await page.goto("/lernen/startpunkt");
  await expect(
    page.getByRole("link", { name: "Weiter üben: Plus und Minus bis 20" }),
  ).toHaveAttribute(
    "href",
    "/frei/mathematics?rechnen=plus,minus&bis=20&von=startpunkt",
  );
});
