import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  contentPackageSchema,
  type SentencesPackage,
} from "../../../../src/domain/content-package";
import { SENTENCE_PROBES } from "../../../../src/domain/sentence-practice";
import { ReleaseProvider } from "../../../release/release-context";
import {
  resolveStages,
  resolveVisibility,
} from "../../../../src/domain/release";
import { SentencesApp } from "./sentences-app";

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
  id: "de-satz-test",
  revision: 1,
  title: "das oder dass",
  kind: "sentences",
  subskill: "das/dass",
  stage: "Sekundarstufe",
  source: "core",
  license: "CC BY-SA 4.0",
  review: { at: "2026-12-09", by: "Prüfer" },
  locale: "de-DE",
  entries: [
    {
      id: "a",
      text: "Ich hoffe, dass du kommst.",
      focus: [{ index: 2, skill: "DD-2" }],
    },
    {
      id: "b",
      text: "Wo ist das Ladekabel?",
      focus: [{ index: 2, skill: "DD-1" }],
    },
  ],
}) as SentencesPackage;

// Mit random() = 0.99 bleibt die Reihenfolge der Datei erhalten.
const keepOrder = () => 0.99;

beforeEach(() => {
  speech.hasVoice = true;
  speech.prepare.mockReset().mockResolvedValue("ready");
  speech.say.mockReset().mockResolvedValue(undefined);
  speech.stop.mockReset();
});

describe("SentencesApp", () => {
  it("zeigt ohne geprüfte Sätze den Leerzustand", () => {
    render(<SentencesApp packages={[]} />);
    expect(
      screen.getByText(
        "Die Sätze werden gerade geprüft. Bald kannst du hier üben.",
      ),
    ).toBeInTheDocument();
  });

  it("Entscheide im Satz: nennt bei Fehler die Probe und wiederholt den Satz", async () => {
    const user = userEvent.setup();
    render(<SentencesApp packages={[pkg]} random={keepOrder} />);
    await user.click(
      screen.getByRole("button", { name: "Entscheide im Satz: das oder dass" }),
    );
    expect(screen.getByText("Noch 2 Sätze")).toBeInTheDocument();
    // Die Lücke verrät das Wort nicht.
    expect(screen.queryByText(/dass du kommst/)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "das" }));
    expect(screen.getByText(SENTENCE_PROBES["DD-2"])).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    await user.click(screen.getByRole("button", { name: "das" }));
    expect(screen.getByText("Richtig! Gut gemacht.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(screen.getByText("Noch 1 Satz")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "dass" }));
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(
      screen.getByText("Beim ersten Mal richtig: 1 von 2 Sätzen."),
    ).toBeInTheDocument();
  });

  it("Lückensatz: wertet Groß- und Kleinschreibung", async () => {
    const user = userEvent.setup();
    render(<SentencesApp packages={[pkg]} random={keepOrder} />);
    await user.click(
      screen.getByRole("button", { name: "Lückensatz: das oder dass" }),
    );
    const input = screen.getByLabelText("Fehlendes Wort");
    expect(input).toHaveAttribute("autocapitalize", "none");
    await user.type(input, "Dass");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(screen.getByText(/Richtig ist:/)).toBeInTheDocument();
  });

  it("Lückensatz zur Großschreibung: zeigt das Wort in Großbuchstaben", async () => {
    const gross = contentPackageSchema.parse({
      ...pkg,
      id: "de-satz-gross-test",
      title: "Nomen",
      entries: [
        {
          id: "a",
          text: "Beim Laufen schwitze ich.",
          focus: [{ index: 1, skill: "GS-4" }],
        },
      ],
    }) as SentencesPackage;
    const user = userEvent.setup();
    render(<SentencesApp packages={[gross]} random={keepOrder} />);
    await user.click(screen.getByRole("button", { name: "Lückensatz: Nomen" }));
    expect(screen.getByText("LAUFEN")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Fehlendes Wort"), "laufen");
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(screen.getByText(SENTENCE_PROBES["GS-4"])).toBeInTheDocument();
  });

  it("Hören und schreiben: liest vor und prüft den ganzen Satz", async () => {
    const user = userEvent.setup();
    render(<SentencesApp packages={[pkg]} random={keepOrder} />);
    await user.click(
      screen.getByRole("button", {
        name: "Hören und schreiben: das oder dass",
      }),
    );
    expect(speech.prepare).toHaveBeenCalled();
    expect(speech.say).toHaveBeenCalledWith("Ich hoffe, dass du kommst.");
    await user.type(
      screen.getByLabelText("Dein Satz"),
      "Ich hoffe dass du kommst",
    );
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(screen.getByText("Richtig! Gut gemacht.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(speech.say).toHaveBeenLastCalledWith("Wo ist das Ladekabel?");
  });

  it("bietet ohne Stimme kein Satzdiktat an", () => {
    speech.hasVoice = false;
    render(<SentencesApp packages={[pkg]} />);
    expect(
      screen.queryByRole("button", {
        name: "Hören und schreiben: das oder dass",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/braucht eine Stimme auf diesem Gerät/),
    ).toBeInTheDocument();
  });

  it("meldet, wenn die Stimme beim Start nicht bereit ist", async () => {
    speech.prepare.mockResolvedValue("no-voice");
    const user = userEvent.setup();
    render(<SentencesApp packages={[pkg]} />);
    await user.click(
      screen.getByRole("button", {
        name: "Hören und schreiben: das oder dass",
      }),
    );
    expect(
      screen.getByText(/Dieses Gerät kann gerade nicht vorlesen/),
    ).toBeInTheDocument();
  });
});

describe("Komma (Vorschau)", () => {
  const commas = contentPackageSchema.parse({
    ...pkg,
    id: "de-satz-komma-test",
    title: "Komma",
    entries: [
      {
        id: "a",
        text: "Wir warten, bis alle da sind.",
        focus: [{ index: 2, skill: "KO-4" }],
      },
    ],
  }) as SentencesPackage;
  const preview = resolveVisibility(resolveStages(undefined), true);

  it("bleibt ohne Vorschau verborgen", () => {
    render(<SentencesApp packages={[pkg, commas]} />);
    expect(screen.queryByRole("heading", { name: "Komma" })).toBeNull();
  });

  it("Kommas setzen: Antippen setzt das Komma, Fehler nennt die Probe", async () => {
    const user = userEvent.setup();
    render(
      <ReleaseProvider value={preview}>
        <SentencesApp packages={[commas]} random={keepOrder} />
      </ReleaseProvider>,
    );
    expect(screen.queryByRole("button", { name: /Lückensatz/ })).toBeNull();
    await user.click(
      screen.getByRole("button", { name: "Kommas setzen: Komma" }),
    );
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(screen.getByText(SENTENCE_PROBES["KO-4"])).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    await user.click(
      screen.getByRole("button", { name: "warten, Komma danach" }),
    );
    await user.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(screen.getByText("Richtig! Gut gemacht.")).toBeInTheDocument();
  });

  it("Entscheide im Satz: Komma oder kein Komma", async () => {
    const user = userEvent.setup();
    render(
      <ReleaseProvider value={preview}>
        <SentencesApp packages={[commas]} random={keepOrder} />
      </ReleaseProvider>,
    );
    await user.click(
      screen.getByRole("button", { name: "Entscheide im Satz: Komma" }),
    );
    expect(screen.queryByText(/warten, bis/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Komma" }));
    expect(screen.getByText("Richtig! Gut gemacht.")).toBeInTheDocument();
  });
});
