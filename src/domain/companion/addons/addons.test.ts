import { describe, expect, it } from "vitest";
import { creatureSvg } from "../creature-art";
import { DEFAULT_LOOK, SPECIES_IDS } from "../creatures";
import { STAGES } from "../rounds";
import { valueLevels } from "../values";
import {
  ADDONS,
  ADDON_SLOT_IDS,
  GROW_DAYS,
  type Addon,
  type AddonSize,
} from "./index";
import { MOTIONS } from "../art/motion";

const ALL = ADDON_SLOT_IDS.flatMap((slot) =>
  ADDONS[slot].map((addon) => ({ slot, addon })),
);
const SIZES: AddonSize[] = [1, 2, 3];

function drawings(addon: Addon): string[] {
  return SIZES.flatMap((size) =>
    ([1, 2] as const).map((eyes) => {
      const drawn = addon.draw({
        glow: "#ff6b35",
        ink: "#15131f",
        plane: "#35304a",
        plate: "#575070",
        size,
        eyes,
      });
      return (drawn.behind ?? "") + (drawn.front ?? "");
    }),
  );
}

/** Längste Form der größten Fassung: Sie hängt nicht von den Farben ab. */
function longestShape(addon: Addon): string {
  const largest = drawings(addon)[addon.grows ? 5 : 3]!;
  const shapes = largest
    .match(/\s(?:d|transform|cx)="[^"]+"/g)!
    .sort((a, b) => b.length - a.length);
  return shapes[0]!;
}

/** Jedes Element geschlossen, keine kaputten Attribute. */
function problems(svg: string): string[] {
  const open: string[] = [];
  const found: string[] = [];
  for (const [tag, close, name, attributes, self] of svg.matchAll(
    /<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<>]*")*)\s*(\/?)>/g,
  )) {
    if (close) {
      if (open.pop() !== name) found.push(`falsch geschlossen: ${tag}`);
      continue;
    }
    if (!self) open.push(name!);
    const moving = /class="([^"]+)"/.exec(attributes!)?.[1];
    if (moving && !(MOTIONS as readonly string[]).includes(moving)) {
      found.push(`unbekannte Bewegung: ${moving}`);
    }
    if (moving && /\stransform="/.test(attributes!)) {
      found.push(`Bewegung und transform am selben Element: ${tag}`);
    }
  }
  if (open.length > 0) found.push(`offen: ${open.join(", ")}`);
  const rest = svg.replace(
    /<\/?[a-zA-Z]+(?:\s+[\w:-]+="[^"<>]*")*\s*\/?>/g,
    "",
  );
  if (/[<>]/.test(rest)) found.push(`unlesbar: ${rest.slice(0, 80)}`);
  if (/NaN|undefined|\bnull\b/.test(svg)) found.push("NaN oder undefined");
  return found;
}

describe("Add-ons", () => {
  it("haben eindeutige Kennungen mit dem Platz vorn", () => {
    const ids = ALL.map(({ addon }) => addon.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { slot, addon } of ALL) {
      expect(addon.id).toMatch(new RegExp(`^${slot}-[a-z0-9-]+$`));
      expect(addon.id.length).toBeLessThanOrEqual(40);
      expect(addon.name.length).toBeLessThanOrEqual(24);
    }
  });

  it.each(ALL.map(({ addon }) => [addon.id, addon] as const))(
    "%s ist sauberes SVG",
    (id, addon) => {
      const all = drawings(addon);
      for (const svg of all) {
        expect(problems(svg)).toEqual([]);
        expect(svg.length).toBeGreaterThan(20);
        expect(svg.length).toBeLessThan(9000);
        expect(svg).not.toMatch(
          /href|<script|<style|<image|<foreignObject|on\w+=/i,
        );
        for (const [, found] of svg.matchAll(/\sid="([^"]+)"/g)) {
          expect(found!.startsWith(id)).toBe(true);
        }
      }
      if (addon.grows) {
        expect(new Set([all[1], all[3], all[5]]).size).toBe(3);
      }
    },
  );

  it("erscheinen an jedem Wesen in jeder Stufe", () => {
    const levels = valueLevels({
      blick: 900,
      gehirn: 900,
      ausdauer: 900,
      tempo: 900,
      sprache: 900,
    });
    for (const { slot, addon } of ALL) {
      const shape = longestShape(addon);
      for (const species of SPECIES_IDS) {
        for (const stage of STAGES) {
          const art = { species, stage: stage.id, levels, still: true };
          const look = DEFAULT_LOOK[species];
          const bare = creatureSvg({ ...art, look });
          const worn = creatureSvg({
            ...art,
            look: { ...look, addons: { [slot]: addon.id } },
            worn: { [addon.id]: GROW_DAYS[2] },
          });
          // Schweif, Hörner und Flügel ersetzen eigene Teile: Nicht die Länge
          // zählt, sondern dass die Zeichnung des Teils im Bild steht.
          expect(bare).not.toContain(shape);
          expect(worn).toContain(shape);
          expect(problems(worn)).toEqual([]);
        }
      }
    }
  });
});
