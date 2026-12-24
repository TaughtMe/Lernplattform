import type { Look } from "../creatures";
import { at, INK, mix, round, type Pen, type Wear } from "./pen";

/** Körperfarben: Grund, Schattenseite (hintere Glieder) und helle Flächen. */
export type Skin = { base: string; dark: string; light: string };

export type FigureStage =
  | "schluepfling"
  | "jung"
  | "halbstark"
  | "koloss"
  | "hoechstform"
  | "vollendet";

/** Alles, was eine Gestalt zum Zeichnen braucht. Stufen der Werte: 1 bis 5. */
export type FigureInput = {
  pen: Pen;
  stage: FigureStage;
  skin: Skin;
  glow: string;
  /** Metall der Roboterglieder. */
  plate: string;
  eyes: Look["eyes"];
  sight: number;
  brain: number;
  endurance: number;
  speed: number;
  speech: number;
  logic: number;
  tired: boolean;
  signs: readonly string[];
  wear: Wear;
  /** Ob an diesem Platz etwas anliegt. */
  has: (slot: Parameters<Wear>[0]) => boolean;
  /** Angelegte Flügel (kein Umhang, kein Ranzen): Sie ersetzen eigene. */
  newWings: boolean;
};

/**
 * Gestalten sind im Raster 400 × 400 gezeichnet: Boden bei y = 372, Blick nach
 * rechts, Licht von rechts oben. `center` und `scale` setzen sie ins Bild.
 */
export type Figure = {
  center: number;
  /** Mitte des Schlüpflings, der auf allen vieren steht. */
  cub: number;
  /** Wo die Füße stehen; dort liegt der Schatten. */
  feet: number;
  scale: Readonly<Record<FigureStage, number>>;
  /** Halbe Breite des Schattens am Boden. */
  shadow: Readonly<Record<FigureStage, number>>;
  draw: (input: FigureInput) => string;
};

/** Reihenfolge der Stufen, für „ab Koloss“ und Ähnliches. */
const ORDER: readonly FigureStage[] = [
  "schluepfling",
  "jung",
  "halbstark",
  "koloss",
  "hoechstform",
  "vollendet",
];
export function from(stage: FigureStage, first: FigureStage): boolean {
  return ORDER.indexOf(stage) >= ORDER.indexOf(first);
}

type Eye = {
  /** Augenform für „cool“ und „gruselig“. */
  shape: string;
  x: number;
  y: number;
  radius: number;
  brow: string;
  browWidth: number;
};

/** Ein Auge samt Braue. Blick 2 gibt ihm eine zweite Pupille. */
export function eye(
  { pen, eyes, glow, sight, tired, skin }: FigureInput,
  { shape, x, y, radius: size, brow, browWidth }: Eye,
): string {
  if (pen.mode !== "farbe") return "";
  const cute = eyes === "suess";
  const radius = cute ? size * 1.3 : size;
  const iris = glow === "#ffffff" ? "#c3ccf5" : glow;
  const pupils = sight >= 2 ? [-0.46, 0.46] : [0];
  const small = pupils.length > 1 ? 0.68 : 1;
  const ellipse = (cx: number, cy: number, rx: number, ry: number, c: string) =>
    `<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(rx)}" ry="${round(ry)}" fill="${c}"/>`;
  const shine = (size: number) =>
    ellipse(x + radius * 0.38, y - radius * 0.42, size, size, "#fff");
  const lid = tired
    ? `<path d="M${round(x - 40)} ${round(y - 50)}H${round(x + 40)}V${round(y + 1)}H${round(x - 40)}z" fill="${skin.dark}"/><path d="M${round(x - 40)} ${round(y + 1)}H${round(x + 40)}" stroke="${INK}" stroke-width="5"/>`
    : "";
  const rx = radius * 1.35;
  const outline = cute
    ? `M${round(x - rx)} ${round(y)}a${round(rx)} ${round(radius * 1.45)} 0 1 0 ${round(rx * 2)} 0a${round(rx)} ${round(radius * 1.45)} 0 1 0 ${round(-rx * 2)} 0z`
    : shape;
  const inside = {
    cool: () =>
      ellipse(x, y, radius, radius * 1.05, iris) +
      pupils
        .map((side) =>
          ellipse(
            x + side * radius,
            y,
            radius * 0.4 * small,
            radius * 0.74 * small,
            INK,
          ),
        )
        .join("") +
      shine(radius * 0.26),
    suess: () =>
      ellipse(x, y, radius * 1.16, radius * 1.24, iris) +
      pupils
        .map((side) =>
          ellipse(
            x + side * radius,
            y + 1,
            radius * 0.78 * (small * 0.85),
            radius * 0.9 * (small * 0.9),
            INK,
          ),
        )
        .join("") +
      shine(radius * 0.36) +
      ellipse(
        x - radius * 0.4,
        y + radius * 0.5,
        radius * 0.17,
        radius * 0.17,
        "#fff",
      ),
    grusel: () =>
      pupils
        .map(
          (side) =>
            `<path d="M${round(x + side * radius * 1.3)} ${round(y - radius * 1.3)}q${round(radius * 0.42)} ${round(radius * 1.3)} 0 ${round(radius * 2.6)}q${round(-radius * 0.42)} ${round(-radius * 1.3)} 0 ${round(-radius * 2.6)}z" fill="${INK}"/>`,
        )
        .join(""),
  }[eyes]();
  return `<g class="blinzeln" style="--t:5s;--d:0s;--o:50% 50%">${pen.shape(
    outline,
    eyes === "grusel" ? mix(iris, "#ffffff", 0.12) : "#fff",
    { width: 4.5, inside: inside + lid },
  )}</g>${cute ? "" : pen.line(brow, INK, browWidth)}`;
}

