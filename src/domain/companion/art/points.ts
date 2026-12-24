import type { AddonDrawing, AddonSlot } from "../addons";
import type { Place, Wear } from "./pen";

/**
 * Feste Befestigungspunkte. Jeder Körper führt eine vollständige Tabelle; fehlt
 * ein Punkt, meldet es die Typprüfung. Ein Punkt gilt im Rahmen des Körperteils,
 * an dem er sitzt (Kopf, Rumpf, Arm, Flügel, Bein): Wächst, dreht oder wippt das
 * Teil, geht das Add-on mit. Die Ebene bestimmt die Zeichenreihenfolge des
 * Körpers: `behind` liegt hinter dem Teil, `front` davor.
 */
const SLOTS = {
  hut: "kopf",
  hornNah: "hoerner",
  hornFern: "hoerner",
  brilleNah: "gesicht",
  brilleFern: "gesicht",
  hals: "hals",
  brust: "brust",
  ruecken: "ruecken",
  schweif: "schweif",
  handNah: "haende",
  handFern: "haende",
  waffe: "rechts",
  schild: "links",
  fussNah: "fuesse",
  fussFern: "fuesse",
} as const satisfies Record<string, AddonSlot>;

export type PointName = keyof typeof SLOTS;
export type Points = Readonly<Record<PointName, Place>>;

/** Hörner und Brillen werden an der Kopfmitte geteilt. */
const HALVES: Partial<Record<PointName, "links" | "rechts">> = {
  hornNah: "links",
  hornFern: "rechts",
  brilleNah: "links",
  brilleFern: "rechts",
};

export type Fix = (name: PointName, part?: keyof AddonDrawing) => string;

/** Bindet Add-ons an die Punkte eines Körpers. Ohne `part` beide Ebenen. */
export function fixTo(points: Points, wear: Wear): Fix {
  const one = (name: PointName, part: keyof AddonDrawing) =>
    wear(SLOTS[name], part, points[name], HALVES[name]);
  return (name, part) =>
    part ? one(name, part) : one(name, "behind") + one(name, "front");
}
