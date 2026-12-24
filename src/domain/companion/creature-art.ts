import { addonById, addonSize } from "./addons";
import type { AddonContext } from "./addons";
import {
  escapeXml,
  type Figure,
  type FigureInput,
  type FigureStage,
  type Skin,
} from "./art/figure";
import { GLUT } from "./art/glut";
import { MOTION_STYLE } from "./art/motion";
import { at, createPen, INK, mix, round, type Pen, type Wear } from "./art/pen";
import { crystal, STEIN } from "./art/stein";
import { bolt, STURM } from "./art/sturm";
import type { Look, SpeciesId } from "./creatures";
import type { RoundStyle, StageId } from "./rounds";
import type { BaseValueId, ValueId, ValueLevels } from "./values";

export { escapeXml } from "./art/figure";

/**
 * Zeichnet ein Wesen als SVG-Text: Gestalt aus Art und Entwicklungsstufe
 * (`art/glut.ts`, `sturm.ts`, `stein.ts`), Material aus dem Durchlauf, darauf
 * die Werte und die freie Gestaltung. Reine Funktion ohne DOM. Als Bild
 * einbinden, nicht mehrfach in dieselbe Seite schreiben: Kennungen wie `f1`
 * wiederholen sich.
 *
 * Alle Wesen blicken nach rechts. Blick: Augen. Gehirn: Glutbüschel, Blitzkamm
 * oder Kristalle. Ausdauer: Muskeln, dann Roboterglieder. Tempo: Flammen,
 * Flossen oder Kristalle an den Füßen. Sprache: Maul. Logik: Leuchtstreifen am
 * Kopf.
 */
export type CreatureArt = {
  species: SpeciesId;
  stage: StageId;
  round?: RoundStyle;
  look: Look;
  levels: ValueLevels;
  /** Entwicklungspfad: Dieser Wert zeigt sich eine Stufe größer. */
  path?: BaseValueId | null | undefined;
  /** Sichere Pakete: kurze Zeichen wie „ck“ auf dem Körper. */
  signs?: readonly string[] | undefined;
  tired?: boolean | undefined;
  /** Übungstage je Add-on; bestimmt die Größe mitwachsender Teile. */
  worn?: Readonly<Record<string, number>> | undefined;
  /** Ohne Bewegung, etwa für Listen mit vielen Bildern. */
  still?: boolean | undefined;
  /** Heller Rand, damit die Tinte auf dunklen Flächen sichtbar bleibt. */
  rim?: boolean | undefined;
  /** Zum Prüfen: zeigt die Befestigungspunkte belegter Plätze. */
  points?: boolean | undefined;
  /** Fester Ausschnitt statt der ganzen Bühne. */
  viewBox?: string | undefined;
  /** Kleine Wesen formatfüllend, wo ihre Größe nichts erzählen soll. */
  near?: boolean | undefined;
};

export const CREATURE_VIEWBOX = "-140 -285 280 303";
const NEAR_VIEWBOX: Partial<Record<StageId, string>> = {
  ei: "-100 -200 200 216",
  schluepfling: "-85 -168 170 184",
  jung: "-115 -231 230 249",
};

export const LOOK_COLORS: Readonly<Record<Look["color"], string>> = {
  orange: "#ff6b35",
  blau: "#3da5ff",
  gruen: "#2fd18b",
  pink: "#ff5fc4",
  violett: "#b98bff",
  weiss: "#ffffff",
};

type Material = {
  /** Zieht die Körperfarbe in Richtung dieses Tons. */
  tint: string | null;
  plate: string;
  /** Kontur um die ganze Figur. */
  outline: string | null;
};

const MATERIALS: Readonly<Record<RoundStyle, Material>> = {
  basis: { tint: null, plate: "#a3acc4", outline: null },
  meister: { tint: "#5468d8", plate: "#dbe3ff", outline: "#dfe6ff" },
  legende: { tint: "#9a2f9c", plate: "#f0b84a", outline: "#ffd75e" },
};

const RIM = "#f6f1e4";

const FIGURES: Readonly<Record<SpeciesId, Figure>> = {
  glut: GLUT,
  sturm: STURM,
  stein: STEIN,
};

const SKINS: Readonly<Record<SpeciesId, Skin>> = {
  glut: { base: "#4a2740", dark: "#341a30", light: "#8a4d66" },
  sturm: { base: "#22457f", dark: "#152c57", light: "#3f6fb5" },
  stein: { base: "#5d6780", dark: "#414a60", light: "#8791a8" },
};

function skinOf(species: SpeciesId, { tint }: Material): Skin {
  const { base, dark, light } = SKINS[species];
  if (!tint) return SKINS[species];
  return {
    base: mix(base, tint, 0.36),
    dark: mix(dark, tint, 0.24),
    light: mix(light, tint, 0.4),
  };
}

