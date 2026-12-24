import { both, type Addon } from "./types";

/*
 * Hörner und Schweife sind Bänder, die entlang einer Kurve schmaler oder
 * breiter werden. Die Helfer hier zeichnen sie; `schweif.ts` nutzt sie mit.
 */
type Spot = { x: number; y: number; dx: number; dy: number };
export type Spine = (t: number) => Spot;

/** Kurve aus aneinandergehängten Bézierstücken: Start, dann je drei Punkte. */
export function spine(...points: number[]): Spine {
  const parts = (points.length - 2) / 6;
  return (t) => {
    const part = Math.min(parts - 1, Math.floor(t * parts));
    const u = t * parts - part;
    const v = 1 - u;
    const p = points.slice(part * 6, part * 6 + 8);
    const place = (i: number) =>
      v * v * v * p[i]! +
      3 * v * v * u * p[i + 2]! +
      3 * v * u * u * p[i + 4]! +
      u * u * u * p[i + 6]!;
    const slope = (i: number) =>
      v * v * (p[i + 2]! - p[i]!) +
      2 * v * u * (p[i + 4]! - p[i + 2]!) +
      u * u * (p[i + 6]! - p[i + 4]!);
    const [dx, dy] = [slope(0), slope(1)];
    const length = Math.hypot(dx, dy) || 1;
    return { x: place(0), y: place(1), dx: dx / length, dy: dy / length };
  };
}

const n = (value: number) => Math.round(value * 10) / 10;

/** Punkt neben der Kurve: `side` quer (links der Laufrichtung), `ahead` längs. */
export function beside(line: Spine, t: number, side: number, ahead = 0) {
  const { x, y, dx, dy } = line(t);
  return `${n(x + dy * side + dx * ahead)} ${n(y - dx * side + dy * ahead)}`;
}

/** Halbe Breite an der Stelle `t`; die Werte liegen gleichmäßig verteilt. */
function widthAt(widths: readonly number[], t: number) {
  const at = t * (widths.length - 1);
  const index = Math.min(widths.length - 2, Math.floor(at));
  return widths[index]! + (widths[index + 1]! - widths[index]!) * (at - index);
}

/** Umriss des Bandes von `from` bis `to`. */
export function band(
  line: Spine,
  widths: readonly number[],
  from = 0,
  to = 1,
): string {
  const steps = Math.max(6, Math.round((to - from) * 32));
  const side = (sign: number) =>
    Array.from({ length: steps + 1 }, (_, index) => {
      const t = from + ((to - from) * index) / steps;
      return beside(line, t, sign * widthAt(widths, t));
    });
  return `M${side(1).join("L")}L${side(-1).reverse().join("L")}z`;
}

/** Rillen quer über das Band, zur Spitze gewölbt. */
export function rings(
  line: Spine,
  widths: readonly number[],
  spots: readonly number[],
): string {
  return spots
    .map((t) => {
      const half = widthAt(widths, t);
      return `M${beside(line, t, half)}Q${beside(line, t, 0, half * 0.7)} ${beside(line, t, -half)}`;
    })
    .join("");
}

const edge = (color: string, width = 3) =>
  `stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/** Ohr aus zwei Bändern: außen dunkel, innen Leuchtfarbe. */
function ear(
  line: Spine,
  widths: readonly number[],
  glow: string,
  plane: string,
) {
  const inner = widths.map((width) => width * 0.45);
  return `<path d="${band(line, widths)}" fill="${plane}" ${edge(glow)}/><path d="${band(line, inner, 0.2, 0.88)}" fill="${glow}"/>`;
}

function pencil(
  length: number,
  color: string,
  ink: string,
  x: number,
  y: number,
  angle: number,
) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M-6 0V${-length}L0 ${-length - 14}L6 ${-length}V0z" fill="#ffe2b8" ${edge(ink)}/><path d="M-6 0V${-length}L-2 ${-length + 3}L2 ${-length + 3}L6 ${-length}V0z" fill="${color}" ${edge(ink, 2)}/><path d="M-2 ${-length + 4}V0" ${edge("#fff", 2)} opacity=".7"/><path d="M-2.5 ${-length - 8}L0 ${-length - 14}L2.5 ${-length - 8}z" fill="${color}" ${edge(ink, 2)}/></g>`;
}

