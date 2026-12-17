import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeClockBand } from "./practice-clock";

const navigation = vi.hoisted(() => ({ pathname: "/frei/mathematics" }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

function visit(path: string) {
  const url = new URL(path, "https://lernraum.test");
  navigation.pathname = url.pathname;
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

describe("Übungsuhr (L25-1)", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-17T09:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("zeigt ohne ?uhr= nichts", () => {
    visit("/frei/mathematics");
    const { container } = render(<PracticeClockBand />);
    expect(container).toBeEmptyDOMElement();
  });

  it("startet erst in der Übung, nicht schon im Startpunkt", () => {
    visit("/lernen/startpunkt?uhr=10");
    const { container } = render(<PracticeClockBand />);
    expect(container).toBeEmptyDOMElement();
    expect(sessionStorage.length).toBe(0);
  });

  it("läuft 10 Minuten, bleibt beim Seitenwechsel und sagt am Ende Bescheid", async () => {
    visit("/frei/mathematics?rechnen=mal&bis=100&von=startpunkt&uhr=10");
    const view = render(<PracticeClockBand />);
    expect(screen.getByText("Noch 10 Minuten")).toBeInTheDocument();

    visit("/lernen");
    view.rerender(<PracticeClockBand />);
    expect(screen.getByText("Noch 10 Minuten")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(10 * 60_000);
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      /Deine 10 Minuten sind um\. Gut gemacht!/,
    );
  });

  it("lässt sich beenden", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    visit("/frei/german/lernwoerter?sammlung=ck-tz&stufe=2&uhr=10");
    const view = render(<PracticeClockBand />);
    await user.click(screen.getByRole("button", { name: "Uhr beenden" }));
    expect(view.container).toBeEmptyDOMElement();

    // Neuladen derselben Adresse startet die Uhr nicht wieder.
    view.unmount();
    const again = render(<PracticeClockBand />);
    expect(again.container).toBeEmptyDOMElement();
  });

  it("startet nach dem Ende beim Neuladen nicht von vorn", async () => {
    visit("/frei/mathematics?rechnen=plus,minus&bis=20&uhr=10");
    const view = render(<PracticeClockBand />);
    await act(async () => {
      vi.advanceTimersByTime(10 * 60_000);
    });
    view.unmount();
    render(<PracticeClockBand />);
    expect(screen.getByRole("status")).toHaveTextContent(/sind um/);
  });
});
