import type { Addon } from "./types";

const line = (ink: string, width = 3) =>
  `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/** Linke Hand. Ursprung: Griff; ein Schild liegt mittig darauf. Nichts wird gespiegelt. */
export const links: readonly Addon[] = [
  {
    id: "links-heftschild",
    name: "Heftschild",
    style: "cool",
    source: "start",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      front: `<g transform="translate(0 ${[0, -2, -12][size - 1]!})"><g class="wippen" style="--w:2.500deg;--t:3.2s">${
        [
          `<path d="M-15-18H15V12L0 21L-15 12z" fill="${glow}" ${line(ink)}/><path d="M-8-10H8V2H-8z" fill="#fff" ${line(ink, 2.4)}/><path d="M-4-4H4" ${line(ink, 2.2)}/>`,
          `<path d="M-23-28H19L25-22V14Q22 28 0 36Q-20 29-23 14z" fill="${glow}" ${line(ink)}/><path d="M19-28V-22H25z" fill="#fff" ${line(ink, 2.4)}/><path d="M-13-17H13V1H-13z" fill="#fff" ${line(ink, 2.6)}/><path d="M-8-11H8M-8-5H2" ${line(ink, 2.4)}/><path d="M-12 12L0 20L12 12" fill="none" ${line("#fff", 4)}/><path d="M-27-19H-19M-27-8H-19M-27 3H-19M-27 14H-19" ${line(ink, 6)}/><path d="M-27-19H-19M-27-8H-19M-27 3H-19M-27 14H-19" ${line("#fff", 2.4)}/>`,
          `<path d="M-32-38L0-46L32-38V12Q28 32 0 44Q-28 32-32 12z" fill="#fff" ${line(ink, 3.4)}/><path d="M-29-29L0-37L29-29M-28 16Q-24 28 0 38Q24 28 28 16" fill="none" ${line("#9aa3cf", 2.4)}/><path d="M-27-30L0-37L27-30V10Q24 26 0 35Q-24 26-27 10z" fill="${glow}" ${line(ink)}/><path d="M-33-39L-17-42L-33-21zM33-39L17-42L33-21z" fill="#ffcf33" ${line(ink)}/><path d="M-17-24H17V-7H-17z" fill="#fff" ${line(ink, 2.6)}/><path d="M-11-18H11M-11-12H4" ${line(ink, 2.4)}/><path d="M0-3L4.500 6L14 7.500L7 14L9 24L0 19L-9 24L-7 14L-14 7.500L-4.500 6z" fill="#ffcf33" ${line(ink, 2.6)}/><path class="pulsen" style="--w:0" d="M0 1L3 8L0 14L-3 8z" fill="#fff"/>`,
        ][size - 1]!
      }</g></g>`,
    }),
  },
  {
    id: "links-ranzenschild",
    name: "Ranzenschild",
    style: "cool",
    source: "start",
    draw: ({ glow, ink, plane }) => ({
      front: `<g class="wippen" style="--o:50% 0%;--w:4deg;--t:2.8s"><path d="M-9-30Q-9-42 0-42Q9-42 9-30" fill="none" ${line(ink, 8)}/><path d="M-9-30Q-9-42 0-42Q9-42 9-30" fill="none" ${line("#fff", 2.6)}/><path d="M-25-20Q-25-33-12-33H12Q25-33 25-20V24Q25 31 18 31H-18Q-25 31-25 24z" fill="${glow}" ${line(ink)}/><path d="M-18 9H18V26H-18z" fill="${plane}" ${line(ink, 2.6)}/><path d="M-12 14H12" ${line("#fff", 2.6)} stroke-dasharray="3 5"/><path d="M-25-20Q-25-33-12-33H12Q25-33 25-20V-6Q12 5 0 5Q-12 5-25-6z" fill="#fff" ${line(ink)}/><path d="M-16-24L16-24M-17-16H17" ${line(glow, 4)}/><path d="M-6-3H6V11H-6z" fill="#ffcf33" ${line(ink, 2.6)}/><path d="M0 2V6" ${line(ink, 2.6)}/></g>`,
    }),
  },
  {
    id: "links-pausenbrot",
    name: "Pausenbrotschild",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<g class="wippen" style="--w:4deg;--t:2.6s"><path d="M-25-2L-29 6L-22 11L-26 19L-17 22L-15 31L-5 28L2 35L9 28L19 30L20 21L29 18L24 9L30 1L22-6z" fill="#63d14a" ${line(ink)}/><path d="M-22 8L22 4L25 16L-20 22z" fill="#ffcf33" ${line(ink, 2.6)}/><path d="M-22-10C-32-18-26-33-12-33C-4-33-4-33 4-33Q6-26 12-27Q12-19 20-20Q20-13 26-13Q25-10 22-9V15Q22 22 15 22H-15Q-22 22-22 15z" fill="#d98a3d" ${line(ink)}/><path d="M-15-12C-23-18-18-26-11-26H0Q4-20 8-20Q9-13 16-13V12Q16 16 12 16H-11Q-15 16-15 12z" fill="#ffe2ad"/><g class="blinzeln" style="--t:4s"><circle cx="-8" cy="-5" r="3.800" fill="${ink}"/><circle cx="8" cy="-5" r="3.800" fill="${ink}"/><circle cx="-9.300" cy="-6.300" r="1.300" fill="#fff"/><circle cx="6.700" cy="-6.300" r="1.300" fill="#fff"/></g><path d="M-6 4Q0 12 6 4z" fill="${ink}" ${line(ink, 2.4)}/><path d="M-13 3h1M12 3h1" ${line("#ff7d8e", 5)}/></g>`,
    }),
  },
  {
    id: "links-taschenrechner",
    name: "Rechnerschild",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plane }) => ({
      front: `<g class="schweben" style="--w:3px;--t:3s"><path d="M-25-32Q0-42 25-32V16Q22 28 0 37Q-22 28-25 16z" fill="${plane}" ${line(ink, 6)}/><path d="M-25-32Q0-42 25-32V16Q22 28 0 37Q-22 28-25 16z" fill="${plane}" ${line("#dfe6f5")}/><path d="M-18-27H18V-9H-18z" fill="#c8f5a4" ${line(ink, 2.6)}/><path d="M-12-22V-18H-4M-4-23V-13M3-22H11V-18H3V-14H11" fill="none" ${line(ink, 2.8)}/><g ${line(ink, 2.4)}><path d="M-18-3H-8V6H-18zM-5-3H5V6H-5zM-18 10H-8V19H-18zM-5 10H5V19H-5z" fill="#fff"/><path d="M8-3H18V6H8z" fill="#ffcf33"/></g><path class="pulsen" style="--t:1.800s" d="M8 10H18V19H8z" fill="${glow}" ${line(ink, 2.4)}/><path d="M11 13H15M11 16H15" ${line(ink, 1.8)}/><path d="M-6 25H6" ${line(glow, 4)}/></g>`,
    }),
  },
  {
    id: "links-pausenuhr",
    name: "Pausenuhr",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<circle r="29" fill="${glow}" ${line(ink)}/><circle r="21" fill="#fff" ${line(ink)}/><path d="M0-17V-14M0 17V14M-17 0H-14M17 0H14" ${line(ink, 3.4)}/><path d="M0 0L12-12A17 17 0 0 1 17 0z" fill="#ffcf33"/><g class="drehen" style="--t:24s"><circle r="13" fill="none"/><path d="M0 0V-9" ${line(ink, 4.4)}/></g><g class="drehen" style="--t:6s"><circle r="16" fill="none"/><path d="M0 3V-13" ${line("#ff4d5e", 3)}/></g><circle r="3.400" fill="${ink}"/><g fill="#fff" ${line(ink, 2)}><circle cx="-18" cy="-18" r="3"/><circle cx="18" cy="-18" r="3"/><circle cx="-18" cy="18" r="3"/><circle cx="18" cy="18" r="3"/></g>`,
    }),
  },
  {
    id: "links-palette",
    name: "Palettenschild",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<g class="wippen" style="--w:4deg;--t:3s"><path d="M-6-32C16-36 32-20 30 2C28 24 10 34-8 32C-20 30-20 20-13 14C-7 8-12 2-19 4C-29 6-31-4-28-13C-24-24-16-31-6-32z" fill="#f4d2a0" ${line(ink)}/><g ${line(ink, 2.6)}><circle cx="-15" cy="-13" r="6" fill="#ff4d5e"/><circle cx="1" cy="-21" r="6" fill="#ffcf33"/><circle cx="16" cy="-12" r="6" fill="#2fd18b"/><circle cx="19" cy="5" r="6" fill="#3d8bff"/><circle cx="8" cy="19" r="6" fill="#a45cff"/></g></g><path class="fallen" style="--w:18px;--t:3s" d="M8 22C12 28 13 30 13 33A5 5 0 0 1 3 33C3 30 4 28 8 22z" fill="#a45cff" ${line(ink, 2)}/>`,
    }),
  },
  {
    id: "links-monsterbuch",
    name: "Bissiges Buch",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      front: `<g transform="translate(0 ${[0, -10, -20][size - 1]!})"><g class="wippen" style="--w:3deg;--t:2.4s">${
        [
          `<path d="M-17-20H17V20H-17z" fill="#7b3ff2" ${line(ink)}/><path d="M17-1L8-4L4 3L-1-3L-6 3L-10-3L-17 0V8L-10 6L-6 11L-1 6L4 11L8 6L17 8z" fill="#fff" ${line(ink, 2.4)}/><circle cy="-11" r="6" fill="${glow}" ${line(ink, 2.4)}/><circle cy="-11" r="2.400" fill="${ink}"/>`,
          `<path d="M-25 3L25 3L23 31H-22z" fill="#7b3ff2" ${line(ink)}/><path d="M-22 4H23V12H-22z" fill="${ink}"/><path d="M-22 4L-17-4L-12 4zM-22 20L-16 9L-10 20L-4 9L2 20L8 9L14 20L19 9L23 20z" fill="#fff" ${line(ink, 2.4)}/><g class="wippen" style="--o:0% 100%;--w:3deg;--t:1.4s"><path d="M-25-31H25V0H-25z" fill="#7b3ff2" ${line(ink)}/><path d="M-24 0L-18 10L-12 0L-6 10L0 0L6 10L12 0L18 10L24 0z" fill="#fff" ${line(ink, 2.4)}/><circle cx="-10" cy="-16" r="8" fill="${glow}" ${line(ink, 2.6)}/><circle cx="11" cy="-16" r="6" fill="${glow}" ${line(ink, 2.6)}/><circle cx="-9" cy="-15" r="3" fill="${ink}"/><circle cx="11" cy="-15" r="2.400" fill="${ink}"/></g><path d="M-3 24C-3 34 9 32 8 42Q0 44-6 36L-9 24z" fill="#ff5f7d" ${line(ink, 2.4)}/>`,
          `<path d="M-32 6H32L30 38H-28z" fill="#7b3ff2" ${line(ink, 3.4)}/><path d="M-28 4H30V18H-28z" fill="${ink}"/><path d="M-28 28L-21 13L-14 28L-7 14L0 28L7 14L14 28L21 13L28 28z" fill="#fff" ${line(ink, 2.6)}/><g class="wippen" style="--o:0% 100%;--w:3deg;--t:1.6s"><path d="M-30-38L-36-52L-18-42zM30-38L36-52L18-42z" fill="#ffcf33" ${line(ink)}/><path d="M-32-40H32V0H-32z" fill="#7b3ff2" ${line(ink, 3.4)}/><path d="M-32-40H-20L-32-26zM32-40H20L32-26z" fill="#ffcf33" ${line(ink, 2.6)}/><path d="M-30 0L-23 15L-16 0L-9 12L-2 0L5 12L12 0L20 15L28 0z" fill="#fff" ${line(ink, 2.6)}/><path d="M-17-19Q0-38 17-19Q0-3-17-19z" fill="${glow}" ${line(ink)}/><path d="M0-28Q5-19 0-10Q-5-19 0-28z" fill="${ink}"/><circle cx="-24" cy="-12" r="3.600" fill="${glow}" ${line(ink, 2)}/><circle cx="24" cy="-12" r="3.600" fill="${glow}" ${line(ink, 2)}/></g><path d="M-6 31C-6 42 10 38 10 51Q-1 54-8 46Q-13 40-14 31z" fill="#ff5f7d" ${line(ink, 2.6)}/>`,
        ][size - 1]!
      }</g></g>`,
    }),
  },
  {
    id: "links-tintenkrake",
    name: "Krake im Tintenfass",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:7deg;--t:2.8s">${[
        "M-8-16C-10-32-28-26-25-40C-24-46-16-46-16-40",
        "M8-16C10-32 28-26 25-40C24-46 16-46 16-40",
        "M0-16C-8-30 8-36 0-50",
      ]
        .map(
          (path) =>
            `<path d="${path}" fill="none" ${line(ink, 13)}/><path d="${path}" fill="none" ${line(glow, 7)}/>`,
        )
        .join(
          "",
        )}</g><path d="M-14-10H14L28 6V25Q28 32 21 32H-21Q-28 32-28 25V6z" fill="#bfeaff" ${line(ink)}/><path d="M-25 8Q-12 2 0 8T25 8V25Q25 29 21 29H-21Q-25 29-25 25z" fill="#3b2a8c"/><path d="M-16-18H16V-9H-16z" fill="#ffcf33" ${line(ink)}/><g class="blinzeln" style="--t:4.500s"><circle cx="-9" cy="17" r="6.500" fill="#fff"/><circle cx="9" cy="17" r="6.500" fill="#fff"/><path d="M-8 12Q-5 17-8 22Q-11 17-8 12zM10 12Q13 17 10 22Q7 17 10 12z" fill="${ink}"/></g><path d="M-21 4V-1L-15-5" fill="none" ${line("#fff", 3)}/>`,
    }),
  },
  {
    id: "links-globus",
    name: "Globusschild",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink }) => ({
      front: `<g transform="rotate(20)"><path d="M0-33A33 33 0 0 1 0 33" fill="none" ${line(ink, 10)}/><path d="M0-33A33 33 0 0 1 0 33" fill="none" ${line("#ffcf33", 4.6)}/><path class="fliessen" style="--w:-52;--t:3s" d="M0-33A33 33 0 0 1 0 33" fill="none" ${line("#fff", 2.6)} stroke-dasharray="6 46"/><circle r="26" fill="#3d8bff" ${line(ink)}/><path d="M-23-10C-19-21-8-26-2-22C0-17-8-15-8-9C-6-4-13 0-17-3C-19-8-23-5-23-10zM-9 4C-1 2 4 8 1 13C-1 18-4 22-6 18C-7 13-13 9-9 4zM8-18C15-20 22-11 23-3C20 5 17 2 14 6C10 4 11-4 7-7C4-12 4-15 8-18z" fill="#4fd66a" ${line(ink, 2)}/><g fill="none" ${line("#fff", 2)} opacity=".6"><g class="flattern" style="--w:.12;--t:6s"><ellipse rx="23" ry="24"/></g><path d="M-24 0H24"/></g><path d="M0-39L5-32L0-25L-5-32zM0 25L5 32L0 39L-5 32z" fill="${glow}" ${line(ink, 2.6)}/></g>`,
    }),
  },
  {
    id: "links-einsplus",
    name: "Eins-plus-Schild",
    style: "cool",
    source: "legende",
    draw: ({ glow, ink }) => ({
      front: `<g transform="translate(0 -9)"><g class="drehen" style="--t:20s"><circle r="44" fill="none"/><path d="${Array.from(
        { length: 8 },
        (_, index) => {
          const at = (turn: number, reach: number) => {
            const angle = ((index + turn) * Math.PI) / 4;
            return `${(Math.cos(angle) * reach).toFixed(1)} ${(Math.sin(angle) * reach).toFixed(1)}`;
          };
          return `M${at(-0.3, 26)}L${at(0, 44)}L${at(0.3, 26)}z`;
        },
      ).join(
        "",
      )}" fill="#fff3c4" ${line(ink, 2.4)}/></g><path d="M-27-28Q-12-27 0-36Q12-27 27-28V6Q24 26 0 37Q-24 26-27 6z" fill="#ffcf33" ${line(ink, 3.4)}/><path d="M-20-21Q-9-21 0-27Q9-21 20-21V5Q18 19 0 28Q-18 19-20 5z" fill="${glow}" ${line(ink, 2.6)}/><path d="M-11-8L-3-15V14M4 0H16M10-6V6" fill="none" ${line(ink, 10)}/><path d="M-11-8L-3-15V14M4 0H16M10-6V6" fill="none" ${line("#fff", 5)}/><path class="pulsen" style="--w:0;--t:3s" d="M-23-20V2" ${line("#fff", 3)}/></g>`,
    }),
  },
];
