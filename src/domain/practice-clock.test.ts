import { describe, expect, it } from "vitest";
import {
  PRACTICE_CLOCK_MINUTES,
  clockText,
  parseClockParam,
  readClock,
  remainingMinutes,
  startClock,
} from "./practice-clock";

describe("Üben mit Uhr (L25-1)", () => {
  it("hat 10 Minuten als Vorgabe (Entscheidung 90)", () => {
    expect(PRACTICE_CLOCK_MINUTES).toBe(10);
  });

  it("liest nur ganze Minuten von 1 bis 30 aus der Adresse", () => {
    expect(parseClockParam("10")).toBe(10);
    expect(parseClockParam("1")).toBe(1);
    expect(parseClockParam("30")).toBe(30);
    for (const raw of [null, "", "0", "31", "10.5", "-5", "abc", "100"]) {
      expect(parseClockParam(raw), String(raw)).toBeUndefined();
    }
  });

  it("zählt aufgerundete Minuten herunter und sagt am Ende, dass die Zeit um ist", () => {
    const clock = startClock(10, 0);
    expect(remainingMinutes(clock, 0)).toBe(10);
    expect(clockText(clock, 0)).toBe("Noch 10 Minuten");
    expect(clockText(clock, 9 * 60_000 + 1)).toBe("Noch 1 Minute");
    expect(remainingMinutes(clock, 10 * 60_000)).toBe(0);
    expect(clockText(clock, 11 * 60_000)).toMatch(
      /^Deine 10 Minuten sind um\. Gut gemacht!/,
    );
  });

  it("verwirft gespeicherten Unsinn", () => {
    expect(readClock(startClock(10, 5))).toEqual({
      minutes: 10,
      endsAt: 600_005,
    });
    for (const value of [
      null,
      "x",
      { minutes: 10 },
      { minutes: 0, endsAt: 1 },
      { minutes: 10, endsAt: Number.NaN },
    ]) {
      expect(readClock(value)).toBeNull();
    }
  });
});
