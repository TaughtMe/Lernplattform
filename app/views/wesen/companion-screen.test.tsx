import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ownAvatar } from "../../../src/domain/companion/avatar";
import {
  offeredAddons,
  ownedAddons,
} from "../../../src/domain/companion/finds";
import {
  defaultCompanion,
  growthOf,
  type OwnCompanion,
} from "../../../src/domain/companion/own-companion";
import { CompanionScreen } from "./companion-screen";

afterEach(cleanup);

function show(blick: number, changes: Partial<OwnCompanion> = {}) {
  const companion = { ...defaultCompanion("Fuchs"), ...changes };
  const history = {
    steps: [{ at: "2026-12-01T10:00:00.000Z", gain: { blick } }],
    days: [],
  };
  const growth = growthOf(companion, history);
  const actions = {
    onName: vi.fn(),
    onSpecies: vi.fn(),
    onLook: vi.fn(),
    onFind: vi.fn(),
    onPath: vi.fn(),
    onNextRound: vi.fn(),
  };
  render(
    <CompanionScreen
      companion={companion}
      growth={growth}
      avatar={ownAvatar(companion, history, growth)}
      owned={ownedAddons(companion)}
      offers={offeredAddons(companion, growth)}
      wornDays={{}}
      {...actions}
    />,
  );
  return actions;
}

describe("Dein Tintenwesen", () => {
  it("nennt den Dungeon nur mit eingeschalteter Vorschau", () => {
    show(30);
    expect(screen.queryByRole("link", { name: "Zum Dungeon" })).toBeNull();
  });

  it("zeigt im Ei, was zum Schlüpfen fehlt, und noch keine Auswahl", () => {
    show(0);
    expect(screen.getByText(/dann schlüpft dein Wesen/)).toBeVisible();
    expect(screen.queryByText("Such dir ein Add-on aus")).toBeNull();
    expect(screen.queryByText("Entwicklungspfad")).toBeNull();
    expect(screen.queryByText("Neu schlüpfen")).toBeNull();
  });

  it("lässt ein Add-on aussuchen, den Pfad wählen und umgestalten", async () => {
    const user = userEvent.setup();
    const actions = show(900, { name: "Zacki" });
    expect(screen.getByRole("heading", { name: "Zacki" })).toBeVisible();
    const finds = screen.getByRole("region", {
      name: "Such dir ein Add-on aus",
    });
    const offers = within(finds).getAllByRole("button");
    expect(offers).toHaveLength(3);
    await user.click(offers[0]!);
    expect(actions.onFind).toHaveBeenCalledOnce();
    const path = screen.getByRole("region", { name: "Entwicklungspfad" });
    await user.click(within(path).getByRole("button", { name: /Tempo/ }));
    expect(actions.onPath).toHaveBeenCalledWith("tempo");
    const looks = screen.getByRole("group", { name: "Augen" });
    await user.click(within(looks).getAllByRole("button")[0]!);
    expect(actions.onLook).toHaveBeenCalledOnce();
  });

  it("bietet nach Level 25 den nächsten Durchlauf an", async () => {
    const actions = show(3000);
    await userEvent.click(
      screen.getByRole("button", { name: "Neu schlüpfen" }),
    );
    expect(actions.onNextRound).toHaveBeenCalledOnce();
  });
});