export function creatureSvg(art: CreatureArt, title?: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${
    art.viewBox ??
    ((art.near && !reachesOut(art) && NEAR_VIEWBOX[art.stage]) ||
      CREATURE_VIEWBOX)
  }"${
    title
      ? ` role="img" aria-label="${escapeXml(title)}"`
      : ' aria-hidden="true"'
  }>${art.still ? "" : MOTION_STYLE}${
    art.stage === "ei" ? egg(art) : creature(art, art.stage)
  }</svg>`;
}

/** Diese Plätze und der Schein der Legende brauchen die ganze Fläche. */
function reachesOut({ look: { addons }, stage, round }: CreatureArt): boolean {
  return Boolean(
    stage !== "ei" &&
    (round === "legende" ||
      addons.begleiter ||
      addons.aura ||
      addons.schweif ||
      addons.rechts ||
      addons.links ||
      addons.ruecken),
  );
}

function shadow(half: number, x = 0) {
  return `<ellipse cx="${round(x)}" cy="1" rx="${round(half)}" ry="6" fill="${INK}" opacity=".2"/>`;
}

/** Das Ei verrät schon, wer darin steckt. */
function egg(art: CreatureArt): string {
  const material = MATERIALS[art.round ?? "basis"];
  const skin = skinOf(art.species, material);
  const glow = LOOK_COLORS[art.look.color];
  const edge = material.outline ?? (art.rim ? RIM : null);
  const shell =
    "M0-144C45-144 69-87 69-51C69-15 39 0 0 0C-39 0-69-15-69-51C-69-87-45-144 0-144z";
  const draw = (pen: Pen) => {
    const sign = {
      glut: () =>
        at(
          0,
          -136,
          1,
          pen.shape(
            "M-22 4C-38-12-34-34-18-50C-14-36-6-34-2-44C10-36 16-28 14-20C22-22 24-28 24-36C40-18 34 0 20 8C6 12-10 12-22 4z",
            glow,
            {
              light: "M-8 10C-16-8-8-20 2-28C6-16 12-12 10 6z",
              lightColor: mix(glow, "#ffffff", 0.45),
              width: 4.5,
            },
          ),
        ),
      sturm: () => at(8, -134, 0.8, bolt({ pen, glow }, 1), 0.8, -10),
      stein: () =>
        crystal({ pen, glow }, -34, -118, -28, 0.62) +
        crystal({ pen, glow }, 2, -134, 2, 0.85) +
        crystal({ pen, glow }, 36, -116, 30, 0.5),
    }[art.species]();
    const crack = {
      glut: "M-46-74l14 11 9-18 14 22 13-20 13 14 13-12",
      sturm: "M-48-76q16-18 32 0t32-2t30 0",
      stein: "M-48-66l20-12 12 17 20-15 17 14 18-10",
    }[art.species];
    return (
      sign +
      pen.shape(shell, skin.base, {
        width: 5,
        shade: "M-70-150L-30-140C-52-90-40-30 40-6L0 10L-80 0z",
        light: "M20-136C50-116 62-80 60-50L48-46C48-80 40-108 14-130z",
      }) +
      pen.fill(
        "M-22-26a8 8 0 1 0 .1 0zM34-34a6 6 0 1 0 .1 0zM-46-46a5 5 0 1 0 .1 0z",
        skin.light,
      ) +
      pen.line(crack, INK, 9) +
      pen.line(crack, glow, 4.5) +
      pen.raw(
        `<g class="blinzeln"><path d="M-16-50Q-6-60 4-48Q-6-40-16-50zM14-49Q22-58 30-48Q22-41 14-49z" fill="${glow}" stroke="${INK}" stroke-width="3"/></g>`,
      )
    );
  };
  return `${shadow(62)}<g class="wippen" style="--o:50% 100%;--w:3deg">${edge ? draw(createPen("umriss", edge, false)) : ""}${draw(createPen("farbe", INK, false))}</g>`;
}

function creature(art: CreatureArt, stage: FigureStage): string {
  const style = art.round ?? "basis";
  const material = MATERIALS[style];
  const figure = FIGURES[art.species];
  const skin = skinOf(art.species, material);
  const glow = LOOK_COLORS[art.look.color];
  const level = (value: ValueId): number =>
    Math.min(5, art.levels[value] + (art.path === value ? 1 : 0));
  const context: Omit<AddonContext, "size"> = {
    glow,
    ink: INK,
    plane: skin.base,
    plate: material.plate,
    eyes: 2,
  };
  const wear = wearing(art, context);
  // Umhänge und Ranzen haben Riemen oder Schließe vor der Brust, Flügel nicht.
  const newWings =
    Boolean(wear("ruecken", "behind", [0, 0, 1])) &&
    !wear("ruecken", "front", [0, 0, 1]);
  const scale = figure.scale[stage];
  const center = stage === "schluepfling" ? figure.cub : figure.center;
  const place = (svg: string) =>
    `<g transform="translate(${round(-center * scale)} ${round(-372 * scale)}) scale(${scale})">${svg}</g>`;
  const pattern = wear("haut", "front", [200, 372, 1 / scale]);
  const draw = (mode: Pen["mode"], edge = INK) => {
    const color = mode === "farbe";
    const input: FigureInput = {
      pen: createPen(mode, edge, Boolean(pattern)),
      stage,
      skin,
      glow,
      plate: material.plate,
      eyes: art.look.eyes,
      sight: level("blick"),
      brain: level("gehirn"),
      endurance: level("ausdauer"),
      speed: level("tempo"),
      speech: level("sprache"),
      logic: level("logik"),
      tired: Boolean(art.tired),
      signs: art.signs ?? [],
      wear: color ? wear : () => "",
      newWings,
      has: (slot) => Boolean(addonById(art.look.addons[slot] ?? "")),
    };
    return figure.draw(input);
  };

  const edge = material.outline ?? (art.rim ? RIM : null);
  const floating = style !== "basis";
  const picture = place(
    [
      pattern ? `<defs><g id="muster">${pattern}</g></defs>` : "",
      edge ? draw("umriss", edge) : "",
      draw("farbe"),
      style === "legende" ? shine(draw("maske")) : "",
    ].join(""),
  );
  const body = art.tired
    ? `<g transform="scale(1.05 .9)">${picture}</g>`
    : picture;
  const around = 0.45 + scale * 0.8;
  const feet = (figure.feet - center) * scale;
  const outside = (
    slot: "aura" | "stand" | "begleiter",
    part: "behind" | "front",
  ) =>
    wear(
      slot,
      part,
      slot === "begleiter"
        ? [110, 4, 1]
        : slot === "stand"
          ? [feet, 0, Math.max(around, (figure.shadow[stage] * scale) / 62)]
          : [0, 0, around],
    );
  return [
    style === "legende" ? halo(scale, glow) : "",
    outside("aura", "behind"),
    outside("stand", "behind"),
    shadow(figure.shadow[stage] * scale * (floating ? 0.75 : 1), feet),
    floating
      ? `<g transform="translate(0 -11)"><g class="schweben">${body}</g></g>`
      : body,
    outside("stand", "front"),
    outside("aura", "front"),
    stage === "vollendet" ? sparks(glow) : "",
    outside("begleiter", "behind"),
    outside("begleiter", "front"),
  ].join("");
}

/**
 * Setzt die angelegten Add-ons; Maße je Platz in `addons/ANLEITUNG.md`. Die
 * Gestalt nennt den Ort. Teile mit zwei Seiten (Hörner, Brillen) lassen sich
 * halbieren: Bei schräg stehenden Köpfen liegt eine Hälfte weiter hinten.
 */
function wearing(art: CreatureArt, context: Omit<AddonContext, "size">): Wear {
  let cuts = 0;
  return (slot, part, [x, y, scaleX, scaleY = scaleX, turn = 0], half) => {
    const found = addonById(art.look.addons[slot] ?? "");
    const drawing = found?.draw({
      ...context,
      size: addonSize(found, art.worn?.[found.id] ?? 0),
    })[part];
    if (!drawing) return "";
    let svg = drawing;
    if (half) {
      const id = `h${(cuts += 1)}`;
      svg = `<clipPath id="${id}"><path d="M0-300H${half === "links" ? -300 : 300}V300H0z"/></clipPath><g clip-path="url(#${id})">${drawing}</g>`;
    }
    // Zeiten und Weiten der Gelenke sollen nicht auf das Add-on wirken.
    const dot = art.points
      ? `<path d="M0 0V-14" stroke="#fff" stroke-width="3"/><circle r="5" fill="#ff2bd6" stroke="#fff" stroke-width="2"/>`
      : "";
    return at(
      x,
      y,
      scaleX,
      `<g style="--o:initial;--t:initial;--d:initial;--w:initial">${svg}</g>${dot}`,
      scaleY,
      turn,
    );
  };
}

/** Legende: Ein Lichtstreifen wandert über den Körper. */
function shine(silhouette: string): string {
  return `<mask id="glanz" maskUnits="userSpaceOnUse" x="-80" y="-120" width="560" height="500">${silhouette}</mask><g mask="url(#glanz)"><g class="fallen" style="--w:560px;--t:4.500s"><path d="M-80-100L480-240V-180L-80-40zM-80-20L480-160V-146L-80-6z" fill="#fff3c4" opacity=".6"/></g></g>`;
}

function halo(scale: number, glow: string): string {
  return `<radialGradient id="schein"><stop offset=".3" stop-color="#fff8d8"/><stop offset=".65" stop-color="${glow}" stop-opacity=".45"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><g class="pulsen" style="--w:.65;--t:4s"><circle cy="${round(-190 * scale)}" r="${round(Math.min(140, 210 * scale))}" fill="url(#schein)"/></g>`;
}

function sparks(glow: string): string {
  return `<g fill="${glow}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">${(
    [
      [-116, -30],
      [-120, -112],
      [-78, -206],
      [78, -210],
      [122, -118],
      [116, -26],
    ] as const
  )
    .map(
      ([x, y], index) =>
        `<path class="steigen" style="--d:-${(index * 0.45).toFixed(2)}s;--w:22px" d="M${x} ${y - 12}l4 8 8 4-8 4-4 8-4-8-8-4 8-4z"/>`,
    )
    .join("")}</g>`;
}
