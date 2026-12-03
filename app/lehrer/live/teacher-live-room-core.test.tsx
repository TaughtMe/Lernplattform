import "fake-indexeddb/auto";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOCAL_DATA_AREAS } from "../../../src/storage/local-data-boundaries";
import { createTeacherClassRepository } from "../../../src/storage/teacher-class-settings";
import { TeacherLiveRoom } from "./teacher-live-room";

const mocks = vi.hoisted(() => ({
  openLiveRoom: vi.fn(),
  updateLiveSession: vi.fn(),
  getLiveRoomState: vi.fn(),
  readTeacherLiveRoom: vi.fn(),
}));

// Ein geprüftes mitgeliefertes Thema; die echten Pakete sind noch ungeprüft.
vi.mock("../../../src/domain/core-content", async () => {
  const { contentPackageSchema } =
    await import("../../../src/domain/content-package");
  const pkg = contentPackageSchema.parse({
    format: 1,
    id: "en-grundlagen-schule",
    revision: 1,
    title: "Schule",
    kind: "word-pairs",
    subskill: "Schule",
    stage: "Grundlagen",
    source: "core",
    license: "CC BY-SA 4.0",
    review: { at: "2026-12-03", by: "Prüferin" },
    promptLocale: "de-DE",
    answerLocale: "en-GB",
    entries: [
      { id: "pencil", prompt: "der Bleistift", answer: "pencil" },
      { id: "ruler", prompt: "das Lineal", answer: "ruler" },
    ],
  });
  return {
    CORE_CONTENT_PACKAGES: [pkg],
    deliveredCorePackages: () => [pkg],
  };
});

vi.mock("../../../src/integrations/laufdiktat/live-room-client", () => {
  const channel = {
    on: () => channel,
    subscribe: () => channel,
    track: async () => "ok",
    send: async () => "ok",
    presenceState: () => ({}),
    state: "joined",
  };
  return {
    getLiveRoomClient: () => ({
      channel: () => channel,
      removeChannel: async () => "ok",
      realtime: { connect: () => undefined },
    }),
  };
});

vi.mock("../../../src/integrations/laufdiktat/room-api", async (original) => ({
  ...(await original<object>()),
  openLiveRoom: mocks.openLiveRoom,
  updateLiveSession: mocks.updateLiveSession,
  getLiveRoomParticipants: async () => [],
  getLiveRoomStudents: async () => [],
  getLiveRoomState: mocks.getLiveRoomState,
  saveTeacherLiveRoom: () => undefined,
  readTeacherLiveRoom: mocks.readTeacherLiveRoom,
  clearTeacherLiveRoom: () => undefined,
}));

const CLASS_A = "123e4567-e89b-42d3-a456-426614174001";

function renderRoom() {
  return render(
    <TeacherLiveRoom
      liveRoomConfig={{ url: "https://x.test", publishableKey: "key" }}
    />,
  );
}

async function waitHydrated() {
  const marker = await waitFor(() => {
    const node = document.querySelector("[data-hydrated]");
    expect(node?.getAttribute("data-hydrated")).toBe("true");
    return node;
  });
  return marker;
}

beforeEach(async () => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/lehrer/live");
  mocks.openLiveRoom.mockReset().mockResolvedValue({
    roomId: "room-1",
    code: "4829",
    accessToken: "token",
  });
  mocks.updateLiveSession.mockReset().mockResolvedValue(undefined);
  mocks.getLiveRoomState.mockReset().mockResolvedValue(null);
  mocks.readTeacherLiveRoom.mockReset().mockReturnValue(null);
  await createTeacherClassRepository().put({
    id: CLASS_A,
    name: "Klasse 7b",
    teacherName: "Frau Test",
    schoolYear: "2026/27",
    enabledModules: ["vocabulary"],
    createdAt: "2026-08-25T10:00:00.000Z",
    updatedAt: "2026-08-25T10:00:00.000Z",
  });
});

afterEach(async () => {
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(LOCAL_DATA_AREAS.teacher);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
  window.history.replaceState(null, "", "/");
});

describe("Grundwortschatz im Live-Raum (R23-19)", () => {
  it("bietet geprüfte Themen ohne Ablage und ohne Klasse zur Auswahl an", async () => {
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    await waitHydrated();
    const user = userEvent.setup();
    const button = await screen.findByRole("button", {
      name: "Aus meinen Vokabeln wählen",
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText("Grundwortschatz · Schule")).toBeInTheDocument();
    await user.click(
      dialog.getByRole("checkbox", {
        name: "Alle Vokabeln aus Grundwortschatz · Schule auswählen",
      }),
    );
    await user.click(dialog.getByRole("button", { name: "Übernehmen" }));
    expect(
      await screen.findByText("2 Vokabeln übernommen."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Vokabel 1" })).toHaveValue(
      "pencil",
    );
    // Nichts startet ohne den Einstellungsschritt (Entscheidung 86).
    expect(mocks.openLiveRoom).not.toHaveBeenCalled();
  });
});
