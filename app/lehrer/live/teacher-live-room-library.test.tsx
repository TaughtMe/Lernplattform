import "fake-indexeddb/auto";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildTeacherRoomConfig } from "../../../src/integrations/laufdiktat/teacher-session";
import type { TeacherContentPackage } from "../../../src/domain/teacher-content-library";
import { LOCAL_DATA_AREAS } from "../../../src/storage/local-data-boundaries";
import {
  createTeacherClassRepository,
  TeacherClassDatabase,
  createTeacherContentLibraryRepository,
  createTeacherProfileRepository,
} from "../../../src/storage/teacher-class-settings";
import { LIVE_INTENT_KEY } from "../live-intent";
import { TeacherLiveRoom } from "./teacher-live-room";

const mocks = vi.hoisted(() => ({
  openLiveRoom: vi.fn(),
  updateLiveSession: vi.fn(),
  getLiveRoomState: vi.fn(),
  readTeacherLiveRoom: vi.fn(),
}));

// Hier geht es um die Ablage der Lehrkraft; der mitgelieferte Grundwortschatz
// (R23-19, seit der Freigabe von R23-2 sichtbar) ist in
// teacher-live-room-core.test.tsx abgedeckt.
vi.mock("../../../src/domain/core-content", () => ({
  deliveredCorePackages: () => [],
}));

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

const entry = (
  id: string,
  extra: Partial<TeacherContentPackage> = {},
): TeacherContentPackage => ({
  id,
  revision: 2,
  title: id,
  source: "Der Hund läuft. Die Katze schläft.",
  promptLocale: "en",
  answerLocale: "de",
  createdAt: "2026-09-01T10:00:00.000Z",
  updatedAt: "2026-09-02T10:00:00.000Z",
  kind: "text",
  ...extra,
});

const library = () => createTeacherContentLibraryRepository();

function renderRoom() {
  return render(
    <TeacherLiveRoom
      liveRoomConfig={{ url: "https://x.test", publishableKey: "key" }}
    />,
  );
}

