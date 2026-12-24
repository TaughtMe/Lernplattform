import { both, type Addon } from "./types";

const GOLD = "#ffcf33";
const STEEL = "#c6cee3";
const RED = "#ff4b5c";

const line = (ink: string, width = 3) =>
  `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/** Schnitt aller Oberteile; der Ausschnitt lässt am Schlüpfling den Mund frei. */
const CUT =
  "M-17-35Q0-3 17-35L30-34L47-19L37-5L28-11L25 25Q0 30-25 25L-28-11L-37-5L-47-19L-30-34z";

function shirt(
  ink: string,
  fill: string,
  trim: string,
  print: string,
  cloth = "",
): string {
  return `<path d="${CUT}" fill="${fill}" ${line(ink)}/>${cloth}<path d="M17 27L25 25L28-11L22-15Q24 8 17 27z" fill="${ink}" opacity=".16"/><path d="M-17-34Q0-3 17-34M-44-17L-36-8M44-17L36-8" fill="none" stroke="${trim}" stroke-width="4" stroke-linecap="round"/>${print}`;
}

/** Feste Breite, damit der Aufdruck mit jeder Schrift auf das Shirt passt. */
function lettering(
  text: string,
  width: number,
  size: number,
  fill: string,
  edge?: string,
  edgeWidth = 5,
): string {
  return `<text y="${Math.round(4 + size * 0.36)}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" fill="${fill}"${
    edge
      ? ` stroke="${edge}" stroke-width="${edgeWidth}" stroke-linejoin="round" paint-order="stroke"`
      : ""
  }>${text}</text>`;
}

/** Kleidung und Rüstung. Ursprung: Brustmitte; der Rumpf ist etwa von x = -30 bis 30 breit. */
export const brust: readonly Addon[] = [
  {
    id: "brust-narben",
    name: "Narben",
    style: "grusel",
    source: "truhe",
    draw: ({ glow }) => ({
      front: `<g class="pulsen" style="--w:.2;--t:3.6s" fill="none" stroke="${glow}" stroke-width="7" stroke-linecap="round" opacity=".7"><path d="M-28-14L-8 6M12-12l16-6"/></g><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M-28-14L-8 6M-24-2l6-7M-17 6l6-7M12-12l16-6M16-19l4 10M24-22l3 10"/></g>`,
    }),
  },
  {
    id: "brust-shirt-eszett",
    name: "Eszett-Shirt",
    style: "cool",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: shirt(
        ink,
        "#fff",
        glow,
        `<g class="wippen" style="--o:50% 50%;--w:5deg;--t:3s">${lettering("ß", 23, 40, glow, ink, 3)}</g>`,
      ),
    }),
  },
  {
    id: "brust-shirt-noe",
    name: "Nö-Shirt",
    style: "cool",
    source: "start",
    draw: ({ glow, ink, plane }) => ({
      front: shirt(
        ink,
        plane,
        glow,
        `${lettering("Nö.", 40, 25, "#fff", ink)}<path class="fliessen" style="--w:-27;--t:3s" d="M-18 20H18" fill="none" stroke="${glow}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="20 7"/>`,
      ),
    }),
  },
  {
    id: "brust-shirt-hae",
    name: "Hä?-Shirt",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: shirt(
        ink,
        GOLD,
        "#fff",
        `<g transform="translate(-7 0)">${lettering("Hä", 29, 25, ink)}</g><g transform="translate(16 0)"><g class="wippen" style="--w:12deg;--t:2.2s;--o:50% 100%">${lettering("?", 13, 29, RED, ink)}</g></g>`,
      ),
    }),
  },
  {
    id: "brust-shirt-maul",
    name: "Monstermaul-Shirt",
    style: "grusel",
    source: "truhe",
    draw: ({ ink }) => ({
      front: shirt(
        ink,
        "#8f5bff",
        ink,
        `<g class="blinzeln" style="--o:50% 50%;--t:4s"><circle cx="-10" cy="-7" r="6" fill="#fff" ${line(ink, 2.4)}/><circle cx="10" cy="-7" r="6" fill="#fff" ${line(ink, 2.4)}/><circle cx="-8" cy="-6" r="2.6" fill="${ink}"/><circle cx="8" cy="-6" r="2.6" fill="${ink}"/></g><path d="M-21 3Q0 9 21 3Q19 22 0 22Q-19 22-21 3z" fill="${ink}"/><path d="M-10 21Q0 11 10 21Q0 23-10 21z" fill="${RED}"/><path d="M-18 4.500l4 9 5-7.500zM-6 6l6 8 6-8zM18 4.500l-4 9-5-7.500z" fill="#fff"/>`,
      ),
    }),
  },
  {
    id: "brust-shirt-spiegelei",
    name: "Spiegelei-Shirt",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: shirt(
        ink,
        "#2bb7c9",
        "#fff",
        `<g class="wippen" style="--o:50% 50%;--w:7deg;--t:2.8s"><path d="M-20 4C-22-8-10-9-4-10C6-13 12-9 17-5C24 0 20 8 15 12C10 18 4 14-2 18C-10 22-19 15-20 4z" fill="#fff" ${line(ink, 2.6)}/><circle cx="-1" cy="4" r="9.500" fill="${GOLD}" ${line(ink, 2.4)}/><path d="M-5 2v1.500M3 2v1.500" ${line(ink, 3)}/><path d="M-4 7Q-1 10 2 7" fill="none" ${line(ink, 2)}/></g>`,
      ),
    }),
  },
  {
    id: "brust-rippen",
    name: "Knochenshirt",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: shirt(
        ink,
        "#242033",
        "#fff",
        `<g fill="none" stroke="#fff" stroke-width="4.400" stroke-linecap="round">${both('<path d="M5-9Q19-13 22-3M5 0Q18-3 20 7M5 9Q15 7 16 15"/>')}<path d="M0-12V21" stroke-width="5" stroke-dasharray="4 7"/></g><g transform="translate(9 0)"><g class="flattern" style="--o:50% 50%;--t:1.2s;--w:.84"><path d="M0 11C-13 2-10-9-4-8Q-1-7 0-4Q1-7 4-8C10-9 13 2 0 11z" fill="${glow}" ${line(ink, 2.6)}/></g></g>`,
      ),
    }),
  },
  {
    id: "brust-trikot",
    name: "Pechtrikot 13",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: shirt(
        ink,
        "#fff",
        ink,
        lettering("13", 31, 29, "#fff", ink),
        `<path d="M-27-10L-28-33L-19-34L-13-23V27L-25 25zM27-10L28-33L19-34L13-23V27L25 25z" fill="${glow}"/><path class="fliessen" style="--w:-20;--t:3s" d="M-20-27V24M20-27V24" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="12 8"/>`,
      ),
    }),
  },
  {
    id: "brust-hawaii",
    name: "Hawaiihemd",
    style: "cool",
    source: "truhe",
    draw: ({ ink }) => {
      const flower = (x: number, y: number, fill: string, delay: number) =>
        `<g transform="translate(${x} ${y})"><g class="drehen" style="--o:50% 50%;--t:14s;--d:-${delay}s"><circle r="16" fill="none"/><path d="M0 0C-7-11 7-11 0 0C8-10 14 2 0 0C12 5 3 14 0 0C-3 14-12 5 0 0C-14 2-8-10 0 0z" fill="${fill}" stroke="${fill}" stroke-width="3.400" stroke-linejoin="round"/><circle r="2.6" fill="${ink}"/></g></g>`;
      return {
        front: shirt(
          ink,
          "#ff5a7a",
          "#ffe08a",
          `<path d="M0-18V27" ${line(ink, 2.6)}/><path d="M-19-37L0-17L-12-9L-28-30zM19-37L0-17L12-9L28-30z" fill="#ffe08a" ${line(ink, 2.6)}/><g fill="#fff"><circle cx="4.500" cy="-5" r="2"/><circle cx="4.500" cy="7" r="2"/><circle cx="4.500" cy="19" r="2"/></g>`,
          `<path d="M-25-4q8 0 9-8M-8 26q-2-8 4-11M9 0q9 2 13-5M12 25q0-6 6-8" fill="none" stroke="#1f9d78" stroke-width="5" stroke-linecap="round"/>${flower(-15, 8, "#fff", 0)}${flower(16, 10, GOLD, 5)}${flower(-34, -20, GOLD, 3)}${flower(35, -20, "#fff", 8)}`,
        ),
      };
    },
  },
  {
    id: "brust-hoodie",
    name: "Hoodie mit Kätzchen",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink, plane }) => ({
      front: `${shirt(ink, "#7d8bb8", "#7d8bb8", "")}<path d="M-24-37Q-20-8 0-7Q20-8 24-37L16-35Q12-16 0-15Q-12-16-16-35z" fill="#a9b5da" ${line(ink, 2.6)}/><g class="wippen" style="--o:50% 0%;--w:7deg;--t:2.8s"><path d="M-9-10V2M9-10V0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g><g class="schweben" style="--w:3px;--t:3.4s"><path d="M-14 14V0L-13-11L-5-5H5L13-11L14 0V14z" fill="${glow}" ${line(ink, 2.6)}/><path d="M-6 2v1M6 2v1" ${line(ink, 3.6)}/><path d="M-3 7L0 9L3 7" fill="none" ${line(ink, 2)}/></g><path d="M-17 11H17L22 24Q0 28-22 24z" fill="#a9b5da" ${line(ink, 2.6)}/><path d="M-9 11v4M9 11v4" stroke="${glow}" stroke-width="6" stroke-linecap="round"/><path d="M-12 20Q0 22 12 20" fill="none" stroke="${plane}" stroke-width="2" stroke-dasharray="4 4"/>`,
    }),
  },
  {
    id: "brust-ringblock",
    name: "Ringblock-Rüstung",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `${both(`<path d="M24-32L45-26L42-8L25-13z" fill="${glow}" ${line(ink)}/><path d="M30-20L38-17" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`)}<path d="M-29-24H29V22L20 28H-29z" fill="#fff" ${line(ink)}/><path d="M-26-7H26M-26 2H26M-26 11H26M-26 20H22" stroke="#8fc4ff" stroke-width="2"/><path d="M-19-14V26" stroke="${RED}" stroke-width="2"/><path d="M29 22H20V28z" fill="${glow}" ${line(ink, 2.4)}/><path d="M-22-29v9M-11-29v9M0-29v9M11-29v9M22-29v9" ${line(ink, 7)}/><path d="M-22-29v9M-11-29v9M0-29v9M11-29v9M22-29v9" ${line(STEEL, 3)}/><path class="wippen" style="--o:50% 50%;--w:4deg;--t:3s" d="M-9 5L0 15L17-9" fill="none" stroke="${RED}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
    }),
  },
  {
    id: "brust-ritter",
    name: "Ritterrüstung",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink, plate }) => ({
      front: `<path d="M-23 14L-28 27L-9 31L0 26L9 31L28 27L23 14z" fill="${plate}" ${line(ink)}/><path d="M-29-32Q0-4 29-32L33-8Q28 14 0 22Q-28 14-33-8z" fill="${STEEL}" ${line(ink)}/><path d="M0-17Q18-18 29-32L33-8Q28 14 0 22z" fill="${ink}" opacity=".2"/><path d="M-26-20Q-26-2-14 9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-22 15Q0 24 22 15" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/>${both(`<path d="M25-15C22-32 34-41 46-34C54-28 53-17 50-10Q38-16 25-15z" fill="${STEEL}" ${line(ink)}/><path d="M27-22Q40-24 51-17" fill="none" stroke="${GOLD}" stroke-width="4"/><circle cx="39" cy="-29" r="2.600" fill="${ink}"/>`)}<path d="M0-13L11 0L0 13L-11 0z" fill="${GOLD}" ${line(ink, 2.6)}/><path class="pulsen" style="--w:.5;--t:2.400s" d="M0-7L6 0L0 7L-6 0z" fill="${glow}"/>`,
    }),
  },
  {
    id: "brust-drache",
    name: "Drachenpanzer",
    style: "grusel",
    source: "legende",
    draw: ({ glow, ink }) => {
      const scales = [18, 8, -2, -12, -22]
        .map((y, row) =>
          Array.from({ length: 7 }, (_, index) => {
            const x = (index - 3) * 12 + (row % 2) * 6;
            return `<path d="M${x - 6} ${y - 5}h12v5q-1 6-6 8q-5-2-6-8z" fill="${(index + row) % 3 ? GOLD : "#ff9d2e"}"/>`;
          }).join(""),
        )
        .join("");
      return {
        front: `<clipPath id="brust-drache-form"><path d="M-30-32Q0-4 30-32L33-6Q28 18 0 30Q-28 18-33-6z"/></clipPath><path d="M-30-32Q0-4 30-32L33-6Q28 18 0 30Q-28 18-33-6z" fill="#c9661a"/><g clip-path="url(#brust-drache-form)" stroke="${ink}" stroke-width="1.8">${scales}</g><path d="M-30-32Q0-4 30-32L33-6Q28 18 0 30Q-28 18-33-6z" fill="none" ${line(ink)}/>${both(`<path d="M24-13L27-31L35-29L39-49L45-29L59-39L53-20L62-14Q42-19 24-13z" fill="${GOLD}" ${line(ink)}/><path d="M31-19Q42-24 51-20" fill="none" stroke="#c9661a" stroke-width="3.4" stroke-linecap="round"/>`)}<path d="M0-14L13-3L8 13H-8L-13-3z" fill="${ink}"/><path class="pulsen" style="--w:.45;--t:2.200s" d="M0-9L8-2L5 9H-5L-8-2z" fill="${glow}"/><path d="M-3-3L0-6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><g fill="${glow}" stroke="${ink}" stroke-width="1.600"><path class="steigen" style="--w:26px;--t:3s" d="M-20-12l3 6-3 5-3-5z"/><path class="steigen" style="--w:26px;--t:3s;--d:-1.500s" d="M20-8l3 6-3 5-3-5z"/></g>`,
      };
    },
  },
];
