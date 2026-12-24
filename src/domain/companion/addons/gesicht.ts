import { both, type Addon } from "./types";

const GOLD = "#ffcf33";
const HEART =
  "M0 14C-10 7-16 1-16-6C-16-12-11-15-7-15C-3-15-1-13 0-9C1-13 3-15 7-15C11-15 16-12 16-6C16 1 10 7 0 14z";
const WIDE_HEART =
  "M0 17C-15 9-29 2-29-7C-29-15-20-18-12-18C-5-18-1-15 0-10C1-15 5-18 12-18C20-18 29-15 29-7C29 2 15 9 0 17z";
/** Kleiner Glanzstern um 0/0. */
const GLINT = "M0-7L2-2L7 0L2 2L0 7L-2 2L-7 0L-2-2z";

/** Fünfzackiger Stern um 0/0; `wide` zieht ihn in die Breite. */
function star(radius: number, wide = 1): string {
  return `M${Array.from({ length: 10 }, (_, index) => {
    const reach = index % 2 === 0 ? radius : radius * 0.6;
    const angle = (index * Math.PI) / 5;
    return `${(Math.sin(angle) * reach * wide).toFixed(1)} ${(-Math.cos(angle) * reach).toFixed(1)}`;
  }).join("L")}z`;
}

/** Gesicht. Ursprung: zwischen den Augen; Augen bei x = -15 und 15, ein einzelnes bei 0. */
export const gesicht: readonly Addon[] = [
  {
    id: "gesicht-sonnenbrille",
    name: "Sonnenbrille",
    style: "cool",
    source: "start",
    draw: ({ eyes, glow, ink }) => ({
      front:
        eyes === 1
          ? `<path d="M-32-9H32L22 12Q0 18-22 12z" fill="${ink}" stroke="${glow}" stroke-width="4" stroke-linejoin="round"/><path class="pulsen" d="M-16-3L-8 8M-8-3L-3 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`
          : `<path d="M-32-9H-3L-6 9Q-17 15-27 8zM32-9H3L6 9Q17 15 27 8z" fill="${ink}" stroke="${glow}" stroke-width="4" stroke-linejoin="round"/><path d="M-4-8H4" stroke="${glow}" stroke-width="4"/><path class="pulsen" d="M-22-3l6 9M10-3l6 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "gesicht-klebebrille",
    name: "Geklebte Brille",
    style: "suess",
    source: "start",
    draw: ({ eyes, ink }) => {
      const frame =
        eyes === 1
          ? `<rect x="-29" y="-16" width="58" height="31" rx="11"/>`
          : `<rect x="-31" y="-14" width="28" height="27" rx="8"/><rect x="3" y="-14" width="28" height="27" rx="8"/><path d="M-3-3H3"/>`;
      const tape = `<path d="M-6-7L6-8L7 5L-6 6z" fill="#fff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M-5-2L6-3M-5 2L6 1" stroke="${ink}" stroke-width="1.4" opacity=".5"/>`;
      return {
        front: `<g class="wippen" style="--w:2.5deg;--t:3.6s"><g fill="#fff" fill-opacity=".16" stroke="${ink}" stroke-width="8">${frame}</g><g fill="none" stroke="#ff4d5e" stroke-width="4.5">${frame}</g>${
          eyes === 1
            ? `<g transform="translate(26-10) rotate(35)">${tape}</g>`
            : `<g transform="translate(0-2)">${tape}</g>`
        }</g>`,
      };
    },
  },
  {
    id: "gesicht-fliegerbrille",
    name: "Fliegerbrille",
    style: "cool",
    source: "truhe",
    draw: ({ eyes, ink }) => {
      const lens =
        eyes === 1
          ? `<rect x="-28" y="-17" width="56" height="33" rx="15"/>`
          : both(
              `<path d="M4-8Q6-16 18-16Q31-15 31-2Q30 14 17 14Q6 13 4 4z"/>`,
            );
      const shine =
        eyes === 1
          ? "M-17-3L-7-11M-14 6L4-11"
          : "M-26-1L-18-10M-22 6L-11-8M9-1L17-10M13 6L24-8";
      return {
        front: `<path d="M-40-7Q0-15 40-7V5Q0-2-40 5z" fill="#a8623a" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><g fill="${ink}" stroke="${ink}" stroke-width="9">${lens}</g><g fill="#6fd3ff" stroke="${GOLD}" stroke-width="4.5">${lens}</g><path class="pulsen" d="${shine}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
      };
    },
  },
  {
    id: "gesicht-monokel",
    name: "Monokel",
    style: "cool",
    source: "truhe",
    draw: ({ eyes, ink }) => {
      const [x, rx, ry] = eyes === 1 ? [0, 27, 18] : [15, 15, 15];
      const ring = `<ellipse cx="${x}" rx="${rx}" ry="${ry}"/>`;
      const chain = "M0 0Q9 14 2 26Q-3 34 5 40";
      return {
        front: `<g transform="translate(${x + rx} 2)"><g class="wippen" style="--o:0% 0%;--w:7deg" fill="none" stroke-linecap="round"><path d="${chain}" stroke="${ink}" stroke-width="6"/><path d="${chain}" stroke="${GOLD}" stroke-width="3.4" stroke-dasharray="1 5"/></g></g><g fill="none" stroke="${ink}" stroke-width="8">${ring}</g><g fill="#fff" fill-opacity=".2" stroke="${GOLD}" stroke-width="4.5">${ring}</g><path class="pulsen" d="M${x - rx + 6}-3Q${x - rx + 8}-9 ${x - rx + 14}-11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
      };
    },
  },
  {
    id: "gesicht-herzbrille",
    name: "Herzbrille",
    style: "suess",
    source: "truhe",
    draw: ({ eyes, ink }) => {
      const hearts =
        eyes === 1
          ? `<path d="${WIDE_HEART}"/>`
          : `<path d="M-4-5H4"/><g transform="translate(-17 0)"><path d="${HEART}"/></g><g transform="translate(17 0)"><path d="${HEART}"/></g>`;
      const glint = eyes === 1 ? "translate(17-13)" : "translate(27-12)";
      return {
        front: `<g fill="${ink}" stroke="${ink}" stroke-width="8" stroke-linejoin="round">${hearts}</g><g fill="#ff3f86" stroke="#fff" stroke-width="3.4" stroke-linejoin="round">${hearts}</g><path d="${eyes === 1 ? "M-19-6Q-18-12-12-12" : "M-27-5Q-27-9-23-9M7-5Q7-9 11-9"}" fill="none" stroke="#ffc2da" stroke-width="3.4" stroke-linecap="round"/><g transform="${glint}"><path class="funkeln" d="${GLINT}" fill="#fff"/></g>`,
      };
    },
  },
  {
    id: "gesicht-glubschaugen",
    name: "Glubschaugen",
    style: "grusel",
    source: "truhe",
    draw: ({ eyes, ink, plate }) => {
      const spring = "M0 0L8 6L-8 12L8 18L0 23";
      const hanging = (x: number, y: number, delay: string, size: number) =>
        `<g transform="translate(${x} ${y}) scale(${size})"><g class="wippen" style="--o:50% 0%;--w:11deg;--t:1.8s;--d:${delay}"><path d="${spring}" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><path d="${spring}" fill="none" stroke="#cfd6e6" stroke-width="3" stroke-linejoin="round"/><circle cy="32" r="13" fill="#fff" stroke="${ink}" stroke-width="3"/><path d="M-11 28l6 2M-9 39l5-3M11 28l-4 2" stroke="#ff4d5e" stroke-width="1.8" stroke-linecap="round"/><circle cx="1" cy="34" r="6" fill="${ink}"/><circle cx="-1" cy="32" r="2" fill="#fff"/></g></g>`;
      const rings =
        eyes === 1
          ? `<ellipse rx="27" ry="16"/>`
          : `<circle cx="-16" r="13"/><circle cx="16" r="13"/><path d="M-3-2H3"/>`;
      return {
        front: `<g fill="${plate}" stroke="${ink}" stroke-width="8">${rings}</g><g fill="${ink}" stroke="#fff" stroke-width="4">${rings}</g>${
          eyes === 1
            ? hanging(0, 0, "0s", 1.25)
            : hanging(-19, 0, "0s", 1) + hanging(19, 0, "-.7s", 1)
        }`,
      };
    },
  },
  {
    id: "gesicht-scherzbrille",
    name: "Scherzbrille mit Nase",
    style: "suess",
    source: "truhe",
    draw: ({ eyes, ink }) => {
      const hair = `fill="#b0693c" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"`;
      const rings =
        eyes === 1
          ? `<ellipse rx="28" ry="15"/>`
          : `<circle cx="-17" r="13"/><circle cx="17" r="13"/>`;
      return {
        front: `<g fill="none" stroke="${ink}" stroke-width="8">${rings}</g><g fill="#fff" fill-opacity=".14" stroke="#fff" stroke-width="4">${rings}</g><g class="schweben" style="--w:4px;--t:1.9s">${both(`<path d="M5-15Q17-27 32-17L28-11Q17-18 7-10z" ${hair}/>`)}</g><g class="wippen" style="--w:5deg;--o:50% 20%">${both(`<path d="M0 20Q12 14 20 22Q26 27 33 21Q31 34 18 33Q6 33 0 26z" ${hair}/>`)}</g><path d="M-5${eyes === 1 ? " 10" : "-4"}Q0${eyes === 1 ? " 7" : "-8"} 5${eyes === 1 ? " 10" : "-4"}Q6 9 12 14Q14 23 6 23Q0 27-6 23Q-14 23-12 14Q-6 9-5${eyes === 1 ? " 10" : "-4"}z" fill="#ffb28a" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>`,
      };
    },
  },
  {
    id: "gesicht-augenklappe",
    name: "Klappe mit Ersatzauge",
    style: "grusel",
    source: "truhe",
    draw: ({ eyes, glow, ink, plane }) => {
      const patch = `<path d="M-18-13Q0-18 18-13Q20 6 0 16Q-20 6-18-13z" fill="${plane}" stroke="${glow}" stroke-width="3" stroke-linejoin="round"/><g class="blinzeln" style="--t:3.4s"><ellipse cy="-1" rx="11" ry="9" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="4" cy="2" r="4" fill="${ink}"/></g>`;
      const strap = (d: string) =>
        `<path d="${d}" fill="none" stroke="${ink}" stroke-width="8"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3.6"/>`;
      return {
        front:
          eyes === 1
            ? `${strap("M-37-14L-18-10M18-10L37-14")}<g transform="scale(1.4 1.15)">${patch}</g>`
            : `${strap("M-37-20L6-13M32-13L38-16")}<g transform="translate(16 -1) scale(.92)">${patch}</g>`,
      };
    },
  },
  {
    id: "gesicht-scanvisier",
    name: "Scan-Visier",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink, plate }) => ({
      front: `<path d="M-38-14L-28-17H28L38-14L35 8L24 14H-24L-35 8z" fill="${plate}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-31-9H31L28 6H-28z" fill="${ink}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M-26-1.500H26" stroke="${glow}" stroke-width="5" stroke-linecap="round" opacity=".45"/><path class="fliessen" style="--w:-70;--t:2.2s" d="M-26-1.500H26" stroke="${glow}" stroke-width="9" stroke-dasharray="16 54"/><path class="fliessen" style="--w:-70;--t:2.2s" d="M-26-1.500H26" stroke="#fff" stroke-width="4" stroke-dasharray="16 54"/><path d="M-38-14V4M38-14V4" stroke="${glow}" stroke-width="4" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "gesicht-sternenbrille",
    name: "Sternenhimmel-Brille",
    style: "cool",
    source: "legende",
    draw: ({ eyes, glow, ink }) => {
      const frames =
        eyes === 1
          ? `<path d="${star(26, 1.3)}"/>`
          : both(`<g transform="translate(19 0)"><path d="${star(20)}"/></g>`);
      const twinkle = (x: number, y: number, delay: string, color: string) =>
        `<g transform="translate(${x} ${y}) scale(.8)"><path class="funkeln" style="--t:2.6s;--d:${delay}" d="${GLINT}" fill="${color}"/></g>`;
      return {
        front: `<g fill="${ink}" stroke="${ink}" stroke-width="10" stroke-linejoin="round">${frames}</g><g fill="#2b2a7a" stroke="${GOLD}" stroke-width="4.5" stroke-linejoin="round">${frames}</g><g fill="#fff"><circle cx="${eyes === 1 ? -4 : -24}" cy="4" r="1.6"/><circle cx="-13" cy="5" r="1.6"/><circle cx="13" cy="6" r="1.6"/><circle cx="${eyes === 1 ? 3 : 25}" cy="${eyes === 1 ? -9 : 3}" r="1.6"/></g>${twinkle(eyes === 1 ? -12 : -19, -4, "0s", "#fff")}${twinkle(eyes === 1 ? 13 : 19, -4, "-1.3s", glow)}`,
      };
    },
  },
];