/** Zusatzauge: klein an der Schläfe (Blick 4) oder groß auf der Stirn (5). */
export function extraEye(
  { pen, glow }: FigureInput,
  x: number,
  y: number,
  size: number,
  turn = 0,
): string {
  return pen.raw(
    at(
      x,
      y,
      size,
      `<g class="blinzeln" style="--d:-2s;--t:5s;--o:50% 50%"><path d="M-10 0Q0-13 10 0Q0 13-10 0z" fill="${glow}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M0-6q3 6 0 12q-3-6 0-12z" fill="${INK}"/></g>`,
      size,
      turn,
    ),
  );
}

/** Schallwellen vor dem Maul (Sprache 5). */
export function waves({ pen, glow }: FigureInput, x: number, y: number) {
  return pen.raw(
    at(
      x,
      y,
      1,
      `<g class="pulsen" style="--t:1.4s;--d:0s;--w:.35"><path d="M0-12q9 12 0 24M13-20q15 20 0 40" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M0-12q9 12 0 24M13-20q15 20 0 40" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/></g>`,
    ),
  );
}

/** Sporn an Ferse oder Ellbogen (Tempo ab 2), Spitze nach hinten. */
export function spur(
  { pen, glow, speed }: FigureInput,
  x: number,
  y: number,
  size: number,
  turn = 0,
): string {
  if (speed < 2) return "";
  const grow = size * (0.55 + speed * 0.13);
  const wind =
    speed >= 4 && pen.mode === "farbe"
      ? `<g class="pulsen" style="--t:1.1s;--d:0s;--w:.2"><path d="M-44-6h-20M-40 8h-${speed >= 5 ? 34 : 18}" stroke="${glow}" stroke-width="5" stroke-linecap="round"/></g>`
      : "";
  return at(
    x,
    y,
    grow,
    pen.shape("M6-14L-26-20L-14-8L-38-4L-16 4L-26 16L8 12z", glow, {
      width: 6,
      shade: "M8 0L-40 2L-26 16L8 12z",
      shadeColor: "rgba(12,8,30,.25)",
    }) + wind,
    grow,
    turn,
  );
}

/**
 * Metall auf einem Glied (Ausdauer 4), mit Leuchtdioden (5). `area` ist die
 * Fläche, `seams` die Fugen, `lights` Punkte für die Dioden.
 */
export function metal(
  { pen, plate, endurance, glow }: FigureInput,
  area: string,
  seams: string,
  lights: readonly (readonly [number, number])[],
): string {
  if (endurance < 4) return "";
  return (
    pen.fill(area, plate) +
    pen.line(seams, INK, 4.5) +
    (endurance >= 5
      ? pen.raw(
          lights
            .map(
              ([x, y], index) =>
                `<circle class="pulsen" style="--t:1.2s;--d:-${round(index * 0.4)}s;--w:.35" cx="${x}" cy="${y}" r="5" fill="${glow}" stroke="${INK}" stroke-width="3"/>`,
            )
            .join(""),
        )
      : "")
  );
}

/** Zeichen sicherer Pakete („ck“) als Tätowierung. */
export function tattoo(
  { pen, signs, glow }: FigureInput,
  x: number,
  y: number,
  size: number,
  perRow: number,
): string {
  if (signs.length === 0 || pen.mode !== "farbe") return "";
  return `<g fill="${glow}" stroke="${INK}" stroke-width="${round(size * 0.3)}" stroke-linejoin="round" paint-order="stroke" font-family="system-ui,sans-serif" font-weight="800" font-size="${size}" text-anchor="middle">${signs
    .map((sign, index) => {
      const row = Math.floor(index / perRow);
      const inRow = Math.min(perRow, signs.length - row * perRow);
      const column = (index % perRow) - (inRow - 1) / 2;
      return `<text x="${round(x + column * size * 1.45)}" y="${round(y + row * size * 1.1)}">${escapeXml(sign)}</text>`;
    })
    .join("")}</g>`;
}

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
