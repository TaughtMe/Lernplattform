import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FIGURES,
  UNLOCK_SEQUENCE,
  advanceUnlock,
  isUnlockComplete,
} from "./figures";
import {
  avatarLabel,
  avatarSrc,
  createLearnerProfile,
  learnerDisplayName,
  learnerProfileSchema,
  profileAvatar,
} from "./learner-profile";

function tap(names: string[]) {
  return names.reduce(advanceUnlock, 0);
}

describe("secret figures", () => {
  it("has a unique SVG file for every figure", () => {
    expect(new Set(FIGURES.map((figure) => figure.id)).size).toBe(
      FIGURES.length,
    );
    for (const figure of FIGURES)
      expect(existsSync(`public/figuren/${figure.id}.svg`), figure.id).toBe(
        true,
      );
  });

  it("unlocks after each of Koala, Tiefseefisch, Löwin tapped twice in order", () => {
    expect(isUnlockComplete(tap([...UNLOCK_SEQUENCE]))).toBe(true);
  });

  it.each([
    [
      "wrong order",
      ["Koala", "Koala", "Löwin", "Löwin", "Tiefseefisch", "Tiefseefisch"],
    ],
    ["only once each", ["Koala", "Tiefseefisch", "Löwin"]],
    [
      "interrupted",
      [
        "Koala",
        "Koala",
        "Tiefseefisch",
        "Fuchs",
        "Tiefseefisch",
        "Löwin",
        "Löwin",
      ],
    ],
  ])("does not unlock for %s", (_label, taps) => {
    expect(isUnlockComplete(tap(taps))).toBe(false);
  });

  it("restarts when the first animal is tapped after a wrong tap", () => {
    expect(isUnlockComplete(tap(["Fuchs", ...UNLOCK_SEQUENCE]))).toBe(true);
    expect(
      isUnlockComplete(
        tap(["Koala", "Fuchs", "Koala", ...UNLOCK_SEQUENCE.slice(1)]),
      ),
    ).toBe(true);
  });

  it("shows a chosen figure instead of the animal and keeps older profiles valid", () => {
    const base = createLearnerProfile("Fuchs", () => 0);
    expect(profileAvatar(base)).toBe("Fuchs");
    const profile = { ...base, figuresUnlocked: true, figure: "sherlock-1" };
    expect(learnerProfileSchema.safeParse(profile).success).toBe(true);
    expect(avatarSrc(profileAvatar(profile))).toBe("/figuren/sherlock-1.svg");
    expect(avatarLabel(profileAvatar(profile)!)).toBe("Sherlock Holmes");
    expect(avatarLabel("figur:guy-fawkes")).toBe("Guy Fawkes");
    expect(avatarLabel("Fuchs")).toBe("Fuchs");
    // Der Name folgt der Figur, nicht dem vorher gewählten Tier.
    expect(learnerDisplayName(base)).toBe("Fuchs");
    expect(learnerDisplayName(profile)).toBe("Sherlock Holmes");
  });

  it("keeps a profile with a removed figure and falls back to the animal", () => {
    const base = createLearnerProfile("Fuchs", () => 0);
    // Entscheidung 89: Markenfiguren sind entfernt; das Profil bleibt gültig.
    const stored = { ...base, figuresUnlocked: true, figure: "batman" };
    const parsed = learnerProfileSchema.parse(stored);
    expect(parsed).toMatchObject({
      animal: "Fuchs",
      figuresUnlocked: true,
      figure: null,
    });
    expect(profileAvatar(parsed)).toBe("Fuchs");
    expect(learnerDisplayName(parsed)).toBe("Fuchs");
  });

  it("contains no figures with third-party brand or character rights", () => {
    const ids = FIGURES.map((figure) => figure.id);
    for (const removed of [
      "batman",
      "mario",
      "harry",
      "yoda-1",
      "spiderman-1",
      "homer",
      "wonka",
      "frankenstein",
      // Entscheidung 90: reale Person mit Persönlichkeitsrechten.
      "koenigin",
    ])
      expect(ids).not.toContain(removed);
  });
});
