import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PRACTICE_CARD_SHEET_LIMIT } from "../../../src/domain/practice-card";
import { PracticeCardsApp } from "./practice-cards-app";

function picker(name: string) {
  return screen.getByRole("group", { name });
}

describe("Übungskarten (L25-4)", () => {
  it("zeigt ohne Karte einen leeren Bogen und sperrt den Druck", () => {
    render(<PracticeCardsApp print={vi.fn()} />);
    expect(
      screen.getByText("Noch keine Karte auf dem Bogen"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Bogen drucken" }),
    ).toBeDisabled();
  });

  it("legt eine Wortbox-Karte mit Stufe an, deren QR nur Kennungen trägt", async () => {
    const user = userEvent.setup();
    const print = vi.fn();
    render(<PracticeCardsApp print={print} />);
    const spelling = picker("Rechtschreibung");
    await user.selectOptions(
      within(spelling).getByRole("combobox", { name: "Wortbox" }),
      "s-ss-sz",
    );
    await user.selectOptions(
      within(spelling).getByRole("combobox", { name: "Stufe" }),
      "3",
    );
    await user.click(
      within(spelling).getByRole("button", { name: "Karte hinzufügen" }),
    );
    const sheet = screen.getByRole("list", { name: "Bogen" });
    const card = within(sheet).getByRole("article", {
      name: "Rechtschreibung: s, ss und ß",
    });
    expect(card).toHaveTextContent("Stufe 3 · Viele Lücken");
    const qr = await within(card).findByRole("img", {
      name: "QR-Code für s, ss und ß",
    });
    expect(qr).toBeInTheDocument();
    // Keine Wörter der Wortbox auf der Karte.
    expect(card).not.toHaveTextContent("Wasser");

    await user.click(screen.getByRole("button", { name: "Bogen drucken" }));
    expect(print).toHaveBeenCalledOnce();
  });

  it("nimmt Kopfrechnen und Textbox auf und entfernt Karten wieder", async () => {
    const user = userEvent.setup();
    render(<PracticeCardsApp print={vi.fn()} />);
    const math = picker("Kopfrechnen");
    await user.selectOptions(
      within(math).getByRole("combobox", { name: "Vorgabe" }),
      "einmaleins-6-9",
    );
    await user.click(
      within(math).getByRole("button", { name: "Karte hinzufügen" }),
    );
    await user.click(
      within(picker("Textbox")).getByRole("button", {
        name: "Karte hinzufügen",
      }),
    );
    const sheet = screen.getByRole("list", { name: "Bogen" });
    expect(within(sheet).getAllByRole("article")).toHaveLength(2);
    expect(screen.getByText(/2 Karten auf dem Bogen/)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Einmaleins: 6er bis 9er entfernen" }),
    );
    expect(within(sheet).getAllByRole("article")).toHaveLength(1);
  });

  it("nimmt dieselbe Karte nicht zweimal", async () => {
    const user = userEvent.setup();
    render(<PracticeCardsApp print={vi.fn()} />);
    const add = within(picker("Kopfrechnen")).getByRole("button", {
      name: "Karte hinzufügen",
    });
    await user.click(add);
    await user.click(add);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Diese Karte ist schon auf dem Bogen.",
    );
    expect(
      within(screen.getByRole("list", { name: "Bogen" })).getAllByRole(
        "article",
      ),
    ).toHaveLength(1);
  });

  it(`hört bei ${PRACTICE_CARD_SHEET_LIMIT} Karten auf`, async () => {
    const user = userEvent.setup();
    render(<PracticeCardsApp print={vi.fn()} />);
    const spelling = picker("Rechtschreibung");
    const wordBox = within(spelling).getByRole("combobox", { name: "Wortbox" });
    const stage = within(spelling).getByRole("combobox", { name: "Stufe" });
    const add = within(spelling).getByRole("button", {
      name: "Karte hinzufügen",
    });
    const boxes = within(wordBox)
      .getAllByRole("option")
      .map((option) => (option as HTMLOptionElement).value);
    let added = 0;
    for (const box of boxes) {
      for (const level of ["1", "2"]) {
        if (added === PRACTICE_CARD_SHEET_LIMIT) break;
        await user.selectOptions(wordBox, box);
        await user.selectOptions(stage, level);
        await user.click(add);
        added += 1;
      }
    }
    await waitFor(() => expect(add).toBeDisabled());
    expect(
      within(screen.getByRole("list", { name: "Bogen" })).getAllByRole(
        "article",
      ),
    ).toHaveLength(PRACTICE_CARD_SHEET_LIMIT);
  });
});
