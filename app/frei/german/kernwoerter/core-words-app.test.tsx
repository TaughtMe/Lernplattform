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

beforeEach(() => {
  speech.hasVoice = true;
  speech.prepare.mockReset().mockResolvedValue("ready");
  speech.say.mockReset().mockResolvedValue(undefined);
  speech.stop.mockReset();
});

describe("CoreWordsApp", () => {
  it("zeigt ohne geprüfte Kernwörter den Leerzustand", () => {
    render(<CoreWordsApp packages={[]} />);
    expect(
      screen.getByText(
        "Die Kernwörter werden gerade geprüft. Bald kannst du hier üben.",
      ),
    ).toBeInTheDocument();
  });

  it("Kontrastrunde: nennt bei Fehler Strategie und Beweiswort und wiederholt", async () => {
    const user = userEvent.setup();
    render(<CoreWordsApp packages={[pkg]} random={keepOrder} />);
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
  });

  it("Zweischritt: erst Beweiswort, dann Wort, beides vorgelesen", async () => {
    const user = userEvent.setup();
    render(<CoreWordsApp packages={[pkg]} random={keepOrder} />);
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

  it("bietet ohne Stimme keinen Zweischritt an", () => {
    speech.hasVoice = false;
    render(<CoreWordsApp packages={[pkg]} />);
    expect(
      screen.queryByRole("button", {
        name: "Erst Beweiswort, dann Wort: Auslaut",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/braucht eine Stimme auf diesem Gerät/),
    ).toBeInTheDocument();
  });
});
