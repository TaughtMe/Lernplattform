/**
 * Zufall mit Startwert: Derselbe Startwert ergibt immer dieselbe Auswahl, auch
 * nach dem Neuladen.
 */
export type Rng = { state: number };

export function createRng(seed: number): Rng {
  return { state: seed >>> 0 };
}

/** Nächste Zahl von 0 (einschließlich) bis 1 (ausschließlich); Mulberry32. */
export function nextRandom(rng: Rng): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let value = rng.state;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function randomIndex(rng: Rng, length: number): number {
  return Math.floor(nextRandom(rng) * length);
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[randomIndex(rng, items.length)];
  if (item === undefined) throw new Error("Auswahl aus einer leeren Liste.");
  return item;
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = randomIndex(rng, index + 1);
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

/** Startwert aus einem Text (FNV-1a). */
export function seedFromText(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text) {
    hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193);
  }
  return hash >>> 0;
}
