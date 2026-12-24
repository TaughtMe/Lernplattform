/**
 * Bauform eines Add-ons. Anleitung und Maße: `addons/ANLEITUNG.md`.
 *
 * Add-ons sind reine Zeichnungen und wirken nie im Kampf. Alles in den
 * Zeichenketten steht fest im Code, nie aus Eingaben.
 */
export const ADDON_SLOTS = {
  kopf: "Kopf",
  hoerner: "Hörner und Ohren",
  gesicht: "Gesicht",
  hals: "Hals",
  brust: "Körper",
  ruecken: "Rücken",
  schweif: "Schweif",
  rechts: "Rechte Hand",
  links: "Linke Hand",
  haende: "Handschuhe",
  fuesse: "Schuhe und Füße",
  haut: "Haut",
  aura: "Aura",
  stand: "Standplatz",
  begleiter: "Begleiter",
} as const;

export type AddonSlot = keyof typeof ADDON_SLOTS;
export const ADDON_SLOT_IDS = Object.keys(ADDON_SLOTS) as AddonSlot[];

/** Platz aus der Kennung `slot-name`, ohne die Zeichnungen zu laden. */
export function addonSlot(id: string): AddonSlot | null {
  const slot = id.slice(0, id.indexOf("-"));
  return ADDON_SLOT_IDS.find((known) => known === slot) ?? null;
}

export type AddonSize = 1 | 2 | 3;

export type AddonContext = {
  /** Leuchtfarbe des Wesens. */
  glow: string;
  /** Tinte: Umriss und dunkle Flächen. */
  ink: string;
  /** Etwas hellere Tinte für Schatten- und Lichtflächen. */
  plane: string;
  /** Metall. */
  plate: string;
  /** Größe: 1 winzig, 2 mittel, 3 riesig. Ohne `grows` immer 2. */
  size: AddonSize;
  /** Ein Auge in der Mitte oder zwei nebeneinander. */
  eyes: 1 | 2;
};

export type AddonDrawing = {
  /** Hinter dem Wesen. */
  behind?: string;
  /** Vor dem Wesen. */
  front?: string;
};

export type Addon = {
  /** Eindeutig, `slot-name` in Kleinbuchstaben ohne Umlaute. */
  id: string;
  name: string;
  /** Stimmung; hilft beim Mischen, schränkt nichts ein. */
  style: "cool" | "suess" | "grusel";
  /** Von Anfang an frei, aus Truhen oder erst ab einem Durchlauf. */
  source: "start" | "truhe" | "meister" | "legende";
  /** Wächst in drei Größen, während der Schüler damit übt (`addonSize`). */
  grows?: true;
  draw: (context: AddonContext) => AddonDrawing;
};

/** Hälfte zeichnen und spiegeln; `half` ist die rechte Seite (x > 0). */
export function both(half: string): string {
  return `${half}<g transform="scale(-1 1)">${half}</g>`;
}

/** Übungstage mit angelegtem Add-on bis zur jeweiligen Größe. */
export const GROW_DAYS = [0, 4, 12] as const;

export function addonSize(addon: Addon, wornDays: number): AddonSize {
  if (!addon.grows) return 2;
  return GROW_DAYS.filter((from) => wornDays >= from).length as AddonSize;
}
