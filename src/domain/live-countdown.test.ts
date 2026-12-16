import { describe, expect, it } from "vitest";
import { countdownLeft, deviceCountdownStart } from "./live-countdown";

describe("Countdown beim Rundenstart (M24-1)", () => {
  it("zählt 3, 2, 1 und endet nach drei Sekunden", () => {
    expect(countdownLeft(1_000, 1_000)).toBe(3);
    expect(countdownLeft(1_000, 1_999)).toBe(3);
    expect(countdownLeft(1_000, 2_000)).toBe(2);
    expect(countdownLeft(1_000, 3_500)).toBe(1);
    expect(countdownLeft(1_000, 4_000)).toBe(0);
    expect(countdownLeft(1_000, 60_000)).toBe(0);
  });

  it("zeigt ohne Startzeit nichts und nie mehr als 3", () => {
    expect(countdownLeft(undefined, 1_000)).toBe(0);
    expect(countdownLeft(5_000, 1_000)).toBe(3);
  });

  it("übernimmt auf dem Schülergerät die Startzeit der Lehrkraft", () => {
    expect(deviceCountdownStart(10_000, 11_500)).toBe(10_000);
    expect(countdownLeft(10_000, 11_500)).toBe(2);
  });

  it("zeigt keinen Countdown ohne Startzeit oder nach drei Sekunden", () => {
    expect(deviceCountdownStart(undefined, 11_000)).toBeUndefined();
    expect(deviceCountdownStart(10_000, 13_000)).toBeUndefined();
    expect(deviceCountdownStart(10_000, 600_000)).toBeUndefined();
  });

  it("zählt bei nachgehender Geräteuhr volle drei Sekunden ab dem Sehen", () => {
    const start = deviceCountdownStart(100_000, 40_000);
    expect(start).toBe(40_000);
    expect(countdownLeft(start, 40_000)).toBe(3);
    expect(countdownLeft(start, 43_000)).toBe(0);
  });
});
