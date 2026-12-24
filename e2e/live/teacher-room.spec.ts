import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "../fixtures";

const ROOM = {
  roomId: "33333333-3333-4333-8333-333333333333",
  code: "4829",
  accessToken: "t".repeat(32),
};

const participants = [
  {
    student_key: "participant-a",
    animal_token: "Fuchs",
    animal_number: 1,
    last_seen_at: new Date().toISOString(),
  },
  {
    student_key: "participant-b",
    animal_token: "Koala",
    animal_number: 2,
    last_seen_at: null,
  },
  // Älterer Raumdienst: kein Tierfeld, der Tiername steckt im Schlüssel.
  { student_key: "Igel", last_seen_at: null },
];

const progress = (key: string, index: number, finished: boolean) => ({
  student_key: key,
  current_index: index,
  peeks: 0,
  attempts: index,
  errors: finished ? 0 : 1,
  finished,
  duration_ms: null,
  word_errors: finished ? {} : { Hof: 1, "\\frac{1}{2} + 1": 1 },
  station_number: null,
  app_version: null,
});

/** Stellt einen gespeicherten Lehrkraft-Raum wieder her (ohne echten Dienst). */
async function restoreRoom(page: Page, status: "lobby" | "live") {
  await page.addInitScript(
    (room) =>
      sessionStorage.setItem(
        "lernraum-teacher-live-room",
        JSON.stringify(room),
      ),
    ROOM,
  );
  await page.route("**/rest/v1/rpc/*", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    const body =
      name === "get_room_state_secure"
        ? [
            {
              status,
              session_id: status === "live" ? "session-1" : null,
              config: {
                words: [
                  {
                    id: "a",
                    kind: "text",
                    targetWord: "Der Hund bellt laut im Hof.",
                  },
                  { id: "b", kind: "text", targetWord: "Die Katze schläft." },
                ],
              },
            },
          ]
        : name === "get_room_participants_secure"
          ? participants
          : name === "get_room_students_secure"
            ? [
                progress("participant-a", 2, true),
                progress("participant-b", 1, false),
              ]
            : null;
    await route.fulfill({ json: body });
  });
  await page.goto("/lehrer/live");
}

async function accessible(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
}

