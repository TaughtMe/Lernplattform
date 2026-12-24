import { addonSlot, type AddonSlot } from "./addons/types";

/**
 * Die drei Startwesen und ihre freie Gestaltung.
 *
 * Gestaltung ändert nie, wie stark ein Wesen ist. Was durch Üben wächst,
 * steht im Wertebogen (`values.ts`).
 */
export const SPECIES = {
  glut: { name: "Glut" },
  sturm: { name: "Sturm" },
  stein: { name: "Stein" },
} as const;

export type SpeciesId = keyof typeof SPECIES;
export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

/** Was der Schüler frei kombiniert. Nichts davon wirkt im Kampf. */
export const LOOK_OPTIONS = {
  color: {
    orange: "Orange",
    blau: "Blau",
    gruen: "Grün",
    pink: "Pink",
    violett: "Violett",
    weiss: "Weiß",
  },
  eyes: { cool: "Cool", suess: "Süß", grusel: "Gruselig" },
} as const;

export type Look = {
  color: keyof typeof LOOK_OPTIONS.color;
  eyes: keyof typeof LOOK_OPTIONS.eyes;
  /** Ein Add-on je Platz; fehlende Plätze sind leer. */
  addons: Partial<Record<AddonSlot, string>>;
};

export const DEFAULT_LOOK: Readonly<Record<SpeciesId, Look>> = {
  glut: { color: "orange", eyes: "cool", addons: {} },
  sturm: { color: "blau", eyes: "cool", addons: {} },
  stein: { color: "gruen", eyes: "cool", addons: {} },
};

/** Add-on anlegen; liegt es schon an, wird es abgelegt. */
export function toggleAddon(look: Look, id: string): Look {
  const slot = addonSlot(id);
  if (!slot) return look;
  const { [slot]: worn, ...others } = look.addons;
  return {
    ...look,
    addons: worn === id ? others : { ...others, [slot]: id },
  };
}
