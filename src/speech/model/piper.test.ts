import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  emphasizeSingleWord,
  normalizePeak,
  piperIds,
  piperPhonemes,
  piperSymbols,
  synthesizePiper,
  TARGET_PEAK,
  type PiperConfig,
} from "./piper";

const map = {
  "^": [1],
  _: [0],
  $: [2],
  " ": [3],
  "!": [4],
  ".": [10],
  a: [14],
  s: [31],
  ˈ: [120],
  c: [16],
  "̧": [140],
  ɪ: [74],
  aɪ: [158],
};
const clusters = [
  ["a", "ɪ"],
  ["a", "ʊ"],
];

describe("Piper-Eingabe", () => {
  it("hängt nur an ein einzelnes Wort ohne Satzzeichen ein „!“", () => {
    expect(emphasizeSingleWord("Eis")).toBe("Eis!");
    expect(emphasizeSingleWord(" Schule ")).toBe("Schule!");
    expect(emphasizeSingleWord("Eis?")).toBe("Eis?");
    expect(emphasizeSingleWord("Das Eis")).toBe("Das Eis");
    expect(emphasizeSingleWord("")).toBe("");
  });

  it("entfernt Verbindungszeichen, behält Satzzeichen und zerlegt in NFD", () => {
    const raw = (words: string) =>
      ({ Eis: "ˈa^ɪs", ich: "ɪç" })[words] ?? words;
    expect(piperPhonemes("Eis!", raw)).toBe("ˈaɪs!");
    expect([...piperPhonemes("ich", raw)]).toEqual(["ɪ", "c", "̧"]);
  });

  it("fasst bekannte Doppelvokale zusammen", () => {
    expect(piperSymbols("ˈaɪs!", clusters)).toEqual(["ˈ", "aɪ", "s", "!"]);
    expect(piperSymbols("ˈaɪs!")).toEqual(["ˈ", "a", "ɪ", "s", "!"]);
  });

  it("setzt IDs mit Füllzeichen, Anfang und Ende; Unbekanntes fällt weg", () => {
    expect(piperIds(["ˈ", "aɪ", "s", "€", "!"], map)).toEqual([
      1, 0, 120, 0, 158, 0, 31, 0, 4, 0, 2,
    ]);
  });

  it("bringt die Lautstärke auf den Zielpegel, höchstens vierfach", () => {
    const loud = normalizePeak(Float32Array.of(0.35, -0.5));
    expect(loud[1]).toBeCloseTo(-TARGET_PEAK);
    const quiet = normalizePeak(Float32Array.of(0.01));
    expect(quiet[0]).toBeCloseTo(0.04);
    expect(normalizePeak(new Float32Array(2))).toEqual(new Float32Array(2));
  });

  it("die mitgelieferte Thorsten-Konfiguration passt zur Eingabe", async () => {
    const config = JSON.parse(
      await readFile(
        join(process.cwd(), "public/speech/piper/de/config.json"),
        "utf8",
      ),
    ) as PiperConfig & { audio: { sample_rate: number } };
    expect(config.audio.sample_rate).toBe(22050);
    for (const symbol of ["^", "_", "$", "!", "aɪ", "c", "̧", "ʃ", "ˈ"]) {
      expect(config.phoneme_id_map[symbol]).toBeDefined();
    }
    expect(config.vowel_clusters).toContainEqual(["a", "ɪ"]);
  });
});

describe("synthesizePiper", () => {
  const config: PiperConfig = {
    audio: { sample_rate: 1000 },
    inference: { noise_scale: 0.5, length_scale: 1, noise_w: 0.333 },
    phoneme_id_map: map,
    vowel_clusters: clusters,
  };
  const raw = (words: string) => words.replace("Eis", "ˈa^ɪs");

  it("ruft das Modell je Satz mit Originaltempo bei 0,9 und hängt Pausen ein", async () => {
    const calls: { ids: number[]; scales: number[] }[] = [];
    const audio = await synthesizePiper(
      "Eis. Eis.",
      { speed: 0.9 },
      {
        config,
        raw,
        run: async (input) => {
          calls.push(input);
          return new Float32Array(100).fill(0.25);
        },
      },
    );
    expect(calls).toHaveLength(2);
    expect(calls[0]?.ids).toEqual([1, 0, 120, 0, 158, 0, 31, 0, 10, 0, 2]);
    expect(calls[0]?.scales).toEqual([0.5, 1, 0.333]);
    // 2 × 100 Samples + 0,15 s Pause bei 1 kHz.
    expect(audio).toHaveLength(350);
    expect(Math.max(...audio)).toBeCloseTo(TARGET_PEAK);
    expect(audio[0]).toBe(0);
  });

  it("spricht ein einzelnes Wort mit „!“ und langsamer bei kleinerem Tempo", async () => {
    const calls: { ids: number[]; scales: number[] }[] = [];
    await synthesizePiper(
      "Eis",
      { speed: 0.45 },
      {
        config,
        raw,
        run: async (input) => {
          calls.push(input);
          return new Float32Array(10);
        },
      },
    );
    expect(calls[0]?.ids).toContain(4);
    expect(calls[0]?.scales[1]).toBeCloseTo(2);
  });
});
