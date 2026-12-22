import { expect, test, type Page } from "../fixtures";
import { revealAndRelease } from "./hold";

/** Live-Raum bei wackligem WLAN (technische Durchsicht vom 21.12.2026). */
const ROOM = {
  roomId: "33333333-3333-4333-8333-333333333333",
  code: "4829",
  accessToken: "t".repeat(32),
};
const SESSION_ID = "22222222-2222-4222-8222-222222222222";
const words = ["Haus", "Hof", "Tor"].map((targetWord, index) => ({
  id: `w${index}`,
  kind: "text",
  targetWord,
}));

type Service = {
  /** Fortschritt kommt nicht an. */
  failProgress: boolean;
  /** Diese Statusabfrage bleibt ohne Antwort. */
  hangingState?: number;
  states: number;
  saved: Record<string, unknown> | null;
};

async function joinRoom(page: Page, service: Service) {
  await page.route("**/rest/v1/rpc/*", async (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    const input = route.request().postDataJSON() as Record<string, unknown>;
    let body: unknown = null;
    if (name === "join_room_secure")
      body = [
        {
          room_id: ROOM.roomId,
          station_mode: false,
          status: "live",
          assigned_student_key: "Mia",
          participant_token: "a".repeat(48),
        },
      ];
    else if (name === "get_room_state_secure") {
      service.states += 1;
      if (service.states === service.hangingState) return;
      body = [
        {
          status: "live",
          session_id: SESSION_ID,
          config: { words, gameMode: "LAUFDIKTAT" },
        },
      ];
    } else if (name === "get_my_progress_secure")
      body = service.saved ? [service.saved] : [];
    else if (name === "get_room_activity_secure")
      body = { peers: [], attacks: [] };
    else if (name === "upsert_progress_secure") {
      if (service.failProgress) {
        await route.fulfill({ status: 503, json: { message: "Störung" } });
        return;
      }
      service.saved = {
        current_index: input["p_current_index"],
        peeks: input["p_peeks"],
        attempts: input["p_attempts"],
        errors: input["p_errors"],
        finished: input["p_finished"],
        duration_ms: input["p_duration_ms"],
        word_errors: input["p_word_errors"],
        station_number: null,
      };
    }
    await route.fulfill({ json: body });
  });
  await page.goto("/raum?code=4829");
}

async function answer(page: Page, word: string) {
  await revealAndRelease(page);
  const field = page.getByRole("textbox", { name: "Deine Antwort" });
  await field.fill(word);
  await field.press("Enter");
  await expect(field).toHaveCount(0);
}

test("a lost final result is sent again without the child's help", async ({
  page,
}) => {
  const service: Service = { failProgress: false, states: 0, saved: null };
  await joinRoom(page, service);
  await answer(page, "Haus");
  await answer(page, "Hof");
  service.failProgress = true;
  await answer(page, "Tor");
  await expect(page.getByText(/konnte nicht gesendet werden/)).toBeVisible();
  service.failProgress = false;
  await expect(page.getByText(/wurde an diese Unterrichtsrunde/)).toBeVisible({
    timeout: 25_000,
  });
  expect(service.saved).toMatchObject({ finished: true, attempts: 3 });
});

test("a reload keeps words that never reached the server", async ({ page }) => {
  const service: Service = { failProgress: true, states: 0, saved: null };
  await joinRoom(page, service);
  await answer(page, "Haus");
  await answer(page, "Hof");
  await expect(page.getByText(/konnte nicht gesendet werden/)).toBeVisible();
  expect(service.saved).toBeNull();
  service.failProgress = false;
  await page.reload();
  await expect(page.getByText("3 / 3").first()).toBeVisible();
  await expect
    .poll(() => service.saved)
    .toMatchObject({ current_index: 2, attempts: 2, finished: false });
});

test("a request without an answer does not stop the room", async ({ page }) => {
  const service: Service = {
    failProgress: false,
    hangingState: 2,
    states: 0,
    saved: null,
  };
  await joinRoom(page, service);
  await expect(
    page.getByText(/konnten gerade nicht sicher geladen werden/),
  ).toBeVisible({ timeout: 25_000 });
  await expect.poll(() => service.states).toBeGreaterThan(3);
  await expect(
    page.getByText(/konnten gerade nicht sicher geladen werden/),
  ).toHaveCount(0);
});

test("the teacher keeps the room after a reload without connection", async ({
  page,
}) => {
  let offline = false;
  await page.addInitScript(
    (room) =>
      sessionStorage.setItem(
        "lernraum-teacher-live-room",
        JSON.stringify(room),
      ),
    ROOM,
  );
  await page.route("**/rest/v1/rpc/*", async (route) => {
    if (offline) {
      await route.abort("internetdisconnected");
      return;
    }
    const name = new URL(route.request().url()).pathname.split("/").pop();
    await route.fulfill({
      json:
        name === "get_room_state_secure"
          ? [{ status: "live", session_id: SESSION_ID, config: { words } }]
          : [],
    });
  });
  await page.goto("/lehrer/live");
  const live = page.getByRole("heading", { name: "Live-Sitzung" });
  await expect(live).toBeVisible();
  offline = true;
  await page.reload();
  await expect(page.getByText(/Dein Raum 4829 ist gerade/)).toBeVisible();
  offline = false;
  await expect(live).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Dein Raum 4829 ist gerade/)).toHaveCount(0);
});
