import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LearningEventV1 } from "../../src/domain/learning-bundle";
import {
  createLearningBoxCard,
  type LearningBoxCard,
} from "../../src/domain/learning-box";
import { learningWordId } from "../../src/domain/learning-word-progress";
import { resolveStages, resolveVisibility } from "../../src/domain/release";
import { markHardwareKeyboardSeen } from "../../src/storage/hardware-keyboard";
import { PersonalLearningDatabase } from "../../src/storage/personal-learning-events";
import { ReleaseProvider } from "../release/release-context";
import { LearnerHome } from "./learner-home";

// Die Startseite öffnet die Datenbank des persönlichen Bereichs mit dem
// Standardnamen; fake-indexeddb ersetzt IndexedDB für jeden Test neu.
const NOW = new Date(2026, 9, 19, 12, 0);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function dueCard(index: number): LearningBoxCard {
  return {
    ...createLearningBoxCard({
      deckId: "stapel",
      question: `Frage ${index}`,
      answer: `Antwort ${index}`,
      now: NOW.getTime() - 20 * DAY,
    }),
    interval: 3,
    box: 2,
    nextReview: NOW.getTime() - 2 * HOUR,
    lastReviewed: NOW.getTime() - 3 * DAY,
    reverseInterval: 3,
    reverseBox: 2,
    reverseNextReview: NOW.getTime() - 2 * HOUR,
  };
}

function event(
  objectId: string,
  occurredAt: Date,
  direction: LearningEventV1["direction"] = "prompt-to-answer",
): LearningEventV1 {
  return {
    id: `${objectId}-${occurredAt.getTime()}-${direction}`,
    learningObjectId: objectId,
    occurredAt: occurredAt.toISOString(),
    source: "learning-box",
    learningArea: "vocabulary",
    roundId: `runde-${objectId}`,
    direction,
    answerMode: "typed",
    help: "none",
    assessment: {
      knowledge: "correct",
      writing: "correct",
      selfCorrected: false,
    },
  };
}

async function seed(
  fill: (database: PersonalLearningDatabase) => Promise<void>,
) {
  const database = new PersonalLearningDatabase();
  await fill(database);
  database.close();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
});

afterEach(async () => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
  Reflect.deleteProperty(window, "matchMedia");
  Reflect.deleteProperty(navigator, "storage");
  await Dexie.delete(new PersonalLearningDatabase().name);
});

