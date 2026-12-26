import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { CompetenceEntry } from "../../../src/domain/competence-profile";
import {
  competenceExplanation,
  profileGroups,
  profileSteps,
} from "./profile-copy";
import { ProfileScreen } from "./profile-screen";
import { MATH_LEVELS, SPELLING_LEVELS } from "../../../src/domain/start-point";

function entry(input: Partial<CompetenceEntry> = {}): CompetenceEntry {
  return {
    id: "wortbox:ck-tz",
    kind: "wortbox",
    module: "german",
    label: "ck und tz",
    route: "/frei/german/lernwoerter?sammlung=ck-tz",
    level: "im-aufbau",
    reason: { code: "building", missing: ["share"] },
    objects: 100,
    started: 30,
    safe: 20,
    needed: 80,
    open: 2,
    cleanDays: 3,
    ...input,
  };
}

const FORBIDDEN = [/fällig/i, /leitner/i, /durchgang/i, /merkstufe/i, /%/];

describe("Kompetenzprofil: Texte", () => {
  it("erklärt jeden Grund in einem kurzen Satz", () => {
    expect(
      competenceExplanation(
        entry({ level: "neu", reason: { code: "no-answers" } }),
      ),
    ).toBe("Hier hast du noch nichts geübt.");
    // Zuerst die Zahl, dann die Herleitung; kein Abstand zum Ziel (F30-7).
    expect(competenceExplanation(entry())).toBe(
      "20 Wörter sicher. Ein Wort ist sicher, wenn du es in der Wiederholung an zwei Tagen ohne Hilfe richtig geschrieben hast.",
    );
    expect(competenceExplanation(entry({ safe: 1 }))).toMatch(
      /^1 Wort sicher\./,
    );
    expect(competenceExplanation(entry({ safe: 0 }))).toMatch(
      /^Noch kein Wort sicher\./,
    );
    expect(
      competenceExplanation(
        entry({ kind: "vokabelstapel", objects: 10, safe: 3, needed: 8 }),
      ),
    ).toBe(
      "3 Karten sicher. Eine Karte ist sicher, wenn du sie an zwei Tagen ohne Hilfe richtig geschrieben hast.",
    );
    expect(
      competenceExplanation(
        entry({ level: "sicher", reason: { code: "safe" }, safe: 84 }),
      ),
    ).toMatch(/^84 Wörter sicher\./);
    for (const text of [competenceExplanation(entry())]) {
      expect(text).not.toMatch(/brauchst du|von 100/);
    }
    expect(
      competenceExplanation(
        entry({
          kind: "rechenart",
          reason: { code: "building", missing: ["box", "days"] },
        }),
      ),
    ).toBe(
      "Ein Fehler wartet noch auf eine Wiederholung. Übe auch an einem anderen Tag.",
    );
    expect(
      competenceExplanation(
        entry({
          kind: "tastenwelt",
          reason: { code: "no-recall-box" },
        }),
      ),
    ).toMatch(/Mehr messen wir hier noch nicht/);
  });

  it("weist bei Vokabeln das Schreiben getrennt vom Wissen aus", () => {
    const deck = (
      writing: { practiced: number },
      overrides: Partial<CompetenceEntry> = {},
    ) =>
      competenceExplanation(
        entry({
          kind: "vokabelstapel",
          objects: 10,
          safe: 3,
          needed: 8,
          writing,
          ...overrides,
        }),
      );
    // Mündlich gewusst ist nicht „sicher“ (Entscheidung 64).
    const oral = {
      level: "muendlich-gewusst",
      reason: { code: "oral-known" },
      safe: 0,
      oralKnown: 9,
    } as const;
    expect(deck({ practiced: 0 }, oral)).toBe(
      "9 Karten mündlich gewusst. Für „sicher“ schreibe die Wörter auch. Schreiben hast du hier noch nicht geübt.",
    );
    expect(deck({ practiced: 4 }, oral)).toMatch(
      /Geschrieben hast du 4 von 10 Karten\.$/,
    );
    expect(
      deck(
        { practiced: 10 },
        { level: "sicher", reason: { code: "safe" }, safe: 10 },
      ),
    ).toBe(
      "10 Karten sicher. Eine Karte ist sicher, wenn du sie an zwei Tagen ohne Hilfe richtig geschrieben hast.",
    );
    expect(deck({ practiced: 0 })).toMatch(
      /^3 Karten sicher\..* Schreiben hast du hier noch nicht geübt\.$/,
    );
    for (const text of [deck({ practiced: 0 }, oral), deck({ practiced: 4 })]) {
      for (const word of FORBIDDEN) expect(text).not.toMatch(word);
    }
  });

  it("ordnet die Gruppen fest und lässt leere weg", () => {
    const groups = profileGroups([
      entry({
        id: "t",
        module: "typing",
        kind: "tastenwelt",
        label: "Tastenwelt",
      }),
      entry({
        id: "m",
        module: "mathematics",
        kind: "rechenart",
        label: "Plus bis 20",
      }),
      entry({ id: "w" }),
    ]);
    expect(groups.map((group) => group.title)).toEqual([
      "Rechtschreibung",
      "Kopfrechnen",
      "Tastenwelt",
    ]);
  });
});