test("the teacher lobby projects the code and lists joined animals", async ({
  page,
}) => {
  await restoreRoom(page, "lobby");
  await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  await expect(page.getByLabel("Raumcode 4829")).toBeVisible();
  await expect(
    page.getByRole("img", { name: "QR-Code zum Raum 4829" }).first(),
  ).toBeVisible();
  await expect(page.getByText("Fuchs", { exact: true })).toBeVisible();
  await expect(page.getByText("Koala 2", { exact: true })).toBeVisible();
  await expect(page.getByText("participant-a")).toHaveCount(0);
  // Jeder Name erscheint mit eigenem Bild, auch ohne eigenes Tierfeld.
  const pictures = page.locator('img.ui-creature[src*="path"]');
  await expect(pictures).toHaveCount(3);
  expect(
    new Set(
      await pictures.evaluateAll((all) =>
        all.map((it) => it.getAttribute("src")),
      ),
    ).size,
  ).toBe(3);
  await accessible(page);
  await page.screenshot({
    path: test.info().outputPath("teacher-lobby.png"),
    fullPage: true,
  });

  // QR zum Beamen vergrößern: Code und Zahl der Beigetretenen darunter.
  await page.getByRole("button", { name: "QR-Code vergrößern" }).click();
  const dialog = page.getByRole("dialog", { name: "QR-Code zum Raum 4829" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("3 Schüler beigetreten")).toBeVisible();
  await accessible(page);
  await page.screenshot({
    path: test.info().outputPath("teacher-lobby-qr.png"),
  });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("the live view shows progress per animal and the most frequent errors", async ({
  page,
}) => {
  await restoreRoom(page, "live");
  await expect(
    page.getByRole("heading", { name: "Live-Sitzung" }),
  ).toBeVisible();
  const fox = page.getByRole("listitem").filter({ hasText: "Fuchs" });
  await expect(fox.getByText("Fertig")).toBeVisible();
  // Fehlerwörter je Tier: nur Kinder mit Fehlern, aufklappbar, Anzahl als Text.
  await expect(fox.getByText(/^Fehlerwörter \(/)).toHaveCount(0);
  const koala = page.getByRole("listitem").filter({ hasText: "Koala 2" });
  await koala.getByText("Fehlerwörter (2)").click();
  const koalaErrors = koala.getByRole("list", {
    name: "Fehlerwörter von Koala 2",
  });
  await expect(koalaErrors.getByRole("listitem")).toHaveCount(2);
  await expect(koalaErrors.getByText("Hof")).toBeVisible();
  await expect(koalaErrors.getByText("1 Fehler").first()).toBeAttached();
  await expect(
    page.getByRole("region", { name: "Häufigste Fehler" }).getByText("Hof"),
  ).toBeVisible();
  // Formeln erscheinen gesetzt, nicht als LaTeX-Code.
  const mistakes = page.getByRole("region", { name: "Häufigste Fehler" });
  await expect(mistakes.locator(".katex").first()).toBeVisible();
  await expect(mistakes.locator(".katex-html .mfrac")).toBeVisible();
  await expect(
    fox.locator('img.ui-creature[src*="path"]').first(),
  ).toBeVisible();
  const csv = page.getByRole("button", {
    name: "Ergebnisse als CSV herunterladen",
  });
  await expect(csv).toHaveCount(1);
  await expect(csv).toBeEnabled();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    csv.click(),
  ]);
  expect(download.suggestedFilename()).toMatch(
    /^laufdiktat-ergebnisse-.*\.csv$/,
  );
  // Raumcode in der Fußzeile öffnet den QR für späte Beitritte.
  await page
    .getByRole("button", { name: "Raumcode 4829 und QR-Code zeigen" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "QR-Code zum Raum 4829" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "QR-Code schließen" }).click();
  await accessible(page);
  await page.screenshot({
    path: test.info().outputPath("teacher-live.png"),
    fullPage: true,
  });
});

test("Für die Tafel zeigt Raumcode, Gesamtfortschritt und häufigste Fehler ohne Namen und bleibt auf dem Gerät gemerkt", async ({
  page,
}) => {
  await restoreRoom(page, "live");
  const toggle = page.getByRole("button", { name: "Für die Tafel" });
  // Standard: aus, die Liste mit Namen und Fehlerwörtern ist sichtbar.
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(
    page.getByRole("listitem").filter({ hasText: "Koala 2" }),
  ).toBeVisible();
  await toggle.click();
  const panel = page.getByRole("region", { name: "Ansicht für die Tafel" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText(/ von \d+ fertig$/)).toBeVisible();
  await expect(panel.getByLabel("Raumcode 4829")).toBeVisible();
  await expect(
    panel.getByRole("img", { name: "QR-Code zum Raum 4829" }),
  ).toBeVisible();
  // Kleingruppen-Schutz (Entscheidung 65): Der Testraum hat weniger als sechs
  // Kinder, also stehen keine Fehlerwörter an der Tafel. Ab sechs Kindern
  // prüfen das die Unit-Tests der Projektion.
  await expect(
    panel.getByRole("region", { name: "Häufigste Fehler" }),
  ).toHaveCount(0);
  await expect(page.getByText("Koala 2", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Braucht Hilfe")).toHaveCount(0);
  await expect(page.getByText(/^Fehlerwörter/)).toHaveCount(0);
  await accessible(page);
  // Nach dem Neuladen bleibt der Zustand auf diesem Gerät erhalten.
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Für die Tafel" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Für die Tafel" }).click();
  await expect(
    page.getByRole("listitem").filter({ hasText: "Koala 2" }),
  ).toBeVisible();
});

/** Legt einen Text in der lokalen Ablage an (die App erzeugt die Datenbank beim Öffnen). */
async function seedStoredText(page: Page) {
  await page.goto("/lehrer");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some(
      (entry) => entry.name === "lernraum:teacher:v1",
    ),
  );
  await page.evaluate(async () => {
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const probe = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("lernraum:teacher:v1");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const ready = probe.objectStoreNames.contains("contentPackages");
      probe.close();
      if (ready) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("lernraum:teacher:v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("contentPackages", "readwrite");
      tx.objectStore("contentPackages").put({
        id: "p-text",
        revision: 1,
        title: "Der Hund im Hof",
        source: "Der Hund bellt laut im Hof. Die Katze schläft.",
        promptLocale: "en",
        answerLocale: "de",
        createdAt: "2026-09-01T10:00:00.000Z",
        updatedAt: "2026-09-02T10:00:00.000Z",
        kind: "text",
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
}

test("Starten von der Startseite erzeugt eine Lobby, Neuladen zeigt denselben Raumcode", async ({
  page,
}) => {
  let opened = 0;
  await page.route("**/rest/v1/rpc/*", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    if (name === "open_room_secure") opened += 1;
    const body =
      name === "open_room_secure"
        ? [
            {
              room_id: ROOM.roomId,
              code: ROOM.code,
              access_token: ROOM.accessToken,
            },
          ]
        : name === "get_room_state_secure"
          ? [
              {
                status: "lobby",
                session_id: null,
                config: {
                  words: [
                    {
                      id: "a",
                      kind: "text",
                      targetWord: "Der Hund bellt laut im Hof.",
                    },
                  ],
                },
              },
            ]
          : [];
    await route.fulfill({ json: body });
  });
  await seedStoredText(page);
  await page.reload();

  // Seit der Startseite nach Lehrerbereich v2 (15a) öffnet „starten“ den Raum
  // direkt, ohne Zwischendialog.
  await expect(async () => {
    await page
      .getByRole("button", { name: "Der Hund im Hof starten" })
      .first()
      .click();
    await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible({
      timeout: 1500,
    });
  }).toPass();
  await expect(page.getByLabel("Raumcode 4829")).toBeVisible();
  await expect(page.getByText(/^Code gilt bis \d{2}:\d{2}$/)).toBeVisible();
  expect(opened).toBe(1);

  await page.reload();
  await expect(page.getByLabel("Raumcode 4829")).toBeVisible();
  expect(opened).toBe(1);
});
