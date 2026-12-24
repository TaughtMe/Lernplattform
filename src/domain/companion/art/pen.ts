import type { AddonDrawing, AddonSlot } from "../addons";

/**
 * Zeichenwerkzeug der Figuren. Eine Gestalt wird einmal beschrieben und in drei
 * Arten gezeichnet: farbig, als Umriss (Rand um die ganze Figur) und als Maske
 * (für den Glanz der Legende).
 */
export type PenMode = "farbe" | "umriss" | "maske";

export const INK = "#15131f";

type ShapeOptions = {
  /** Schatten- und Lichtfläche; beides wird an der Form abgeschnitten. */
  shade?: string | undefined;
  shadeColor?: string;
  light?: string;
  lightColor?: string;
  /** Offene Kontur: Am Ansatz bleibt sie weg, damit das Glied anwächst. */
  edge?: string | undefined;
  /** Kontur; 0 zeichnet keine. */
  width?: number;
  /** Zeichnung auf der Form, ebenfalls abgeschnitten. */
  inside?: string;
  /** Hier liegt das Hautmuster (Add-on `haut`). */
  skin?: boolean;
};

/** Setzt ein Add-on: Ankerpunkt, Maßstab (x, y) und Drehung. */
export type Place = readonly [
  x: number,
  y: number,
  scaleX: number,
  scaleY?: number,
  turn?: number,
];

export type Wear = (
  slot: AddonSlot,
  part: keyof AddonDrawing,
  place: Place,
  /** Nur diese Hälfte: Bei schräg stehenden Köpfen liegt eine dahinter. */
  half?: "links" | "rechts",
) => string;

export type Pen = {
  mode: PenMode;
  shape: (d: string, fill: string, options?: ShapeOptions) => string;
  fill: (d: string, color: string) => string;
  line: (d: string, color?: string, width?: number, more?: string) => string;
  /** Freier SVG-Text, nur in Farbe. */
  raw: (svg: string) => string;
};

export function createPen(mode: PenMode, edge: string, skin: boolean): Pen {
  let count = 0;
  const color = mode === "farbe";
  return {
    mode,
    shape(d, fill, options = {}) {
      const { width = 6 } = options;
      if (mode === "maske") return `<path d="${d}" fill="#fff"/>`;
      if (mode === "umriss") {
        return width === 0
          ? ""
          : `<path d="${d}" fill="${edge}" stroke="${edge}" stroke-width="${width + 14}" stroke-linejoin="round"/>`;
      }
      const inside = [
        options.skin && skin ? '<use href="#muster"/>' : "",
        options.shade
          ? `<path d="${options.shade}" fill="${options.shadeColor ?? "rgba(12,8,30,.38)"}"/>`
          : "",
        options.light
          ? `<path d="${options.light}" fill="${options.lightColor ?? "rgba(255,255,255,.16)"}"/>`
          : "",
        options.inside ?? "",
      ].join("");
      const id = `f${(count += 1)}`;
      const outline =
        width === 0
          ? ""
          : `<path d="${options.edge ?? d}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
      return `<path d="${d}" fill="${fill}"/>${inside ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inside}</g>` : ""}${outline}`;
    },
    fill: (d, fill) => (color ? `<path d="${d}" fill="${fill}"/>` : ""),
    line: (d, stroke = INK, width = 4, more = "") =>
      color
        ? `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`
        : "",
    raw: (svg) => (color ? svg : ""),
  };
}

export function at(
  x: number,
  y: number,
  scale: number,
  svg: string,
  scaleY = scale,
  turn = 0,
): string {
  if (!svg) return "";
  return `<g transform="translate(${round(x)} ${round(y)})${turn ? ` rotate(${turn})` : ""} scale(${round(scale)} ${round(scaleY)})">${svg}</g>`;
}

/** Gelenk: Das Teil dreht sich um seinen Ansatz bei x/y. */
export function joint(
  x: number,
  y: number,
  turn: number,
  seconds: number,
  delay: number,
  svg: string,
): string {
  if (!svg) return "";
  return `<g transform="translate(${x} ${y})"><g class="gelenk" style="--w:${turn}deg;--t:${seconds}s;--d:${delay}s"><g transform="translate(${-x} ${-y})">${svg}</g></g></g>`;
}

/** Hebt und senkt ein Teil, etwa den Kopf beim Atmen. */
export function bob(height: number, seconds: number, svg: string): string {
  return svg
    ? `<g class="schweben" style="--w:${height}px;--t:${seconds}s;--d:0s">${svg}</g>`
    : "";
}

export function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Mischt zwei Farben `#rrggbb`; 0 ist die erste, 1 die zweite. */
export function mix(from: string, to: string, share: number): string {
  const part = (hex: string, index: number) =>
    Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  return `#${[0, 1, 2]
    .map((index) =>
      Math.round(part(from, index) * (1 - share) + part(to, index) * share)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
