import type { Addon } from "./types";

const GOLD = "#ffcf33";
const STEEL = "#c6cee3";

const line = (ink: string, width = 3) =>
  `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/** Handschuhe. Ursprung: rechte Hand; der Kern spiegelt für die linke. */
export const haende: readonly Addon[] = [
  {
    id: "haende-boxhandschuh",
    name: "Boxhandschuhe",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 0%;--w:5deg;--t:1.800s"><path d="M-12-15H12V-5C23-6 26 4 22 14C17 26-13 26-19 13C-23 3-19-6-12-6z" fill="${glow}" ${line(ink)}/><path d="M22 14C17 26-13 26-19 13Q2 20 22 6z" fill="${ink}" opacity=".18"/><path d="M-13-17H13V-6H-13z" fill="#fff" ${line(ink)}/><path d="M-5-14l10 5M5-14l-10 5" ${line(ink, 2)}/><path d="M-14 5Q-6-3-1 8" fill="none" ${line(ink)}/><path d="M9 0Q16 1 16 7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></g>`,
    }),
  },
  {
    id: "haende-fingerlos",
    name: "Nietenhandschuhe",
    style: "cool",
    source: "start",
    draw: ({ glow, ink, plane }) => ({
      front: `<path d="M-10 6L-15 17M-3 8L-4 22M5 8L6 22M11 4L16 16M-14-2L-21 5" ${line(ink, 12)}/><path d="M-10 6L-15 17M-3 8L-4 22M5 8L6 22M11 4L16 16M-14-2L-21 5" ${line(glow, 6.5)}/><path d="M-12-17H12L18 4L11 12Q0 16-11 12L-20 2z" fill="${plane}" ${line(ink)}/><path d="M-12-13H12" stroke="${glow}" stroke-width="5"/><path d="M-11 10Q0 14 11 10" fill="none" stroke="${glow}" stroke-width="3.400" stroke-linecap="round"/><g fill="#fff" ${line(ink, 1.8)}><path d="M-10-5l4.500 5-4.500 5-4.500-5z"/><path class="pulsen" style="--w:.5;--t:2.600s" d="M0-5l5 6-5 5-5-5z"/><path d="M10-5l4.500 5-4.500 5-4.500-5z"/></g>`,
    }),
  },
  {
    id: "haende-faeustling",
    name: "Strickfäustlinge",
    style: "suess",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: `<path d="M-10-4C-22-6-25 4-19 9Q-14 13-9 9z" fill="${glow}" ${line(ink)}/><path d="M-12-7H14Q21 6 15 17Q2 28-10 17Q-15 6-12-7z" fill="${glow}" ${line(ink)}/><path d="M-12 1l4.500 4 4.500-4 4.500 4 4.500-4 4.500 4 6-4" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M-8 13l5-3 5 3 5-3 5 3" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="-15" y="-17" width="31" height="11" rx="5" fill="#fff" ${line(ink)}/><path d="M-7-14v5M1-14v5M9-14v5" ${line(ink, 1.8)}/><g class="wippen" style="--o:0% 0%;--w:12deg;--t:2.600s"><path d="M15-10Q22-9 21-3" fill="none" ${line(ink, 2.4)}/><circle cx="21" cy="1" r="5" fill="#fff" ${line(ink, 2.4)}/></g>`,
    }),
  },
  {
    id: "haende-spuelhandschuh",
    name: "Spülhandschuhe",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<path d="M-12-17H12L14 1C24-4 28 5 20 11L13 16L11 25Q8 28 5 24L4 18L2 27Q-1 30-4 26L-4 18L-8 25Q-12 27-13 22L-14 4z" fill="#ff7fb0" ${line(ink)}/><path d="M-15-21H15V-12H-15z" fill="#ffd0e2" ${line(ink)}/><path d="M-8-6L-8 6" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><g fill="#d9f4ff" ${line(ink, 2)}><circle class="steigen" style="--w:30px;--t:3.200s" cx="17" cy="-2" r="5"/><circle class="steigen" style="--w:26px;--t:3.200s;--d:-1.600s" cx="-17" cy="6" r="4"/></g><g fill="#d9f4ff" ${line(ink, 2)}><circle cx="6" cy="3" r="5"/><circle cx="-1" cy="8" r="4"/></g>`,
    }),
  },
  {
    id: "haende-katzenpfote",
    name: "Katzenpfoten",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 0%;--w:6deg;--t:2.200s"><path d="M-12-17H12L15-6C24-3 24 8 19 13C18 22 9 24 6 20Q0 26-6 20C-9 24-18 22-19 13C-24 8-24-3-15-6z" fill="#fff" ${line(ink)}/><path d="M-12-17H12L14-9L7-12L0-8L-7-12L-14-9z" fill="${glow}"/><path d="M-9 5Q-8-3 0-4Q8-3 9 5Q5 10 0 7Q-5 10-9 5z" fill="#ff8fb3" ${line(ink, 2)}/><g fill="#ff8fb3" ${line(ink, 1.6)}><circle cx="-14" cy="7" r="3.600"/><circle cx="-6" cy="14" r="3.600"/><circle cx="6" cy="14" r="3.600"/><circle cx="14" cy="7" r="3.600"/></g></g>`,
    }),
  },
  {
    id: "haende-sockenpuppe",
    name: "Sockenpuppen",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 0%;--w:8deg;--t:2.400s"><path d="M-11-20H11L13-8C23-4 24 8 20 16Q0 30-20 16C-24 8-23-4-13-8z" fill="${glow}" ${line(ink)}/><path d="M-12-20H12V-12H-12z" fill="#fff" ${line(ink, 2.6)}/><path d="M-19 9Q0 17 19 9Q17 24 0 24Q-17 24-19 9z" fill="${ink}"/><path d="M-9 22Q0 14 9 22Q0 26-9 22z" fill="#ff4b5c"/><g fill="#fff" ${line(ink, 2.4)}><circle cx="-8" cy="0" r="7.500"/><circle cx="9" cy="1" r="6"/></g><circle cx="-6" cy="2" r="3" fill="${ink}"/><circle cx="8" cy="-1" r="2.600" fill="${ink}"/></g><path d="M-6-20Q-9-27-4-28M0-20V-29M6-20Q9-27 4-28" fill="none" stroke="${GOLD}" stroke-width="3.400" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "haende-werwolf",
    name: "Werwolfpranken",
    style: "grusel",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<g class="wippen" style="--o:50% 0%;--w:4deg;--t:3s"><g fill="#fff" ${line(ink, 2.4)}><path d="M-20 8L-20 27L-9 13z"/><path d="M-9 12L-5 31L3 13z"/><path d="M3 12L9 30L15 11z"/><path d="M13 8L23 23L22 3z"/></g><path d="M-14-20L-8-15L-3-22L2-15L9-21L12-12L20-11L17-4L24 1L20 11Q16 17 11 12Q6 20 1 14Q-5 20-9 13Q-16 18-20 10L-23 1L-17-3L-21-11L-13-12z" fill="#8a5a3c" ${line(ink)}/><path d="M-9-7l3 5 3-5M3-5l3 5 3-5M-12 3l3 4 3-4" fill="none" stroke="#d29a6a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    }),
  },
  {
    id: "haende-tentakel",
    name: "Tentakelhände",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const arm = (d: string, dots: string, style: string) =>
        `<g class="wippen" style="--o:50% 50%;${style}"><path d="${d}" fill="none" ${line(ink, 14)}/><path d="${d}" fill="none" ${line(glow, 8.5)}/><path d="${dots}" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/></g>`;
      return {
        front: `${arm("M-8 0C-20 6-10 16-20 22", "M-14 6h.1M-15 13h.1M-18 20h.1", "--o:100% 0%;--w:8deg;--t:2.600s")}${arm("M8 0C22 4 12 14 22 20", "M14 4h.1M16 11h.1M20 18h.1", "--o:0% 0%;--w:8deg;--t:2.600s;--d:-1s")}<path d="M0 0C-5 10 6 16 0 26" fill="none" ${line(ink, 14)}/><path d="M0 0C-5 10 6 16 0 26" fill="none" ${line(glow, 8.5)}/><path d="M-1 10h.1M2 17h.1M1 24h.1" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/><path d="M-13-16H13L15 1Q0 9-15 1z" fill="${glow}" ${line(ink)}/><path d="M-13-16H13V-8H-13z" fill="#fff" ${line(ink, 2.6)}/>`,
      };
    },
  },
  {
    id: "haende-eisen",
    name: "Eisenhandschuhe",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      front: `<path d="M-15 4V16M-5 6V21M5 6V21M15 4V16" ${line(ink, 12)}/><path d="M-15 4V16M-5 6V21M5 6V21M15 4V16" ${line(STEEL, 6.5)}/><path d="M-19 11h8M-9 14h8M1 14h8M11 11h8" ${line(ink, 2)}/><path d="M-13-6H13L20 7Q0 13-20 7z" fill="${STEEL}" ${line(ink)}/><path d="M-20-20H20L13-5H-13z" fill="${plate}" ${line(ink)}/><path d="M-16-15H16" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/><path class="pulsen" style="--w:.5;--t:2.400s" d="M0-3L5 2L0 7L-5 2z" fill="${glow}" stroke="${ink}" stroke-width="2"/>`,
    }),
  },
  {
    id: "haende-greifer",
    name: "Robotergreifer",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink, plate }) => ({
      front: `<g class="wippen" style="--o:80% 0%;--w:9deg;--t:2.200s"><path d="M-4 2L-20 5L-22 18L-9 30L-6 22L-13 15L-11 10L-2 11z" fill="${STEEL}" ${line(ink)}/></g><g class="wippen" style="--o:20% 0%;--w:-9deg;--t:2.200s"><path d="M4 2L20 5L22 18L9 30L6 22L13 15L11 10L2 11z" fill="${STEEL}" ${line(ink)}/></g><path d="M-12-20H12L16-4L10 7H-10L-16-4z" fill="${plate}" ${line(ink)}/><path d="M-12-14H12" stroke="${GOLD}" stroke-width="5"/><circle cy="0" r="7" fill="${ink}" stroke="#fff" stroke-width="2.400"/><circle cy="0" r="3.600" fill="${glow}"/>`,
    }),
  },
  {
    id: "haende-flammen",
    name: "Flammenfäuste",
    style: "grusel",
    source: "legende",
    draw: ({ glow, ink }) => ({
      front: `<g class="flattern" style="--o:50% 100%;--w:.86;--t:1.100s"><path d="M-22 12C-30-4-20-12-22-26C-14-22-12-16-11-12C-10-24-3-28-2-38C7-30 8-22 8-14C12-18 15-22 15-29C26-16 29 0 22 12z" fill="${glow}" ${line(ink)}/><path d="M-14 8C-19-4-12-8-12-14C-6-10-5-6-4-3C-3-12 0-15 1-21C6-14 6-8 7-2C10-5 12-8 13-13C19-4 19 2 14 8z" fill="${GOLD}"/></g><path d="M-16-3H14Q23 0 21 10L16 21Q0 27-15 21L-20 8z" fill="${GOLD}" ${line(ink)}/><path d="M-7 1V10M2 1V10M11 1V10" ${line(ink, 2.6)}/><path d="M-14 14L1 13" ${line(ink, 13)}/><path d="M-14 14L1 13" ${line("#ffb52e", 7.5)}/>`,
    }),
  },
];
