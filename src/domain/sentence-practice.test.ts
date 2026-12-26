import { describe, expect, it } from "vitest";
import dasDass from "../../content/pakete/de-satz-das-dass.json";
import grossNomen from "../../content/pakete/de-satz-gross-nomen.json";
import kommaReihe from "../../content/pakete/de-satz-komma-aufzaehlung.json";
import kommaNeben from "../../content/pakete/de-satz-komma-nebensatz.json";
import grossNominal from "../../content/pakete/de-satz-gross-nominalisierung.json";
import {
  contentPackageSchema,
  type SentenceEntry,
  type SentencesPackage,
} from "./content-package";
import { areaForPath, RELEASE_AREAS } from "./release";
import {
  advanceSentenceQueue,
  checkCommas,
  formatsForPackage,
  splitAtCommaPlace,
  wordsWithoutCommas,
  checkDictation,
  checkWord,
  choiceOptions,
  DICTATION_MAX_WORDS,
  dictationHint,
  entriesForFormat,
  gapHint,
  pickRoundEntries,
  SENTENCE_PROBES,
  SENTENCES_PATH,
  sentenceSegments,
  sentenceWords,
} from "./sentence-practice";

function pkg(entries: unknown[]) {
  return {
    format: 1,
    id: "de-satz-test",
    revision: 1,
    title: "Test",
    kind: "sentences",
    subskill: "das/dass",
    stage: "Sekundarstufe",
    source: "core",
    license: "CC BY-SA 4.0",
    review: null,
    locale: "de-DE",
    entries,
  };
}

function entry(text: string, index: number, skill: string, id = "s1") {
  return { id, text, focus: [{ index, skill }] };
}

function parsed(entries: unknown[]) {
  return contentPackageSchema.parse(pkg(entries)) as SentencesPackage;
}

