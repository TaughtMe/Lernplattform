import type { Addon } from "./types";

/** Standplätze. Ursprung: Boden Mitte; das Wesen steht auf y = 0, Breite rund 140. */
export const stand: readonly Addon[] = [
  {
    id: "stand-tintenpfuetze",
    name: "Tintenpfütze",
    style: "grusel",
    source: "start",
    draw: ({ glow, ink, plane }) => ({
      behind: `<path d="M-84 2C-84-10-50-12-30-10C-6-16 40-14 58-9C86-10 92 4 70 9C40 16-50 17-70 11C-80 10-85 8-84 2z" fill="${ink}" stroke="${plane}" stroke-width="3"/><g fill="none" stroke="${glow}" stroke-width="2.500"><ellipse class="funkeln" style="--t:3.600s" cx="-54" cy="1" rx="18" ry="5"/><ellipse class="funkeln" style="--t:3.600s;--d:-1.800s" cx="56" cy="1" rx="17" ry="5"/></g>`,
      front: `<path d="M-34 11Q-10 14 18 12" fill="none" stroke="${glow}" stroke-width="2.500" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "stand-buecherstapel",
    name: "Bücherstapel",
    style: "cool",
    source: "start",
    draw: ({ glow, ink }) => ({
      behind: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-78 5H74V16.500H-78z" fill="#e4495b"/><path d="M-60 9H74V13H-60z" fill="#fff" stroke-width="1.500"/><path d="M-58-10H58L70-1H-70z" fill="#5b93f0"/><path d="M-70-1H70V6H-70z" fill="#2f63c4"/></g><path d="M-54 .500V4.500M-46 .500V4.500M46 .500V4.500M54 .500V4.500" stroke="#ffcf33" stroke-width="3.500"/><g class="wippen" style="--o:50% 0%;--w:7deg"><path d="M26 9H36V17.500L31 14L26 17.500z" fill="${glow}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/></g>`,
    }),
  },
  {
    id: "stand-skateboard",
    name: "Skateboard",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => {
      const wheel = (x: number) =>
        `<path d="M${x - 9} 7H${x + 9}" stroke="${plate}" stroke-width="5"/><circle cx="${x}" cy="11" r="6" fill="#fff" stroke="${ink}" stroke-width="2.500"/><g class="drehen" style="--t:1.400s"><circle cx="${x}" cy="11" r="3" fill="${ink}"/><path d="M${x - 4} 11H${x + 4}" stroke="${ink}" stroke-width="2"/></g>`;
      return {
        behind: `<g stroke-linecap="round"><path class="fliessen" style="--t:1.200s;--w:-34" d="M-84 14H84" stroke="${plate}" stroke-width="3" stroke-dasharray="16 18"/><path d="M-82-9C-72-9-70-3-58-3H58C70-3 72-9 82-9C82 2 72 5 58 5H-58C-72 5-82 2-82-9z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-79-8C-71-7-69-1.500-58-1.500H58C69-1.500 71-7 79-8" fill="none" stroke="${ink}" stroke-width="4"/>${wheel(-46)}${wheel(46)}</g><path d="M-22 4L-16 1H-8L-14 4zM-4 4L2 1H10L4 4zM14 4L20 1H28L22 4z" fill="#fff"/>`,
      };
    },
  },
  {
    id: "stand-gewitterwolke",
    name: "Donnerwolke",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      behind: `<path d="M-70 10C-90 8-88-8-70-7C-64-16-44-16-38-9C-24-16-6-15 0-9C10-16 32-16 40-9C50-16 66-14 70-6C88-7 90 8 72 10z" fill="#7f8dc0" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`,
      front: `<g class="schweben" style="--w:2px;--t:4s"><path d="M-74 10C-82 4-70-3-62 2C-54-5-40-3-37 3C-28-2-14-1-11 4C-2-1 12-1 15 4C24-2 36-2 40 3C48-4 60-3 63 2C72-2 82 4 74 10Q0 14-74 10z" fill="#b9c4ea" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-60 5Q-53 1-47 4M-6 7Q0 3 7 6M46 6Q52 1 58 5" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></g><g class="pulsen" style="--w:.4;--t:2.600s" fill="${glow}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path d="M-34 1H-22L-26 7H-19L-34 17.500L-30 10H-38z"/><path d="M30 1H42L38 7H45L30 17.500L34 10H26z"/></g>`,
    }),
  },
  {
    id: "stand-spiegelei",
    name: "Riesen-Spiegelei",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => {
      const yolk = (x: number, delay: string) =>
        `<g class="flattern" style="--w:.92;--t:2.200s;--d:${delay}"><path d="M${x - 19} 3C${x - 19}-11 ${x + 19}-11 ${x + 19} 3C${x + 17} 10 ${x - 17} 10 ${x - 19} 3z" fill="#ffb81f" stroke="${ink}" stroke-width="2.500"/><path d="M${x - 11}-1Q${x - 7}-5 ${x}-5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
      return {
        behind: `<path d="M-86 4C-90-6-70-11-54-8C-40-15-14-13-4-9C14-15 40-13 50-9C72-13 92-4 84 5C80 13 56 10 44 14C24 18 8 12-8 15C-30 18-44 11-58 13C-76 14-84 11-86 4z" fill="#fff" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-76 8C-62 8-52 7-40 10C-24 13-14 9 0 10C16 9 30 13 46 9C60 7 70 8 78 5" fill="none" stroke="#e7d3b0" stroke-width="3" stroke-linecap="round"/>${yolk(-53, "0s")}${yolk(53, "-1.100s")}`,
      };
    },
  },
  {
    id: "stand-augenschleim",
    name: "Augenschleim",
    style: "grusel",
    source: "truhe",
    draw: ({ ink }) => {
      const eye = (x: number, y: number, r: number, delay: number) =>
        `<g class="blinzeln" style="--t:${4 + delay}s;--d:-${delay * 2}s"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.8}" fill="#fff" stroke="${ink}" stroke-width="2.200"/><circle cx="${x - Math.sign(x) * r * 0.2}" cy="${y}" r="${r * 0.42}" fill="${ink}"/></g>`;
      return {
        behind: `<path d="M-82 3C-88-8-66-12-52-8C-36-14-10-12 2-9C20-14 42-13 54-8C74-12 90-4 82 5C80 12 72 9 66 13C58 17 52 10 40 12C26 16 18 11 4 13C-10 17-22 10-36 13C-50 17-56 10-66 12C-76 13-80 9-82 3z" fill="#6fd64c" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-70-3Q-62-7-54-5M20-9Q30-11 38-9" fill="none" stroke="#d8ffbf" stroke-width="3" stroke-linecap="round"/>${eye(-62, 3, 9, 1)}${eye(66, 1, 7.5, 2)}`,
        front: `${eye(-34, 9, 5, 1.5)}${eye(46, 7, 8, 0.5)}${eye(8, 9, 6, 2.5)}`,
      };
    },
  },
  {
    id: "stand-showbuehne",
    name: "Showbühne",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink, plane, plate }) => ({
      behind: `<path d="M-80-1V7C-80 20 80 20 80 7V-1z" fill="${plane}" stroke="${ink}" stroke-width="3"/><ellipse cy="-1" rx="80" ry="9.500" fill="${plate}" stroke="${ink}" stroke-width="3"/><ellipse class="pulsen" style="--w:.5" cy="-1" rx="68" ry="6.500" fill="none" stroke="${glow}" stroke-width="3"/><path d="M-77 8C-66 17.500 66 17.500 77 8" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><path class="fliessen" style="--w:-24;--t:1.600s" d="M-76 8.500C-64 17 64 17 76 8.500" fill="none" stroke="${glow}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>`,
    }),
  },
  {
    id: "stand-sternenportal",
    name: "Sternenportal",
    style: "cool",
    source: "legende",
    draw: ({ glow, ink }) => {
      const spark = (x: number, y: number, delay: string) =>
        `<path class="steigen" style="--w:26px;--t:3.200s;--d:${delay}" d="M${x} ${y - 6}l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffe89a" stroke="${ink}" stroke-width="1.200"/>`;
      return {
        behind: `<ellipse cy="3" rx="84" ry="13" fill="#ffcf33" stroke="${ink}" stroke-width="3"/><ellipse cy="3" rx="70" ry="8.500" fill="#24104f" stroke="${ink}" stroke-width="2.500"/><g fill="none" stroke-linecap="round"><ellipse class="fliessen" style="--w:-46;--t:3s" cy="3" rx="59" ry="6" stroke="${glow}" stroke-width="3" stroke-dasharray="30 16"/><ellipse cy="3.500" rx="40" ry="3.500" stroke="#b69bff" stroke-width="2.500" stroke-dasharray="20 12"/></g><path d="M-81 3h7M74 3h7M-46 13.500l3-1.500M46 13.500l-3-1.500M0 15.500v-2" stroke="${ink}" stroke-width="2.500" stroke-linecap="round"/>`,
        front: `${spark(-70, 0, "0s")}${spark(72, -2, "-1.100s")}${spark(-52, 6, "-2.200s")}`,
      };
    },
  },
];
