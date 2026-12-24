import type { CreatureArt } from "./creature-art";
import type { Look } from "./creatures";
import {
  growthOf,
  wornDays,
  type OwnCompanion,
  type OwnGrowth,
} from "./own-companion";
import type { PracticeHistory } from "./practice-history";

/**
 * Bilder von Wesen reisen als Text durch die Ansichten, damit diese weder
 * Speicher noch Zeichnung kennen: das eigene Wesen als `wesen:{…}`, ein Haus
 * als `haus:phoenix`, sonst der Name im Raum („Fuchs“). Gezeichnet wird erst in
 * `avatar-svg.ts`, das die Oberfläche nachlädt.
 */
const OWN_PREFIX = "wesen:";
const HOUSE_PREFIX = "haus:";

export type OwnAvatar = { name: string; art: CreatureArt };

export function ownAvatar(
  companion: OwnCompanion,
  history: PracticeHistory,
  growth: OwnGrowth = growthOf(companion, history),
): string {
  return encodeAvatar({
    name: companion.name.trim() || growth.formName,
    art: {
      species: companion.species,
      stage: growth.stage,
      round: growth.round,
      look: companion.look,
      levels: growth.levels,
      path: growth.path,
      worn: wornDays(companion, history.days),
    },
  });
}

export function encodeAvatar(avatar: OwnAvatar): string {
  return OWN_PREFIX + JSON.stringify(avatar);
}

/** Dasselbe Wesen in anderer Gestaltung; im Ei schon als Schlüpfling. */
export function avatarWithLook(avatar: string, look: Look): string {
  const own = readOwnAvatar(avatar)!;
  const stage = own.art.stage === "ei" ? "schluepfling" : own.art.stage;
  return encodeAvatar({ ...own, art: { ...own.art, stage, look } });
}

export function houseAvatar(houseId: string): string {
  return HOUSE_PREFIX + houseId;
}

/** Zerlegt, was `encodeAvatar` erzeugt hat; `null` bei anderen Bildern. */
export function readOwnAvatar(avatar: string): OwnAvatar | null {
  return avatar.startsWith(OWN_PREFIX)
    ? (JSON.parse(avatar.slice(OWN_PREFIX.length)) as OwnAvatar)
    : null;
}

export function readHouseAvatar(avatar: string): string | null {
  return avatar.startsWith(HOUSE_PREFIX)
    ? avatar.slice(HOUSE_PREFIX.length)
    : null;
}

/** Anzeigename, nie die interne Kennung. */
export function avatarLabel(avatar: string): string {
  return readOwnAvatar(avatar)?.name ?? avatar;
}
