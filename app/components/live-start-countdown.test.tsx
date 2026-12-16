import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LiveStartCountdown } from "./live-start-countdown";

describe("LiveStartCountdown (M24-1)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("zählt 3, 2, 1 und zeigt danach die Runde", () => {
    render(
      <LiveStartCountdown startedAt={Date.now()} code="4829" animal={null}>
        <p>Runde läuft</p>
      </LiveStartCountdown>,
    );
    expect(screen.getByTestId("countdown")).toHaveTextContent("3");
    expect(screen.getByRole("status")).toHaveTextContent("Gleich geht es los.");
    expect(screen.queryByText("Runde läuft")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByTestId("countdown")).toHaveTextContent("2");
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByTestId("countdown")).toHaveTextContent("1");
    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.queryByTestId("countdown")).not.toBeInTheDocument();
    expect(screen.getByText("Runde läuft")).toBeInTheDocument();
  });

  it("zeigt die Runde sofort ohne Startzeit", () => {
    render(
      <LiveStartCountdown startedAt={undefined} code="4829" animal={null}>
        <p>Runde läuft</p>
      </LiveStartCountdown>,
    );
    expect(screen.queryByTestId("countdown")).not.toBeInTheDocument();
    expect(screen.getByText("Runde läuft")).toBeInTheDocument();
  });
});
