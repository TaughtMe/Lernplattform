import { describe, expect, it } from "vitest";
import { mathOptionsSchema } from "./math-practice";
import {
  MATH_CARD_PRESETS,
  isPracticeCardValid,
  parseCardStage,
  parseMathPresetParam,
  parseStageParam,
  parseTextParam,
  practiceCardPath,
  practiceCardText,
  practiceCardUrl,
  type PracticeCard,
} from "./practice-card";

describe("Übungskarten", () => {
  it("baut Adressen nur aus Kennungen", () => {
    expect(
      practiceCardPath({
        kind: "wortbox",
        collectionId: "s-ss-sz",
        stage: 3,
      }),
    ).toBe("/frei/german/lernwoerter?sammlung=s-ss-sz&stufe=3");
    expect(
      practiceCardPath({ kind: "kopfrechnen", presetId: "einmaleins-6-9" }),
    ).toBe("/frei/mathematics?vorgabe=einmaleins-6-9");
    expect(practiceCardPath({ kind: "text", textId: "TXT-001" })).toBe(
      "/frei/german/textbox?text=TXT-001",
    );
  });

  it("setzt die Adresse auf den Ursprung der Lehrkraft", () => {
    expect(
      practiceCardUrl(
        { kind: "kopfrechnen", presetId: "runden" },
        "https://lernraum.example",
      ),
    ).toBe("https://lernraum.example/frei/mathematics?vorgabe=runden");
  });

  it("hat eindeutige, stabile Kennungen und gültige Rechenvorgaben", () => {
    const ids = MATH_CARD_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const preset of MATH_CARD_PRESETS) {
      expect(preset.id).toMatch(/^[a-z0-9-]+$/);
      expect(
        mathOptionsSchema.safeParse({
          ...preset.settings,
          kinds: preset.settings.kinds ? [...preset.settings.kinds] : undefined,
          count: 10,
        }).success,
      ).toBe(true);
    }
  });

  it("nimmt aus der Adresse nur bekannte Kennungen", () => {
    expect(parseMathPresetParam("einmaleins")?.label).toBe(
      "Einmaleins (alle Reihen)",
    );
    expect(parseMathPresetParam("gibt-es-nicht")).toBeUndefined();
    expect(parseMathPresetParam("<script>")).toBeUndefined();
    expect(parseMathPresetParam(null)).toBeUndefined();

    expect(parseStageParam("3")).toBe(3);
    expect(parseStageParam("6")).toBe(6);
    expect(parseStageParam("0")).toBeUndefined();
    expect(parseStageParam("7")).toBeUndefined();
    expect(parseStageParam("3a")).toBeUndefined();
    expect(parseStageParam("03")).toBeUndefined();
    expect(parseCardStage(new URLSearchParams("sammlung=ck-tz&stufe=4"))).toBe(
      4,
    );
    expect(
      parseCardStage(new URLSearchParams("sammlung=ck-tz")),
    ).toBeUndefined();

    expect(parseTextParam("TXT-001")).toBe("TXT-001");
    expect(parseTextParam("TXT-999")).toBeUndefined();
    expect(parseTextParam("")).toBeUndefined();
  });

  it("prüft, ob eine Karte noch auf eine vorhandene Übung zeigt", () => {
    const valid: PracticeCard[] = [
      { kind: "wortbox", collectionId: "ck-tz", stage: 1 },
      { kind: "kopfrechnen", presetId: "plus-minus-20" },
      { kind: "text", textId: "TXT-002" },
    ];
    for (const card of valid) expect(isPracticeCardValid(card)).toBe(true);
    expect(
      isPracticeCardValid({ kind: "wortbox", collectionId: "x", stage: 1 }),
    ).toBe(false);
    expect(isPracticeCardValid({ kind: "kopfrechnen", presetId: "x" })).toBe(
      false,
    );
    expect(isPracticeCardValid({ kind: "text", textId: "x" })).toBe(false);
  });

  it("beschreibt die Karte im Klartext, ohne Wörter der Wortbox", () => {
    expect(
      practiceCardText(
        { kind: "wortbox", collectionId: "s-ss-sz", stage: 3 },
        () => "Viele Lücken",
      ),
    ).toEqual({
      subject: "Rechtschreibung",
      title: "s, ss und ß",
      detail: "Stufe 3 · Viele Lücken",
    });
    expect(
      practiceCardText({ kind: "kopfrechnen", presetId: "einmaleins-6-9" }),
    ).toEqual({ subject: "Kopfrechnen", title: "Einmaleins: 6er bis 9er" });
    expect(practiceCardText({ kind: "text", textId: "TXT-001" }).subject).toBe(
      "Textbox",
    );
  });
});