/** „Speichern“ steht am Ende von Schritt 2 (Design 15b). */
async function saveInModeStep(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Weiter zu Modus" }));
  await user.click(screen.getByRole("button", { name: "Speichern" }));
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

describe("Inhalt aus der Ablage laden", () => {
  it("lädt einen Text samt Titel in den Editor und räumt die Adresse auf", async () => {
    await library().put(entry("t1", { title: "Tiere", textSplit: "zeile" }));
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?inhalt=t1&schritt=inhalt",
    );
    renderRoom();
    const source = await screen.findByRole("textbox", { name: "Text" });
    await waitFor(() =>
      expect(source).toHaveValue("Der Hund läuft. Die Katze schläft."),
    );
    expect(screen.getByRole("textbox", { name: "Titel" })).toHaveValue("Tiere");
    expect(screen.getByRole("button", { name: "Zeilen" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(window.location.pathname).toBe("/lehrer/live");
    // Es wurde kein Raum erstellt.
    expect(mocks.openLiveRoom).not.toHaveBeenCalled();
  });

  it("lädt Vokabeln mit ihren Sprachen", async () => {
    await library().put(
      entry("v1", {
        kind: "vocabulary",
        source: "go;gehen\nsee;sehen",
        promptLocale: "fr-FR",
        answerLocale: "de-DE",
      }),
    );
    window.history.replaceState(null, "", "/lehrer/live?inhalt=v1");
    renderRoom();
    expect(
      await screen.findByRole("textbox", { name: "Vokabel 2" }),
    ).toHaveValue("see");
    expect(screen.getByRole("combobox", { name: "Sprache links" })).toHaveValue(
      "fr-FR",
    );
  });

  it("lädt Mathe-Aufgaben", async () => {
    await library().put(entry("m1", { kind: "math", source: "3+4\n6+1" }));
    window.history.replaceState(null, "", "/lehrer/live?inhalt=m1");
    renderRoom();
    expect(await screen.findByText("2 Aufgaben")).toBeInTheDocument();
  });

  it("öffnet „neu“ mit der gewählten Art und „einstellungen“ im Modus-Schritt", async () => {
    window.history.replaceState(null, "", "/lehrer/live?neu=math");
    const { unmount } = renderRoom();
    expect(await screen.findByText("0 Aufgaben")).toBeInTheDocument();
    unmount();

    await library().put(entry("t1"));
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?inhalt=t1&schritt=einstellungen&modus=BATTLE",
    );
    renderRoom();
    expect(
      await screen.findByRole("heading", { name: "Modus wählen" }),
    ).toBeInTheDocument();
  });

  it("meldet einen fehlenden Inhalt, statt zu schweigen", async () => {
    window.history.replaceState(null, "", "/lehrer/live?inhalt=gibt-es-nicht");
    renderRoom();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "nicht mehr in der Ablage",
    );
  });
});

describe("Speichern in eine Klasse", () => {
  it("legt den Inhalt in der gewählten Klasse ab", async () => {
    renderRoom();
    await waitHydrated();
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole("textbox", { name: "Text" }),
      "Eins. Zwei.",
    );
    await user.click(screen.getByRole("button", { name: "Weiter zu Modus" }));
    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Klasse" }),
      CLASS_A,
    );
    // Die Zeile über dem Titel nennt die Klasse ohne doppeltes „Klasse“.
    expect(
      screen.getByText("Klasse 7b · Neues Laufdiktat"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitFor(async () =>
      expect((await library().list())[0]?.classIds).toEqual([CLASS_A]),
    );
  });

  it("legt eine neue Klasse an und speichert den Inhalt darin", async () => {
    renderRoom();
    await waitHydrated();
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole("textbox", { name: "Text" }),
      "Eins. Zwei.",
    );
    await user.click(screen.getByRole("button", { name: "Weiter zu Modus" }));
    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Klasse" }),
      "Neue Klasse …",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Name der neuen Klasse" }),
      "9c",
    );
    await user.click(screen.getByRole("button", { name: "Klasse anlegen" }));
    expect(await screen.findByText("Klasse „9c“ ist angelegt.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    const classes = await createTeacherClassRepository().list();
    const created = classes.find(({ name }) => name === "9c");
    expect(created).toBeDefined();
    await waitFor(async () =>
      expect((await library().list())[0]?.classIds).toEqual([created!.id]),
    );
  });
});

describe("Speichern und Löschen", () => {
  it("legt genau ein Paket an, hält die Revision bei Gleichem und erhöht sie bei Änderung", async () => {
    renderRoom();
    await waitHydrated();
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole("textbox", { name: "Text" }),
      "Eins. Zwei.",
    );
    await user.type(screen.getByRole("textbox", { name: "Titel" }), "Zahlen");
    await saveInModeStep(user);
    expect(
      await screen.findByText("„Zahlen“ ist vorbereitet."),
    ).toBeInTheDocument();

    let stored = await library().list();
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      title: "Zahlen",
      kind: "text",
      revision: 0,
      source: "Eins. Zwei.",
    });
    // „Speichern“ in Schritt 2 legt Modus und Optionen als Vorbereitung ab.
    expect(stored[0]?.prepared?.gameMode).toBe("LAUFDIKTAT");
    expect(stored[0]?.preparedAt).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Speichern" }));
    stored = await library().list();
    expect(stored).toHaveLength(1);
    expect(stored[0]?.revision).toBe(0);

    await user.click(screen.getByRole("button", { name: "Zurück" }));
    await user.type(screen.getByRole("textbox", { name: "Text" }), " Drei.");
    await saveInModeStep(user);
    await waitFor(async () =>
      expect((await library().list())[0]?.revision).toBe(1),
    );
    expect(await library().list()).toHaveLength(1);
  });

  it("ordnet neue Inhalte der Klasse aus der Adresse zu, auch ohne Profil", async () => {
    window.history.replaceState(
      null,
      "",
      `/lehrer/live?neu=text&klasse=${CLASS_A}`,
    );
    renderRoom();
    const user = userEvent.setup();
    const source = await screen.findByRole("textbox", { name: "Text" });
    await waitFor(() => expect(window.location.search).toBe(""));
    await user.type(source, "Eins. Zwei.");
    await saveInModeStep(user);
    await waitFor(async () => expect(await library().list()).toHaveLength(1));
    expect((await library().list())[0]?.classIds).toEqual([CLASS_A]);
  });

  it("ordnet unbekannte Klassen in der Adresse nicht zu", async () => {
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?neu=text&klasse=123e4567-e89b-42d3-a456-426614174099",
    );
    renderRoom();
    const user = userEvent.setup();
    const source = await screen.findByRole("textbox", { name: "Text" });
    await waitFor(() => expect(window.location.search).toBe(""));
    await user.type(source, "Eins.");
    await saveInModeStep(user);
    await waitFor(async () => expect(await library().list()).toHaveLength(1));
    expect((await library().list())[0]?.classIds).toBeUndefined();
  });

  it("legt nichts Leeres ab", async () => {
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?neu=text&schritt=einstellungen",
    );
    renderRoom();
    await waitHydrated();
    await userEvent.click(
      await screen.findByRole("button", { name: "Speichern" }),
    );
    expect(await screen.findByText(/Gib zuerst etwas ein/)).toBeInTheDocument();
    expect(await library().list()).toEqual([]);
  });

  it("löscht erst nach Bestätigung", async () => {
    await library().put(entry("t1", { title: "Tiere" }));
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?inhalt=t1&schritt=inhalt",
    );
    renderRoom();
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "Aus der Ablage löschen" }),
    );
    expect(await library().get("t1")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(await library().get("t1")).toBeDefined();

    await user.click(
      screen.getByRole("button", { name: "Aus der Ablage löschen" }),
    );
    await user.click(screen.getByRole("button", { name: "Ja, löschen" }));
    await waitFor(async () =>
      expect(await library().get("t1")).toBeUndefined(),
    );
    expect(
      await screen.findByText("„Tiere“ wurde aus der Ablage gelöscht."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Aus der Ablage löschen" }),
    ).not.toBeInTheDocument();
  });

  it("bietet „Löschen“ bei neuem Inhalt nicht an", async () => {
    renderRoom();
    await waitHydrated();
    expect(
      screen.queryByRole("button", { name: "Aus der Ablage löschen" }),
    ).not.toBeInTheDocument();
  });
});

