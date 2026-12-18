import { describe, expect, it } from "vitest";
import {
  isOnboardingSeen,
  onboardingSeenVersion,
  listNames,
  onboardingSpeech,
  onboardingPracticeAreas,
  onboardingSteps,
  ONBOARDING_VERSION,
} from "./onboarding";

const ALL = {
  lernen: true,
  raum: true,
  "lehrer-live": true,
  lernbox: true,
  wortspeicher: true,
  mathe: true,
  tastenwelt: true,
  textbox: true,
  "laufdiktat-frei": true,
} as const;

it("verweist nicht auf eine Beschriftung, die beim Erstkontakt fehlt", () => {
  const text = onboardingSteps("schueler", ALL)
    .flatMap((s) => s.text)
    .join(" ");
  expect(text).not.toContain("Weiterlernen");
});

describe("onboardingSteps", () => {
  it("zeigt Kindern alle Schritte, wenn alles freigegeben ist", () => {
    expect(onboardingSteps("schueler", ALL).map((s) => s.id)).toEqual([
      "willkommen",
      "tier",
      "lernen",
      "ueben",
      "raum",
      "vorlesen",
    ]);
  });

  it("lässt Schritte zu nicht freigegebenen Bereichen weg", () => {
    const ids = onboardingSteps("schueler", { lernen: true, mathe: true }).map(
      (s) => s.id,
    );
    expect(ids).not.toContain("raum");
    expect(ids).toContain("ueben");
    const teacher = onboardingSteps("lehrkraft", {}).map((s) => s.id);
    expect(teacher).not.toContain("raum");
    expect(teacher).not.toContain("lernbox");
    expect(teacher).toContain("klassen");
  });

  it("nennt unter „Üben“ nur freigegebene Übungen", () => {
    const step = onboardingSteps("schueler", {
      lernbox: true,
      mathe: true,
      textbox: false,
    }).find((s) => s.id === "ueben");
    expect(step?.text[0]).toBe(
      "Unter „Üben“ findest du: LernBox und Kopfrechnen.",
    );
    expect(step?.text).toHaveLength(2);
  });

  it("hält die Kinderschritte kurz (höchstens zwei Absätze)", () => {
    for (const step of onboardingSteps("schueler", ALL)) {
      expect(step.text.length).toBeLessThanOrEqual(2);
      for (const line of step.text)
        expect(line.length).toBeLessThanOrEqual(100);
    }
  });

  it("fragt mit Freigabe „sprachmodell“ nach der Lernraum-Stimme", () => {
    const withVoice = { ...ALL, sprachmodell: true };
    const child = onboardingSteps("schueler", withVoice);
    expect(child.at(-1)?.id).toBe("stimme");
    expect(child.at(-1)?.choice).toBe("lernraum-stimme");
    const teacher = onboardingSteps("lehrkraft", withVoice).map((s) => s.id);
    expect(teacher.slice(-2)).toEqual(["stimme", "daten"]);
    expect(onboardingSteps("schueler", ALL).map((s) => s.id)).not.toContain(
      "stimme",
    );
  });

  it("zeigt nach einem älteren Rundgang nur die neuen Schritte", () => {
    const withVoice = { ...ALL, sprachmodell: true };
    expect(onboardingSteps("schueler", withVoice, 1).map((s) => s.id)).toEqual([
      "stimme",
    ]);
    expect(onboardingSteps("lehrkraft", withVoice, 1).map((s) => s.id)).toEqual(
      ["stimme"],
    );
    expect(onboardingSteps("schueler", withVoice, ONBOARDING_VERSION)).toEqual(
      [],
    );
  });

  it("nennt die Rückstufung nach 14 Tagen bei der Lehrkraft", () => {
    const step = onboardingSteps("lehrkraft", ALL).find(
      (s) => s.id === "lernbox",
    );
    expect(step?.text.join(" ")).toContain("14 Tage nach ihrer Fälligkeit");
  });
});

describe("onboardingPracticeAreas", () => {
  it("liefert nur freigegebene Übungen mit Erklärung", () => {
    expect(onboardingPracticeAreas({ mathe: true, textbox: true })).toEqual([
      { name: "Kopfrechnen", hint: "Schnell im Kopf rechnen" },
      { name: "Textbox", hint: "Texte abschreiben" },
    ]);
  });
});

describe("Hilfen", () => {
  it("verbindet Namen wie im Satz", () => {
    expect(listNames([])).toBe("");
    expect(listNames(["A"])).toBe("A");
    expect(listNames(["A", "B", "C"])).toBe("A, B und C");
  });

  it("liest Überschrift und Text vor", () => {
    const [first] = onboardingSteps("schueler", ALL);
    expect(onboardingSpeech(first!)).toMatch(/^Willkommen im Lernraum! Hier/);
  });

  it("merkt sich den Rundgang je Version; Kaputtes zählt als ungesehen", () => {
    expect(isOnboardingSeen(null)).toBe(false);
    expect(isOnboardingSeen("kaputt")).toBe(false);
    expect(isOnboardingSeen(String(ONBOARDING_VERSION - 1))).toBe(false);
    expect(isOnboardingSeen(String(ONBOARDING_VERSION))).toBe(true);
    expect(onboardingSeenVersion(null)).toBe(0);
    expect(onboardingSeenVersion("kaputt")).toBe(0);
    expect(onboardingSeenVersion("1")).toBe(1);
  });
});
