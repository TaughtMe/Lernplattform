import { addonById, addonSize } from "./addons";
import type { AddonContext, AddonDrawing, AddonSlot } from "./addons";
import { FORMS, mirror, type BodyId, type Form } from "./art/forms";
import { MOTION_STYLE } from "./art/motion";
import type { Look, SpeciesId } from "./creatures";
import type { RoundStyle, StageId } from "./rounds";
import type { BaseValueId, ValueId, ValueLevels } from "./values";

/**
 * Zeichnet ein Wesen als SVG-Text: Körper aus Art und Entwicklungsstufe,
 * Material aus dem Durchlauf, darauf die Werte und die freie Gestaltung. Reine
 * Funktion ohne DOM; im Lernraum lässt sich das Ergebnis als Daten-Bild
 * einbinden. Als Bild einbinden, nicht mehrfach in dieselbe Seite schreiben:
 * Kennungen wie `glied` wiederholen sich.
 *
 * Blick: Augen. Gehirn: Gehirn. Ausdauer: Arme und Beine. Tempo: Schweif und
 * Sporen. Sprache: Maul. Logik: Linien zwischen Augen und Gehirn.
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
  /** Kleine Wesen formatfüllend, wo ihre Größe nichts erzählen soll. */
  near?: boolean | undefined;
  /** Fester Ausschnitt statt der ganzen Bühne. */
  viewBox?: string | undefined;
};

export const CREATURE_VIEWBOX = "-140 -285 280 303";
const NEAR_VIEWBOX: Partial<Record<StageId, string>> = {
  ei: "-85 -168 170 184",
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
  ink: string;
  plane: string;
  plate: string;
  /** Kontur um die ganze Figur. */
  outline: string | null;
};

const MATERIALS: Readonly<Record<RoundStyle, Material>> = {
  basis: { ink: "#15131f", plane: "#35304a", plate: "#575070", outline: null },
  meister: {
    ink: "#1b2145",
    plane: "#4a5896",
    plate: "#8b9ad6",
    outline: "#dfe6ff",
  },
  legende: {
    ink: "#2a1038",
    plane: "#8a3f7a",
    plate: "#d99a3a",
    outline: "#ffd75e",
  },
};

const RIM = "#f6f1e4";

const BODY: Readonly<Record<Exclude<StageId, "ei">, BodyId>> = {
  schluepfling: "klein",
  jung: "jung",
  halbstark: "halbstark",
  koloss: "gross",
  hoechstform: "gross",
  vollendet: "gross",
};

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

/** Diese Plätze liegen neben dem Wesen und brauchen die ganze Fläche. */
function reachesOut({ look: { addons }, stage }: CreatureArt): boolean {
  return Boolean(
    stage !== "ei" && (addons.begleiter || addons.aura || addons.schweif),
  );
}

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function shadow(half: number, ink: string) {
  return `<ellipse cx="0" cy="1" rx="${half}" ry="6" fill="${ink}" opacity=".18"/>`;
}

function egg(art: CreatureArt): string {
  const { ink, plane } = MATERIALS[art.round ?? "basis"];
  const glow = LOOK_COLORS[art.look.color];
  const crack = {
    glut: "M-20-46l10 8 6-14 10 16 8-12 8 8",
    sturm: "M-22-50q12-14 24 0t24-4",
    stein: "M-24-44l14-8 8 12 14-10 12 8",
  }[art.species];
  return `${shadow(42, ink)}<g transform="scale(1.5)"><g class="wippen" style="--o:50% 100%;--w:3deg"><path d="M0-96C30-96 46-58 46-34C46-10 26 0 0 0C-26 0-46-10-46-34C-46-58-30-96 0-96z" fill="${ink}"${art.rim ? ` stroke="${RIM}" stroke-width="4" paint-order="stroke"` : ""}/><path d="M14-88C34-76 40-50 40-34C40-16 28-8 14-5C28-26 30-60 14-88z" fill="${plane}"/><path d="${crack}" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><g class="blinzeln" fill="${glow}"><ellipse cx="0" cy="-26" rx="5" ry="7"/></g></g></g>`;
}

