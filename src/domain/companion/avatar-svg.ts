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
 * schwebt, Stein steht flach: Jedes Wesen braucht seinen eigenen Ausschnitt, in
 * den auch Schweif, Ohren und der höchste Hut ganz hineinpassen.
 */
const LOAN_VIEWBOX: Readonly<Record<SpeciesId, string>> = {
  glut: "-76 -140 148 148",
  sturm: "-79 -161 154 154",
  stein: "-63 -138 147 147",
};

/** Was fliegt oder schwimmt, leiht sich Sturm. */
const STURM_NAMES =
  "Fledermaus, Qualle, Tiefseefisch, Clownfisch, Ente, Phönix, Kiwi, Orca, Pfau, Flamingo, Oktopus, Pelikan, Heuschrecke, Schnabeltier, Truthahn, Robbe, Strauß, Taube, Schmetterling, Libelle".split(
    ", ",
  );
/** Was schwer, gepanzert oder gemütlich ist, leiht sich Stein. */
const STEIN_NAMES =
  "Koala, Kamel, Igel, Capybara, Elefant, Schwein, Schildkröte, Affe, Gorilla, Yak, Kobra, Krokodil, Chamäleon, Käfer, Mistkäfer, Krabbe, Mammut, Gottesanbeterin, Esel, Mops".split(
    ", ",
  );
/** Alle übrigen laufen auf vier Pfoten wie Glut. */
const GLUT_NAMES = ANIMALS.map(({ name }) => name).filter(
  (name) => !STURM_NAMES.includes(name) && !STEIN_NAMES.includes(name),
);

const LOAN_NAMES: Readonly<Record<SpeciesId, readonly string[]>> = {
  glut: GLUT_NAMES,
  sturm: STURM_NAMES,
  stein: STEIN_NAMES,
};

/**
 * Leihwesen für Räume: Aus dem anonymen Namen („Fuchs“) folgt auf jedem Gerät
 * dasselbe Bild. So wird weder das eigene Wesen noch sein Name übertragen.
 */
export function loanArt(token: string): CreatureArt {
  const species =
    SPECIES_IDS.find((id) => LOAN_NAMES[id].includes(token)) ?? "glut";
  const index = Math.max(0, LOAN_NAMES[species].indexOf(token));
  const colors = Object.keys(LOOK_OPTIONS.color) as Look["color"][];
  const eyes = Object.keys(LOOK_OPTIONS.eyes) as Look["eyes"][];
  // Köpfe unterscheiden am besten: Hüte, Hörner und Brillen im Wechsel.
  const slot = (["kopf", "hoerner", "gesicht"] as const)[index % 3]!;
  const addon = ADDONS[slot][Math.floor(index / 3) % ADDONS[slot].length]!;
  return {
    species,
    stage: "schluepfling",
    look: {
      color: colors[index % colors.length]!,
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
