import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../fixtures";

// M24-1: Startet die Lehrkraft die Runde, zählt auch das Schülergerät „3, 2, 1“.
test("Schülergerät zählt beim Rundenstart 3, 2, 1 und zeigt dann die Aufgabe", async ({
  page,
}) => {
  const roomId = "11111111-1111-4111-8111-111111111111";
  const sessionId = "22222222-2222-4222-8222-222222222222";
  let startedAt: number | null = null;
  await page.route("**/rest/v1/rpc/*", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    let body: unknown = null;
    if (name === "join_room_secure")
      body = [
        {
          room_id: roomId,
          station_mode: false,
          status: "lobby",
          assigned_student_key: "Mia",
          participant_token: "a".repeat(48),
        },
      ];
    else if (name === "get_room_state_secure")
      body = [
        startedAt === null
          ? { status: "lobby", session_id: null, config: {} }
          : {
              status: "live",
              session_id: sessionId,
              config: {
                words: [{ id: "house", kind: "text", targetWord: "Haus" }],
                gameMode: "UEBUNG",
                startedAt,
              },
            },
      ];
    else if (name === "get_my_progress_secure") body = [];
    else if (name === "get_room_activity_secure")
      body = { peers: [], attacks: [] };
    await route.fulfill({ json: body });
  });
  await page.goto("/raum?code=4829");
  await expect(
    page.getByRole("heading", { name: /Du bist dabei/ }),
  ).toBeVisible();

  // Die Lehrkraft startet: Startzeit mit der Uhr des Browsers, wie im Unterricht.
  startedAt = await page.evaluate(() => Date.now());
  const countdown = page.getByTestId("countdown");
  await expect(countdown).toBeVisible();
  await expect(countdown).toHaveText(/[123]$/);
  await expect(page.getByRole("status")).toContainText("Gleich geht es los.");
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await expect(countdown).toBeHidden({ timeout: 5_000 });
  await expect(
    page.getByRole("heading", { name: /um Wort 1 zu sehen/ }),
  ).toBeVisible();
});
