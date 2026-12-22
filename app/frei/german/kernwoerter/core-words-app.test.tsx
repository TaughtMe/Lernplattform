import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  contentPackageSchema,
  type CoreWordsPackage,
} from "../../../../src/domain/content-package";
import { CoreWordsApp } from "./core-words-app";

const speech = vi.hoisted(() => ({
  hasVoice: true as boolean | undefined,
  speaking: false,
  prepare: vi.fn(),
  say: vi.fn(),
  stop: vi.fn(),
}));

vi.mock("../../../components/use-speech", () => ({
  useSpeech: () => speech,
}));

const pkg = contentPackageSchema.parse({
  format: 1,
  id: "de-kern-test",
  revision: 1,
  title: "Auslaut",
  kind: "core-words",
  subskill: "d/t am Ende",
  stage: "C",
  source: "core",
  license: "CC BY-SA 4.0",
  review: { at: "2026-12-16", by: "Prüfer" },
  locale: "de-DE",
  entries: [
    {
      id: "hund",
      word: "Hund",
      partOfSpeech: "noun",
      article: "der",
      level: "Grundlagen",
      role: "target",
      spots: [
        {
          index: 3,
          letters: "d",
          phenomenon: "auslaut",
          strategy: "verlaengern",
          proof: "Hunde",
          confusion: "t",
        },
      ],
      contrast: "bunt",
      sentence: "Der Hund bellt.",
    },
    {
      id: "bunt",
      word: "bunt",
      partOfSpeech: "adjective",
      level: "Grundlagen",
      role: "contrast",
      spots: [
        {
          index: 3,
          letters: "t",
          phenomenon: "auslaut",
          strategy: "verlaengern",
          proof: "bunte",
          confusion: "d",
        },
      ],
      sentence: "Die Wand ist bunt.",
    },
  ],
}) as CoreWordsPackage;

// Mit random() = 0.99 bleibt die Reihenfolge erhalten: erst bunt, dann Hund.
const keepOrder = () => 0.99;

const store = { recordAttempt: vi.fn(), roundEvents: vi.fn() };

beforeEach(() => {
  store.recordAttempt.mockReset().mockResolvedValue(undefined);
  store.roundEvents.mockReset().mockResolvedValue([]);
  speech.hasVoice = true;
  speech.prepare.mockReset().mockResolvedValue("ready");
  speech.say.mockReset().mockResolvedValue(undefined);
  speech.stop.mockReset();
});

