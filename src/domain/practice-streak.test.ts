import { describe, expect, it } from "vitest";
import type { LearningEventV1 } from "./learning-bundle";
import {
  currentStreak,
  eventRoundComparison,
  roundComparison,
  streakLabel,
} from "./practice-streak";

const tally = (mistakes: number, helped = 0, total = 10) => ({
  total,
  mistakes,
  helped,
});

describe("Richtig-Serie (M24-5)", () => {
  it("zählt vom Ende bis zum letzten Fehler", () => {
    expect(currentStreak([])).toBe(0);
    expect(currentStreak([true, true])).toBe(2);
    expect(currentStreak([true, false, true])).toBe(1);
    expect(currentStreak([true, false])).toBe(0);
  });

  it("ist erst ab drei zu sehen", () => {
    expect(streakLabel(2)).toBeUndefined();
    expect(streakLabel(3)).toBe("3 richtig in Folge");
  });
});

describe("Vergleich mit der letzten Runde (M24-5)", () => {
  it("nennt weniger Fehler und eine wieder fehlerfreie Runde", () => {
    expect(roundComparison(tally(1), tally(3))).toBe(
      "2 Fehler weniger als letztes Mal!",
    );
    expect(roundComparison(tally(0), tally(0))).toBe(
      "Wieder ohne Fehler, wie letztes Mal!",
    );
  });

  it("schweigt bei mehr oder gleich vielen Fehlern, mehr Hilfe und anderer Länge", () => {
    expect(roundComparison(tally(3), tally(1))).toBeUndefined();
    expect(roundComparison(tally(2), tally(2))).toBeUndefined();
    expect(roundComparison(tally(0, 2), tally(3, 1))).toBeUndefined();
    expect(roundComparison(tally(0), tally(3, 0, 5))).toBeUndefined();
    expect(roundComparison(tally(0), undefined)).toBeUndefined();
  });

  const event = (
    roundId: string,
    day: number,
    knowledge: "correct" | "incorrect",
    exercise = "a",
  ) =>
    ({
      roundId,
      occurredAt: `2026-12-${day}T08:00:00.000Z`,
      help: "none",
      learningObjectId: exercise,
      assessment: { knowledge },
    }) as LearningEventV1;
  const exerciseOf = (entry: LearningEventV1) => entry.learningObjectId;

  it("nimmt aus den Ereignissen die letzte ganze Runde derselben Übung", () => {
    const events = [
      // Älter, ohne Fehler: zählt nicht, weil es eine neuere Runde gibt.
      event("alt", 10, "correct"),
      event("alt", 10, "correct"),
      event("zuletzt", 12, "incorrect"),
      event("zuletzt", 12, "correct"),
      event("zuletzt", 12, "correct"),
      // Abgebrochen bzw. eine andere Übung.
      event("abbruch", 13, "correct"),
      event("andere", 14, "correct", "b"),
      event("andere", 14, "correct", "b"),
      event("jetzt", 15, "correct"),
      event("jetzt", 15, "correct"),
    ];
    expect(eventRoundComparison(events, "jetzt", exerciseOf)).toBe(
      "1 Fehler weniger als letztes Mal!",
    );
    expect(eventRoundComparison(events, "fehlt", exerciseOf)).toBeUndefined();
    expect(eventRoundComparison(events, "jetzt", () => undefined)).toBe(
      undefined,
    );
  });
});
