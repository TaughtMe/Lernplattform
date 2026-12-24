import { aura } from "./aura";
import { begleiter } from "./begleiter";
import { brust } from "./brust";
import { fuesse } from "./fuesse";
import { gesicht } from "./gesicht";
import { haende } from "./haende";
import { hals } from "./hals";
import { haut } from "./haut";
import { hoerner } from "./hoerner";
import { kopf } from "./kopf";
import { links } from "./links";
import { rechts } from "./rechts";
import { ruecken } from "./ruecken";
import { schweif } from "./schweif";
import { stand } from "./stand";
import type { Addon, AddonSlot } from "./types";

export {
  ADDON_SLOTS,
  ADDON_SLOT_IDS,
  GROW_DAYS,
  addonSize,
  addonSlot,
} from "./types";
export type {
  Addon,
  AddonContext,
  AddonDrawing,
  AddonSize,
  AddonSlot,
} from "./types";

export const ADDONS: Readonly<Record<AddonSlot, readonly Addon[]>> = {
  kopf,
  hoerner,
  gesicht,
  hals,
  brust,
  ruecken,
  schweif,
  rechts,
  links,
  haende,
  fuesse,
  haut,
  aura,
  stand,
  begleiter,
};

const BY_ID: ReadonlyMap<string, Addon & { slot: AddonSlot }> = new Map(
  (Object.keys(ADDONS) as AddonSlot[]).flatMap((slot) =>
    ADDONS[slot].map((addon) => [addon.id, { ...addon, slot }] as const),
  ),
);

export const ADDON_IDS: readonly string[] = [...BY_ID.keys()];

/** `undefined` bei unbekannter Kennung, etwa aus einer neueren Fassung. */
export function addonById(id: string) {
  return BY_ID.get(id);
}

export const START_ADDONS = ADDON_IDS.filter(
  (id) => BY_ID.get(id)!.source === "start",
);