function creature(art: CreatureArt, stage: Exclude<StageId, "ei">): string {
  const round = art.round ?? "basis";
  const material = MATERIALS[round];
  const form = FORMS[art.species][BODY[stage]];
  const glow = LOOK_COLORS[art.look.color];
  const level = (value: ValueId): number =>
    Math.min(5, art.levels[value] + (art.path === value ? 1 : 0));
  const context: Omit<AddonContext, "size"> = {
    glow,
    ink: material.ink,
    plane: material.plane,
    plate: material.plate,
    eyes: level("blick") >= 3 ? 2 : 1,
  };
  const addon = (slot: AddonSlot, part: keyof AddonDrawing) =>
    drawAddon(slot, part, art, form, level("gehirn"), context);

  const endurance = level("ausdauer");
  const limbs = stage !== "schluepfling" || endurance >= 2;
  const silhouette = form.body + (limbs ? limbShapes(form, endurance) : "");
  const edge = material.outline ?? (art.rim ? RIM : null);
  const outline = edge
    ? `<g fill="${edge}" stroke="${edge}" stroke-width="7" stroke-linejoin="round">${silhouette}</g>`
    : "";
  const lit = stage === "hoechstform" || stage === "vollendet";
  const floating = round !== "basis";

  const figure = [
    tail(level("tempo"), form, material, glow),
    addon("schweif", "behind"),
    addon("ruecken", "behind"),
    outline,
    `<g fill="${material.ink}" stroke="${material.ink}" stroke-width="1">${form.body}</g><g fill="${material.plane}">${form.planes}</g>`,
    limbs ? limbDrawing(form, endurance, material, glow) : "",
    round === "legende" ? shine(silhouette) : "",
    skin(addon("haut", "front"), silhouette),
    lit ? bodyLines(form, glow) : "",
    signs(art.signs ?? [], form, material, glow),
    spurs(level("tempo"), form, material, glow, limbs),
    addon("brust", "front"),
    addon("ruecken", "front"),
    addon("hals", "front"),
    addon("kopf", "behind"),
    brain(level("gehirn"), form, material, glow),
    addon("hoerner", "front"),
    logicLines(level("logik"), form, glow, context.eyes),
    face(art, form, level("blick"), level("sprache"), material, glow),
    addon("gesicht", "front"),
    addon("kopf", "front"),
    addon("fuesse", "front"),
    addon("haende", "front"),
    addon("links", "front"),
    addon("rechts", "front"),
  ].join("");

  const body = art.tired
    ? `<g transform="scale(1.06 .86)" opacity=".92">${figure}</g>`
    : `<g class="atmen" style="--o:50% 100%">${figure}</g>`;
  return [
    round === "legende" ? halo(form, glow) : "",
    addon("aura", "behind"),
    addon("stand", "behind"),
    shadow((34 + 34 * form.size) * (floating ? 0.7 : 1), material.ink),
    floating
      ? `<g transform="translate(0 -13)"><g class="schweben">${body}</g></g>`
      : body,
    addon("stand", "front"),
    addon("aura", "front"),
    addon("begleiter", "front"),
    stage === "vollendet" ? sparks(material, glow) : "",
  ].join("");
}