describe("Lobby öffnen legt ab, der Start der Sitzung archiviert", () => {
  async function openLobbyWithText(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: "Weiter zu Modus" }));
    await user.click(screen.getByRole("button", { name: "Raum jetzt öffnen" }));
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));
  }

  it("legt ein neues Paket mit Titelvorschlag und Klasse an, noch ohne Durchführung", async () => {
    await createTeacherProfileRepository().put({
      id: "local-teacher",
      displayName: "Frau Test",
      school: "",
      email: "",
      subjects: [],
      lastLiveClassId: CLASS_A,
      updatedAt: "2026-09-01T10:00:00.000Z",
    });
    renderRoom();
    await waitHydrated();
    const user = userEvent.setup();
    await user.type(
      await screen.findByRole("textbox", { name: "Text" }),
      "Der Schulweg ist kurz.",
    );
    await openLobbyWithText(user);
    await waitFor(async () => expect(await library().list()).toHaveLength(1));
    const [stored] = await library().list();
    expect(stored).toMatchObject({
      title: "Der Schulweg ist kurz.",
      kind: "text",
      classIds: [CLASS_A],
      revision: 0,
    });
    // Eine Lobby allein ist keine Durchführung: Der Inhalt bleibt vorbereitet.
    expect(stored?.lastUsedAt).toBeUndefined();
  });

  it("aktualisiert das geladene Paket statt ein zweites anzulegen", async () => {
    await library().put(entry("t1", { title: "Tiere", revision: 3 }));
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?inhalt=t1&schritt=inhalt",
    );
    renderRoom();
    const user = userEvent.setup();
    await screen.findByRole("textbox", { name: "Titel" });
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Titel" })).toHaveValue(
        "Tiere",
      ),
    );
    await openLobbyWithText(user);
    // Das Ablegen läuft nach dem Öffnen der Lobby im Hintergrund.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await library().list()).toHaveLength(1);
    expect((await library().get("t1"))?.lastUsedAt).toBeUndefined();
    // Nichts geändert: Revision bleibt.
    expect((await library().get("t1"))?.revision).toBe(3);
  });
});