/** Kristallsplitter mit heller Seite, Spitze oben. */
function shard(
  half: number,
  height: number,
  glow: string,
  ink: string,
  x: number,
  y: number,
  angle: number,
) {
  const top = -height;
  const shoulder = n(top * 0.68);
  return `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M${-half} 0V${shoulder}L0 ${top}L${half} ${shoulder}V0z" fill="${glow}" ${edge(ink)}/><path d="M${n(-half * 0.6)} -2V${n(shoulder + 1)}L0 ${n(top + 5)}V-2z" fill="#fff" opacity=".65"/></g>`;
}

/** Hörner und Ohren. Ursprung: Scheitel; Ansatz an den Kopfseiten (x um 20). */
export const hoerner: readonly Addon[] = [
  {
    id: "hoerner-stier",
    name: "Stierhörner",
    style: "cool",
    source: "start",
    grows: true,
    draw: ({ glow, plane, size }) => {
      const line = [
        spine(16, 12, 30, 16, 44, 6, 40, -17),
        spine(13, 11, 38, 18, 58, 2, 48, -26),
        spine(13, 10, 48, 26, 90, 2, 64, -46),
      ][size - 1]!;
      const widths = [
        [8, 7, 0],
        [9, 8, 5, 0],
        [12, 12, 8, 0],
      ][size - 1]!;
      const spots = [[0.45], [0.3, 0.5], [0.24, 0.4, 0.55]][size - 1]!;
      return {
        front: both(
          `<path d="${band(line, widths)}" fill="${plane}" ${edge(glow)}/><path class="pulsen" d="${rings(line, widths, spots)}" fill="none" ${edge(glow)}/>${size === 3 ? `<path d="${band(line, widths, 0.76)}" fill="${glow}"/>` : ""}`,
        ),
      };
    },
  },
  {
    id: "hoerner-teufel",
    name: "Teufelshörner",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = [
        spine(20, 9, 33, 4, 38, -10, 29, -27),
        spine(15, 10, 38, 4, 42, -16, 24, -38),
        spine(16, 12, 58, 8, 64, -22, 32, -50),
      ][size - 1]!;
      const widths = [
        [8, 6, 0],
        [9, 7, 0],
        [12, 10, 6, 0],
      ][size - 1]!;
      const spots = [[], [0.35, 0.55], [0.25, 0.4, 0.55, 0.7]][size - 1]!;
      const small = spine(28, 17, 44, 20, 54, 12, 52, -2);
      return {
        front: both(
          `${size === 3 ? `<path d="${band(small, [6, 5, 0])}" fill="${glow}" ${edge(ink)}/>` : ""}<path d="${band(line, widths)}" fill="${glow}" ${edge(ink)}/>${spots.length ? `<path d="${rings(line, widths, spots)}" fill="none" ${edge(ink, 2.6)}/>` : ""}<path class="pulsen" d="${band(line, widths, 0.72, 0.96)}" fill="#fff"/>`,
        ),
      };
    },
  },
  {
    id: "hoerner-widder",
    name: "Widderhörner",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, plane, size }) => {
      const line = [
        spine(16, 5, 28, -18, 58, -8, 53, 12, 50, 25, 36, 23, 37, 12),
        spine(
          ...[12, 2, 26, -22, 62, -14, 58, 14],
          ...[55, 36, 28, 34, 30, 18, 32, 8, 42, 9, 43, 16],
        ),
        spine(
          ...[12, 0, 28, -36, 84, -28, 78, 14],
          ...[73, 48, 32, 46, 34, 20, 36, 4, 58, 4, 57, 20],
        ),
      ][size - 1]!;
      const widths = [
        [8, 9, 6, 0],
        [9, 10, 8, 5, 0],
        [12, 14, 12, 7, 0],
      ][size - 1]!;
      const spots = [
        [0.25, 0.5],
        [0.14, 0.26, 0.38, 0.5, 0.62],
        [0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66],
      ][size - 1]!;
      return {
        front: both(
          `<path d="${band(line, widths)}" fill="${plane}" ${edge(glow)}/><path class="pulsen" style="--t:3s" d="${rings(line, widths, spots)}" fill="none" ${edge(glow, 2.4)}/>`,
        ),
      };
    },
  },
  {
    id: "hoerner-geweih",
    name: "Hirschgeweih",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const path = [
        "M18 8Q31-3 33-27M28-6L46-16",
        "M15 8C24 2 40-4 40-34M29-1L30-22M39-14L56-24",
        "M15 8C30 4 58-2 54-46M30 2L29-26M46-8L41-36M53-18L76-34M44-6L70-8",
      ][size - 1]!;
      const tips = [
        [
          [33, -27],
          [46, -16],
        ],
        [
          [40, -34],
          [56, -24],
        ],
        [
          [54, -46],
          [29, -26],
          [76, -34],
          [70, -8],
        ],
      ][size - 1]!;
      const thick = [7, 8, 9][size - 1]!;
      return {
        front: both(
          `<path d="${path}" fill="none" ${edge(ink, thick + 5)}/><path d="${path}" fill="none" ${edge("#f6e2bd", thick - 1)}/><g class="pulsen" style="--t:2.8s" fill="${glow}" ${edge(ink, 2)}>${tips.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${size + 3}"/>`).join("")}</g>`,
        ),
      };
    },
  },
  {
    id: "hoerner-katze",
    name: "Katzenohren",
    style: "suess",
    source: "start",
    draw: ({ glow, plane }) => {
      const half = `<path d="M4 4C8-14 18-30 32-36C37-20 37-2 28 14z" fill="${plane}" ${edge(glow)}/><path d="M13 0C16-12 21-20 28-25C30-14 30-4 25 6z" fill="${glow}"/><path d="M12 5l3-11 4 9 5-9 1 12" fill="#fff"/>`;
      return {
        front: `<g class="wippen" style="--o:20% 100%;--w:4deg;--t:2.8s">${half}</g><g transform="scale(-1 1)"><g class="wippen" style="--o:20% 100%;--w:4deg;--t:3.7s;--d:-1s">${half}</g></g>`,
      };
    },
  },
  {
    id: "hoerner-hase",
    name: "Hasenohren",
    style: "suess",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, size }) => {
      const up = [
        spine(18, 9, 22, -6, 28, -20, 35, -35),
        spine(14, 8, 12, -14, 18, -34, 26, -52),
        spine(14, 8, 14, -44, 52, -58, 60, -18, 64, 4, 66, 22, 58, 42),
      ][size - 1]!;
      const bent = [
        up,
        spine(14, 8, 14, -26, 30, -46, 42, -28, 48, -18, 52, -8, 52, 8),
        up,
      ][size - 1]!;
      const widths = [
        [6, 10, 8, 0],
        [6, 9, 10, 7, 0],
        [7, 9, 11, 14, 13, 0],
      ][size - 1]!;
      const patch =
        size === 3
          ? `<g transform="translate(61 8) rotate(-12)"><rect x="-13" y="-6" width="26" height="12" rx="5" fill="#ffe2b8" ${edge(ink, 2.4)}/><path d="M-3-2v4M3-2v4" ${edge(ink, 2)}/></g>`
          : "";
      return {
        front: `<g class="wippen" style="--o:0% 60%;--w:4deg;--t:3.2s">${ear(up, widths, glow, plane)}${patch}</g><g transform="scale(-1 1)"><g class="wippen" style="--o:0% 60%;--w:4deg;--t:2.6s;--d:-1s">${ear(bent, widths, glow, plane)}</g></g>`,
      };
    },
  },
  {
    id: "hoerner-stielaugen",
    name: "Stielaugen",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const eye = (stalk: string, x: number, y: number, look: number) =>
        `<path d="${stalk}" fill="none" ${edge(ink, 10)}/><path d="${stalk}" fill="none" ${edge(glow, 4.5)}/><circle cx="${x}" cy="${y}" r="13" fill="${glow}" ${edge(ink)}/><g class="blinzeln" style="--d:${look}s"><circle cx="${x}" cy="${y}" r="9" fill="#fff"/><circle cx="${x + look}" cy="${y + 1}" r="4.8" fill="${ink}"/></g>`;
      return {
        front: `<g class="wippen" style="--o:20% 100%;--w:5deg;--t:3s">${eye("M16 8C20-6 40-8 36-32", 36, -34, -2)}</g><g class="wippen" style="--o:80% 100%;--w:5deg;--t:3.6s;--d:-1s">${eye("M-16 8C-18-2-42 0-42-16", -42, -20, -3)}</g>`,
      };
    },
  },
  {
    id: "hoerner-stifte",
    name: "Bleistifthörner",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      front: both(
        [
          `<g class="wippen" style="--o:0% 100%;--w:3deg">${pencil(18, glow, ink, 20, 13, 44)}</g>`,
          `<g class="wippen" style="--o:0% 100%;--w:3deg">${pencil(36, glow, ink, 17, 13, 36)}</g>`,
          `<g class="wippen" style="--o:0% 100%;--w:3deg">${pencil(40, "#fff", ink, 24, 18, 78)}${pencil(46, "#ffcf33", ink, 20, 14, 52)}${pencil(44, glow, ink, 15, 10, 24)}</g>`,
        ][size - 1]!,
      ),
    }),
  },
  {
    id: "hoerner-kristall",
    name: "Kristallhörner",
    style: "cool",
    source: "meister",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const s = (
        half: number,
        height: number,
        x: number,
        y: number,
        angle: number,
      ) => shard(half, height, glow, ink, x, y, angle);
      return {
        front: both(
          [
            s(7, 37, 20, 13, 44),
            s(6, 26, 24, 17, 74) + s(8, 46, 17, 12, 34),
            `${s(7, 42, 26, 20, 92)}${s(9, 60, 22, 15, 58)}${s(8, 52, 15, 10, 22)}<g class="schweben" style="--w:5px">${s(5, 20, 68, -34, 40)}</g>`,
          ][size - 1]! +
            `<path class="funkeln" d="${["M46-26", "M44-32", "M36-46"][size - 1]!}l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.500z" fill="#fff" ${edge(ink, 1.6)}/>`,
        ),
      };
    },
  },
  {
    id: "hoerner-drache",
    name: "Urdrachenhörner",
    style: "cool",
    source: "legende",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const gold = "#ffcf33";
      const horn = (line: Spine, widths: number[], spots: number[]) =>
        `<path d="${band(line, widths)}" fill="${gold}" ${edge(ink)}/><path d="${band(line, widths, 0, 0.3)}" fill="${glow}" ${edge(ink, 2.4)}/><path d="${rings(line, widths, spots)}" fill="none" ${edge(ink, 2.4)}/>`;
      const main = [
        spine(18, 10, 44, 10, 32, -14, 52, -25),
        spine(14, 9, 46, 12, 34, -20, 58, -36),
        spine(14, 9, 58, 14, 42, -26, 78, -48),
      ][size - 1]!;
      const shine = Array.from(
        { length: 9 },
        (_, index) => `${beside(main, 0.34 + index * 0.07, 1)}`,
      ).join("L");
      return {
        front: both(
          `${size === 3 ? horn(spine(25, 20, 50, 30, 62, 10, 84, 10), [7, 7, 5, 0], [0.5]) : ""}${size >= 2 ? horn(spine(12, 6, 24, 0, 18, -20, 30, size === 3 ? -50 : -36), [7, 6, 4, 0], [0.5]) : ""}${horn(
            main,
            [
              [7, 7, 5, 0],
              [9, 9, 6, 0],
              [11, 12, 8, 0],
            ][size - 1]!,
            size === 1 ? [0.55] : [0.45, 0.6, 0.74],
          )}<path class="fliessen" style="--w:-32;--t:2s" d="M${shine}" fill="none" ${edge("#fff", 2.6)} stroke-dasharray="8 24"/>`,
        ),
      };
    },
  },
];
