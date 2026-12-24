import { both, type Addon } from "./types";

const outline = (ink: string, width = 3) =>
  `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round"`;

/** Setzt eine Zeichnung an eine Stelle; innen darf sie sich bewegen. */
const at = (x: number, y: number, scale: number, drawing: string) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${drawing}</g>`;

/** Dreht um die Körpermitte; der leere Kreis hält den Drehpunkt dort. */
const orbit = (seconds: number, drawing: string) =>
  `<g class="drehen" style="--t:${seconds}s"><circle cy="-108" r="126" fill="none"/>${drawing}</g>`;

const cloud = (ink: string, fill: string, shade: string) =>
  `<path d="M-30 12C-44 12-44-8-29-8C-28-24-8-28 0-17C10-28 28-20 27-7C42-7 43 12 29 12z" fill="${fill}" ${outline(ink)}/><path d="M-30 9C-20 2-6 8 4 4S24 4 34 3C34 8 32 10 28 10z" fill="${shade}"/>`;

const bolt = (ink: string) =>
  `<path class="pulsen" style="--t:1.8s;--w:.5" d="M4 10L-12 38H-1L-8 62L16 30H4L14 10z" fill="#ffcf33" ${outline(ink)}/>`;

const rain = (color: string) =>
  `<g stroke="${color}" stroke-width="4" stroke-linecap="round">${[
    -22, -6, 10, 24,
  ]
    .map(
      (x, index) =>
        `<path class="fallen" style="--t:1.4s;--w:26px;--d:-${index * 0.4}s" d="M${x} ${20 + (index % 2) * 9}l-3 9"/>`,
    )
    .join("")}</g>`;

/** Flamme mit Fuß bei 0/0, 40 breit und 100 hoch. */
const flame = (ink: string, glow: string, delay: number) =>
  `<g class="wippen" style="--o:50% 100%;--w:3deg;--t:1.6s;--d:-${delay}s"><path d="M-18 0C-32-26-14-40-16-64C-6-56-3-50-2-44C4-62 0-82 12-100C10-72 30-54 25-26C24-12 20-4 16 0z" fill="${glow}" ${outline(ink)}/><path d="M-9 0C-16-16-5-26-4-38C4-30 5-24 6-20C10-26 11-34 12-40C20-22 17-8 10 0z" fill="#ffcf33"/></g>`;

const bat = (ink: string, glow: string, delay: number) =>
  `<g class="flattern" style="--w:.62;--t:.9s;--d:-${delay}s">${both(`<path d="M0-6C8-20 22-20 32-12C25-9 23-4 24 2C18-2 13 0 12 6C8 2 4 4 0 11z" fill="${ink}" stroke="${glow}" stroke-width="2.4" stroke-linejoin="round"/>`)}<path d="M-7-6L-6-16L-1-10H1L6-16L7-6Q6 9 0 12Q-6 9-7-6z" fill="${ink}"/><circle cx="-3" cy="-4" r="1.8" fill="${glow}"/><circle cx="3" cy="-4" r="1.8" fill="${glow}"/></g>`;

/** Effekte rund ums Wesen. Ursprung: Boden Mitte; das Wesen ist rund 200 hoch und 200 breit. */
export const aura: readonly Addon[] = [
  {
    id: "aura-funken",
    name: "Funken",
    style: "cool",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: `<g fill="${glow}" ${outline(ink, 2.4)}>${(
        [
          [-116, -52, 1],
          [-104, -160, 1.5],
          [-70, -206, 0.9],
          [98, -176, 1.2],
          [122, -78, 1.5],
          [66, -214, 1.4],
        ] as const
      )
        .map(([x, y, scale], index) =>
          at(
            x,
            y,
            scale,
            `<path class="funkeln" style="--d:-${(index * 0.4).toFixed(1)}s;--t:2.4s" d="M0-12l3.5 8.5 8.5 3.5-8.5 3.5-3.5 8.500-3.5-8.500-8.5-3.5 8.5-3.500z"/>`,
          ),
        )
        .join("")}</g>`,
    }),
  },
  {
    id: "aura-seifenblasen",
    name: "Seifenblasen",
    style: "suess",
    source: "start",
    draw: ({ ink }) => ({
      front: (
        [
          [-116, -40, 13],
          [-100, -128, 18],
          [-124, -178, 9],
          [-66, -200, 11],
          [118, -48, 17],
          [102, -150, 12],
          [120, -118, 8],
          [72, -196, 17],
        ] as const
      )
        .map(
          ([x, y, r], index) =>
            `<g class="steigen" style="--w:26px;--t:${4 + (index % 3)}s;--d:-${(index * 0.9).toFixed(1)}s"><circle cx="${x}" cy="${y}" r="${r}" fill="#bfeaff" fill-opacity=".85" stroke="${ink}" stroke-width="2.6"/><path d="M${x - r * 0.6} ${y}A${r * 0.6} ${r * 0.6} 0 0 1 ${x} ${y - r * 0.6}" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M${x + r * 0.6} ${y}A${r * 0.6} ${r * 0.6} 0 0 1 ${x} ${y + r * 0.6}" fill="none" stroke="#ff7ac8" stroke-width="2.6" stroke-linecap="round"/></g>`,
        )
        .join(""),
    }),
  },
  {
    id: "aura-gewitter",
    name: "Gewitterfront",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const drift = (drawing: string) =>
        `<g class="schweben" style="--w:5px;--t:4s">${drawing}</g>`;
      const small = rain(glow) + drift(cloud(ink, "#fff", "#c9d3e6"));
      const storm = bolt(ink) + drift(cloud(ink, "#8c96b8", "#626b8f"));
      return {
        front: [
          at(-92, -186, 1, small),
          at(-90, -190, 1.12, storm) + at(100, -178, 0.8, small),
          at(-84, -196, 1.15, storm) +
            at(86, -198, 1.15, storm) +
            at(-114, -92, 0.6, small) +
            at(116, -84, 0.6, small),
        ][size - 1]!,
      };
    },
  },
  {
    id: "aura-feuer",
    name: "Feuerkranz",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ ink, size }) => {
      const wall = (flames: readonly (readonly [x: number, scale: number])[]) =>
        both(
          flames
            .map(([x, scale], index) =>
              at(x, 4, scale, flame(ink, "#ff5a26", index * 0.5)),
            )
            .join(""),
        );
      return {
        behind: [
          wall([
            [70, 0.6],
            [96, 0.5],
          ]),
          wall([
            [58, 1.3],
            [88, 1.1],
            [114, 0.75],
          ]),
          wall([
            [30, 2.1],
            [66, 2.2],
            [92, 1.7],
            [110, 1.05],
          ]),
        ][size - 1]!,
      };
    },
  },
  {
    id: "aura-buchstaben",
    name: "Buchstabenwirbel",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g ${outline(ink, 6)} paint-order="stroke" font-family="system-ui,sans-serif" font-weight="900" text-anchor="middle">${(
        [
          ["ß", -112, -34, 34, -12],
          ["A", -112, -116, 30, 14],
          ["?", -96, -178, 38, -14],
          ["ck", 80, -192, 30, 10],
          ["ö", 116, -122, 34, -10],
          ["!", 124, -52, 40, 12],
        ] as const
      )
        .map(
          ([letter, x, y, height, turn], index) =>
            `<g transform="translate(${x} ${y}) rotate(${turn})"><g class="${index % 2 ? "schweben" : "wippen"}" style="--w:${index % 2 ? "9px" : "10deg"};--t:${3 + (index % 3) * 0.6}s;--d:-${index * 0.5}s"><text font-size="${height}" fill="${index % 2 ? "#fff" : glow}">${letter}</text></g></g>`,
        )
        .join("")}</g>`,
    }),
  },
  {
    id: "aura-fledermaus",
    name: "Fledermausschwarm",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const swarm = (
        bats: readonly (readonly [x: number, y: number, scale: number])[],
      ) =>
        bats
          .map(([x, y, scale], index) =>
            at(
              x,
              y,
              scale,
              `<g class="schweben" style="--w:10px;--t:${2.6 + (index % 3) * 0.5}s;--d:-${(index * 0.7).toFixed(1)}s">${bat(ink, glow, index * 0.3)}</g>`,
            ),
          )
          .join("");
      return {
        front: [
          swarm([[-98, -178, 0.9]]),
          swarm([
            [-98, -182, 1.1],
            [102, -170, 0.9],
            [116, -66, 0.7],
          ]),
          swarm([
            [-92, -200, 1.4],
            [92, -204, 1.2],
            [-116, -118, 0.75],
            [118, -128, 0.7],
            [-120, -44, 0.6],
            [120, -52, 0.6],
          ]),
        ][size - 1]!,
      };
    },
  },
  {
    id: "aura-blicke",
    name: "Augen im Dunkeln",
    style: "grusel",
    source: "truhe",
    draw: ({ ink }) => {
      // Rauchballen in einem Pfad, damit sie sich nicht doppelt abdunkeln.
      const puffs = `<path d="M-108 4L-116-120L-60-200H60L116-120L108 4z${(
        [
          [-108, -22, 26],
          [-114, -70, 22],
          [-108, -118, 27],
          [-90, -164, 26],
          [-54, -198, 28],
          [0, -208, 26],
          [54, -198, 28],
          [90, -164, 26],
          [108, -118, 27],
          [114, -70, 22],
          [108, -22, 26],
        ] as const
      )
        .map(
          ([x, y, r]) =>
            `M${x - r} ${y}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1-${r * 2} 0z`,
        )
        .join("")}"/>`;
      return {
        behind: `<g class="schweben" style="--w:4px;--t:5s"><g fill="${ink}" opacity=".85">${puffs}</g></g>${(
          [
            [-112, -70, 1.1],
            [-108, -120, 1.2],
            [-58, -204, 1.3],
            [84, -172, 1.1],
            [108, -118, 1.2],
            [110, -28, 1.1],
          ] as const
        )
          .map(([x, y, scale], index) =>
            at(
              x,
              y,
              scale,
              `<g class="blinzeln" style="--t:${4 + (index % 3)}s;--d:-${index * 1.1}s" fill="${index % 2 ? "#ff4d5e" : "#e6ff4d"}"><path d="M-15-6Q-4-5-2 4Q-13 7-15-6zM15-6Q4-5 2 4Q13 7 15-6z"/></g>`,
            ),
          )
          .join("")}`,
      };
    },
  },
  {
    id: "aura-papierflieger",
    name: "Papierflieger",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const plane = `<path d="M-20-14L24 0L-20 14L-12 0z" fill="#fff" ${outline(ink)}/><path d="M-12 0L24 0L-20 14z" fill="${glow}" ${outline(ink, 2.4)}/>`;
      return {
        behind: orbit(
          14,
          [0, 120, 240]
            .map(
              (turn) =>
                `<g transform="translate(0 -108) rotate(${turn})"><path d="M-66-88A110 110 0 0 1-30-106" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/><g transform="translate(0 -108)">${plane}</g></g>`,
            )
            .join(""),
        ),
      };
    },
  },
  {
    id: "aura-konfetti",
    name: "Konfettiregen",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: Array.from({ length: 22 }, (_, index) => {
        const side = index % 2 ? 1 : -1;
        const row = Math.floor(index / 2);
        const y = -214 + row * 18;
        const x =
          side * (y < -180 ? 58 + (row % 2) * 34 : 104 + (row % 3) * 13);
        const color = ["#ff4f9a", "#ffcf33", "#3da5ff", "#2fd18b", "#fff"][
          index % 5
        ];
        const piece =
          index % 3 === 0
            ? `<circle r="5.5"/>`
            : index % 3 === 1
              ? `<path d="M-6-4H6V4H-6z"/>`
              : `<path d="M-6 5L0-6L6 5z"/>`;
        return `<g transform="translate(${x} ${y}) scale(1.25)" fill="${color}" ${outline(ink, 2)}><g class="fallen" style="--w:34px;--t:${3 + (index % 4) * 0.5}s;--d:-${(index * 0.6).toFixed(1)}s"><g transform="rotate(${(index * 47) % 90})">${piece}</g></g></g>`;
      }).join(""),
    }),
  },
  {
    id: "aura-umlaufbahn",
    name: "Eigene Umlaufbahn",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink }) => {
      const half = (sweep: 0 | 1) => {
        const path = `M-128-32A128 22 0 0 ${sweep} 128-32`;
        return `<g transform="rotate(-5)" fill="none" stroke-linecap="round"><path d="${path}" stroke="${ink}" stroke-width="7"/><path d="${path}" stroke="${glow}" stroke-width="3"/><path class="fliessen" style="--w:${sweep ? "-90" : "90"};--t:3s" d="${path}" stroke="#fff" stroke-width="5" stroke-dasharray="14 76"/></g>`;
      };
      const planet = (color: string, ring: string) =>
        `<circle r="15" fill="${color}" ${outline(ink)}/><path d="M-13-5Q0 1 14-4M-14 3Q0 9 13 5" fill="none" stroke="${ink}" stroke-width="2" opacity=".5"/>${ring}`;
      return {
        behind: half(1),
        front: `${half(0)}${at(-104, -184, 1.15, `<g class="schweben" style="--t:4s">${planet("#ff9d4d", `<path d="M-15 5C-32 14-24 18 0 8S32-10 15-7" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><path d="M-15 5C-32 14-24 18 0 8S32-10 15-7" fill="none" stroke="#ffe08a" stroke-width="3" stroke-linecap="round"/>`)}</g>`)}${at(108, -168, 0.8, `<g class="schweben" style="--t:5s;--d:-2s">${planet("#5fd0ff", "")}</g>`)}`,
      };
    },
  },
  {
    id: "aura-strudel",
    name: "Sternenstrudel",
    style: "cool",
    source: "legende",
    draw: ({ glow, ink }) => {
      const arms = [0, 60, 120, 180, 240, 300]
        .map(
          (turn, index) =>
            `<g transform="translate(0 -108) rotate(${turn})"><path d="M0 0C62-30 76-104 14-126C40-88-8-60 0 0z" fill="${index % 2 ? glow : "#ffcf33"}" ${outline(ink)}/><path d="M-34-112l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff" ${outline(ink, 2.4)}/></g>`,
        )
        .join("");
      return { behind: orbit(24, arms) };
    },
  },
];