describe("Durchführung", () => {
  it("markiert beim Start der Sitzung den Inhalt samt Modus und Optionen als durchgeführt", async () => {
    await library().put(
      entry("t1", {
        classIds: [CLASS_A],
        preparedAt: "2026-09-03T10:00:00.000Z",
        prepared: { gameMode: "STATION", stationCount: 6, tts: true },
      }),
    );
    window.sessionStorage.setItem(
      LIVE_INTENT_KEY,
      JSON.stringify({ contentId: "t1", mode: "STATION", classId: CLASS_A }),
    );
    renderRoom();
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));
    // Die Lobby öffnet mit den gespeicherten Optionen.
    const config = mocks.openLiveRoom.mock.calls[0]![1] as Record<
      string,
      unknown
    >;
    expect(config).toMatchObject({
      stationMode: true,
      stationCount: 6,
      isTtsEnabled: true,
    });
    expect((await library().get("t1"))?.lastUsedAt).toBeUndefined();

    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "Sitzung starten" }),
    );
    await waitFor(async () =>
      expect((await library().get("t1"))?.lastUsedAt).toBeDefined(),
    );
    expect(await library().get("t1")).toMatchObject({
      preparedAt: "2026-09-03T10:00:00.000Z",
      prepared: { gameMode: "STATION", stationCount: 6, tts: true },
    });
  });
});

describe("Start-Absicht", () => {
  const intent = { contentId: "t1", mode: "STATION", classId: CLASS_A };

  it("öffnet die Lobby genau einmal und verbraucht die Absicht", async () => {
    await library().put(entry("t1", { classIds: [CLASS_A] }));
    window.sessionStorage.setItem(LIVE_INTENT_KEY, JSON.stringify(intent));
    const first = renderRoom();
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));
    expect(window.sessionStorage.getItem(LIVE_INTENT_KEY)).toBeNull();
    const config = mocks.openLiveRoom.mock.calls[0]![1] as Record<
      string,
      unknown
    >;
    expect(config["stationMode"]).toBe(true);
    expect(config["classSeal"]).toBeDefined();
    expect(
      await screen.findByRole("img", { name: "Raumcode 4829" }),
    ).toBeDefined();

    // Neu laden (ohne gespeicherten Raum im Test): kein zweiter Raum.
    first.unmount();
    renderRoom();
    await waitHydrated();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1);
  });

  it("startet ohne Klasse, wenn die Absicht keine nennt", async () => {
    await library().put(entry("t1"));
    window.sessionStorage.setItem(
      LIVE_INTENT_KEY,
      JSON.stringify({ ...intent, mode: "LAUFDIKTAT", classId: "" }),
    );
    renderRoom();
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));
    expect(mocks.openLiveRoom.mock.calls[0]![1]).not.toHaveProperty(
      "classSeal",
    );
  });

  it("öffnet „Kopfrechnen live“ ohne Inhaltsschritt mit den Regeln des Jahrgangs", async () => {
    window.sessionStorage.setItem(
      LIVE_INTENT_KEY,
      JSON.stringify({
        quick: "kopfrechnen-1",
        mode: "LAUFDIKTAT",
        classId: "",
      }),
    );
    renderRoom();
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));
    expect(window.sessionStorage.getItem(LIVE_INTENT_KEY)).toBeNull();
    const config = mocks.openLiveRoom.mock.calls[0]![1] as {
      words: { kind: string }[];
      classSeal?: string;
    };
    expect(config.words).toHaveLength(10);
    expect(config.words.every(({ kind }) => kind === "math")).toBe(true);
    expect(config).not.toHaveProperty("classSeal");
    expect(
      await screen.findByRole("img", { name: "Raumcode 4829" }),
    ).toBeDefined();
  });

  it("öffnet eine Wortbox als Laufdiktat mit zehn Wörtern", async () => {
    window.sessionStorage.setItem(
      LIVE_INTENT_KEY,
      JSON.stringify({
        quick: "wortbox-double-consonants",
        mode: "LAUFDIKTAT",
        classId: "",
      }),
    );
    renderRoom();
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));
    const config = mocks.openLiveRoom.mock.calls[0]![1] as {
      words: { kind: string; targetWord: string }[];
    };
    expect(config.words).toHaveLength(10);
    expect(config.words.every(({ kind }) => kind === "text")).toBe(true);
  });

  it("ignoriert eine kaputte Absicht", async () => {
    window.sessionStorage.setItem(LIVE_INTENT_KEY, "{kaputt");
    renderRoom();
    await waitHydrated();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(mocks.openLiveRoom).not.toHaveBeenCalled();
  });

  it("überschreibt bei offenem Raum nichts", async () => {
    await library().put(entry("t1", { title: "Tiere" }));
    const stored = {
      roomId: "room-0",
      code: "1111",
      accessToken: "a".repeat(32),
    };
    mocks.readTeacherLiveRoom.mockReturnValue(stored);
    mocks.getLiveRoomState.mockResolvedValue({
      status: "lobby",
      sessionId: null,
      config: buildTeacherRoomConfig({
        contentMode: "text",
        source: "Offener Raum.",
        vocabularyDirection: "left-to-right",
        gameMode: "LAUFDIKTAT",
        shuffleWords: false,
        repeatWrongAnswers: true,
      }),
    });
    window.sessionStorage.setItem(LIVE_INTENT_KEY, JSON.stringify(intent));
    window.history.replaceState(null, "", "/lehrer/live?inhalt=t1");
    renderRoom();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Es ist schon ein Raum offen",
    );
    expect(mocks.openLiveRoom).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(LIVE_INTENT_KEY)).toBeNull();
    expect(
      await screen.findByRole("img", { name: "Raumcode 1111" }),
    ).toBeInTheDocument();
    expect((await library().get("t1"))?.title).toBe("Tiere");
  });
});

