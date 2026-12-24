import { addonById, addonSize } from "../../../src/domain/companion/addons";
import { GROW_DAYS } from "../../../src/domain/companion/addons/types";
import type { ValueId } from "../../../src/domain/companion/values";

/** Womit ein Wert wächst; nur Übungen, die es im Lernraum gibt. */
export const VALUE_SOURCES: Readonly<Record<ValueId, string>> = {
  blick: "Wörter richtig schreiben",
  gehirn: "Wiederholen, Texte auswendig, Kopfrechnen",
  ausdauer: "An vielen Tagen üben, auch mit Pausen",
  tempo: "Tastschreiben",
  sprache: "Vokabeln in der LernBox",
  logik: "Steigt mit Gehirn und Blick",
};

/** „wächst in 3 Übungstagen“; leer bei Teilen mit fester Größe. */
export function growthNote(id: string, days: number): string {
  const addon = addonById(id);
  if (!addon?.grows) return "";
  const goal: number | undefined = (GROW_DAYS as readonly number[])[
    addonSize(addon, days)
  ];
  if (goal === undefined) return "ausgewachsen";
  const left = goal - days;
  return `wächst in ${left} ${left === 1 ? "Übungstag" : "Übungstagen"}`;
}
