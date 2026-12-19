/**
 * Deutsch mit Piper (Thorsten, mittel, CC0; Entscheidung 98). Rein: eSpeak NG
 * und der Modellaufruf kommen als Funktionen herein (im Worker der
 * Lernraum-Phonemizer und ONNX Runtime Web).
 *
 * Eingabe wie Piper 1.5 (`phonemize_espeak.py`): eSpeak-Lautschrift ohne
 * Verbindungszeichen, Satzzeichen bleiben, in Unicode-NFD zerlegt (`ç` →
 * `c` + Cedille), bekannte Doppelvokale (`aɪ`, `aʊ`, `ɔɪ`) als ein Zeichen;
 * je Zeichen eine ID aus `phoneme_id_map`, dazwischen `_`, vorne `^`, hinten
 * `$`.
 */
import { phonemizePreservingPunctuation, type RawPhonemize } from "./frontend";
import { GAP_SECONDS } from "./synthesis";

export type PhonemeIdMap = Readonly<Record<string, readonly number[]>>;

/** Was der Worker aus der Piper-Konfiguration (`*.onnx.json`) braucht. */
export type PiperConfig = {
  audio: { sample_rate: number };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  phoneme_id_map: PhonemeIdMap;
  /** Piper ≥ 1.5: Doppelvokale wie `aɪ` als ein Zeichen. */
  vowel_clusters?: readonly (readonly string[])[];
};

/** Sprechtempo, bei dem Thorsten in Originalgeschwindigkeit spricht. */
export const PIPER_BASE_SPEED = 0.9;
/** Ziel-Spitzenpegel; das Modell gibt höchstens etwa 0,5 aus. */
export const TARGET_PEAK = 0.7;
const MAX_GAIN = 4;

const SENTENCE_END = /(?<=[.!?…])\s+/u;

/**
 * Ein einzeln vorgelesenes Wort bekommt ein „!“: Thorsten spricht es dann
 * klar und abgeschlossen („Eis“ statt „Eis…“), besonders sch-Laute
 * (Hörtest 19.12.). Texte mit Leerzeichen oder Satzzeichen am Ende bleiben.
 */
export function emphasizeSingleWord(text: string): string {
  const trimmed = text.trim();
  if (!trimmed || /\s/u.test(trimmed)) return trimmed;
  if (!/[\p{L}\p{N}]$/u.test(trimmed)) return trimmed;
  return `${trimmed}!`;
}

/** Text → Lautschrift wie Piper (ohne Verbindungszeichen, NFD). */
export function piperPhonemes(text: string, raw: RawPhonemize): string {
  return phonemizePreservingPunctuation(text, raw)
    .replaceAll("^", "")
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFD");
}

/** Zeichen einzeln, bekannte Doppelvokale zusammen (`_merge_known_vowel_clusters`). */
export function piperSymbols(
  phonemes: string,
  clusters: readonly (readonly string[])[] = [],
): string[] {
  const chars = [...phonemes];
  const known = new Set(clusters.map((cluster) => cluster.join("\u0000")));
  const longest = Math.max(0, ...clusters.map((cluster) => cluster.length));
  const out: string[] = [];
  let index = 0;
  while (index < chars.length) {
    let taken = 1;
    for (let size = Math.min(longest, chars.length - index); size > 1; size--) {
      if (known.has(chars.slice(index, index + size).join("\u0000"))) {
        taken = size;
        break;
      }
    }
    out.push(chars.slice(index, index + taken).join(""));
    index += taken;
  }
  return out;
}

/** Zeichen → IDs; Zeichen ohne Eintrag fallen weg. */
export function piperIds(
  symbols: readonly string[],
  map: PhonemeIdMap,
): number[] {
  const pad = map["_"] ?? [];
  const ids: number[] = [...(map["^"] ?? []), ...pad];
  for (const symbol of symbols) {
    const id = map[symbol];
    if (!id) continue;
    ids.push(...id, ...pad);
  }
  ids.push(...(map["$"] ?? []));
  return ids;
}

/** Auf `TARGET_PEAK` bringen, höchstens vierfach verstärkt. */
export function normalizePeak(samples: Float32Array): Float32Array {
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  if (peak === 0) return samples;
  const gain = Math.min(MAX_GAIN, TARGET_PEAK / peak);
  return samples.map((value) => Math.max(-1, Math.min(1, value * gain)));
}

/** 5-ms-Blenden an beiden Enden gegen Knacken. */
function fadeEdges(samples: Float32Array, sampleRate: number): Float32Array {
  const fade = Math.min(
    Math.round(sampleRate * 0.005),
    Math.floor(samples.length / 8),
  );
  for (let index = 0; index < fade; index += 1) {
    const gain = index / Math.max(1, fade - 1);
    samples[index] = (samples[index] ?? 0) * gain;
    const end = samples.length - 1 - index;
    samples[end] = (samples[end] ?? 0) * gain;
  }
  return samples;
}

export type PiperRun = (input: {
  ids: number[];
  scales: [number, number, number];
}) => Promise<Float32Array>;

export type PiperParts = {
  config: PiperConfig;
  raw: RawPhonemize;
  run: PiperRun;
};

/** Erzeugt Audio: je Satz ein Modellaufruf, 0,15 s Pause dazwischen. */
export async function synthesizePiper(
  text: string,
  options: { speed: number },
  parts: PiperParts,
): Promise<Float32Array> {
  const { config } = parts;
  const rate = config.audio.sample_rate;
  const lengthScale =
    config.inference.length_scale *
    (PIPER_BASE_SPEED / Math.max(0.1, options.speed));
  const pieces: Float32Array[] = [];
  for (const sentence of emphasizeSingleWord(text).split(SENTENCE_END)) {
    const ids = piperIds(
      piperSymbols(piperPhonemes(sentence, parts.raw), config.vowel_clusters),
      config.phoneme_id_map,
    );
    if (ids.length <= 3) continue;
    const audio = await parts.run({
      ids,
      scales: [
        config.inference.noise_scale,
        lengthScale,
        config.inference.noise_w,
      ],
    });
    // Klang wie das Original: keine Bassabsenkung (Hörtest 19.12.).
    pieces.push(fadeEdges(Float32Array.from(audio), rate));
  }
  const gap = Math.round(GAP_SECONDS * rate);
  const result = new Float32Array(
    pieces.reduce((sum, piece) => sum + piece.length, 0) +
      gap * Math.max(0, pieces.length - 1),
  );
  let offset = 0;
  for (const [index, piece] of pieces.entries()) {
    if (index > 0) offset += gap;
    result.set(piece, offset);
    offset += piece.length;
  }
  return normalizePeak(result);
}