describe("CoreWordsApp", () => {
  it("zeigt ohne geprüfte Kernwörter den Leerzustand", () => {
    render(<CoreWordsApp repository={store} packages={[]} />);
    expect(
      screen.getByText(
        "Die Kernwörter werden gerade geprüft. Bald kannst du hier üben.",
      ),
    ).toBeInTheDocument();
  });

  it("Kontrastrunde: nennt bei Fehler Strategie und Beweiswort und wiederholt", async () => {
    const user = userEvent.setup();
    render(
      <CoreWordsApp repository={store} packages={[pkg]} random={keepOrder} />,
    );
    await user.click(
      screen.getByRole("button", { name: "Entscheide im Wort: Auslaut" }),
    );
    expect(screen.getByText("Noch 2 Wörter")).toBeInTheDocument();
    expect(screen.getByText("Lücke")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "d" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "d" }));
    expect(
      screen.getByText("Verlängern: bunte. Darum schreibst du t."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(screen.getByText("Noch 2 Wörter")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "d" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "d" }));
    expect(screen.getByText("Richtig! der Hund.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    await user.click(screen.getByRole("button", { name: "t" }));
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(
      screen.getByText("Beim ersten Mal richtig: 1 von 2 Wörtern."),
    ).toBeInTheDocument();
    // Jede Antwort zählt für das Wort: Auswahl, freies Üben (Entscheidung 102).
    const saved = store.recordAttempt.mock.calls.map(([input]) => input);
    expect(saved).toMatchObject([
      { words: ["bunt"], correct: false, firstAttempt: true },
      { words: ["Hund"], correct: true, firstAttempt: true },
      { words: ["bunt"], correct: true, firstAttempt: false },
    ]);
    for (const input of saved) {
      expect(input).toMatchObject({
        stage: 2,
        answerMode: "choice",
        mode: "free",
        roundId: saved[0].roundId,
      });
    }
  });

  it("Zweischritt: erst Beweiswort, dann Wort, beides vorgelesen", async () => {
    const user = userEvent.setup();
    render(
      <CoreWordsApp repository={store} packages={[pkg]} random={keepOrder} />,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Erst Beweiswort, dann Wort: Auslaut",
      }),
    );
    expect(speech.prepare).toHaveBeenCalled();
    expect(speech.say).toHaveBeenLastCalledWith("bunte");
    const proof = screen.getByLabelText("Schritt 1: das Beweiswort");
    expect(proof).toHaveAttribute("autocapitalize", "none");
    await user.type(proof, "bunte");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(speech.say).toHaveBeenLastCalledWith("bunt");
    await user.type(screen.getByLabelText("Schritt 2: das Wort"), "bund");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(
      screen.getByText("Verlängern: bunte. Darum schreibst du t."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(speech.say).toHaveBeenLastCalledWith("Hunde");
    expect(screen.getByLabelText("Schritt 1: das Beweiswort")).toHaveValue("");
  });

  it("Zweischritt: bucht einen Fehler im Beweiswort nicht auf das Wort", async () => {
    const user = userEvent.setup();
    render(
      <CoreWordsApp repository={store} packages={[pkg]} random={keepOrder} />,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Erst Beweiswort, dann Wort: Auslaut",
      }),
    );
    await user.type(screen.getByRole("textbox"), "bunde");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(store.recordAttempt).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    await user.type(screen.getByRole("textbox"), "Hunde");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    await user.type(screen.getByRole("textbox"), "Hund");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(store.recordAttempt).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        words: ["Hund"],
        correct: true,
        stage: 3,
        answerMode: "typed",
      }),
    );
  });

  it("macht bei einem Speicherfehler weiter und sagt es kurz", async () => {
    store.recordAttempt.mockRejectedValue(new Error("voll"));
    const user = userEvent.setup();
    render(
      <CoreWordsApp repository={store} packages={[pkg]} random={keepOrder} />,
    );
    await user.click(
      screen.getByRole("button", { name: "Entscheide im Wort: Auslaut" }),
    );
    await user.click(screen.getByRole("button", { name: "t" }));
    expect(await screen.findByText(/nicht gespeichert/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Weiter" })).toBeEnabled();
  });

  it("zeigt die Serie und nach der Runde den Vergleich mit der letzten", async () => {
    const event = (roundId: string, day: number, knowledge: string) => ({
      roundId,
      occurredAt: `2026-12-${day}T08:00:00.000Z`,
      help: "none",
      assessment: { knowledge },
    });
    store.roundEvents.mockImplementation(async () => {
      const roundId = store.recordAttempt.mock.calls[0]![0].roundId;
      return [
        event("frueher", 10, "incorrect"),
        ...Array.from({ length: 4 }, () => event("frueher", 10, "correct")),
        ...Array.from({ length: 4 }, () => event(roundId, 11, "correct")),
      ];
    });
    const [target, contrast] = pkg.entries;
    const four: CoreWordsPackage = {
      ...pkg,
      entries: [
        target!,
        { ...target!, id: "kind", word: "Kind" },
        { ...target!, id: "wald", word: "Wald" },
        contrast!,
      ],
    };
    const user = userEvent.setup();
    render(
      <CoreWordsApp repository={store} packages={[four]} random={keepOrder} />,
    );
    await user.click(
      screen.getByRole("button", { name: "Entscheide im Wort: Auslaut" }),
    );
    for (let index = 0; index < 4; index += 1) {
      const isContrast = document.body.textContent!.includes("bun");
      await user.click(
        screen.getByRole("button", { name: isContrast ? "t" : "d" }),
      );
      if (index < 2) expect(screen.queryByText(/in Folge/)).toBeNull();
      else
        expect(
          screen.getByText(`${index + 1} richtig in Folge`),
        ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Weiter" }));
    }
    expect(
      await screen.findByText("1 Fehler weniger als letztes Mal!"),
    ).toBeInTheDocument();
    expect(store.roundEvents).toHaveBeenCalledWith(
      "kernwoerter-de-kern-test-contrast-",
    );
  });

  it("Nur hören: zeigt nichts vom Wort und zählt wie Hören und Schreiben", async () => {
    const user = userEvent.setup();
    render(
      <CoreWordsApp repository={store} packages={[pkg]} random={keepOrder} />,
    );
    await user.click(
      screen.getByRole("button", {
        name: "Hören und schreiben: Auslaut",
      }),
    );
    expect(speech.prepare).toHaveBeenCalled();
    expect(speech.say).toHaveBeenLastCalledWith("bunt");
    expect(document.body).not.toHaveTextContent(/bunt/);
    expect(screen.queryByText("Lücke")).toBeNull();
    const input = screen.getByRole("textbox", { name: "Das Wort" });
    expect(input).toHaveFocus();
    await user.type(input, "bund{Enter}");
    expect(
      screen.getByText("Verlängern: bunte. Darum schreibst du t."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(speech.say).toHaveBeenLastCalledWith("Hund");
    await user.type(screen.getByRole("textbox"), "hund{Enter}");
    expect(
      screen.getByText("Fast! Nur die Groß- und Kleinschreibung stimmt nicht."),
    ).toBeInTheDocument();
    expect(
      store.recordAttempt.mock.calls.map(([input]) => input),
    ).toMatchObject([
      { words: ["bunt"], correct: false, stage: 6, answerMode: "typed" },
      { words: ["Hund"], correct: false, stage: 6, mode: "free" },
    ]);
  });

  it("Nur hören: nennt bei gleich klingenden Wörtern die Bedeutung", async () => {
    const user = userEvent.setup();
    const wheel = {
      ...pkg,
      entries: [{ ...pkg.entries[0]!, id: "rad", word: "Rad" }],
    };
    render(<CoreWordsApp repository={store} packages={[wheel]} />);
    await user.click(
      screen.getByRole("button", {
        name: "Hören und schreiben: Auslaut",
      }),
    );
    expect(screen.getByText(/^Gemeint ist: /)).toBeInTheDocument();
  });

  it("bietet ohne Stimme nur die Auswahl mit der Lücke an", () => {
    speech.hasVoice = false;
    render(<CoreWordsApp repository={store} packages={[pkg]} />);
    expect(
      screen.queryByRole("button", {
        name: "Erst Beweiswort, dann Wort: Auslaut",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Hören und schreiben/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Entscheide im Wort: Auslaut" }),
    ).toBeEnabled();
    expect(
      screen.getByText(/brauchen eine Stimme auf diesem Gerät/),
    ).toBeInTheDocument();
  });
});
