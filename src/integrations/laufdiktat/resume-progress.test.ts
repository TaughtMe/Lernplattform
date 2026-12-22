import { describe, expect, it } from "vitest";
import type { LiveTrace } from "./live-trace";
import { resumeProgress } from "./resume-progress";
import type { LiveProgress } from "./room-api";

const trace: LiveTrace = {
  sessionId: "s1",
  participantKey: "participant-a",
  currentIndex: 2,
  finished: false,
  peeks: 1,
  attempts: 3,
  errors: 1,
  wordErrors: { Haus: 1 },
  firstWrongAnswers: {},
  wordHelps: {},
  wordTolerated: {},
  wordMisspellings: {},
};
const server: LiveProgress = {
  currentIndex: 1,
  peeks: 0,
  attempts: 1,
  errors: 0,
  finished: false,
};

describe("resumeProgress", () => {
  it("setzt beim weiteren lokalen Stand fort und meldet ihn als ungesendet", () => {
    expect(resumeProgress(server, trace, "participant-a", 4)).toEqual({
      progress: {
        currentIndex: 2,
        peeks: 1,
        attempts: 3,
        errors: 1,
        finished: false,
        durationMs: undefined,
        wordErrors: { Haus: 1 },
      },
      unsent: true,
    });
  });

  it("gilt auch, wenn noch gar nichts beim Server ankam", () => {
    const result = resumeProgress(null, trace, "participant-a", 4);
    expect(result.unsent).toBe(true);
    expect(result.progress?.currentIndex).toBe(2);
  });

  it("nimmt ein ungesendetes Rundenende samt Dauer und ersten Antworten", () => {
    const { progress } = resumeProgress(
      { ...server, currentIndex: 3 },
      {
        ...trace,
        currentIndex: 3,
        finished: true,
        durationMs: 9_000,
        firstWrongAnswers: { "7 · 8": "54" },
      },
      "participant-a",
      4,
    );
    expect(progress).toMatchObject({
      currentIndex: 3,
      finished: true,
      durationMs: 9_000,
      firstWrongAnswers: { "7 · 8": "54" },
    });
  });

  it("zählt die letzte richtige Antwort als Rundenende", () => {
    const { progress } = resumeProgress(
      { ...server, currentIndex: 3 },
      { ...trace, currentIndex: 4 },
      "participant-a",
      4,
    );
    expect(progress).toMatchObject({ currentIndex: 3, finished: true });
  });

  it.each([
    ["ohne Schnappschuss", server, undefined, "participant-a"],
    [
      "bei gleichem Stand",
      { ...server, currentIndex: 2 },
      trace,
      "participant-a",
    ],
    [
      "wenn der Server weiter ist",
      { ...server, currentIndex: 3 },
      trace,
      "participant-a",
    ],
    [
      "wenn der Server fertig ist",
      { ...server, finished: true },
      trace,
      "participant-a",
    ],
    ["für einen anderen Teilnehmer", server, trace, "participant-b"],
  ])("bleibt beim Serverstand %s", (_name, saved, local, key) => {
    expect(resumeProgress(saved, local, key, 4)).toEqual({
      progress: saved,
      unsent: false,
    });
  });
});
