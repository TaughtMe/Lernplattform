import { describe, expect, it } from "vitest";
import {
  ANIMALS,
  animalTokenFromDisplayName,
  createLearnerProfile,
  createRandomLearnerProfile,
  learnerDisplayName,
  learnerProfileSchema,
} from "./learner-profile";

describe("animal profile", () => {
  it("offers every room name once", () => {
    expect(ANIMALS).toHaveLength(60);
    expect(new Set(ANIMALS.map(({ name }) => name)).size).toBe(60);
  });
  it("keeps the figure of an older profile without using it", () => {
    const old = {
      version: 1,
      animal: "Fuchs",
      adjective: "Flink",
      figuresUnlocked: true,
      figure: "guy-fawkes",
    };
    expect(learnerProfileSchema.parse(old)).toEqual(old);
  });
  it.each([
    ["Fuchs", "Fuchs"],
    ["Katze", "Katze"],
    ["Einhorn", "Einhorn"],
  ])("keeps %s and names it without an adjective", (animal, name) => {
    expect(learnerDisplayName(createLearnerProfile(animal, () => 0))).toBe(
      name,
    );
  });
  it("keeps an unselected animal explicit as null and rejects external profile values", () => {
    expect(createLearnerProfile(undefined, () => 0.5).animal).toBeNull();
    expect(createLearnerProfile("unknown", () => 0).animal).toBeNull();
    expect(
      learnerProfileSchema.safeParse({
        version: 1,
        animal: null,
        adjective: "Flink",
      }).success,
    ).toBe(true);
    expect(
      learnerProfileSchema.safeParse({
        version: 2,
        animal: "Fuchs",
        adjective: "Flink",
      }).success,
    ).toBe(false);
    expect(
      learnerProfileSchema.safeParse({
        version: 1,
        animal: "../../secret",
        adjective: "Flink",
      }).success,
    ).toBe(false);
    expect(
      learnerProfileSchema.safeParse({
        version: 1,
        animal: "Fuchs",
        adjective: "secret",
      }).success,
    ).toBe(false);
  });
  it("draws a random animal for a first profile", () => {
    const first = createRandomLearnerProfile(() => 0);
    const last = createRandomLearnerProfile(() => 0.9999);
    expect(first.animal).toBe(ANIMALS[0]!.name);
    expect(last.animal).toBe(ANIMALS.at(-1)!.name);
    expect(learnerProfileSchema.parse(first)).toEqual(first);
  });

  it("extracts only an allowed animal token from a legacy display name", () => {
    expect(animalTokenFromDisplayName("Schneller Fuchs 2")).toBe("Fuchs");
    expect(animalTokenFromDisplayName("Mia")).toBeNull();
  });
});
