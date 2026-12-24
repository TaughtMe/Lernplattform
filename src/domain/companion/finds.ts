import { START_ADDONS } from "./addons";
import { openChest } from "./chest";
import { createRng } from "./random";
import type { OwnCompanion, OwnGrowth } from "./own-companion";

/** Alle Add-ons, die ein Kind anlegen darf; `treasures` aus Dungeon-Truhen. */
export function ownedAddons(
  { finds }: Pick<OwnCompanion, "finds">,
  treasures: readonly string[] = [],
): string[] {
  return [...START_ADDONS, ...finds, ...treasures];
}

/**
 * Drei Add-ons zur Wahl, solange ein Level noch eines gutschreibt. Dieselbe
 * Auswahl erscheint nach jedem Öffnen wieder; Neuladen ändert nichts.
 */
export function offeredAddons(
  companion: OwnCompanion,
  growth: Pick<OwnGrowth, "openFinds" | "round">,
  treasures: readonly string[] = [],
): string[] {
  if (growth.openFinds === 0) return [];
  return openChest({
    owned: ownedAddons(companion, treasures),
    round: growth.round,
    rng: createRng(companion.seed + companion.finds.length * 7919),
  });
}
