import type { Addon } from "./types";

type Spot = readonly [x: number, y: number];

const star = (x: number, y: number, r: number) => {
  const [a, b] = [(r * 0.3).toFixed(1), (r * 0.7).toFixed(1)];
  return `M${x} ${y - r}l${a} ${b} ${b} ${a}-${b} ${a}-${a} ${b}-${a}-${b}-${b}-${a} ${b}-${a}z`;
};

/** Gleichmäßig gestreute Punkte über das ganze Bild, ohne sichtbares Raster. */
const scatter = (count: number, from = 0): Spot[] =>
  Array.from({ length: count }, (_, index) => [
    Math.round((((index + from) * 0.7549) % 1) * 256 - 128),
    Math.round((((index + from) * 0.5698) % 1) * 276 - 270),
  ]);

/** Hält Augen und Mund der großen Stufen frei von einzelnen Motiven. */
const besideFace = ([x, y]: Spot) => Math.abs(x) > 28 || y < -160 || y > -108;

/** Kachel als Füllung; eine Bewegung in der Kachel läuft überall mit. */
const tiled = (id: string, width: number, height: number, tile: string) =>
  `<defs><pattern id="${id}" width="${width}" height="${height}" patternUnits="userSpaceOnUse">${tile}</pattern></defs><path d="M-140-285H140V16H-140z" fill="url(#${id})"/>`;

