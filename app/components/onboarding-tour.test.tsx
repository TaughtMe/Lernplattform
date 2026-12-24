import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../ui/read-aloud-button", () => ({
  ReadAloudButton: ({ text }: { text: string }) => (
    <button type="button" data-text={text}>
      Vorlesen
    </button>
  ),
}));

const voice = vi.hoisted(() => ({
  available: false,
  consent: null as "ja" | "nein" | null,
  choose: vi.fn(),
}));
vi.mock("../ui/use-model-voice-choice", () => ({
  useModelVoiceChoice: () => voice,
}));

import {
  FirstVisitOnboarding,
  OnboardingReplayButton,
} from "./onboarding-tour";
import { ONBOARDING_KEYS } from "../ui/use-onboarding";

afterEach(() => {
  window.localStorage.clear();
  voice.available = false;
  voice.choose.mockClear();
});

const dialog = () => document.querySelector("dialog");

describe("Rundgang beim ersten Besuch", () => {
  it("öffnet sich für Kinder, blättert und merkt sich das Ende", async () => {
    const user = userEvent.setup();
    render(<FirstVisitOnboarding audience="schueler" />);
    expect(
      await screen.findByRole("heading", { name: "Willkommen im Lernraum!" }),
    ).toBeInTheDocument();
    expect(dialog()).toHaveAttribute("open");
    expect(
      screen.getByText(/Schritt 1 von \d+$/, { selector: ".ui-tour__badge" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Vorlesen" })).toHaveAttribute(
      "data-text",
      expect.stringMatching(/^Willkommen im Lernraum!/),
    );

    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(
      screen.getByRole("heading", { name: "Das ist dein Tintenwesen" }),
    ).toBeInTheDocument();
    // Screenreader hören den neuen Schritt, obwohl der Fokus auf „Weiter“ bleibt.
    expect(
      screen.getByText(/^Schritt 2 von \d+: Das ist dein Tintenwesen/),
    ).toHaveAttribute("aria-live", "polite");
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(
      screen.getByRole("heading", { name: "Willkommen im Lernraum!" }),
    ).toBeInTheDocument();

    while (!screen.queryByRole("button", { name: "Los geht’s" }))
      await user.click(screen.getByRole("button", { name: "Weiter" }));
    await user.click(screen.getByRole("button", { name: "Los geht’s" }));
    expect(window.localStorage.getItem(ONBOARDING_KEYS.schueler)).toBe("2");
    expect(dialog()).not.toHaveAttribute("open");
  });

  it("lässt sich überspringen und bleibt dann zu", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<FirstVisitOnboarding audience="lehrkraft" />);
    await screen.findByRole("heading", {
      name: "Willkommen im Lehrerbereich",
    });
    expect(screen.queryByRole("button", { name: "Vorlesen" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Überspringen" }));
    expect(window.localStorage.getItem(ONBOARDING_KEYS.lehrkraft)).toBe("2");
    unmount();

    render(<FirstVisitOnboarding audience="lehrkraft" />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(dialog()).not.toHaveAttribute("open");
  });

  it("merkt Kind und Lehrkraft getrennt", async () => {
    window.localStorage.setItem(ONBOARDING_KEYS.lehrkraft, "2");
    render(<FirstVisitOnboarding audience="schueler" />);
    expect(
      await screen.findByRole("heading", { name: "Willkommen im Lernraum!" }),
    ).toBeInTheDocument();
  });
});

describe("Rundgang bei Speicherfehlern", () => {
  it("schließt auch, wenn das Merken fehlschlägt", async () => {
    const user = userEvent.setup();
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("voll", "QuotaExceededError");
      });
    try {
      render(<FirstVisitOnboarding audience="schueler" />);
      await screen.findByRole("heading", { name: "Willkommen im Lernraum!" });
      await user.click(screen.getByRole("button", { name: "Überspringen" }));
      expect(dialog()).not.toHaveAttribute("open");
    } finally {
      setItem.mockRestore();
    }
  });

  it("nimmt beim Schließen den Vorlese-Knopf weg (beendet das Vorlesen)", async () => {
    const user = userEvent.setup();
    render(<FirstVisitOnboarding audience="schueler" />);
    await screen.findByRole("button", { name: "Vorlesen" });
    await user.click(screen.getByRole("button", { name: "Überspringen" }));
    expect(
      screen.queryByRole("button", { name: "Vorlesen", hidden: true }),
    ).toBeNull();
  });
});

describe("Rundgang wieder ansehen", () => {
  it("öffnet den Rundgang auch nach dem ersten Besuch erneut", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(ONBOARDING_KEYS.schueler, "2");
    render(<OnboardingReplayButton audience="schueler" />);
    expect(dialog()).not.toHaveAttribute("open");
    await user.click(screen.getByRole("button", { name: "Rundgang ansehen" }));
    expect(dialog()).toHaveAttribute("open");
    expect(
      screen.getByText(/Schritt 1 von \d+$/, { selector: ".ui-tour__badge" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Rundgang schließen" }),
    );
    expect(dialog()).not.toHaveAttribute("open");
  });
});

describe("Frage nach der Lernraum-Stimme", () => {
  it("zeigt nach dem alten Rundgang nur die Frage und merkt die Zustimmung", async () => {
    const user = userEvent.setup();
    voice.available = true;
    window.localStorage.setItem(ONBOARDING_KEYS.schueler, "1");
    render(<FirstVisitOnboarding audience="schueler" />);
    expect(
      await screen.findByRole("heading", { name: "Eine schönere Stimme" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Schritt 1 von 1$/, { selector: ".ui-tour__badge" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Weiter" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Ja, laden" }));
    expect(voice.choose).toHaveBeenCalledWith(true);
    expect(window.localStorage.getItem(ONBOARDING_KEYS.schueler)).toBe("2");
    expect(dialog()).not.toHaveAttribute("open");
  });

  it("lässt Lehrkräfte ablehnen und blättert weiter", async () => {
    const user = userEvent.setup();
    voice.available = true;
    window.localStorage.setItem(ONBOARDING_KEYS.lehrkraft, "1");
    render(<FirstVisitOnboarding audience="lehrkraft" />);
    await screen.findByRole("heading", { name: "Bessere Vorlesestimme" });
    await user.click(screen.getByRole("button", { name: "Nein" }));
    expect(voice.choose).toHaveBeenCalledWith(false);
    expect(dialog()).not.toHaveAttribute("open");
  });

  it("fehlt, wenn der Browser die Lernraum-Stimme nicht kann", async () => {
    window.localStorage.setItem(ONBOARDING_KEYS.schueler, "1");
    render(<FirstVisitOnboarding audience="schueler" />);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(dialog()).toBeNull();
  });
});
