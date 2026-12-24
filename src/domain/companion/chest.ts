import { ADDON_IDS, addonById } from "./addons";
import type { RoundStyle } from "./rounds";
import { shuffle, type Rng } from "./random";

/**
 * Drei Fundstücke zur Wahl, eines bleibt. Keine Nieten, keine Doppelten, keine
 * seltenen Lose.
 */
export const CHEST_CHOICES = 3;

/** Meister- und Legenden-Add-ons kommen erst im jeweiligen Durchlauf dazu. */
const CHEST_SOURCES: Readonly<Record<RoundStyle, readonly string[]>> = {
  basis: ["truhe"],
  meister: ["truhe", "meister"],
  legende: ["truhe", "meister", "legende"],
};

export function openChest(input: {
  owned: readonly string[];
  round: RoundStyle;
  rng: Rng;
}): string[] {
  const sources = CHEST_SOURCES[input.round];
  const missing = ADDON_IDS.filter(
    (id) =>
      !input.owned.includes(id) && sources.includes(addonById(id)!.source),
  );
  return shuffle(input.rng, missing).slice(0, CHEST_CHOICES);
}