/** Setzt ein Add-on an seinen Platz; Maße stehen in `addons/ANLEITUNG.md`. */
function drawAddon(
  slot: AddonSlot,
  part: keyof AddonDrawing,
  art: CreatureArt,
  form: Form,
  brainLevel: number,
  context: Omit<AddonContext, "size">,
): string {
  const found = addonById(art.look.addons[slot] ?? "");
  const drawing = found?.draw({
    ...context,
    size: addonSize(found, art.worn?.[found.id] ?? 0),
  })[part];
  if (!drawing) return "";
  const { size } = form;
  const at = (x: number, y: number, scale: number) =>
    `<g transform="translate(${round1(x)} ${round1(y)}) scale(${scale.toFixed(2)})">${drawing}</g>`;
  switch (slot) {
    case "kopf": {
      const [x, y, half] = form.crown;
      return at(x, y + 4 - brainHeight(brainLevel, half), half / 24);
    }
    case "hoerner": {
      const [x, y, half] = form.crown;
      return at(x, y, half / 24);
    }
    case "gesicht":
      return at(...form.face);
    case "hals": {
      const [x, y, half] = form.neck;
      return at(x, y, half / 24);
    }
    case "brust":
      return at(...form.chest, size);
    case "ruecken":
      // Unter dem Boden ist nichts zu sehen, etwa vom Umhang am Schlüpfling.
      return `<clipPath id="boden"><path d="M-140-285H140V4H-140z"/></clipPath><g clip-path="url(#boden)">${at(form.neck[0], part === "front" ? Math.max(form.back[1], form.neck[1]) : form.back[1], size * 1.15)}</g>`;
    case "schweif":
      return at(-form.tail[0], form.tail[1], size * 1.25);
    case "rechts":
      return at(...form.hand, 0.45 + size * 0.5);
    case "links":
      return at(-form.hand[0], form.hand[1], 0.45 + size * 0.5);
    case "haende":
      return mirror(at(...form.hand, 0.45 + size * 0.5));
    case "fuesse":
      return mirror(at(...form.foot, 0.3 + size * 0.7));
    case "haut":
      return drawing;
    case "aura":
    case "stand":
      return at(0, 0, 0.45 + size * 0.5);
    case "begleiter":
      return at(-108, 4, 1);
  }
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

/** Ab „Muskeln“ (Ausdauer 3) sind die Arme kräftiger. */
function limbShapes(form: Form, endurance: number): string {
  const [x, y] = form.shoulder;
  const grow = endurance >= 3 ? 1.14 : 1;
  const arm =
    grow === 1
      ? form.arm
      : `<g transform="translate(${round1(x - x * grow)} ${round1(y - y * grow)}) scale(${grow})">${form.arm}</g>`;
  return mirror(arm + form.leg);
}

/**
 * Arme und Beine nach Ausdauer: 2 einfach, 3 mit Muskeln, 4 als
 * Roboterglieder, 5 mit laufenden Leuchtdioden.
 */
function limbDrawing(
  form: Form,
  endurance: number,
  { ink, plane, plate }: Material,
  glow: string,
): string {
  const shapes = limbShapes(form, endurance);
  const [x, y] = form.shoulder;
  const scale = form.size.toFixed(2);
  if (endurance < 4) {
    const muscle =
      endurance === 3
        ? `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${plane}" stroke-width="4" stroke-linecap="round"><path d="M-2 0Q12-8 18 8M10 26Q22 26 24 38"/></g>`
        : "";
    return `<g fill="${ink}">${shapes}</g><g fill="${plane}">${mirror(form.armPlanes + form.legPlanes)}</g>${mirror(muscle)}`;
  }
  const light =
    endurance >= 5
      ? `<rect class="pulsen" style="--t:1.2s" x="8" y="9" width="12" height="4" rx="2" fill="${glow}"/><rect class="pulsen" style="--t:1.2s;--d:-.6s" x="8" y="33" width="12" height="4" rx="2" fill="${glow}"/>`
      : "";
  const joint = `<g transform="translate(${x} ${y}) scale(${scale})"><circle r="11" fill="${ink}" stroke="${glow}" stroke-width="3"/><circle r="4" fill="${glow}"${endurance >= 5 ? ' class="pulsen"' : ""}/></g>`;
  const core =
    endurance >= 5
      ? `<g transform="translate(${form.chest[0]} ${form.chest[1]}) scale(${scale})"><circle r="10" cy="-16" fill="${ink}" stroke="${plate}" stroke-width="4"/><circle class="pulsen" r="5" cy="-16" fill="${glow}"/></g>`
      : "";
  return `<defs><pattern id="glied" width="60" height="48" patternUnits="userSpaceOnUse"><rect width="60" height="48" fill="${plate}"/><path d="M0 0H60V5H0zM0 24H60V29H0z" fill="#fff" opacity=".22"/><path d="M0 22H60M0 46H60" stroke="${ink}" stroke-width="4"/>${light}<g transform="translate(30 0)">${light}</g></pattern></defs><g fill="url(#glied)" stroke="${ink}" stroke-width="3" stroke-linejoin="round">${shapes}</g>${mirror(joint)}${core}`;
}

/** Zeichnet nur dort, wo Körper ist. */
function skin(drawing: string, silhouette: string): string {
  return drawing
    ? `<mask id="koerper" maskUnits="userSpaceOnUse" x="-140" y="-285" width="280" height="301"><g fill="#fff">${silhouette}</g></mask><g mask="url(#koerper)">${drawing}</g>`
    : "";
}

/** Legende: Ein Lichtstreifen wandert über den Körper. */
function shine(silhouette: string): string {
  return `<mask id="glanz" maskUnits="userSpaceOnUse" x="-140" y="-285" width="280" height="301"><g fill="#fff">${silhouette}</g></mask><g mask="url(#glanz)"><g class="fallen" style="--w:320px;--t:4.500s"><path d="M-160-250L160-330V-296L-160-216zM-160-204L160-284V-276L-160-196z" fill="#fff3c4" opacity=".6"/></g></g>`;
}

function halo(form: Form, glow: string): string {
  const y = form.face[1] * 0.75;
  const reach = 72 + 48 * form.size;
  return `<radialGradient id="schein"><stop offset=".3" stop-color="#fff8d8"/><stop offset=".65" stop-color="${glow}" stop-opacity=".45"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><g class="pulsen" style="--w:.65;--t:4s"><circle cy="${round1(y)}" r="${round1(reach)}" fill="url(#schein)"/></g>`;
}

function sparks({ ink }: Material, glow: string): string {
  return `<g fill="${glow}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round">${(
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

function bodyLines(form: Form, glow: string): string {
  return `<g fill="none" stroke="${glow}" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="4">${form.lines}</g><g class="fliessen" stroke="#fff" stroke-width="2" stroke-dasharray="6 34">${form.lines}</g></g>`;
}

function brainScale(level: number, half: number): number {
  return (half / 24) * (0.55 + level * 0.13);
}

function brainHeight(level: number, half: number): number {
  return level >= 2 ? brainScale(level, half) * 27 : 0;
}

/** Gehirn: Lappen, die aus dem Scheitel wachsen. */
function brain(
  level: number,
  form: Form,
  { ink }: Material,
  glow: string,
): string {
  if (level < 2) return "";
  const [x, y, half] = form.crown;
  const rays =
    level >= 4
      ? `<g class="pulsen" fill="none" stroke="${glow}" stroke-width="4" stroke-linecap="round"><path d="M-34-24l-8-7M34-24l8-7${level >= 5 ? "M-32-8l-11-4M32-8l11-4M0-40v-9" : ""}"/></g>`
      : "";
  return `<g transform="translate(${x} ${y + 9}) scale(${brainScale(level, half).toFixed(2)})"><path d="M-28 4C-38-6-32-20-24-22C-24-34-8-38 0-31C8-38 24-34 24-22C32-20 38-6 28 4z" fill="${glow}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="M0-30V2M-24-20C-14-22-12-14-18-10M-10-30C-6-24-8-20-12-18M-14 2C-16-4-10-8-6-6M24-20C14-22 12-14 18-10M10-30C6-24 8-20 12-18M14 2C16-4 10-8 6-6" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linecap="round"/>${rays}</g>`;
}

/** Logik: Leuchtlinien von den Augen zum Gehirn. */
function logicLines(
  level: number,
  form: Form,
  glow: string,
  eyes: 1 | 2,
): string {
  if (level < 2) return "";
  const [x, y, scale] = form.face;
  const top = form.crown[1] + 9;
  const from = y - 11 * scale;
  const apart = (eyes === 1 ? 7 : 17) * scale;
  const near = 7 * scale;
  const path = `M${round1(x - apart)} ${round1(from)}L${round1(x - near)} ${round1(from - 6)}V${round1(top)}M${round1(x + apart)} ${round1(from)}L${round1(x + near)} ${round1(from - 6)}V${round1(top)}`;
  const flow =
    level >= 4
      ? `<path class="fliessen" style="--t:1.200s;--w:-16" d="${path}" stroke="#fff" stroke-dasharray="3 13"/>`
      : "";
  return `<g fill="none" stroke="${glow}" stroke-width="${1.6 + level * 0.4}" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/>${flow}</g>`;
}

/** Tempo: Schweif; ab Stufe 4 mit Klinge, auf Stufe 5 doppelt. */
function tail(
  level: number,
  form: Form,
  { ink }: Material,
  glow: string,
): string {
  if (level < 2) return "";
  const [x, y] = form.tail;
  const scale = form.size * (0.6 + level * 0.1);
  const blade =
    level >= 4
      ? `<path d="M74-66l-9-22 20 8 8-14 4 26z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`
      : "";
  const one = `<g class="wippen" style="--o:0% 100%;--w:4deg"><path d="M-6-6C30 12 66 0 62-28C60-42 66-56 82-62C74-74 48-60 46-38C46-22 28-16-2-20z" fill="${ink}"/><path d="M22-9C44-6 55-14 54-30C54-42 62-54 74-60" fill="none" stroke="${glow}" stroke-width="3.4" stroke-linecap="round"${level >= 3 ? "" : ' stroke-dasharray="4 8"'}/>${blade}</g>`;
  const place = (flip: number) =>
    `<g transform="translate(${x * flip} ${y}) scale(${(scale * flip).toFixed(2)} ${scale.toFixed(2)})">${one}</g>`;
  return place(1) + (level >= 5 ? place(-1) : "");
}

function spurs(
  level: number,
  form: Form,
  { ink }: Material,
  glow: string,
  limbs: boolean,
): string {
  if (level < 3 || !limbs) return "";
  return mirror(
    `<path transform="translate(${round1(form.shoulder[0] * 0.62)} -13) scale(${form.size.toFixed(2)})" d="M0-8L22-22L14-8L28-10L8 6z" fill="${glow}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>`,
  );
}

type EyeStyle = Look["eyes"];

/** Ein großes Auge, auf Blick 2 mit zwei Pupillen. */
function singleEye(
  style: EyeStyle,
  pupils: 1 | 2,
  ink: string,
  glow: string,
): string {
  const at = pupils === 1 ? [0] : [-8, 8];
  const wide = pupils === 1 ? 1 : 1.25;
  switch (style) {
    case "cool":
      return `<path transform="scale(${wide} 1)" d="M-20-9L0-2L20-9Q18 12 0 12Q-18 12-20-9z" fill="${glow}"/>${at.map((x) => `<circle cx="${x}" cy="5" r="4" fill="${ink}"/>`).join("")}`;
    case "suess":
      return `<ellipse rx="${15 * wide}" ry="14" fill="${glow}"/>${at.map((x) => `<circle cx="${x}" cy="1" r="${pupils === 1 ? 9 : 6}" fill="${ink}"/><circle cx="${x - 3}" cy="-3" r="${pupils === 1 ? 3.4 : 2.4}" fill="#fff"/>`).join("")}`;
    case "grusel":
      return `<path transform="scale(${wide} 1)" d="M-21 1Q0-19 21 1Q0 17-21 1z" fill="${glow}"/>${at.map((x) => `<path d="M${x}-9q4 9 0 18q-4-9 0-18z" fill="${ink}"/>`).join("")}`;
  }
}

function eyePair(style: EyeStyle, ink: string, glow: string): string {
  switch (style) {
    case "cool":
      return `<path d="M-29-9L-4 3L-20 10zM29-9L4 3L20 10z" fill="${glow}"/><circle cx="-15" cy="3" r="2.6" fill="${ink}"/><circle cx="15" cy="3" r="2.6" fill="${ink}"/>`;
    case "suess":
      return `<g fill="${glow}"><circle cx="-15" r="11"/><circle cx="15" r="11"/></g><g fill="${ink}"><circle cx="-13" cy="1" r="6.6"/><circle cx="13" cy="1" r="6.6"/></g><g fill="#fff"><circle cx="-15.5" cy="-2" r="2.6"/><circle cx="10.5" cy="-2" r="2.6"/></g>`;
    case "grusel":
      return `<g fill="${glow}"><circle cx="-16" r="7.5"/><circle cx="16" r="7.5"/></g><path d="M-16-5.500q3 5.5 0 11q-3-5.5 0-11zM16-5.500q3 5.5 0 11q-3-5.5 0-11z" fill="${ink}"/>`;
  }
}

/** Augen (Blick) und Maul (Sprache). */
function face(
  art: CreatureArt,
  form: Form,
  sight: number,
  speech: number,
  { ink }: Material,
  glow: string,
): string {
  const [x, y, scale] = form.face;
  const { eyes } = art.look;
  const main =
    sight >= 3
      ? eyePair(eyes, ink, glow)
      : singleEye(eyes, sight === 2 ? 2 : 1, ink, glow);
  const small =
    sight >= 4
      ? `<g class="blinzeln" style="--d:-2s" fill="${glow}"><ellipse cx="-29" cy="-${eyes === "cool" ? 15 : 11}" rx="3.4" ry="4.2"/><ellipse cx="29" cy="-${eyes === "cool" ? 15 : 11}" rx="3.4" ry="4.2"/></g>`
      : "";
  const third =
    sight >= 5
      ? `<g class="pulsen" style="--w:.7"><path d="M-10-17Q0-28 10-17Q0-7-10-17z" fill="${glow}" stroke="${ink}" stroke-width="2"/><path d="M0-22q3 5 0 10q-3-5 0-10z" fill="${ink}"/></g>`
      : "";
  const lids = art.tired
    ? `<path d="M-32-16H32V${eyes === "cool" ? 2 : -1}H-32z" fill="${ink}"/>`
    : "";
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="blinzeln">${main}</g>${small}${third}${lids}${speech >= 2 ? maw(speech, ink, glow) : mouth(eyes, glow)}</g>`;
}

function mouth(style: EyeStyle, glow: string): string {
  switch (style) {
    case "cool":
      return `<path d="M-9 19Q2 24 12 16" fill="none" stroke="${glow}" stroke-width="3.6" stroke-linecap="round"/>`;
    case "suess":
      return `<path d="M-6 18Q0 24 6 18" fill="none" stroke="${glow}" stroke-width="3.4" stroke-linecap="round"/>`;
    case "grusel":
      return `<path d="M-21 16Q0 24 21 16L15 25L10 20L5 28L-1 21L-7 28L-12 20L-17 24z" fill="${glow}"/>`;
  }
}

function maw(level: number, ink: string, glow: string): string {
  if (level === 2) {
    return `<path d="M-12 18Q0 25 12 18" fill="none" stroke="${glow}" stroke-width="3.6" stroke-linecap="round"/><path d="M-9 19.500l3 8 3-6.500zM9 19.500l-3 8-3-6.500z" fill="#fff"/>`;
  }
  const width = 10 + level * 3;
  const depth = 7 + level * 2;
  const step = (width * 2 - 6) / 5;
  const teeth = Array.from({ length: 5 }, (_, index) => {
    const from = round1(3 - width + index * step);
    const long = round1(depth * (index === 0 || index === 4 ? 0.8 : 0.45));
    return `M${from} 16.500l${round1(step / 2)} ${long} ${round1(step / 2)}-${long}z`;
  }).join("");
  const waves =
    level >= 5
      ? `<path class="pulsen" d="M${-width - 9} 13q-6 8 0 16M${width + 9} 13q6 8 0 16" fill="none" stroke="${glow}" stroke-width="3.4" stroke-linecap="round"/>`
      : "";
  return `<path d="M${-width} 15Q0 21 ${width} 15Q${width - 3} ${15 + depth} 0 ${16 + depth}Q${3 - width} ${15 + depth} ${-width} 15z" fill="${glow}" stroke="${ink}" stroke-width="2.4"/><path d="${teeth}" fill="${ink}"/>${waves}`;
}

/** Zeichen sicherer Pakete wie Tätowierungen über der Brust. */
function signs(
  list: readonly string[],
  form: Form,
  { ink }: Material,
  glow: string,
): string {
  if (list.length === 0) return "";
  const [x, y] = form.chest;
  const { size } = form;
  const perRow = 4;
  const step = 17 * size;
  return `<g fill="${glow}" stroke="${ink}" stroke-width="${round1(4 * size)}" stroke-linejoin="round" paint-order="stroke" font-family="system-ui,sans-serif" font-weight="800" font-size="${round1(12 * size)}" text-anchor="middle">${list
    .map((sign, index) => {
      const row = Math.floor(index / perRow);
      const inRow = Math.min(perRow, list.length - row * perRow);
      const column = (index % perRow) - (inRow - 1) / 2;
      return `<text x="${round1(x + column * step)}" y="${round1(y + 12 * size + row * 13 * size)}">${escapeXml(sign)}</text>`;
    })
    .join("")}</g>`;
}
