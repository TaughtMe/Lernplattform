import {
  createEnrollmentCode,
  createEnrollmentLink,
} from "../src/domain/class-enrollment";
import { createTeacherAssignmentCode } from "../src/domain/teacher-workspace";
import { expect, test, type Page } from "./fixtures";

const ORIGIN = "http://localhost:3000";
const NOW = "2026-09-20T10:00:00.000Z";
const CLASS_ID = "123e4567-e89b-42d3-a456-426614174021";
const MEMBER_ID = "123e4567-e89b-42d3-a456-426614174022";

async function enrollChild(page: Page) {
  const code = createEnrollmentCode(
    {
      id: CLASS_ID,
      name: "Klasse 7b",
      teacherName: "Frau Beispiel",
      schoolYear: "2026/27",
      enabledModules: ["vocabulary"],
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: MEMBER_ID,
      classId: CLASS_ID,
      displayName: "Léa",
      enrollmentToken: "0123456789abcdef0123456789abcdef",
      createdAt: NOW,
    },
  );
  await page.goto(createEnrollmentLink(ORIGIN, code));
  await page.getByRole("button", { name: "Ja, ich bin Léa" }).click();
  await expect(page.getByRole("link", { name: /Klasse 7b/ })).toBeVisible();
}

function assignmentCode(withExercise: boolean) {
  return createTeacherAssignmentCode({
    id: withExercise
      ? "123e4567-e89b-42d3-a456-426614174023"
      : "123e4567-e89b-42d3-a456-426614174024",
    title: withExercise ? "ck und tz üben" : "Frei üben",
    instructions: "Spiele die Runden.",
    subject: "german",
    materialId: null,
    classIds: [CLASS_ID],
    memberIds: [],
    dueDate: "",
    ...(withExercise
      ? {
          exercise: { kind: "wortbox", collectionId: "ck-tz", stage: 3 },
          targetRounds: 2,
        }
      : {}),
    status: "assigned",
    createdAt: NOW,
    updatedAt: NOW,
  } as Parameters<typeof createTeacherAssignmentCode>[0]);
}

async function importCode(page: Page, code: string) {
  await page.getByLabel("Aufgabencode").fill(code);
  await page.getByRole("button", { name: "Aufgabe übernehmen" }).click();
}

/** Legt abgeschlossene Wortspeicher-Runden direkt in die lokale Lerndatenbank. */
async function seedWordRounds(page: Page, count: number) {
  await page.evaluate(async (amount) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("lernraum:personal:v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction("wordRounds", "readwrite");
    for (let index = 0; index < amount; index += 1) {
      const at = new Date(Date.now() + index * 1000).toISOString();
      transaction.objectStore("wordRounds").put({
        id: `e2e-runde-${index}-${at}`,
        boxId: "ck-tz",
        boxTitle: "ck und tz",
        stage: 3,
        startedAt: at,
        completedAt: at,
        words: [
          {
            word: "Glück",
            firstTry: true,
            attempts: 1,
            usedHelp: false,
            firstResult: "richtig",
          },
        ],
        percent: 100,
      });
    }
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  }, count);
}

test("ein Auftrag mit Übung zählt Runden und schließt sich von selbst ab", async ({
  page,
}) => {
  await enrollChild(page);
  await page.goto("/lernen/aufgaben");
  await importCode(page, assignmentCode(true));

  const item = page.getByRole("listitem").filter({ hasText: "ck und tz üben" });
  await expect(item).toContainText("0 von 2 Runden");
  await expect(
    item.getByRole("link", { name: "Übung öffnen" }),
  ).toHaveAttribute("href", /sammlung=ck-tz.*stufe=3/);
  await expect(
    item.getByRole("button", { name: "Als erledigt markieren" }),
  ).toHaveCount(0);

  await seedWordRounds(page, 1);
  await page.reload();
  await expect(item).toContainText("1 von 2 Runden");

  await seedWordRounds(page, 1);
  await page.reload();
  await expect(page.getByText(/Geschafft! Alle Runden/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Leistungs-QR für ck und tz üben/ }),
  ).toBeVisible();
  await expect(item).toContainText("2 von 2 Runden geschafft");

  // Kein zweiter Abschluss beim erneuten Laden: die Folgenummer bleibt 1.
  await page.reload();
  await expect(item).toContainText("2 von 2 Runden geschafft");
  await expect(page.getByText(/Geschafft! Alle Runden/)).toHaveCount(0);
});

test("ein Auftrag ohne Übung bleibt beim Markieren als erledigt", async ({
  page,
}) => {
  await enrollChild(page);
  await page.goto("/lernen/aufgaben");
  await importCode(page, assignmentCode(false));
  const item = page.getByRole("listitem").filter({ hasText: "Frei üben" });
  await expect(item.getByRole("link", { name: "Fach öffnen" })).toBeVisible();
  await item.getByRole("button", { name: "Als erledigt markieren" }).click();
  await expect(page.getByText(/Aufgabe abgeschlossen/)).toBeVisible();
});