/** Hautmuster. Ganzes Bild, -140 -285 bis 140 16; sichtbar nur auf dem Körper. */
export const haut: readonly Addon[] = [
  {
    id: "haut-tiger",
    name: "Tigerstreifen",
    style: "cool",
    source: "start",
    draw: ({ glow }) => {
      const stripes = Array.from({ length: 13 }, (_, row) => {
        const y = row * 22 - 276;
        const inner = row % 2 ? 9 : 22;
        return [1, -1]
          .map(
            (side) =>
              `M${side * 140} ${y - 24}Q${side * 70} ${y - 16} ${side * inner} ${y + 8}Q${side * 62} ${y - 2} ${side * 140} ${y - 11}z`,
          )
          .join("");
      }).join("");
      return {
        front: `<path class="pulsen" style="--w:.4;--t:3.6s" d="${stripes}" fill="${glow}" opacity=".7"/>`,
      };
    },
  },
  {
    id: "haut-punkte",
    name: "Comicpunkte",
    style: "suess",
    source: "start",
    draw: ({ glow }) => ({
      front: tiled(
        "haut-punkte-kachel",
        22,
        22,
        `<g fill="${glow}" opacity=".62"><circle class="funkeln" style="--t:4s" cx="5.5" cy="5.5" r="4.6"/><circle cx="16.500" cy="16.500" r="4.6"/></g>`,
      ),
    }),
  },
  {
    id: "haut-goldglitzer",
    name: "Goldglitzer",
    style: "suess",
    source: "truhe",
    draw: () => {
      const spots = scatter(104);
      const layer = (index: number, color: string) =>
        `<path class="pulsen" style="--w:.35;--t:2.4s;--d:-${index * 0.8}s" fill="${color}" d="${spots
          .filter((_, at) => at % 3 === index)
          .map(([x, y], at) => star(x, y, at % 4 === 0 ? 10 : 6))
          .join("")}"/>`;
      return {
        front: layer(0, "#ffcf33") + layer(1, "#ffe894") + layer(2, "#f0a81c"),
      };
    },
  },
  {
    id: "haut-platine",
    name: "Schaltkreis",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const lines =
        "M0 12H14L24 22V44L34 54H60M44 0V14L52 22H60M0 22H6L12 28V60M34 60V54M44 60V44L36 36V28M0 54H4";
      return {
        front: tiled(
          "haut-platine-kachel",
          60,
          60,
          `<g fill="none" stroke-linejoin="round"><path d="${lines}" stroke="${glow}" stroke-width="2.4" opacity=".75"/><path class="fliessen" d="${lines}" stroke="#fff" stroke-width="2.4" stroke-dasharray="5 35"/></g><g fill="${ink}" stroke="${glow}" stroke-width="2.4"><circle cx="36" cy="25" r="4"/><circle cx="14" cy="12" r="3.4"/><circle cx="24" cy="44" r="3.4"/></g>`,
        ),
      };
    },
  },
  {
    id: "haut-kritzel",
    name: "Kritzeleien",
    style: "suess",
    source: "truhe",
    draw: () => {
      const doodles = [
        "M-8 0A8 8 0 1 0 8 0A8 8 0 1 0-8 0M-3-3v1M3-3v1M-4 3Q0 7 4 3",
        "M0-9L3-3L9-2L4 2L6 9L0 5L-6 9L-4 2L-9-2L-3-3z",
        "M-9 5Q-4-8 0 0T9-4M4-7L9-4L6 1",
        "M0 0Q3-3 4 1Q3 6-2 5Q-8 2-5-5Q1-10 7-5Q10 1 7 7",
        "M0 8C-14-2-6-11 0-4C6-11 14-2 0 8z",
        "M2-10L-6 2H0L-2 10L7-3H1z",
        "M-8-6L8 6M8-6L-8 6M0-9V9",
        "M-9 4L-5-6L-1 4M-8 1H-2M3-6V4H6Q10 1 6-1H3H6Q9-4 6-6z",
      ];
      const drawn = scatter(76)
        .filter(besideFace)
        .map(([x, y], index) => {
          const art = `<path d="${doodles[index % doodles.length]}"/>`;
          const moving = index % 4 === 0;
          return `<g transform="translate(${x} ${y})">${moving ? `<g class="wippen" style="--w:12deg;--t:2.8s;--d:-${(index % 7) / 3}s">${art}</g>` : art}</g>`;
        });
      return {
        front: `<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".85">${drawn.join("")}</g>`,
      };
    },
  },
  {
    id: "haut-lavalampe",
    name: "Lavalampe",
    style: "cool",
    source: "truhe",
    draw: () => {
      const blobs = scatter(42)
        .filter(besideFace)
        .map(([x, y], index) => {
          const r = 8 + (index % 4) * 4;
          const color = ["#ff4f9a", "#ff8a1f", "#a04dff"][index % 3];
          return `<ellipse class="steigen" style="--w:46px;--t:${6 + (index % 3) * 1.5}s;--d:-${(index * 1.3) % 8}s" cx="${x}" cy="${y + 20}" rx="${r}" ry="${Math.round(r * 1.25)}" fill="${color}"/>`;
        })
        .join("");
      return {
        front: `<path d="M-140-285H140V16H-140z" fill="#4a1a78" opacity=".55"/><g opacity=".75">${blobs}</g>`,
      };
    },
  },
  {
    id: "haut-augen",
    name: "Hundert Augen",
    style: "grusel",
    source: "truhe",
    draw: ({ ink }) => {
      const eyes = scatter(48)
        .filter(besideFace)
        .map(([x, y], index) => {
          const r = 5 + (index % 3) * 2;
          const look = ((index * 5) % 7) - 3;
          return `<g class="blinzeln" style="--t:${4 + (index % 4)}s;--d:-${(index * 1.7) % 6}s"><path d="M${x - r * 1.5} ${y}Q${x} ${y - r * 1.7} ${x + r * 1.5} ${y}Q${x} ${y + r * 1.7} ${x - r * 1.5} ${y}z" fill="#d9f26b"/><circle cx="${x + look * 0.6}" cy="${y}" r="${r * 0.48}" fill="${ink}"/></g>`;
        })
        .join("");
      return { front: eyes };
    },
  },
  {
    id: "haut-flicken",
    name: "Flickenhaut",
    style: "grusel",
    source: "truhe",
    draw: ({ glow }) => {
      const seams =
        "M0 20L26 14L34 40L12 52L0 46M26 14L40 0M34 40L60 34L72 46M60 34L56 10L72 20M56 10L40 0M12 52L18 72M60 34L50 60L40 72M50 60L18 72";
      return {
        front: tiled(
          "haut-flicken-kachel",
          72,
          72,
          `<path d="M0 20L26 14L34 40L12 52L0 46zM72 20L56 10L60 34L72 46z" fill="#2c5a3b"/><path d="M26 14L40 0L56 10L60 34L34 40z" fill="#55306a"/><path d="M12 52L34 40L60 34L50 60L18 72z" fill="#6e3823"/><path d="${seams}" fill="none" stroke="#15131f" stroke-width="2.4"/><path class="pulsen" style="--w:.55;--t:3s" d="${seams}" fill="none" stroke="${glow}" stroke-width="8" stroke-dasharray="2 7"/>`,
        ),
      };
    },
  },
  {
    id: "haut-galaxie",
    name: "Galaxie",
    style: "cool",
    source: "meister",
    draw: () => {
      const spots = scatter(80);
      const layer = (index: number) =>
        `<path class="pulsen" style="--w:.2;--t:3s;--d:-${index}s" d="${spots
          .filter((_, at) => at % 3 === index)
          .map(([x, y], at) => star(x, y, at % 6 === 0 ? 9 : 3.4))
          .join("")}"/>`;
      const cloud = (id: string, color: string) =>
        `<radialGradient id="haut-galaxie-${id}"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
      const clouds = scatter(20, 3)
        .map(
          ([x, y], index) =>
            `<ellipse cx="${x}" cy="${y}" rx="52" ry="34" fill="url(#haut-galaxie-${index % 2 ? "a" : "b"})"/>`,
        )
        .join("");
      return {
        front: `<defs>${cloud("a", "#d43fb0")}${cloud("b", "#2f7bff")}</defs><path d="M-140-285H140V16H-140z" fill="#1c1050"/><g class="schweben" style="--w:12px;--t:9s" opacity=".65">${clouds}</g><g fill="#fff">${layer(0)}${layer(1)}${layer(2)}</g>`,
      };
    },
  },
  {
    id: "haut-goldrisse",
    name: "Goldrisse",
    style: "cool",
    source: "legende",
    draw: () => {
      const cracks =
        "M0 30L18 22L30 34L52 26L64 40L80 30M18 22L14 0M30 34L24 56L38 80M52 26L60 0M64 40L58 60L24 56M58 60L80 72M14 80L24 56M0 72L10 62L24 56M38 80L42 68";
      return {
        front: tiled(
          "haut-goldrisse-kachel",
          80,
          80,
          `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path class="pulsen" style="--w:.4;--t:3.4s" d="${cracks}" stroke="#ff9d1f" stroke-width="8" opacity=".5"/><path d="${cracks}" stroke="#ffcf33" stroke-width="2.8"/><path class="fliessen" style="--w:-60;--t:4s" d="${cracks}" stroke="#fffbe0" stroke-width="2.4" stroke-dasharray="12 48"/></g>`,
        ),
      };
    },
  },
];