describe("ProfileScreen", () => {
  const groups = profileGroups([
    entry(),
    entry({
      id: "wortbox:long-i",
      label: "Langes i",
      level: "sicher",
      reason: { code: "safe" },
    }),
    entry({
      id: "wortbox:silent-h",
      label: "Dehnungs-h",
      level: "neu",
      reason: { code: "no-answers" },
    }),
  ]);

  it("zeigt je Teilbereich Stand, Satz und Link zum Üben", () => {
    render(<ProfileScreen status="ready" groups={groups} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Mein Stand" }),
    ).toBeInTheDocument();
    const section = screen.getByRole("region", { name: "Rechtschreibung" });
    const rows = within(section).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText("im Aufbau")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("sicher")).toBeInTheDocument();
    expect(within(rows[2]!).getByText("neu")).toBeInTheDocument();
    expect(
      within(rows[0]!).getByRole("link", { name: "Üben ck und tz" }),
    ).toHaveAttribute("href", "/frei/german/lernwoerter?sammlung=ck-tz");
  });

  it("nennt keine Prozentzahl und keine Fachwörter", () => {
    render(<ProfileScreen status="ready" groups={groups} />);
    for (const word of FORBIDDEN) {
      expect(document.body).not.toHaveTextContent(word);
    }
  });

  it("zeigt Laden, Fehler und leeren Stand", () => {
    const { rerender } = render(<ProfileScreen status="loading" groups={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("wird geladen");
    rerender(<ProfileScreen status="error" groups={[]} />);
    expect(screen.getByRole("status")).toHaveTextContent("nicht verfügbar");
    rerender(<ProfileScreen status="ready" groups={[]} />);
    expect(
      screen.getByText("Hier ist noch nichts zu sehen"),
    ).toBeInTheDocument();
  });
});

describe("Kompetenzprofil: Meinen Stand zeigen (L25-7)", () => {
  it("zeigt nur Bereiche und Stand, ohne Erklärungen und Üben, und kehrt zurück", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    const groups = profileGroups([
      entry(),
      entry({
        id: "mathe:add",
        kind: "rechenart",
        module: "mathematics",
        label: "Plus bis 100",
        level: "sicher",
        reason: { code: "safe" },
      }),
    ]);
    render(<ProfileScreen status="ready" groups={groups} />);
    await user.click(
      screen.getByRole("button", { name: "Meinen Stand zeigen" }),
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Mein Stand" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Rechtschreibung" }),
    ).toBeVisible();
    expect(screen.getByText("ck und tz")).toBeVisible();
    expect(screen.queryByText(/von 100 Wörtern/)).toBeNull();
    expect(screen.queryByRole("link", { name: /^Üben/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(
      screen.getByRole("button", { name: "Meinen Stand zeigen" }),
    ).toBeVisible();
  });

  it("bietet das Zeigen ohne Einträge nicht an", () => {
    render(<ProfileScreen status="ready" groups={[]} />);
    expect(
      screen.queryByRole("button", { name: "Meinen Stand zeigen" }),
    ).toBeNull();
  });
});

describe("Meinen Stand zeigen: gemerkter Schritt", () => {
  const since = "2026-12-01T08:00:00.000Z";
  const spelling = {
    level: {
      id: "spelling" as const,
      levelId: SPELLING_LEVELS[1]!.collectionId,
      since,
    },
    progress: { counted: 10, clean: 8, ready: false },
  };

  it("nennt Schritt, Platz und das Ergebnis der letzten Übungen", () => {
    const math = {
      level: { id: "math" as const, levelId: MATH_LEVELS[0]!.id, since },
      progress: { counted: 0, clean: 0, ready: false },
    };
    expect(profileSteps([spelling, math])).toMatchObject([
      {
        subject: "Rechtschreibung",
        position: `Schritt 2 von ${SPELLING_LEVELS.length}`,
        result: "Zuletzt 8 von 10 Wörtern auf Anhieb richtig",
      },
      {
        subject: "Kopfrechnen",
        title: MATH_LEVELS[0]!.label,
        position: `Schritt 1 von ${MATH_LEVELS.length}`,
        result: "Noch kein neues Ergebnis",
      },
    ]);
  });

  it("lässt Bereiche ohne Startpunkt und unbekannte Schritte weg", () => {
    expect(
      profileSteps([
        undefined,
        { ...spelling, level: { ...spelling.level, levelId: "gibt-es-nicht" } },
      ]),
    ).toEqual([]);
  });

  it("steht nur in der Ansicht zum Zeigen", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    render(
      <ProfileScreen
        status="ready"
        groups={profileGroups([entry()])}
        steps={profileSteps([spelling])}
      />,
    );
    expect(screen.queryByText(/^Zuletzt/)).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Meinen Stand zeigen" }),
    );
    const section = screen.getByRole("region", { name: "Mein Schritt" });
    expect(section).toHaveTextContent(/Zuletzt 8 von 10 Wörtern/);
    expect(section).not.toHaveTextContent("%");
  });
});
