import { describe, expect, it } from "vitest";
import {
  SPELLING_STRATEGY_TEXTS,
  spellingStrategyHint,
} from "./spelling-strategy-hint";

const kindOf = (expected: string, actual: string) =>
  spellingStrategyHint(expected, actual)?.kind;

describe("Strategie am Fehlerort (R20-5)", () => {
  it("rät am Wortende zum Verlängern und nennt die Buchstaben", () => {
    const hint = spellingStrategyHint("Hund", "Hunt");
    expect(hint).toMatchObject({ kind: "verlaengern", title: "Verlängern" });
    expect(hint?.text).toMatch(/d und t/);
    expect(kindOf("bunt", "bund")).toBe("verlaengern");
    expect(kindOf("Berg", "Berk")).toBe("verlaengern");
    expect(kindOf("gelb", "gelp")).toBe("verlaengern");
  });

  it("schweigt bei Wörtern, die sich nicht verlängern lassen", () => {
    expect(spellingStrategyHint("und", "unt")).toBeUndefined();
    expect(spellingStrategyHint("ob", "op")).toBeUndefined();
  });

  it("rät bei ä und äu zum Ableiten", () => {
    expect(spellingStrategyHint("Hände", "Hende")).toMatchObject({
      kind: "ableiten",
    });
    expect(spellingStrategyHint("Bäume", "Beume")?.text).toMatch(/mit au/);
    expect(kindOf("Bett", "Bätt")).toBe("ableiten");
  });

  it("rät bei ä ohne verwandtes Wort mit a zum Merken statt zum Ableiten", () => {
    for (const [word, typed] of [
      ["Käfer", "Kefer"],
      ["Säge", "Sege"],
      ["Mädchen", "Medchen"],
      ["Käse", "Kese"],
      ["Verspätung", "Verspetung"],
      ["Marienkäfer", "Marienkefer"],
      ["Säule", "Seule"],
      ["Eisbär", "Eisber"],
      ["zäh", "zeh"],
      ["Universität", "Universitet"],
    ] as const) {
      expect(kindOf(word, typed)).toBe("merken");
    }
    // Hier hilft das verwandte Wort weiter (Zahl, Bart, Traum).
    expect(kindOf("zählen", "zehlen")).toBe("ableiten");
    expect(kindOf("bärtig", "bertig")).toBe("ableiten");
    expect(kindOf("Träume", "Treume")).toBe("ableiten");
    // Die Ausnahme gilt nur für den Wortteil mit dem Fehler.
    expect(kindOf("Sägeblätter", "Sägebletter")).toBe("ableiten");
    expect(kindOf("Sägeblätter", "Segeblätter")).toBe("merken");
  });

  it("unterscheidet ie fehlt und ie zu viel", () => {
    expect(spellingStrategyHint("Biene", "Bine")).toMatchObject({
      kind: "silbieren",
    });
    expect(spellingStrategyHint("Kino", "Kieno")).toMatchObject({
      kind: "merken",
    });
  });

  it("rät beim fehlenden Doppelkonsonanten zum Silbieren, nie in der Fuge", () => {
    expect(spellingStrategyHint("Sonne", "Sone")?.text).toMatch(/hörst du n/);
    expect(kindOf("Mutter", "Muter")).toBe("silbieren");
    // Fuge: vor rr steht h, das ist kein kurzer Vokal (Bericht 20, Weg 2).
    expect(spellingStrategyHint("Fahrrad", "Fahrad")).toBeUndefined();
    expect(spellingStrategyHint("Schifffahrt", "Schiffahrt")).toBeUndefined();
    // Zwielaut oder Vorsilbe davor: keine Regel vom kurzen Vokal.
    expect(spellingStrategyHint("auffallen", "aufallen")).toBeUndefined();
    expect(spellingStrategyHint("Kauffrau", "Kaufrau")).toBeUndefined();
    expect(spellingStrategyHint("aussuchen", "ausuchen")).toBeUndefined();
    expect(spellingStrategyHint("abbauen", "abauen")).toBeUndefined();
    expect(spellingStrategyHint("verraten", "veraten")).toBeUndefined();
  });

  it("kennt ck, tz und die s-Schreibung", () => {
    expect(spellingStrategyHint("Jacke", "Jake")?.text).toMatch(/ck statt kk/);
    expect(spellingStrategyHint("Katze", "Kaze")?.text).toMatch(/tz statt zz/);
    expect(spellingStrategyHint("Wasser", "Waser")?.text).toMatch(/ss/);
    expect(spellingStrategyHint("Fuß", "Fuss")).toMatchObject({
      kind: "merken",
    });
  });

  it("kennt das Dehnungs-h in beide Richtungen", () => {
    expect(spellingStrategyHint("Zahn", "Zan")?.text).toMatch(
      /h hörst du nicht/,
    );
    expect(spellingStrategyHint("Tal", "Tahl")?.text).toMatch(/kein h/);
    // h zwischen zwei Vokalen ist kein Dehnungs-h.
    expect(spellingStrategyHint("sehen", "seen")).toBeUndefined();
  });

  it("nennt die Probe für Groß- und Kleinschreibung", () => {
    expect(spellingStrategyHint("Hund", "hund")?.title).toBe("Großschreibung");
    expect(spellingStrategyHint("laufen", "Laufen")?.title).toBe(
      "Kleinschreibung",
    );
  });

  it("erkennt vertauschte Nachbarbuchstaben", () => {
    expect(kindOf("Hund", "Hudn")).toBe("mitsprechen");
  });

  it("schweigt bei mehreren Fehlern, richtiger Antwort oder leerer Eingabe", () => {
    expect(spellingStrategyHint("Hund", "Hund")).toBeUndefined();
    expect(spellingStrategyHint("Hund", "")).toBeUndefined();
    expect(spellingStrategyHint("Hund", "Hant")).toBeUndefined();
    expect(spellingStrategyHint("Fahrrad", "Farat")).toBeUndefined();
  });

  it("hält die Sätze kurz und ohne Platzhalter im Ergebnis", () => {
    for (const entry of Object.values(SPELLING_STRATEGY_TEXTS)) {
      expect(entry.text.length).toBeLessThan(200);
    }
    expect(spellingStrategyHint("Hund", "Hunt")?.text).not.toMatch(/[{}]/);
    expect(spellingStrategyHint("Hände", "Hende")?.text).not.toMatch(/[{}]/);
  });
});
