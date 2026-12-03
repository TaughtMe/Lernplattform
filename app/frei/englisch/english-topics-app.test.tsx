import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  contentPackageSchema,
  type WordPairsPackage,
} from "../../../src/domain/content-package";
import { EnglishTopicsApp } from "./english-topics-app";

const { ingestBundle } = vi.hoisted(() => ({ ingestBundle: vi.fn() }));

vi.mock("../../../src/storage/personal-learning-events", () => ({
  createLearningBoxRepository: () => ({ ingestBundle }),
}));

const pkg = contentPackageSchema.parse({
  format: 1,
  id: "en-test",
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
    { id: "rubber", prompt: "der Radiergummi", answer: "rubber" },
    { id: "monday", prompt: "der Montag", answer: "Monday" },
  ],
}) as WordPairsPackage;

beforeEach(() => {
  ingestBundle
    .mockReset()
    .mockResolvedValue({ deckId: "d1", added: 2, reused: 0 });
});

async function answer(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(screen.getByRole("textbox"), text);
  await user.click(screen.getByRole("button", { name: "Prüfen" }));
}

describe("EnglishTopicsApp", () => {
  it("zeigt ohne Themen den Leerzustand", () => {
    render(<EnglishTopicsApp packages={[]} />);
    expect(
      screen.getByText(
        "Die Englisch-Themen werden gerade geprüft. Bald kannst du hier üben.",
      ),
    ).toBeVisible();
  });

  it("übt ein Thema, wiederholt Fehler am Ende und schließt ab", async () => {
    const user = userEvent.setup();
    render(<EnglishTopicsApp packages={[pkg]} />);
    expect(screen.getByText("2 Wörter")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /^Üben/ }));

    expect(screen.getByText("der Radiergummi")).toBeVisible();
    expect(screen.getByText("Noch 2 Wörter")).toBeVisible();
    await answer(user, "rubbr");
    expect(screen.getByText("rubber")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Weiter" }));

    expect(screen.getByText("der Montag")).toBeVisible();
    await answer(user, "monday");
    expect(screen.getByText(/Richtig!/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Weiter" }));

    expect(screen.getByText("der Radiergummi")).toBeVisible();
    expect(screen.getByText("Noch 1 Wort")).toBeVisible();
    await answer(user, "rubber");
    await user.click(screen.getByRole("button", { name: "Weiter" }));

    expect(screen.getByRole("heading", { name: "Geschafft!" })).toHaveFocus();
    expect(screen.getByText(/1 von 2/)).toBeVisible();
    expect(ingestBundle).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Zur Themenliste" }));
    expect(
      screen.getByRole("heading", { name: "Englisch-Themen" }),
    ).toHaveFocus();
    expect(screen.getByRole("heading", { name: "Schule" })).toBeVisible();
  });

  it("übernimmt das Thema in die LernBox", async () => {
    const user = userEvent.setup();
    render(<EnglishTopicsApp packages={[pkg]} />);
    await user.click(screen.getByRole("button", { name: /^In meine LernBox/ }));
    await waitFor(() => expect(ingestBundle).toHaveBeenCalledTimes(1));
    expect(ingestBundle.mock.calls[0]![0]).toMatchObject({
      title: "Schule",
      source: { kind: "import", sourceId: "core:en-test" },
    });
    expect(
      await screen.findByText("2 Vokabeln sind heute in deiner LernBox dran."),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Zur LernBox" })).toHaveAttribute(
      "href",
      "/lernbox",
    );
  });

  it("verspricht bei vorhandenen Vokabeln keinen Termin heute", async () => {
    ingestBundle.mockResolvedValue({ deckId: "d1", added: 0, reused: 2 });
    const user = userEvent.setup();
    render(<EnglishTopicsApp packages={[pkg]} />);
    await user.click(screen.getByRole("button", { name: /^In meine LernBox/ }));
    expect(
      await screen.findByText("2 Vokabeln waren schon in deiner LernBox."),
    ).toBeVisible();
    expect(screen.queryByText(/heute/)).toBeNull();
  });

  it("meldet einen Fehler freundlich", async () => {
    ingestBundle.mockRejectedValue(new Error("kaputt"));
    const user = userEvent.setup();
    render(<EnglishTopicsApp packages={[pkg]} />);
    await user.click(screen.getByRole("button", { name: /^In meine LernBox/ }));
    expect(await screen.findByText(/nicht geklappt/)).toBeVisible();
  });
});