describe("Vokabeln aus der Ablage wählen", () => {
  const vocabulary = (
    id: string,
    title: string,
    source: string,
    extra: Partial<TeacherContentPackage> = {},
  ) =>
    entry(id, {
      kind: "vocabulary",
      title,
      source,
      promptLocale: "en-GB",
      answerLocale: "de-DE",
      classIds: [CLASS_A],
      ...extra,
    });

  async function seed() {
    await createTeacherProfileRepository().put({
      id: "local-teacher",
      displayName: "Frau Test",
      school: "",
      email: "",
      subjects: [],
      lastLiveClassId: CLASS_A,
      updatedAt: "2026-09-01T10:00:00.000Z",
    });
    await library().put(
      vocabulary(
        "u3",
        "Unit 3",
        "apple;Apfel;Food\nbread;Brot;Food\nhouse;Haus",
        { updatedAt: "2026-10-01T10:00:00.000Z" },
      ),
    );
    await library().put(vocabulary("u2", "Unit 2", "dog;Hund\nfish;Fisch"));
    await library().put(
      vocabulary("fr", "Français", "maison;Haus", {
        promptLocale: "fr-FR",
        updatedAt: "2026-09-10T10:00:00.000Z",
      }),
    );
    await library().put(
      vocabulary("other", "Ohne Klasse", "cat;Katze", { classIds: [] }),
    );
  }

  async function openPicker(user: ReturnType<typeof userEvent.setup>) {
    const button = await screen.findByRole("button", {
      name: "Aus meinen Vokabeln wählen",
    });
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    return within(await screen.findByRole("dialog"));
  }

  const abfrageDate = () => {
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.`;
  };

  it("übernimmt eine Auswahl aus zwei Paketen, Dubletten nur einmal", async () => {
    await seed();
    await library().put(
      vocabulary("dup", "Dublette", "Apple;apfel;Alt\nbird;Vogel", {
        updatedAt: "2026-09-05T10:00:00.000Z",
      }),
    );
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    const dialog = await openPicker(user);

    // Klassenfilter: Das Paket ohne Klasse fehlt, bis „Alle Klassen“ gewählt ist.
    expect(dialog.queryByText("Ohne Klasse")).not.toBeInTheDocument();
    await user.click(dialog.getByRole("checkbox", { name: "Alle Klassen" }));
    expect(dialog.getByText("Ohne Klasse")).toBeInTheDocument();
    await user.click(dialog.getByRole("checkbox", { name: "Alle Klassen" }));
    expect(dialog.queryByText("Ohne Klasse")).not.toBeInTheDocument();

    await user.click(
      dialog.getByRole("checkbox", {
        name: "Alle Vokabeln aus Unit 3 auswählen",
      }),
    );
    // Sprachfilter: Das französische Paket ist jetzt ausgeblendet.
    expect(
      dialog.getByText("1 Paket in anderen Sprachen ausgeblendet"),
    ).toBeInTheDocument();
    expect(dialog.queryByText("Français")).not.toBeInTheDocument();

    await user.click(dialog.getByRole("button", { name: /Dublette/ }));
    await user.click(dialog.getByRole("checkbox", { name: "Apple → apfel" }));
    await user.click(dialog.getByRole("checkbox", { name: "bird → Vogel" }));
    expect(dialog.getByRole("status")).toHaveTextContent("5 ausgewählt");
    await user.click(dialog.getByRole("button", { name: "Übernehmen" }));

    expect(
      await screen.findByText("4 Vokabeln übernommen."),
    ).toBeInTheDocument();
    expect(screen.getByText("4 Vokabeln")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Vokabel 1" })).toHaveValue(
      "apple",
    );
    expect(screen.getByRole("textbox", { name: "Tag Vokabel 1" })).toHaveValue(
      "Food",
    );
    expect(screen.getByRole("textbox", { name: "Vokabel 4" })).toHaveValue(
      "bird",
    );
    expect(screen.getByRole("textbox", { name: "Titel" })).toHaveValue(
      `Abfrage ${abfrageDate()} · Unit 3 + 1 weitere`,
    );
    expect(
      screen.getByText(/Wird beim Start als neue Abfrage abgelegt/),
    ).toBeInTheDocument();
  });

  it("legt beim Öffnen der Lobby ein neues Paket an und lässt das geladene unverändert", async () => {
    await seed();
    const before = await library().get("u3");
    window.history.replaceState(
      null,
      "",
      "/lehrer/live?inhalt=u3&schritt=inhalt",
    );
    renderRoom();
    const user = userEvent.setup();
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Titel" })).toHaveValue(
        "Unit 3",
      ),
    );
    const dialog = await openPicker(user);
    await user.click(
      dialog.getByRole("checkbox", {
        name: "Alle Vokabeln aus Unit 2 auswählen",
      }),
    );
    // Schon im Heft: wird übersprungen.
    await user.click(dialog.getByRole("button", { name: /Unit 3/ }));
    await user.click(
      dialog.getByRole("checkbox", {
        name: "Alle Vokabeln aus Unit 3 auswählen",
      }),
    );
    await user.click(dialog.getByRole("button", { name: "Übernehmen" }));
    expect(
      await screen.findByText(
        "2 Vokabeln übernommen, 3 standen schon im Heft.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Titel" })).toHaveValue(
      `Abfrage ${abfrageDate()} · Unit 3 + 1 weitere`,
    );

    await user.click(screen.getByRole("button", { name: "Weiter zu Modus" }));
    await user.click(screen.getByRole("button", { name: "Raum jetzt öffnen" }));
    await waitFor(() => expect(mocks.openLiveRoom).toHaveBeenCalledTimes(1));

    await waitFor(async () => expect(await library().list()).toHaveLength(5));
    expect(await library().get("u3")).toEqual(before);
    const created = (await library().list()).find(({ title }) =>
      title.startsWith("Abfrage"),
    );
    expect(created).toMatchObject({
      kind: "vocabulary",
      classIds: [CLASS_A],
      revision: 0,
    });
    expect(created?.source).toContain("dog;Hund");
    expect(created?.source).toContain("apple;Apfel;Food");
    expect(created?.lastUsedAt).toBeUndefined();
  });

  it("behält einen selbst gewählten Titel", async () => {
    await seed();
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    await waitFor(() => expect(window.location.search).toBe(""));
    await user.type(
      await screen.findByRole("textbox", { name: "Titel" }),
      "Mein Test",
    );
    const dialog = await openPicker(user);
    await user.click(dialog.getByRole("button", { name: /Unit 2/ }));
    await user.click(dialog.getByRole("checkbox", { name: "dog → Hund" }));
    await user.click(dialog.getByRole("button", { name: "Übernehmen" }));
    expect(
      await screen.findByText("1 Vokabel übernommen."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Titel" })).toHaveValue(
      "Mein Test",
    );
  });

  it("sucht in Tags und klappt Treffer auf", async () => {
    await seed();
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    const dialog = await openPicker(user);
    await user.type(
      dialog.getByRole("searchbox", { name: "Vokabeln durchsuchen" }),
      "food",
    );
    expect(
      dialog.getByRole("checkbox", { name: "bread → Brot" }),
    ).toBeVisible();
    expect(dialog.queryByText("Unit 2")).not.toBeInTheDocument();
    expect(dialog.queryByRole("checkbox", { name: "house → Haus" })).toBeNull();
  });

  it("übernimmt im leeren Heft auch das Sprachpaar", async () => {
    await seed();
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    const dialog = await openPicker(user);
    await user.click(
      dialog.getByRole("checkbox", {
        name: "Alle Vokabeln aus Français auswählen",
      }),
    );
    expect(dialog.queryByText("Unit 3")).not.toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Übernehmen" }));
    expect(
      await screen.findByRole("combobox", { name: "Sprache links" }),
    ).toHaveValue("fr-FR");
  });

  it("findet das Paket auch, wenn seine Kennung Doppelpunkte enthält", async () => {
    await seed();
    await library().put(
      vocabulary("kurs:fr:1", "Cours", "chat;Katze", {
        promptLocale: "fr-FR",
        updatedAt: "2026-09-20T10:00:00.000Z",
      }),
    );
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    const dialog = await openPicker(user);
    await user.click(
      dialog.getByRole("checkbox", {
        name: "Alle Vokabeln aus Cours auswählen",
      }),
    );
    // Das Sprachpaar des gewählten Pakets blendet die englischen aus.
    expect(dialog.queryByText("Unit 3")).not.toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Übernehmen" }));
    expect(
      await screen.findByRole("combobox", { name: "Sprache links" }),
    ).toHaveValue("fr-FR");
  });

  it("behält den Katalog, wenn das Neuladen der Ablage fehlschlägt", async () => {
    await seed();
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    const first = await openPicker(user);
    expect(first.getByText(/Unit 3/)).toBeInTheDocument();
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );
    await waitFor(() =>
      expect(document.querySelector("dialog[open]")).toBeNull(),
    );
    const failing = vi
      .spyOn(
        Object.getPrototypeOf(
          Object.getPrototypeOf(new TeacherClassDatabase().contentPackages),
        ),
        "orderBy",
      )
      .mockImplementation(() => {
        throw new Error("IndexedDB nicht erreichbar");
      });
    try {
      window.dispatchEvent(new Event("teacher-data-changed"));
      const button = screen.getByRole("button", {
        name: "Aus meinen Vokabeln wählen",
      });
      await waitFor(() => expect(failing).toHaveBeenCalled());
      expect(button).toBeEnabled();
      await user.click(button);
      const again = within(await screen.findByRole("dialog"));
      expect(again.getByText(/Unit 3/)).toBeInTheDocument();
    } finally {
      failing.mockRestore();
    }
  });

  it("sperrt den Knopf, solange kein Vokabelpaket vorliegt", async () => {
    await library().put(entry("t1"));
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const button = await screen.findByRole("button", {
      name: "Aus meinen Vokabeln wählen",
    });
    expect(button).toBeDisabled();
    expect(
      screen.getByText("Noch keine Vokabelpakete in der Ablage"),
    ).toBeInTheDocument();
  });

  it("schließt mit Escape ohne Übernahme", async () => {
    await seed();
    window.history.replaceState(null, "", "/lehrer/live?neu=vocabulary");
    renderRoom();
    const user = userEvent.setup();
    const dialog = await openPicker(user);
    await user.click(dialog.getByRole("button", { name: /Unit 2/ }));
    await user.click(dialog.getByRole("checkbox", { name: "dog → Hund" }));
    // Escape löst im Browser „cancel“ am Dialog aus (jsdom kennt das nicht).
    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", { cancelable: true }),
    );
    await waitFor(() =>
      expect(document.querySelector("dialog[open]")).toBeNull(),
    );
    expect(screen.getByRole("textbox", { name: "Vokabel 1" })).toHaveValue("");
  });
});
