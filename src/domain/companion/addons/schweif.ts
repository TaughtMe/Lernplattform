import { band, beside, rings, spine, type Spine } from "./hoerner";
import type { Addon } from "./types";

/*
 * Alle Schweife laufen hinter dem Arm nach oben. Das Besondere sitzt an der
 * Spitze oben links, denn dort ist auch neben den großen Stufen Platz.
 */
const PATHS = [
  spine(4, 0, -24, 14, -54, 6, -54, -26, -54, -50, -58, -66, -65, -80),
  spine(4, 0, -26, 18, -58, 6, -58, -28, -58, -50, -60, -64, -66, -79),
  spine(4, 0, -28, 22, -66, 8, -60, -28, -58, -50, -55, -62, -56, -79),
] as const;

const edge = (color: string, width = 3) =>
  `stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

const swing = (drawing: string, style = "") =>
  `<g class="wippen" style="--o:100% 100%;--w:4deg;--t:3s${style}">${drawing}</g>`;

/** Ein Ding an der Schweifspitze, in Laufrichtung gedreht (oben = voraus). */
const tip = (drawing: string, line: Spine, scale = 1) => {
  const { x, y, dx, dy } = line(1);
  const angle = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${drawing}</g>`;
};

/** Schweife. Ursprung: Hüfte links; der Schweif wächst nach links (x < 0). */
export const schweif: readonly Addon[] = [
  {
    id: "schweif-teufel",
    name: "Teufelsschweif",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = PATHS[size - 1]!;
      const widths = [
        [4, 4, 3],
        [6, 5, 4],
        [9, 7, 5],
      ][size - 1]!;
      const barbs =
        size === 3
          ? `<path d="${[0.42, 0.56, 0.7].map((t) => `M${beside(line, t - 0.04, -5)}L${beside(line, t + 0.03, -18)}L${beside(line, t + 0.05, -4)}z`).join("")}" fill="${glow}" ${edge(ink, 2.4)}/>`
          : "";
      const head = [
        `<path d="M0-16L11 6L0 1L-11 6z" fill="${glow}" ${edge(ink)}/>`,
        `<path d="M0-18L15 8Q6 3 0 6Q-6 3-15 8z" fill="${glow}" ${edge(ink)}/><path class="pulsen" d="M0-9L5 2H-5z" fill="#fff"/>`,
        `<path d="M0-20L8-4L20-12L16 12Q6 5 0 10Q-6 5-16 12L-20-12L-8-4z" fill="${glow}" ${edge(ink)}/><path class="pulsen" d="M0-10L5 3H-5z" fill="#fff"/>`,
      ][size - 1]!;
      return {
        behind: swing(
          `${barbs}<path d="${band(line, widths)}" fill="${ink}" ${edge(glow, 2.4)}/>${tip(head, line)}`,
        ),
      };
    },
  },
  {
    id: "schweif-katze",
    name: "Katzenschweif",
    style: "suess",
    source: "start",
    grows: true,
    draw: ({ glow, plane, size }) => {
      const line = PATHS[size - 1]!;
      const widths = [
        [4, 5, 5, 5, 6, 0],
        [6, 7, 8, 9, 9, 9, 0],
        [7, 9, 13, 16, 17, 14, 0],
      ][size - 1]!;
      const spots = [
        [0.7],
        [0.4, 0.52, 0.64, 0.76],
        [0.3, 0.41, 0.52, 0.63, 0.74],
      ][size - 1]!;
      return {
        behind: swing(
          `<path d="${band(line, widths)}" fill="${plane}" ${edge(glow)}/><path d="${rings(line, widths, spots)}" fill="none" ${edge(glow, size + 2)}/><path d="${band(line, widths, 0.84)}" fill="#fff" ${edge(glow)}/>`,
          ";--w:6deg",
        ),
      };
    },
  },
  {
    id: "schweif-fuchs",
    name: "Fuchsschweif",
    style: "suess",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const bushy = (line: Spine, scale: number) => {
        const widths = [3, 5, 10, 16, 17, 11, 0].map((width) => width * scale);
        const zigzag = [1, 0.5, 0, -0.5, -1]
          .map((side, index) =>
            beside(line, index % 2 ? 0.64 : 0.74, side * 13.5 * scale),
          )
          .join("L");
        return `<path d="${band(line, widths)}" fill="${glow}" ${edge(ink)}/><path d="${band(line, widths, 0.72)}" fill="#fff"/><path d="M${zigzag}z" fill="#fff" ${edge("#fff", 1)}/><path d="${band(line, widths)}" fill="none" ${edge(ink)}/>`;
      };
      const low = spine(
        4,
        0,
        -20,
        22,
        -50,
        20,
        -62,
        4,
        -70,
        -8,
        -74,
        -16,
        -80,
        -30,
      );
      const high = spine(
        4,
        0,
        -20,
        0,
        -40,
        -20,
        -40,
        -46,
        -40,
        -62,
        -40,
        -76,
        -46,
        -90,
      );
      return {
        behind: [
          swing(bushy(PATHS[0], 0.72)),
          swing(bushy(PATHS[1], 0.95)),
          swing(bushy(high, 0.85) + bushy(low, 0.85), ";--d:-1.2s") +
            swing(bushy(PATHS[2], 1.1)),
        ][size - 1]!,
      };
    },
  },
  {
    id: "schweif-drache",
    name: "Drachenschweif",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, size }) => {
      const line = PATHS[size - 1]!;
      const widths = [
        [6, 5, 4, 1],
        [9, 8, 6, 2],
        [14, 12, 9, 3],
      ][size - 1]!;
      const spots = [
        [0.4, 0.6, 0.78],
        [0.26, 0.4, 0.54, 0.68, 0.82],
        [0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.88],
      ][size - 1]!;
      const long = [9, 14, 20][size - 1]!;
      const spikes = spots
        .map(
          (t) =>
            `M${beside(line, t - 0.05, -3)}L${beside(line, t + 0.05, -long)}L${beside(line, t + 0.06, -3)}z`,
        )
        .join("");
      const fin = [
        `<path d="M0-14L10 2L0 8L-10 2z" fill="${glow}" ${edge(ink)}/>`,
        `<path d="M0-18L8-6L18-6L10 10H-10L-18-6L-8-6z" fill="${glow}" ${edge(ink)}/>`,
        `<path d="M0-22L8-9L20-14L18 0L12 14H-12L-18 0L-20-14L-8-9z" fill="${glow}" ${edge(ink)}/><path class="pulsen" d="M0-12V8M9-4L5 8M-9-4L-5 8" ${edge("#fff", 2.6)}/>`,
      ][size - 1]!;
      return {
        behind: swing(
          `<path d="${spikes}" fill="${glow}" ${edge(ink, 2.4)}/><path d="${band(line, widths)}" fill="${plane}" ${edge(ink)}/><path d="${rings(line, widths, spots)}" fill="none" ${edge(glow, 2)}/>${tip(fin, line)}`,
        ),
      };
    },
  },
  {
    id: "schweif-skorpion",
    name: "Skorpionstachel",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, size }) => {
      const line = [
        spine(4, 0, -28, 12, -62, 0, -66, -30, -68, -54, -68, -68, -60, -78),
        spine(4, 0, -32, 16, -68, 2, -69, -30, -70, -56, -70, -70, -59, -79),
        spine(4, 0, -36, 20, -68, 4, -66, -32, -66, -60, -66, -72, -54, -80),
      ][size - 1]!;
      const count = [10, 10, 9][size - 1]!;
      const big = [6, 8.5, 12][size - 1]!;
      const beads = Array.from({ length: count }, (_, index) => {
        const t = index / (count - 0.4);
        const { x, y } = line(t);
        const r = big * (1 - t * 0.3);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>`;
      }).join("");
      const { x, y } = line(1);
      const sting = `<path d="M-9 6C-14-6-4-14 6-12C16-10 22-2 22 12C16 4 12 4 8 8C4 14-6 14-9 6z" fill="${glow}" ${edge(ink)}/><circle cx="-1" cy="-3" r="3" fill="#fff"/>`;
      const drop =
        size === 1
          ? ""
          : `<path class="fallen" style="--w:22px" d="M${x + 27} ${y + 16}q5 7 0 10q-5-3 0-10z" fill="${glow}" ${edge(ink, 2)}/>`;
      return {
        behind: swing(
          `<path d="${band(line, [big * 0.55, big * 0.4])}" fill="${glow}" ${edge(ink, 2)}/><g fill="${plane}" ${edge(glow, 2.6)}>${beads}</g><g transform="translate(${x} ${y}) scale(${[0.7, 1, 1.2][size - 1]})">${sting}</g>${drop}`,
          ";--w:3deg",
        ),
      };
    },
  },
  {
    id: "schweif-pinsel",
    name: "Pinselschweif",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, plate, size }) => {
      const line = PATHS[size - 1]!;
      const widths = [
        [4, 4, 4],
        [6, 5, 5],
        [8, 7, 6],
      ][size - 1]!;
      const { x, y } = line(1);
      const brush = `<path d="M-8 2C-15-8-8-16 2-28C4-18 15-10 8 2z" fill="${glow}" ${edge(ink)}/><path d="M-3-4C-6-10-2-14 1-18" fill="none" ${edge("#fff", 2.6)}/><path d="M-8 1H8L6 14H-6z" fill="${plate}" ${edge(ink)}/><path d="M-7 6H7" ${edge("#fff", 2)}/>`;
      const paint = [
        "",
        `<circle class="fallen" cx="${x - 12}" cy="${y - 4}" r="4" fill="${glow}" ${edge(ink, 2)}/>`,
        `<circle class="fallen" cx="${x - 14}" cy="${y}" r="5" fill="${glow}" ${edge(ink, 2)}/><path d="${band(line, widths, 0.62, 0.86)}" fill="${glow}"/><path d="${rings(line, widths, [0.5, 0.56])}" fill="none" ${edge(glow)}/>`,
      ][size - 1]!;
      return {
        behind: swing(
          `<path d="${band(line, widths)}" fill="${plane}" ${edge(ink)}/>${paint}${tip(brush, line, [0.7, 1, 1.2][size - 1]!)}`,
        ),
      };
    },
  },
  {
    id: "schweif-blitz",
    name: "Blitzschweif",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const bolt = [
        "M4-4L-34 8L-32-14L-54-16L-50-44L-64-44L-68-74L-56-52L-42-52L-44-24L-24-22L-26-2L2-12z",
        "M4-6L-44 12L-40-14L-64-14L-56-46L-74-46L-76-86L-60-58L-40-58L-48-26L-24-26L-28-6L2-18z",
        "M4-8L-54 16L-48-12L-70-12L-60-48L-73-48L-70-90L-56-64L-34-64L-46-28L-18-28L-26-8L2-24z",
      ][size - 1]!;
      const flow = [
        "M0-8L-30 3L-28-18L-49-20L-46-48L-61-48",
        "M0-12L-36 4L-32-20L-56-20L-48-52L-68-52",
        "M0-16L-40 4L-32-20L-57-20L-46-56L-65-56",
      ][size - 1]!;
      const spark = (at: string) =>
        `<path d="${at}l-8 12h7l-4 11 13-15h-7l6-8z"/>`;
      return {
        behind: `${swing(`<path d="${bolt}" fill="${glow}" ${edge(ink, 3.4)}/><path class="fliessen" style="--w:-48;--t:1.6s" d="${flow}" fill="none" ${edge("#fff", size + 1)} stroke-dasharray="16 32"/>`, ";--w:2deg")}${size === 3 ? `<g class="pulsen" style="--t:1.8s" fill="#ffcf33" ${edge(ink, 2)}>${spark("M-42-90")}${spark("M-66-4")}</g>` : ""}`,
      };
    },
  },
  {
    id: "schweif-stecker",
    name: "Steckerschweif",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => {
      const cable = spine(
        ...[4, 0, -24, 16, -58, 8, -56, -18, -55, -34, -36, -36, -38, -24],
        ...[-40, -14, -62, -20, -61, -40, -60, -50, -58, -56, -60, -64],
      );
      const cord = band(cable, [2.5, 2.5]);
      return {
        behind: swing(
          `<path d="${cord}" fill="${glow}" ${edge(ink, 6)}/><path d="${cord}" fill="${glow}"/>${tip(`<path d="M-7-12V-24M7-12V-24" ${edge(ink, 7)}/><path d="M-7-12V-23M7-12V-23" ${edge("#fff", 3)}/><path d="M-14-12H14V0Q14 10 5 12H-5Q-14 10-14 0z" fill="${plate}" ${edge(ink)}/><path d="M2-9L-5 1H0L-2 9L6-2H1z" fill="${glow}"/><path class="funkeln" style="--t:1.4s" d="M0-36l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${glow}" ${edge(ink, 1.6)}/>`, cable)}`,
          ";--w:5deg",
        ),
      };
    },
  },
  {
    id: "schweif-geist",
    name: "Geisterschweif",
    style: "grusel",
    source: "meister",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = PATHS[size - 1]!;
      const widths = [
        [1, 4, 5, 7, 8],
        [1, 6, 8, 11, 13],
        [1, 8, 12, 15, 17],
      ][size - 1]!;
      const mouth = [
        `<ellipse cy="5" rx="2" ry="2.6"/>`,
        `<ellipse cy="6" rx="3" ry="4.5"/>`,
        `<path d="M-9 4Q0 8 9 4Q8 16 0 16Q-8 16-9 4z"/>`,
      ][size - 1]!;
      const head = `<path d="M-14 12C-18-8-12-18 0-18C12-18 18-8 14 12Q0 20-14 12z" fill="#fff" ${edge(ink)}/><path d="M-12.6 8H12.6L11.5 20H-11.5z" fill="#fff"/><g fill="${ink}"><g class="blinzeln"><ellipse cx="-6" cy="-4" rx="3.4" ry="4.6"/><ellipse cx="6" cy="-4" rx="3.4" ry="4.6"/></g>${mouth}</g>`;
      const arms =
        size === 3
          ? `<path d="M-13 4Q-20 2-19-10M13 4Q20 2 20-9" fill="none" ${edge(ink, 9)}/><path d="M-13 4Q-20 2-19-10M13 4Q20 2 20-9" fill="none" ${edge("#fff", 4)}/>`
          : "";
      return {
        behind: swing(
          `<path d="${band(line, widths)}" fill="#fff" ${edge(ink)}/><path d="${band(line, widths, 0, 0.5)}" fill="${glow}"/><path d="${rings(line, widths, size === 1 ? [0.6] : [0.58, 0.68])}" fill="none" ${edge(glow, 3)}/>${tip(arms + head, line, [0.65, 0.95, 1][size - 1]!)}`,
          ";--w:5deg",
        ),
      };
    },
  },
  {
    id: "schweif-komet",
    name: "Kometenschweif",
    style: "cool",
    source: "legende",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = PATHS[size - 1]!;
      const widths = [
        [1, 4, 6, 7],
        [2, 7, 10, 12],
        [2, 11, 16, 18],
      ][size - 1]!;
      const third = widths.map((width) => width / 3);
      const star = `<path d="M0-19L6-7L19-5L10 5L12 18L0 12L-12 18L-10 5L-19-5L-6-7z" fill="#ffcf33" ${edge(ink)}/><path class="pulsen" d="M0-10L3-3L10-2L5 3L6 9L0 6L-6 9L-5 3L-10-2L-3-3z" fill="#fff"/>`;
      const twinkle = (at: string, delay: number) =>
        `<path class="funkeln" style="--d:${delay}s" d="${at}l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.500z"/>`;
      return {
        behind: `${swing(`<path d="${band(line, widths)}" fill="${glow}" ${edge(ink)}/><path d="${band(line, third)}" fill="#fff"/>${size >= 2 ? `<path d="${rings(line, widths, [])}M${[0.2, 0.35, 0.5, 0.65, 0.8].map((t) => beside(line, t, widths[1]! * 0.85)).join("L")}" fill="none" ${edge("#ffcf33", size + 1)}/>` : ""}${tip(star, line, [0.7, 1, 1.1][size - 1]!)}`)}${size === 3 ? `<g fill="#ffcf33" ${edge(ink, 1.6)}>${twinkle("M-36-86", 0)}${twinkle("M-78-46", -0.9)}</g>` : ""}`,
      };
    },
  },
];