describe("LearnerHome", () => {
  it("zeigt die Tagesportion von 20 statt des gesamten Rückstands", async () => {
    // 150 fällige Karten (jeweils beide Richtungen) bilden den Rückstand.
    await seed(async (database) => {
      await database.learningBoxCards.bulkPut(
        Array.from({ length: 150 }, (_, index) => dueCard(index)),
      );
    });
    render(<LearnerHome />);

    expect(await screen.findByText("0 von 20 Aufgaben heute")).toBeVisible();
    // Statt der Kacheln steht die Aufgabenkarte des Bereichs mit Aufgaben.
    const card = within(
      screen.getByRole("list", { name: "Aufgaben für heute" }),
    ).getByRole("link", { name: /Vokabeln/ });
    expect(card).toHaveAttribute("href", "/lernbox?heute=1");
    expect(card).toHaveTextContent("0 von 20 geschafft");
    expect(screen.queryByText("schwierige Wörter")).not.toBeInTheDocument();
    expect(screen.getByText("0 / 20")).toBeVisible();
    expect(
      screen.getByText("Noch 20 Aufgaben, dann ist der Tag voll."),
    ).toBeVisible();
    expect(screen.queryByText(/150|300/)).not.toBeInTheDocument();
    // „Weiterlernen“ startet die Portion im Modul des ersten offenen Elements.
    for (const link of screen.getAllByRole("link", { name: "Weiterlernen" })) {
      expect(link).toHaveAttribute("href", "/lernbox?heute=1");
    }
  });

  it("zeigt je Bereich mit Aufgaben eine Karte; geschaffte rücken mit Haken ans Ende", async () => {
    const word = "Fahrrad";
    await seed(async (database) => {
      await database.learningWordProgress.put({
        id: learningWordId(word),
        word,
        stage: 2,
        box: 3,
        dueAt: new Date(NOW.getTime() - DAY).toISOString(),
        attempts: 2,
        incorrectAttempts: 0,
        helpUses: 0,
        lastPracticedAt: new Date(NOW.getTime() - 3 * DAY).toISOString(),
      });
      await database.learningBoxCards.bulkPut([dueCard(1)]);
    });
    const first = render(<LearnerHome />);
    const list = await screen.findByRole("list", {
      name: "Aufgaben für heute",
    });
    // Deutsch und Vokabeln haben Aufgaben, Mathe nicht: zwei Karten, offen.
    expect(
      within(list)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(
      expect.arrayContaining([
        "/frei/german/lernwoerter?heute=1",
        "/lernbox?heute=1",
      ]),
    );
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).queryByText(/Rechnen/)).not.toBeInTheDocument();
    first.unmount();

    // Das Wort ist geübt: Die Karte bleibt, mit Haken, und steht hinten.
    await seed(async (database) => {
      await database.learningEvents.put({
        ...event(learningWordId(word), new Date(NOW.getTime() + 60_000)),
        source: "learning-word",
        learningArea: "german",
      });
    });
    render(<LearnerHome />);
    await screen.findByText("1 von 3 Aufgaben heute");
    const items = within(
      screen.getByRole("list", { name: "Aufgaben für heute" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Vokabeln");
    expect(items[0]).toHaveTextContent("0 von 2 geschafft");
    expect(items[1]).toHaveTextContent("Wörter üben");
    expect(items[1]).toHaveTextContent("geschafft");
    expect(within(items[1]!).queryByRole("link")).toBeNull();
  });

  it("lädt auch unter React StrictMode (Dexie öffnet nach dem Cleanup wieder)", async () => {
    await seed(async (database) => {
      await database.learningBoxCards.bulkPut(
        Array.from({ length: 30 }, (_, index) => dueCard(index)),
      );
    });
    // StrictMode läuft den Effekt zweimal; das Cleanup schließt die Datenbank.
    render(
      <StrictMode>
        <LearnerHome />
      </StrictMode>,
    );
    expect(await screen.findByText("0 von 20 Aufgaben heute")).toBeVisible();
  });

  it("zählt erledigte Elemente, aber freies Üben lässt das Ziel nicht wachsen", async () => {
    await seed(async (database) => {
      await database.learningBoxCards.bulkPut(
        Array.from({ length: 150 }, (_, index) => dueCard(index)),
      );
    });
    const first = render(<LearnerHome />);
    expect(await screen.findByText("0 von 20 Aufgaben heute")).toBeVisible();
    first.unmount();

    // Vorgemerktes Element beantwortet, dazu viel freies Üben an anderem Stoff.
    const stored = await (async () => {
      const database = new PersonalLearningDatabase();
      const [plan] = await database.dailyPlans.toArray();
      database.close();
      return plan!;
    })();
    const planned = stored.items[0]!;
    await seed(async (database) => {
      await database.learningEvents.bulkPut([
        event(
          planned.objectIds[0]!,
          new Date(NOW.getTime() + 5 * 60_000),
          planned.direction === "reverse"
            ? "answer-to-prompt"
            : "prompt-to-answer",
        ),
        ...Array.from({ length: 40 }, (_, index) =>
          event(`frei-${index}`, new Date(NOW.getTime() + 10 * 60_000)),
        ),
      ]);
    });
    vi.setSystemTime(new Date(NOW.getTime() + HOUR));
    render(<LearnerHome />);

    expect(await screen.findByText("1 von 20 Aufgaben heute")).toBeVisible();
    expect(screen.getByText("1 / 20")).toBeVisible();
    expect(
      screen.getByText("Noch 19 Aufgaben, dann ist der Tag voll."),
    ).toBeVisible();
  });

  it("meldet das Tagesziel als geschafft, wenn alle Elemente erledigt sind", async () => {
    const word = "Fahrrad";
    await seed(async (database) => {
      await database.learningWordProgress.put({
        id: learningWordId(word),
        word,
        stage: 2,
        box: 3,
        dueAt: new Date(NOW.getTime() - DAY).toISOString(),
        attempts: 2,
        incorrectAttempts: 0,
        helpUses: 0,
        lastPracticedAt: new Date(NOW.getTime() - 3 * DAY).toISOString(),
      });
    });
    const first = render(<LearnerHome />);
    expect(await screen.findByText("0 von 1 Aufgabe heute")).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: "Weiterlernen" })[0],
    ).toHaveAttribute("href", "/frei/german/lernwoerter?heute=1");
    first.unmount();

    await seed(async (database) => {
      await database.learningEvents.put({
        ...event(learningWordId(word), new Date(NOW.getTime() + 60_000)),
        source: "learning-word",
        learningArea: "german",
      });
    });
    render(<LearnerHome />);
    expect(
      await screen.findByText(
        "Tagesziel geschafft – alles Weitere ist ein Extra",
      ),
    ).toBeVisible();
    expect(screen.getByText("Für heute ist alles geschafft.")).toBeVisible();
    // Ohne offenes Element gilt wieder die Empfehlung beziehungsweise „Üben“.
    expect(
      screen.getAllByRole("link", { name: "Weiterlernen" })[0],
    ).not.toHaveAttribute("href", expect.stringContaining("heute=1"));
  });

  it("führt bei einer Klassenaufgabe direkt zu deren Übungsseite", async () => {
    await seed(async (database) => {
      await database.learningEvents.put({
        ...event("klasse-wort", new Date(NOW.getTime() - HOUR)),
        source: "lesson",
        practice: { title: "Klassenaufgabe", route: "/klasse/7b/aufgaben" },
        assessment: {
          knowledge: "incorrect",
          writing: "incorrect",
          selfCorrected: false,
        },
      });
    });
    render(<LearnerHome />);
    expect(await screen.findByText("0 von 1 Aufgabe heute")).toBeVisible();
    expect(
      screen.getAllByRole("link", { name: "Weiterlernen" })[0],
    ).toHaveAttribute("href", "/klasse/7b/aufgaben");
  });

  it("begrüßt ein Kind ohne Lernstand ohne Bereichskarten; „Loslegen“ führt nach „Üben“ (C-003)", async () => {
    render(<LearnerHome />);
    expect(
      await screen.findByText(
        "Schön, dass du da bist! Tippe auf Loslegen und such dir etwas aus.",
      ),
    ).toBeVisible();
    // Alles ist auch über „Üben“ erreichbar: keine festen Karten.
    expect(
      screen.queryByRole("list", { name: "Aufgaben für heute" }),
    ).not.toBeInTheDocument();
    const start = screen.getAllByRole("link", { name: "Loslegen" });
    expect(start.length).toBeGreaterThan(0);
    for (const link of start) {
      expect(link).toHaveAttribute("href", "/ueben");
    }
    expect(
      screen.queryByRole("link", { name: "Weiterlernen" }),
    ).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("Heute ist nichts dran");
    expect(document.body).not.toHaveTextContent("Tastenwelt");
    expect(screen.queryByText("schwierige Wörter")).not.toBeInTheDocument();
  });

  it("zeigt Aufgabenkarten nur für Bereiche, die laut Freigaberegister sichtbar sind", async () => {
    await seed(async (database) => {
      await database.learningBoxCards.bulkPut([dueCard(1)]);
    });
    render(
      <ReleaseProvider
        value={resolveVisibility(resolveStages("lernbox=vorschau"), false)}
      >
        <LearnerHome />
      </ReleaseProvider>,
    );
    await screen.findByText("0 von 2 Aufgaben heute");
    // Die Aufgaben zählen im Ziel, die Karte des verborgenen Bereichs fehlt.
    expect(
      screen.queryByRole("list", { name: "Aufgaben für heute" }),
    ).not.toBeInTheDocument();
  });

  it("sagt an einem leeren Tag „noch nichts geplant“ und bietet „Frei üben“ statt „Weiterlernen“ an", async () => {
    // Ein Wort ist geübt, aber erst in der Zukunft wieder dran: Lernstand ja, Portion leer.
    await seed(async (database) => {
      await database.learningWordProgress.put({
        id: learningWordId("Fahrrad"),
        word: "Fahrrad",
        stage: 2,
        box: 3,
        dueAt: new Date(NOW.getTime() + 5 * DAY).toISOString(),
        attempts: 2,
        incorrectAttempts: 0,
        helpUses: 0,
        lastPracticedAt: new Date(NOW.getTime() - DAY).toISOString(),
      });
    });
    render(<LearnerHome />);
    expect(
      await screen.findByText(
        "Heute ist noch nichts geplant – such dir etwas aus",
      ),
    ).toBeVisible();
    expect(screen.getByText("Heute ist noch nichts geplant.")).toBeVisible();
    expect(document.body).not.toHaveTextContent("nichts dran");
    expect(document.body).not.toHaveTextContent("alles geschafft");
    expect(
      screen.queryByRole("link", { name: "Weiterlernen" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "Aufgaben für heute" }),
    ).toBeNull();
    // Ohne Tastatur-Merkmal ist die Tastenwelt nicht der Vorschlag.
    for (const link of await screen.findAllByRole("link", {
      name: "Frei üben",
    })) {
      expect(link).toHaveAttribute("href", "/ueben");
    }
  });

  it("empfiehlt die Tastenwelt erst, wenn auf dem Gerät eine Hardwaretastatur benutzt wurde", async () => {
    await seed(async (database) => {
      await database.learningWordProgress.put({
        id: learningWordId("Fahrrad"),
        word: "Fahrrad",
        stage: 2,
        box: 3,
        dueAt: new Date(NOW.getTime() + 5 * DAY).toISOString(),
        attempts: 2,
        incorrectAttempts: 0,
        helpUses: 0,
        lastPracticedAt: new Date(NOW.getTime() - DAY).toISOString(),
      });
    });
    markHardwareKeyboardSeen();
    render(<LearnerHome />);
    await screen.findByText(
      "Heute ist noch nichts geplant – such dir etwas aus",
    );
    for (const link of await screen.findAllByRole("link", {
      name: "Weiterlernen",
    })) {
      expect(link).toHaveAttribute("href", "/frei/typing");
    }
  });

  it("stürzt nicht ab und zeigt keinen Rückstand, wenn der Lernstand nicht lädt", async () => {
    await seed(async (database) => {
      await database.learningEvents.put({ id: "kaputt" } as never);
    });
    render(<LearnerHome />);
    expect(
      await screen.findByText(
        "Heute ist noch nichts geplant – such dir etwas aus",
      ),
    ).toBeVisible();
    expect(
      screen.queryByText(/von \d+ Aufgaben heute/),
    ).not.toBeInTheDocument();
    // Ein unlesbarer Lernstand ist kein Erstkontakt.
    await screen.findAllByRole("link", { name: "Frei üben" });
    expect(
      screen.queryByRole("list", { name: "Aufgaben für heute" }),
    ).toBeNull();
  });

  it("verlinkt Training und „Mein Stand“ (Freigabe „diagnostik“)", async () => {
    await seed(async (database) => {
      await database.learningBoxCards.bulkPut([dueCard(1)]);
    });
    render(<LearnerHome />);
    await screen.findByText("0 von 2 Aufgaben heute");
    const more = screen.getByRole("navigation", { name: "Mehr für dich" });
    expect(
      within(more).getByRole("link", { name: "Training" }),
    ).toHaveAttribute("href", "/lernen/training");
    expect(
      within(more).getByRole("link", { name: "Mein Stand" }),
    ).toHaveAttribute("href", "/lernen/profil");
    expect(document.body).not.toHaveTextContent("Kompetenzprofil");
  });

  it("zeigt beim Erstkontakt nur Startpunkt und Üben mit Uhr, ohne Freigabe keinen Weg", async () => {
    const first = render(<LearnerHome />);
    const more = await screen.findByRole("navigation", {
      name: "Mehr für dich",
    });
    expect(within(more).getAllByRole("link")).toHaveLength(2);
    expect(
      within(more).getByRole("link", { name: "Startpunkt" }),
    ).toHaveAttribute("href", "/lernen/startpunkt");
    // L25-1: Fach wählen, Startpunkt stellt ein, dann 10 Minuten mit Uhr.
    expect(
      within(more).getByRole("link", { name: "Üben mit Uhr" }),
    ).toHaveAttribute("href", "/lernen/startpunkt?uhr=10");
    first.unmount();

    render(
      <ReleaseProvider
        value={resolveVisibility(resolveStages("diagnostik=vorschau"), false)}
      >
        <LearnerHome />
      </ReleaseProvider>,
    );
    await screen.findAllByRole("link", { name: "Loslegen" });
    expect(
      screen.queryByRole("navigation", { name: "Mehr für dich" }),
    ).not.toBeInTheDocument();
  });
});

