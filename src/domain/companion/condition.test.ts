import { describe, expect, it } from "vitest";
import { conditionOn, lookInCondition, missedSchoolDays } from "./condition";
import type { Look } from "./creatures";

const on = (day: string, count = 1) =>
  Array.from({ length: count }, () => ({
    at: `${day}T10:00:00.000Z`,
    gain: {},
  }));

describe("Kondition des Wesens", () => {
  it("wirkt nicht vor dem 15. Februar 2027 und nie in den Ferien", () => {
    expect(conditionOn({ steps: on("2027-01-04") }, "2027-02-14")).toEqual({
      tired: false,
      losses: 0,
      tasksLeft: 0,
    });
    expect(missedSchoolDays("2027-03-19", "2027-04-04")).toBe(0);
  });

  it("lässt ein Wesen ohne Übungen in Ruhe", () => {
    expect(conditionOn({ steps: [] }, "2027-06-30").losses).toBe(0);
  });

  it("wird erst schlapp, dann ruhen Add-ons", () => {
    const history = { steps: on("2027-02-15") };
    expect(conditionOn(history, "2027-02-17").tired).toBe(false);
    expect(conditionOn(history, "2027-02-18")).toMatchObject({
      tired: true,
      losses: 0,
    });
    expect(conditionOn(history, "2027-03-01").losses).toBe(1);
    expect(conditionOn(history, "2027-03-19").losses).toBe(3);
  });

  it("holt mit je fünf Aufgaben ein Add-on zurück", () => {
    const steps = [...on("2027-02-15"), ...on("2027-03-08", 5)];
    expect(conditionOn({ steps }, "2027-03-08")).toEqual({
      tired: false,
      losses: 1,
      tasksLeft: 5,
    });
    expect(
      conditionOn({ steps: [...steps, ...on("2027-03-08", 5)] }, "2027-03-08")
        .losses,
    ).toBe(0);
  });

  it("nimmt Hörner und Rücken zuerst, ohne die Wahl zu ändern", () => {
    const look = {
      color: "x",
      eyes: "y",
      addons: { kopf: "a", ruecken: "b", hoerner: "c" },
    } as unknown as Look;
    expect(lookInCondition(look, 2).addons).toEqual({ kopf: "a" });
    expect(Object.keys(look.addons)).toHaveLength(3);
  });
});
