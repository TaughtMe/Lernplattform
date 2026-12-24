import type { Addon } from "./types";

const GOLD = "#ffcf33";
const STEEL = "#c6cee3";

const line = (ink: string, width = 3) =>
  `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/** Schuhe und Füße. Ursprung: rechter Fuß am Boden; der Kern spiegelt für links. */
export const fuesse: readonly Addon[] = [
  {
    id: "fuesse-turnschuh",
    name: "Turnschuhe",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<path d="M-15-21L4-22C8-12 18-11 26-8C30-5 30 0 29 3H-15C-18-5-17-14-15-21z" fill="${glow}" ${line(ink)}/><path d="M17-11Q30-9 29 2H16Q13-5 17-11z" fill="#fff" ${line(ink, 2.4)}/><path d="M-10-2Q0-2 7-8" fill="none" stroke="#fff" stroke-width="4.400" stroke-linecap="round"/><path d="M1-15l7-4M6-10l6-4" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><path d="M-17 0H30V6H-17z" fill="#fff" ${line(ink, 2.4)}/><path class="pulsen" style="--t:1.600s" d="M-12 3H6" stroke="${glow}" stroke-width="3" stroke-dasharray="4 3"/>`,
    }),
  },
  {
    id: "fuesse-gummistiefel",
    name: "Gummistiefel",
    style: "suess",
    source: "start",
    draw: ({ ink }) => ({
      front: `<path d="M-14-26H8L9-11C19-12 28-8 28 3H-15z" fill="${GOLD}" ${line(ink)}/><path d="M-16-28H10V-20H-16z" fill="#fff0b3" ${line(ink, 2.6)}/><path d="M-8-15V-4" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/><path d="M-16 0H29V6H-16z" fill="#e08a1c" ${line(ink, 2.4)}/><g fill="#6cc8ff" ${line(ink, 1.8)}><path class="steigen" style="--w:14px;--t:2.600s" d="M22-10q5 6 0 8q-5-2 0-8z"/><path class="steigen" style="--w:16px;--t:2.600s;--d:-1.300s" d="M30-6q4 5 0 7q-4-2 0-7z"/></g>`,
    }),
  },
  {
    id: "fuesse-lochsocke",
    name: "Socken mit Loch",
    style: "suess",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: `<path d="M-13-25H7L8-10C20-12 28-7 28-1Q28 6 20 6H-8Q-16 5-15-4z" fill="#fff" ${line(ink)}/><path d="M-13-17H7M-14-9H8" stroke="${glow}" stroke-width="4.600"/><path d="M-15-4Q-7-4-6 5Q-15 5-15-4z" fill="${glow}"/><ellipse cx="22" cy="-2" rx="6" ry="6" fill="${ink}"/><g class="wippen" style="--o:0% 50%;--w:14deg;--t:1.800s"><path d="M19-6Q31-10 32-2Q31 5 19 2z" fill="${glow}" ${line(ink, 2.4)}/><path d="M27-5Q30-4 30-1" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></g>`,
    }),
  },
  {
    id: "fuesse-haende",
    name: "Handfüße",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const fingers = "M-7-12L-13 1M0-10L-2 2M7-11L10 2M10-15L22 0";
      return {
        front: `<g class="wippen" style="--o:0% 100%;--w:8deg;--t:1.600s"><path d="M8-19Q18-24 27-17" fill="none" ${line(ink, 13)}/><path d="M8-19Q18-24 27-17" fill="none" ${line(glow, 7.5)}/></g><path d="${fingers}" fill="none" ${line(ink, 13)}/><path d="M-11-24H9L15-14Q12-5 1-5Q-9-5-13-12z" fill="${glow}" ${line(ink)}/><path d="${fingers}" fill="none" ${line(glow, 7.5)}/><path d="M-13 1v1M-2 2v1M10 2v1M22 0v1" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M-12-29H10V-20H-12z" fill="#fff" ${line(ink, 2.6)}/>`,
      };
    },
  },
  {
    id: "fuesse-ente",
    name: "Entenfüße",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<path d="M-4-24V-6" ${line(ink, 13)}/><path d="M-4-24V-6" ${line("#ff9d2e", 7)}/><g class="wippen" style="--o:10% 100%;--w:4deg;--t:1.400s"><path d="M-12 5Q-14-6-4-9Q12-14 29-13Q24-8 31-4Q25 0 30 5Q8 7-12 5z" fill="#ff9d2e" ${line(ink)}/><path d="M-1-3Q12-8 22-9M0 0Q12-2 23-3M1 2H22" fill="none" stroke="#c9661a" stroke-width="2.600" stroke-linecap="round"/></g>`,
    }),
  },
  {
    id: "fuesse-puschen",
    name: "Monsterpuschen",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<path d="M-16 5L-18-3L-14-6L-16-13L-9-13L-6-19L0-15L6-22L10-16L17-18L19-11L26-10L25-4L31 0L28 5z" fill="${glow}" ${line(ink)}/><path d="M7-1H28L26 6H8z" fill="${ink}"/><path d="M10-1l3 5 3-5zM18-1l3 5 3-5z" fill="#fff"/><g class="blinzeln" style="--o:50% 50%;--t:4s"><circle cx="9" cy="-12" r="6" fill="#fff" ${line(ink, 2.4)}/><circle cx="21" cy="-11" r="5" fill="#fff" ${line(ink, 2.4)}/><circle cx="11" cy="-11" r="2.600" fill="${ink}"/><circle cx="22" cy="-10" r="2.200" fill="${ink}"/></g><path d="M-11-4l3 4 3-4M-6-11l3 4 3-4" fill="none" ${line(ink, 2.2)}/>`,
    }),
  },
  {
    id: "fuesse-rollschuh",
    name: "Rollschuhe",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => {
      const wheel = (x: number) =>
        `<g transform="translate(${x} -2)"><g class="drehen" style="--o:50% 50%;--t:1.600s"><circle r="8" fill="${GOLD}" ${line(ink, 2.6)}/><path d="M0-5V5" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g>`;
      return {
        front: `<path d="M-14-28H6L8-18C17-19 27-16 27-8H-15z" fill="#fff" ${line(ink)}/><path d="M-14-28H6L7-22H-14z" fill="${glow}" ${line(ink, 2.4)}/><path d="M1-18l7-2M4-14l8-2" stroke="${glow}" stroke-width="3.200" stroke-linecap="round"/><path d="M-16-10H28V-4H-16z" fill="${plate}" ${line(ink, 2.4)}/><path d="M28-9L33-3L28-1z" fill="${glow}" ${line(ink, 2.2)}/>${wheel(-7)}${wheel(19)}`,
      };
    },
  },
  {
    id: "fuesse-feder",
    name: "Sprungfedern",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<path d="M-9-14L17-9L-9-5L17 0" fill="none" ${line(ink, 8.5)}/><path d="M-9-14L17-9L-9-5L17 0" fill="none" ${line(STEEL, 4)}/><path d="M-15 1H24V6H-15z" fill="${glow}" ${line(ink, 2.4)}/><g class="schweben" style="--w:3px;--t:.900s"><path d="M-14-33H4Q8-26 20-26Q27-24 26-17H-15z" fill="${glow}" ${line(ink)}/><path d="M-10-26H-2M1-29l6 4" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><path d="M-16-20H28V-15H-16z" fill="#fff" ${line(ink, 2.4)}/></g>`,
    }),
  },
  {
    id: "fuesse-krallen",
    name: "Greifvogelkrallen",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const toes = "M-3-11L-9-3M0-12Q13-17 20-6M1-10L8-1";
      return {
        front: `<path d="${toes}" fill="none" ${line(ink, 14)}/><g fill="#fff" ${line(ink, 2.2)}><path d="M-13-5Q-19 0-17 6Q-10 6-6 0z"/><path d="M4 1Q7 7 14 6Q15 1 12-3z"/></g><g class="wippen" style="--o:0% 0%;--w:8deg;--t:2.200s"><path d="M16-3Q22 7 30 5Q31-4 24-9z" fill="#fff" ${line(ink, 2.2)}/></g><path d="${toes}" fill="none" ${line(GOLD, 8.5)}/><path d="M8-15l1 5M14-13l-2 4" stroke="#c9661a" stroke-width="2.400" stroke-linecap="round"/><path d="M-13-28L-7-24L-2-29L3-24L10-28L8-13L3-16L-2-11L-6-16L-11-12z" fill="${glow}" ${line(ink)}/>`,
      };
    },
  },
  {
    id: "fuesse-eisen",
    name: "Eisenschuhe",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      front: `<path d="M-15-12H8L20-9L32 4H-15z" fill="${STEEL}" ${line(ink)}/><path d="M6-12Q2-4 7 4M15-10Q11-3 16 4" fill="none" ${line(ink, 2.4)}/><path d="M-14-27H7L10-11Q-2-6-16-11z" fill="${plate}" ${line(ink)}/><path d="M-14-22H8" stroke="${GOLD}" stroke-width="4"/><path d="M-11-3H0" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/><path d="M-16 1H32V6H-16z" fill="${plate}" ${line(ink, 2.4)}/><path class="pulsen" style="--w:.5;--t:2.400s" d="M-3-18L2-13L-3-8L-8-13z" fill="${glow}" stroke="${ink}" stroke-width="2"/>`,
    }),
  },
  {
    id: "fuesse-rakete",
    name: "Raketenstiefel",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink, plate }) => ({
      front: `<g class="flattern" style="--o:50% 50%;--w:.75;--t:.800s"><path d="M-11 3H5Q5 9-3 17Q-11 9-11 3z" fill="#ff7a2e" ${line(ink, 2.2)}/><path d="M-7 3H1Q1 7-3 11Q-7 7-7 3z" fill="${GOLD}"/></g><path d="M-14-27H7L9-13C20-13 28-8 29 1H-15z" fill="#fff" ${line(ink)}/><path d="M17-12Q28-9 29 1H15Q12-7 17-12z" fill="${glow}" ${line(ink, 2.4)}/><path d="M-14-27H7L8-20H-14z" fill="${glow}" ${line(ink, 2.4)}/><path d="M-13-13L-22-3V4L-11 0z" fill="${glow}" ${line(ink, 2.4)}/><circle cx="-2" cy="-10" r="4.600" fill="#6cc8ff" ${line(ink, 2.4)}/><path d="M-15-1H30V4H-15z" fill="${plate}" ${line(ink, 2.4)}/>`,
    }),
  },
  {
    id: "fuesse-fluegel",
    name: "Goldene Flügelschuhe",
    style: "cool",
    source: "legende",
    draw: ({ glow, ink }) => ({
      front: `<path d="M-15-20L4-22C8-12 20-12 32-15C33-6 29 1 26 4H-15C-18-4-17-13-15-20z" fill="${GOLD}" ${line(ink)}/><path d="M-16 0H28L26 6H-16z" fill="#fff" ${line(ink, 2.4)}/><path d="M8-9Q18-6 28-10" fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><g class="wippen" style="--o:0% 100%;--w:9deg;--t:1.300s"><path d="M-8-4C-14-22-6-34 10-38C9-33 8-31 6-29L15-29C13-24 11-22 8-20L14-18C10-10 2-5-8-4z" fill="#fff" ${line(ink, 2.6)}/><path d="M-3-10Q-3-22 4-27M1-10Q4-16 8-19" fill="none" stroke="${glow}" stroke-width="3" stroke-linecap="round"/></g><path class="funkeln" style="--o:50% 50%" d="M27-28l2.500 5.500 5.500 2.500-5.500 2.500-2.500 5.500-2.500-5.500-5.500-2.500 5.500-2.500z" fill="${glow}" stroke="${ink}" stroke-width="1.800"/>`,
    }),
  },
];