describe("LearnerHome: Schutz vor Speicherverlust", () => {
  const IPAD = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)";
  const RESTORE = "Ich habe schon gelernt – Sicherung einspielen";
  const INSTALL_TEXT =
    /Füge den Lernraum zuerst zum Home-Bildschirm hinzu\. Dann bleiben deine Daten sicherer\. Wichtig: Was du hier im Browser lernst, ist in der App nicht zu sehen\./;

  function useIpadBrowser(standalone = false) {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(IPAD);
    window.matchMedia = vi.fn().mockReturnValue({
      matches: standalone,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  }

  async function seedCard() {
    await seed(async (database) => {
      await database.learningBoxCards.bulkPut([dueCard(1)]);
    });
  }

  it("bietet auf einem leeren Gerät das Einspielen einer Sicherung an", async () => {
    render(<LearnerHome />);
    const link = await screen.findByRole("link", { name: RESTORE });
    // Kein zweiter Einspielweg: der Knopf führt zum vorhandenen in den Einstellungen.
    expect(link).toHaveAttribute("href", "/lernen/einstellungen#backup-title");
    expect(screen.queryByText(INSTALL_TEXT)).not.toBeInTheDocument();
  });

  it("zeigt iPad im Browser vor dem ersten Lernen die Installationsempfehlung", async () => {
    useIpadBrowser();
    render(<LearnerHome />);
    expect(await screen.findByText(INSTALL_TEXT)).toBeVisible();
    expect(screen.getByText(/„Zum Home-Bildschirm“/)).toBeVisible();
    expect(screen.getByRole("link", { name: RESTORE })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Trotzdem im Browser lernen" }),
    ).toBeVisible();
  });

  it("merkt sich „Trotzdem im Browser lernen“ und lässt das Einspielen stehen", async () => {
    useIpadBrowser();
    const first = render(<LearnerHome />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Trotzdem im Browser lernen" }),
    );
    expect(screen.queryByText(INSTALL_TEXT)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: RESTORE })).toBeVisible();
    first.unmount();

    render(<LearnerHome />);
    expect(await screen.findByRole("link", { name: RESTORE })).toBeVisible();
    expect(screen.queryByText(INSTALL_TEXT)).not.toBeInTheDocument();
  });

  it("empfiehlt die Installation nicht in der installierten App", async () => {
    useIpadBrowser(true);
    render(<LearnerHome />);
    expect(await screen.findByRole("link", { name: RESTORE })).toBeVisible();
    expect(screen.queryByText(INSTALL_TEXT)).not.toBeInTheDocument();
  });

  it("zeigt mit vorhandenem Lernstand keinen der beiden Hinweise", async () => {
    useIpadBrowser();
    await seedCard();
    render(<LearnerHome />);
    expect(await screen.findByText(/von \d+ Aufgaben? heute/)).toBeVisible();
    expect(screen.queryByText(INSTALL_TEXT)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: RESTORE }),
    ).not.toBeInTheDocument();
  });

  it("bittet nach dem ersten Lernen still um dauerhaften Speicher", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: { persist, persisted: vi.fn().mockResolvedValue(false) },
    });
    await seedCard();
    render(<LearnerHome />);
    await screen.findByText(/von \d+ Aufgaben? heute/);
    await vi.waitFor(() => expect(persist).toHaveBeenCalledOnce());
  });

  it("bittet auf einem leeren Gerät noch nicht um dauerhaften Speicher", async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: { persist, persisted: vi.fn().mockResolvedValue(false) },
    });
    render(<LearnerHome />);
    await screen.findByRole("link", { name: RESTORE });
    expect(persist).not.toHaveBeenCalled();
  });

  it("zählt auch einen beschädigten Eintrag als Lernstand und zeigt keine Hinweise", async () => {
    await seed(async (database) => {
      await database.learningEvents.put({ id: "kaputt" } as never);
    });
    render(<LearnerHome />);
    await screen.findByText(
      "Heute ist noch nichts geplant – such dir etwas aus",
    );
    expect(
      screen.queryByRole("link", { name: RESTORE }),
    ).not.toBeInTheDocument();
  });
});
