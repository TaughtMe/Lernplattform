import { expect, test, type Page } from "./fixtures";
import { hydrated } from "./hydration-helpers";

// Aufträge mit Übung (L25-5, Lehrerseite): Übung wie bei den Übungskarten
// wählen, Runden 1–10 ohne Vorauswahl; Übung und Runden gehören zusammen.

const CLASS_ID = "123e4567-e89b-42d3-a456-426614174001";

async function seedClass(page: Page) {
  await page.goto("/lehrer/aufgaben");
  await page.waitForFunction(async () =>
    (await indexedDB.databases()).some(
      (entry) => entry.name === "lernraum:teacher:v1",
    ),
  );
  await page.evaluate(async (id) => {
    const open = () =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("lernraum:teacher:v1");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const probe = await open();
      const ready = probe.objectStoreNames.contains("classes");
      probe.close();
      if (ready) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(["classes"], "readwrite");
      tx.objectStore("classes").put({
        id,
        name: "Klasse 7b",
        teacherName: "Frau Test",
        schoolYear: "2026/27",
        enabledModules: ["vocabulary"],
        createdAt: "2026-08-25T10:01:00.000Z",
        updatedAt: "2026-08-25T10:00:00.000Z",
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, CLASS_ID);
  await page.reload();
}

test("Lehrkraft hängt einem Auftrag eine Übung mit Runden an", async ({
  page,
}) => {
  await seedClass(page);
  await (
    await hydrated(page.getByRole("textbox", { name: "Titel" }))
  ).fill("Wortbox üben");
  await page
    .getByRole("textbox", { name: "Arbeitsauftrag" })
    .fill("Übe die Wörter.");
  await page.getByRole("checkbox", { name: /Klasse 7b/ }).check();

  // Keine Vorauswahl: Runden leer, noch keine Übung.
  const rounds = page.getByRole("combobox", { name: "Runden" });
  await expect(rounds).toHaveValue("");
  await expect(page.getByText("Noch keine Übung gewählt.")).toBeVisible();
  const choose = page.getByRole("button", { name: "Wortbox-Übung wählen" });
  await expect(choose).toBeDisabled();

  await page.getByRole("combobox", { name: "Wortbox" }).selectOption("ck-tz");
  await page.getByRole("combobox", { name: "Stufe" }).selectOption("3");
  await choose.click();
  await expect(page.getByText("Gewählte Übung:")).toContainText(
    "ck und tz · Stufe 3",
  );

  // Übung ohne Runden: klare Meldung statt Absturz.
  await page.getByRole("button", { name: "Aufgabe zuteilen" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Wähle die Anzahl der Runden",
  );

  await rounds.selectOption("4");
  await page.getByRole("button", { name: "Aufgabe zuteilen" }).click();
  await expect(
    page.getByText("Übung: ck und tz · Stufe 3 · 4 Runden"),
  ).toBeVisible();

  // Bearbeiten lädt Übung und Runden zurück.
  await page.getByRole("button", { name: "Bearbeiten" }).first().click();
  await expect(page.getByText("Gewählte Übung:")).toContainText(
    "ck und tz · Stufe 3",
  );
  await expect(rounds).toHaveValue("4");
});
