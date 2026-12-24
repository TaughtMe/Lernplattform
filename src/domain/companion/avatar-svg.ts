import { ANIMALS } from "../learner-profile";
import { ADDONS, addonSlot } from "./addons";
import { readHouseAvatar, readOwnAvatar } from "./avatar";
import { creatureSvg, type CreatureArt } from "./creature-art";
import {
  LOOK_OPTIONS,
  SPECIES_IDS,
  type Look,
  type SpeciesId,
} from "./creatures";
import { NO_POINTS, valueLevels, type BaseValueId } from "./values";

/**
 * Eng geschnitten, denn in Räumen ist das Bild oft nur 30 Pixel groß. Sturm
 * schwebt, Stein steht flach: Jedes Wesen braucht seinen eigenen Ausschnitt.
 */
const LOAN_VIEWBOX: Readonly<Record<SpeciesId, string>> = {
  glut: "-62 -138 144 144",
  sturm: "-58 -152 144 144",
  stein: "-65 -126 134 134",
};

/**
 * Leihwesen für Räume: Aus dem anonymen Namen („Fuchs“) folgt auf jedem Gerät
 * dasselbe Bild. So wird weder das eigene Wesen noch sein Name übertragen.
 */
export function loanArt(token: string): CreatureArt {
  const index = Math.max(
    0,
    ANIMALS.findIndex(({ name }) => name === token),
  );
  const colors = Object.keys(LOOK_OPTIONS.color) as Look["color"][];
  const eyes = Object.keys(LOOK_OPTIONS.eyes) as Look["eyes"][];
  // Köpfe unterscheiden am besten: Hüte, Hörner und Brillen im Wechsel.
  const slot = (["kopf", "hoerner", "gesicht"] as const)[
    Math.floor(index / 3) % 3
  ]!;
  const addon = ADDONS[slot][Math.floor(index / 6) % ADDONS[slot].length]!;
  const species = SPECIES_IDS[index % SPECIES_IDS.length]!;
  return {
    species,
    stage: "schluepfling",
    look: {
      color: colors[Math.floor(index / 3) % colors.length]!,
      eyes: eyes[Math.floor(index / 2) % eyes.length]!,
      addons: { [slot]: addon.id },
    },
    levels: valueLevels(NO_POINTS),
    viewBox: LOAN_VIEWBOX[species],
  };
}

function houseArt(
  species: CreatureArt["species"],
  color: Look["color"],
  path: BaseValueId,
  addons: readonly string[],
): CreatureArt {
  return {
    species,
    stage: "halbstark",
    look: {
      color,
      eyes: "cool",
      addons: Object.fromEntries(addons.map((id) => [addonSlot(id)!, id])),
    },
    levels: valueLevels({ ...NO_POINTS, blick: 200, ausdauer: 30 }),
    path,
    worn: Object.fromEntries(addons.map((id) => [id, 12])),
  };
}

const HOUSE_ART: Readonly<Record<string, CreatureArt>> = {
  phoenix: houseArt("glut", "orange", "tempo", ["ruecken-feuerschwingen"]),
  orca: houseArt("sturm", "blau", "sprache", ["kopf-hai"]),
  chameleon: houseArt("stein", "gruen", "blick", ["hoerner-stielaugen"]),
  einhorn: houseArt("sturm", "pink", "ausdauer", ["hoerner-kristall"]),
};

/** SVG zu einem Bildtext aus `avatar.ts`; ohne Bild das erste Leihwesen. */
export function avatarSvg(
  avatar: string | null,
  options: { still?: boolean } = {},
): string {
  const house = readHouseAvatar(avatar ?? "");
  const art =
    readOwnAvatar(avatar ?? "")?.art ??
    (house === null ? loanArt(avatar ?? "") : HOUSE_ART[house]) ??
    loanArt("");
  return creatureSvg({ ...art, ...options, near: true, rim: true });
}