function errors(entries: unknown[]) {
  const result = contentPackageSchema.safeParse(pkg(entries));
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe("Paketart sentences", () => {
  it("nimmt einen gültigen Satz an", () => {
    expect(errors([entry("Ich hoffe, dass du kommst.", 2, "DD-2")])).toEqual(
      [],
    );
  });

  it("verlangt das bzw. dass an der Stelle", () => {
    expect(errors([entry("Ich hoffe, dass du kommst.", 2, "DD-1")])).toEqual([
      "DD-1 steht nur auf „das“.",
    ]);
    expect(errors([entry("Ich finde das gut.", 2, "DD-2")])).toEqual([
      "DD-2 steht nur auf „dass“.",
    ]);
  });

  it("lehnt Stellen außerhalb des Satzes und doppelte Stellen ab", () => {
    expect(errors([entry("Das stimmt.", 5, "DD-1")])).toEqual([
      "Die Stelle liegt außerhalb des Satzes.",
    ]);
    expect(
      errors([
        {
          id: "s1",
          text: "Das stimmt.",
          focus: [
            { index: 0, skill: "DD-1" },
            { index: 0, skill: "GS-1" },
          ],
        },
      ]),
    ).toContain("Eine Stelle kommt doppelt vor.");
  });

  it("prüft Großschreibung nicht am Satzanfang und nur auf großen Wörtern", () => {
    expect(errors([entry("Hunde bellen laut.", 0, "GS-2")])).toEqual([
      "GS-2 steht nicht auf dem ersten Wort.",
    ]);
    expect(errors([entry("Wir laufen schnell.", 1, "GS-4")])).toEqual([
      "GS-4 steht nur auf großgeschriebenen Wörtern.",
    ]);
    expect(errors([entry("Beim Laufen schwitze ich.", 1, "GS-4")])).toEqual([]);
    expect(errors([entry("Beim Laufen schwitze ich.", 1, "GS-5")])).toEqual([
      "GS-5 steht nur auf kleingeschriebenen Wörtern.",
    ]);
    expect(errors([entry("Das neue Trikot passt.", 1, "GS-6")])).toEqual([]);
    expect(errors([entry("Wir laufen.", 1, "GS-1")])).toEqual([
      "GS-1 steht auf dem großen ersten Wort.",
    ]);
  });

  it("lehnt zu lange und doppelte Sätze ab", () => {
    expect(
      errors([
        entry(
          "Das ist ein Satz mit viel zu vielen Wörtern für eine einzige Runde heute.",
          0,
          "DD-1",
        ),
      ]),
    ).toEqual(["Ein Satz hat höchstens 12 Wörter."]);
    expect(
      errors([
        entry("Das stimmt.", 0, "DD-1", "a"),
        entry("Das stimmt.", 0, "DD-1", "b"),
      ]),
    ).toEqual(["Der Satz kommt doppelt vor."]);
  });
});

describe("Paket das oder dass", () => {
  const delivered = contentPackageSchema.parse(dasDass) as SentencesPackage;

  it("ist gültig und hat genug kurze Sätze für das Satzdiktat", () => {
    expect(delivered.entries).toHaveLength(64);
    expect(
      entriesForFormat(delivered, "dictation").length,
    ).toBeGreaterThanOrEqual(20);
  });

  it("hat je Satz genau ein das oder dass, und es ist die Stelle", () => {
    for (const item of delivered.entries) {
      const words = sentenceWords(item.text).map((word) =>
        word.toLocaleLowerCase("de-DE"),
      );
      const targets = words.filter((word) => word === "das" || word === "dass");
      expect(targets, item.text).toHaveLength(1);
      expect(item.focus).toHaveLength(1);
    }
  });

  it("enthält beide Teilkompetenzen etwa gleich oft, auch nach dem Komma und am Satzanfang", () => {
    const skills = delivered.entries.map((item) => item.focus[0]!.skill);
    expect(skills.filter((skill) => skill === "DD-1")).toHaveLength(35);
    expect(skills.filter((skill) => skill === "DD-2")).toHaveLength(29);
    // „Nach Komma dass, sonst das“ darf nicht reichen: Es zählt die Ersatzprobe.
    const solved = delivered.entries.filter((item) => {
      const guess = /, dass?\b/u.test(item.text) ? "DD-2" : "DD-1";
      return guess === item.focus[0]!.skill;
    });
    expect(solved.length / delivered.entries.length).toBeLessThan(0.6);
  });
});

describe("Pakete zur Großschreibung", () => {
  const nouns = contentPackageSchema.parse(grossNomen) as SentencesPackage;
  const nominal = contentPackageSchema.parse(grossNominal) as SentencesPackage;
  const skillsOf = (pkg: SentencesPackage) =>
    pkg.entries.map((item) => item.focus[0]!.skill);

  it("sind gültig, mit genug kurzen Sätzen für das Satzdiktat", () => {
    expect(nouns.entries).toHaveLength(60);
    expect(nominal.entries).toHaveLength(50);
    for (const pkg of [nouns, nominal]) {
      expect(entriesForFormat(pkg, "dictation").length).toBeGreaterThanOrEqual(
        pkg.entries.length / 2,
      );
    }
  });

  it("decken die Teilkompetenzen ab", () => {
    expect(new Set(skillsOf(nouns))).toEqual(
      new Set(["GS-1", "GS-2", "GS-3", "GS-5", "GS-6"]),
    );
    expect(new Set(skillsOf(nominal))).toEqual(
      new Set(["GS-4", "GS-5", "GS-6"]),
    );
  });

  it("haben mindestens ein Drittel Sätze, in denen klein richtig ist", () => {
    for (const pkg of [nouns, nominal]) {
      const lower = skillsOf(pkg).filter(
        (skill) => skill === "GS-5" || skill === "GS-6",
      );
      expect(lower.length / pkg.entries.length).toBeGreaterThanOrEqual(1 / 3);
    }
  });

  it("GS-3 steht nur auf Wörtern mit den genannten Endungen", () => {
    for (const item of nouns.entries) {
      const focus = item.focus[0]!;
      if (focus.skill !== "GS-3") continue;
      expect(sentenceWords(item.text)[focus.index], item.text).toMatch(
        /(ung|heit|keit|nis|schaft|tum)$/u,
      );
    }
  });

  it("Hinweiswörter bleiben in Großbuchstaben eindeutig (kein ß)", () => {
    for (const item of [...nouns.entries, ...nominal.entries]) {
      const word = sentenceWords(item.text)[item.focus[0]!.index]!;
      expect(word, item.text).not.toMatch(/ß/u);
      expect(gapHint(item)).toBe(word.toLocaleUpperCase("de-DE"));
    }
  });
});

describe("Satzrunde", () => {
  const sample = parsed([
    entry("Ich hoffe, dass du kommst.", 2, "DD-2", "a"),
    entry("Das Essen in der Mensa schmeckt heute richtig gut.", 0, "DD-1", "b"),
    entry("Beim Laufen schwitze ich.", 1, "GS-4", "c"),
  ]);
  const [hope, food, running] = sample.entries as [
    SentenceEntry,
    SentenceEntry,
    SentenceEntry,
  ];

  it("nimmt für das Satzdiktat nur kurze Sätze", () => {
    expect(entriesForFormat(sample, "dictation").map((e) => e.id)).toEqual([
      "a",
      "c",
    ]);
    expect(entriesForFormat(sample, "gap")).toHaveLength(3);
    expect(sentenceWords(food.text).length).toBeGreaterThan(
      DICTATION_MAX_WORDS,
    );
  });

  it("wählt höchstens die Rundengröße und verliert keinen Satz", () => {
    const picked = pickRoundEntries(sample.entries, () => 0, 2);
    expect(picked).toHaveLength(2);
    const all = pickRoundEntries(sample.entries, () => 0.5);
    expect(all.map((e) => e.id).sort()).toEqual(["a", "b", "c"]);
  });

  it("schiebt Fehler ans Ende", () => {
    expect(advanceSentenceQueue([0, 1, 2], false)).toEqual([1, 2, 0]);
    expect(advanceSentenceQueue([0, 1, 2], true)).toEqual([1, 2]);
    expect(advanceSentenceQueue([], true)).toEqual([]);
  });

  it("zeigt die Lücke ohne ihren Text zu verraten", () => {
    const segments = sentenceSegments(hope.text, 2);
    expect(segments.filter((s) => s.gap).map((s) => s.text)).toEqual(["dass"]);
    expect(segments.map((s) => s.text).join("|")).toBe(
      "Ich|hoffe|,|dass|du|kommst|.",
    );
    expect(segments[2]!.spaceBefore).toBe(false);
  });

  it("bietet beide Schreibungen in fester Reihenfolge an", () => {
    expect(choiceOptions(hope)).toEqual({
      options: ["das", "dass"],
      correct: "dass",
    });
    expect(choiceOptions(food)).toEqual({
      options: ["Das", "Dass"],
      correct: "Das",
    });
    expect(choiceOptions(running)).toEqual({
      options: ["Laufen", "laufen"],
      correct: "Laufen",
    });
  });

  it("gibt nur bei Großschreibung ein Hinweiswort in Großbuchstaben", () => {
    expect(gapHint(running)).toBe("LAUFEN");
    expect(gapHint(hope)).toBeUndefined();
  });

  it("wertet Groß- und Kleinschreibung beim Einzelwort", () => {
    expect(checkWord("dass", " dass ")).toBe("richtig");
    expect(checkWord("Laufen", "laufen")).toBe("gross-klein");
    expect(checkWord("dass", "das")).toBe("falsch");
  });

  it("wertet das Satzdiktat ohne Satzzeichen, aber mit Großschreibung", () => {
    expect(checkDictation(hope.text, "Ich hoffe dass du kommst").correct).toBe(
      true,
    );
    const wrong = checkDictation(hope.text, "ich hoffe, das du kommst.");
    expect(wrong.correct).toBe(false);
    expect(wrong.mistakes.map((m) => m.kind)).toEqual([
      "gross-klein",
      "falsch",
    ]);
    expect(dictationHint(hope, wrong.mistakes)).toBe(SENTENCE_PROBES["DD-2"]);
    const caseOnly = checkDictation(hope.text, "ich hoffe, dass du kommst.");
    expect(dictationHint(hope, caseOnly.mistakes)).toBe(
      "Schau auf Groß- und Kleinschreibung.",
    );
    const other = checkDictation(hope.text, "Ich hofe, dass du kommst.");
    expect(dictationHint(hope, other.mistakes)).toBe(
      "Vergleiche deinen Satz Wort für Wort.",
    );
  });
});

describe("Freigabe", () => {
  it("die Seite gehört zum Bereich saetze, der für alle frei ist (Entscheidung 104)", () => {
    expect(areaForPath(SENTENCES_PATH)).toBe("saetze");
    expect(RELEASE_AREAS.saetze.stage).toBe("frei");
  });
});

describe("Komma", () => {
  const packages = [kommaReihe, kommaNeben].map(
    (source) => contentPackageSchema.parse(source) as SentencesPackage,
  );

  it("prüft die Kommastelle am Satz", () => {
    const text = "Wir warten, bis alle da sind.";
    expect(errors([entry(text, 2, "KO-4")])).toEqual([]);
    expect(errors([entry(text, 2, "KO-5")])).toEqual([
      "KO-5 steht nur an Stellen ohne Komma.",
    ]);
    expect(errors([entry(text, 3, "KO-5")])).toEqual([
      "Jedes Komma im Satz braucht eine Stelle.",
    ]);
    expect(errors([entry(text, 0, "KO-5")])).toContain(
      "KO-5 steht nicht vor dem ersten Wort.",
    );
  });

  it("hat in beiden Paketen mindestens ein Drittel Stellen ohne Komma", () => {
    for (const item of packages) {
      expect(item.entries).toHaveLength(36);
      expect(formatsForPackage(item)).toEqual(["choose", "commas"]);
      const without = item.entries.filter(
        (e) => choiceOptions(e).correct === "kein Komma",
      );
      expect(without.length / item.entries.length).toBeGreaterThanOrEqual(
        1 / 3,
      );
    }
  });

  it("verrät das Komma nicht und wertet jede Stelle", () => {
    const [item, list] = parsed([
      entry("Wir warten, bis alle da sind.", 2, "KO-4", "a"),
      entry("Ich packe Stifte, Hefte und Bücher ein.", 3, "KO-1", "b"),
    ]).entries as [SentenceEntry, SentenceEntry];
    expect(splitAtCommaPlace(item)).toEqual([
      "Wir warten",
      "bis alle da sind.",
    ]);
    expect(wordsWithoutCommas(item.text).join(" ")).toBe(
      "Wir warten bis alle da sind.",
    );
    expect(checkCommas(item, new Set([2])).correct).toBe(true);
    expect(checkCommas(item, new Set())).toEqual({
      correct: false,
      hint: SENTENCE_PROBES["KO-4"],
    });
    expect(checkCommas(item, new Set([2, 4])).hint).toBe(
      "Zwischen „alle“ und „da“ steht kein Komma.",
    );
    expect(checkCommas(list, new Set([3, 4])).hint).toBe(
      SENTENCE_PROBES["KO-2"],
    );
  });
});
