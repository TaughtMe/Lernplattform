import { both, type Addon } from "./types";

const GOLD = "#ffcf33";

/** Vierzackiger Stern um x/y mit Radius r. */
const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}z`;

/** Kopfbedeckungen. Ursprung: Scheitel; der Kopf ist von x = -24 bis 24 breit. */
export const kopf: readonly Addon[] = [
  {
    id: "kopf-krone",
    name: "Krone",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-24 5L-31-27L-14-13L0-38L14-13L31-27L24 5Q0 12-24 5z" fill="${GOLD}"/><path d="M-26-5Q0 3 26-5L24 5Q0 12-24 5z" fill="#f09a1a"/><g fill="#fff"><circle cx="-31" cy="-28" r="4"/><circle cx="0" cy="-40" r="5"/><circle cx="31" cy="-28" r="4"/></g><path class="pulsen" style="--w:.55" d="M0-22L7-12L0-2L-7-12z" fill="${glow}"/></g><g class="funkeln" style="--t:3s"><path d="${star(17, -9, 7)}" fill="#fff"/></g>`,
    }),
  },
  {
    id: "kopf-hut",
    name: "Zerbeulter Hut",
    style: "suess",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:3deg;--t:3.2s"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-37 3Q0-7 36 1Q40 7 30 9Q0 14-32 11Q-41 9-37 3z" fill="#fff"/><path d="M-20 3C-23-16-18-36-10-34L2-28L15-38C23-26 18-10 20 3Q0 9-20 3z" fill="#fff"/><path d="M-21-9Q0-3 20-10L20 3Q0 9-20 3z" fill="${glow}"/><path d="M5-27L14-29L15-19L6-18z" fill="${GOLD}" stroke-width="2.4"/></g><path d="M-12-30Q-14-22-8-17" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/></g>`,
    }),
  },
  {
    id: "kopf-bommelmuetze",
    name: "Bommelmütze",
    style: "suess",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><g class="wippen" style="--o:50% 100%;--w:9deg;--t:2.8s"><path d="M0-30L-7-34L-13-41L-7-45L-6-53L2-50L10-53L11-45L16-40L9-35z" fill="#fff"/></g><path d="M-26 1C-27-24-14-34 0-34C14-34 27-24 26 1z" fill="${glow}"/><path d="M-26-9L-16-16L-6-9L5-16L15-9L25-15" fill="none" stroke="#fff" stroke-width="5"/><path d="M-26-3Q0-9 26-3Q31 2 27 9Q0 3-27 9Q-31 2-26-3z" fill="#fff"/></g><path d="M-15-4V4M-5-5V3M5-5V3M15-4V4" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "kopf-zauberhut",
    name: "Zauberhut",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = `stroke="${ink}" stroke-width="3" stroke-linejoin="round"`;
      if (size === 1) {
        return {
          front: `<g class="wippen" style="--o:50% 100%;--w:5deg;--t:3s"><g ${line}><ellipse cx="0" cy="2" rx="25" ry="6" fill="#6a45e0"/><path d="M-14 1L3-31L15 1Q0 6-14 1z" fill="#6a45e0"/><path d="M-13-3L-10-9Q2-5 11-9L14-2Q0 4-13-3z" fill="${glow}"/></g></g>`,
        };
      }
      if (size === 2) {
        return {
          front: `<g ${line}><path d="M-38 5Q0-9 38 5Q0 17-38 5z" fill="#6a45e0"/><g class="wippen" style="--o:50% 100%;--w:3deg;--t:3.4s"><path d="M-20 4C-14-14-10-34 4-47Q14-54 29-44Q17-42 14-33C15-20 17-8 20 4Q0 10-20 4z" fill="#6a45e0"/><path d="M-20 4L-17-6Q0 0 18-6L20 4Q0 10-20 4z" fill="${glow}"/><path d="${star(1, -21, 9)}" fill="${GOLD}" stroke-width="2"/></g></g>`,
        };
      }
      return {
        front: `<g ${line}><path d="M-50 1Q-30-6 0-6Q30-6 50 1Q42 14 22 12Q0 17-22 12Q-42 14-50 1z" fill="#6a45e0"/><g class="wippen" style="--o:40% 100%;--w:3deg;--t:3.8s"><path d="M-25 4C-22-14-20-36-3-50Q16-60 32-46Q41-38 40-24Q32-36 21-33C19-20 22-8 25 4Q0 12-25 4z" fill="#6a45e0"/><path d="M-19-22Q-6-15 4-24M2-44Q8-34 21-33" fill="none" stroke-width="2.4" stroke-linecap="round"/><path d="M-25 4L-23-9Q0-1 23-9L25 4Q0 12-25 4z" fill="${glow}"/><path d="M-7-7H8V7H-7z" fill="${GOLD}"/><path d="${star(8, -19, 9)}" fill="${GOLD}" stroke-width="2"/><circle cx="-9" cy="-33" r="4" fill="${GOLD}" stroke-width="2"/><circle cx="41" cy="-21" r="5" fill="${GOLD}" stroke-width="2.4"/></g></g><g fill="${GOLD}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path class="funkeln" d="${star(-38, -24, 8)}"/><path class="funkeln" style="--d:-.9s" d="${star(46, -47, 7)}"/><path class="funkeln" style="--d:-1.4s" d="${star(-27, -49, 6)}"/></g>`,
      };
    },
  },
  {
    id: "kopf-zylinder",
    name: "Hut mit Untermieter",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-21-25H21L18 3Q0 9-18 3z" fill="${plate}"/><path d="M-21-36H21V-19Q0-13-21-19z" fill="${ink}"/></g><g class="blinzeln" style="--t:4s"><circle cx="-8" cy="-26" r="5.500" fill="#fff"/><circle cx="8" cy="-26" r="5.500" fill="#fff"/><circle cx="-6.500" cy="-26" r="2.400" fill="${ink}"/><circle cx="9.500" cy="-26" r="2.400" fill="${ink}"/></g><g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-21-20Q0-14 21-20L20-11Q0-5-20-11z" fill="${plate}"/><path d="M-20-9Q0-3 20-9L18 3Q0 9-18 3z" fill="${glow}"/><path d="M-36 3Q-32-3-19-1Q0 5 19-1Q32-3 36 3Q24 12 0 12Q-24 12-36 3z" fill="${plate}"/><g class="wippen" style="--o:0% 100%;--w:5deg;--t:4s"><path d="M-23-33Q0-28 23-33V-41Q0-47-23-41z" fill="${plate}"/><path d="M-15-39Q-4-42 6-41" fill="none" stroke="#fff" stroke-linecap="round" opacity=".6"/></g></g>`,
    }),
  },
  {
    id: "kopf-piratenhut",
    name: "Klecks-Piratenhut",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><g class="wippen" style="--o:0% 100%;--w:6deg;--t:3s"><path d="M17-18C18-38 30-54 47-51C52-40 43-24 23-14z" fill="${glow}"/><path d="M21-18Q28-35 41-44" fill="none" stroke-width="2.4" stroke-linecap="round"/></g><path d="M-46 0C-38-12-30-15-25-24C-18-40 18-40 25-24C30-15 38-12 46 0C36 12 18 8 0 5C-18 8-36 12-46 0z" fill="${plate}"/><path d="M-46 0C-38-12-30-15-25-24C-18-40 18-40 25-24C30-15 38-12 46 0" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/></g><path d="M0-27C9-27 13-21 11-15C16-14 15-7 10-8C9-3 5-4 4-7L3 1Q0 4-2 0L-3-7C-6-2-11-4-10-9C-16-9-15-15-11-16C-13-22-8-27 0-27z" fill="#fff"/><circle cx="-4" cy="-16" r="2.600" fill="${ink}"/><circle cx="5" cy="-16" r="2.600" fill="${ink}"/>`,
    }),
  },
  {
    id: "kopf-kopfhoerer",
    name: "Kopfhörer",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      front: `<path d="M-30 14C-34-26-16-32 0-32C16-32 34-26 30 14" fill="none" stroke="${ink}" stroke-width="13"/><path d="M-30 14C-34-26-16-32 0-32C16-32 34-26 30 14" fill="none" stroke="#fff" stroke-width="7"/><path d="M-19-26Q0-34 19-26" fill="none" stroke="${glow}" stroke-width="7" stroke-linecap="round"/>${both(`<g stroke="${ink}" stroke-width="3"><rect x="24" y="0" width="9" height="28" rx="4" fill="${plate}"/><rect x="30" y="-2" width="14" height="32" rx="7" fill="#fff"/></g><rect class="pulsen" style="--t:1.200s" x="34.500" y="5" width="5" height="18" rx="2.500" fill="${glow}"/>`)}<g fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"><path class="pulsen" style="--t:1.200s;--w:0" d="M52 5q7 9 0 18M-52 5q-7 9 0 18"/></g><g fill="none" stroke="${glow}" stroke-width="4" stroke-linecap="round"><path class="pulsen" style="--t:1.200s;--w:0" d="M52 5q7 9 0 18M-52 5q-7 9 0 18"/></g>`,
    }),
  },
  {
    id: "kopf-propeller",
    name: "Propellerkappe",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M0-26V-41" stroke-width="5"/><g class="flattern" style="--t:.8s;--w:.12"><path d="M0-42C-10-54-34-52-36-44C-33-36-10-36 0-42z" fill="#ff4b4b"/><path d="M0-42C10-54 34-52 36-44C33-36 10-36 0-42z" fill="#3da5ff"/></g><circle cx="0" cy="-43" r="4" fill="${GOLD}"/><path d="M-25 3C-26-18-14-28 0-28C14-28 26-18 25 3z" fill="#fff"/><path d="M-10 3C-13-14-8-25 0-28C8-25 13-14 10 3z" fill="${GOLD}"/><path d="M-25 3C-26-18-14-28 0-28C-8-25-13-14-10 3z" fill="#ff4b4b"/><path d="M-27 1Q0-7 27 1Q44 2 47 9Q24 13 0 8Q-18 7-27 9z" fill="${glow}"/></g>`,
    }),
  },
  {
    id: "kopf-irokese",
    name: "Neon-Irokese",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = `stroke="${ink}" stroke-width="3" stroke-linejoin="round"`;
      if (size === 1) {
        return {
          front: `<g class="wippen" style="--o:50% 100%;--w:4deg;--t:2.2s"><path d="M-9 5L-13-14L-5-9L1-26L6-10L14-15L9 5Q0 9-9 5z" fill="${glow}" ${line}/><path d="M-4 3L-4-3L1-15L4-4L4 3Q0 5-4 3z" fill="#fff"/></g>`,
        };
      }
      if (size === 2) {
        return {
          front: `<g class="wippen" style="--o:50% 100%;--w:4deg;--t:2.6s"><path d="M-11 6L-20-9L-12-10L-19-27L-9-24L-8-43L2-33L13-48L13-29L23-28L15-14L21-9L11 6Q0 10-11 6z" fill="${glow}" ${line}/><path d="M-5 4L-8-9L-4-24L2-20L8-32L8-14L5 4Q0 6-5 4z" fill="#fff"/></g>`,
        };
      }
      return {
        front: `<g class="wippen" style="--o:50% 100%;--w:4deg;--t:3s"><path d="M-14 7L-27-5L-17-10L-31-25L-17-26L-24-45L-8-40L-3-57L8-44L27-57L24-40L43-41L30-26L41-16L25-12L30-3L14 7Q0 12-14 7z" fill="${glow}" ${line}/><path d="M-9 5L-15-10L-15-20L-12-33L-3-31L2-42L9-33L19-42L18-27L27-29L19-14L9 5Q0 8-9 5z" fill="#ff5fc4" ${line}/><path class="pulsen" style="--w:.5" d="M-4 4L-7-12L-2-22L3-18L10-27L10-12L4 4Q0 5-4 4z" fill="#fff"/></g><path class="funkeln" d="${star(-37, -42, 7)}" fill="#fff" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`,
      };
    },
  },
  {
    id: "kopf-wolke",
    name: "Kopfgewitter",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = `stroke="${ink}" stroke-width="3" stroke-linejoin="round"`;
      const drop = (x: number, y: number, delay: number) =>
        `<path class="fallen" style="--w:18px;--t:1.800s;--d:-${delay}s" d="M${x} ${y}q5 7 0 10q-5-3 0-10z" fill="#3da5ff" stroke="${ink}" stroke-width="1.600"/>`;
      if (size === 1) {
        return {
          front: `${drop(-7, -16, 0.2)}${drop(7, -16, 1.1)}<g class="schweben" style="--w:3px"><path d="M-15-16C-25-17-23-29-14-28C-12-39 5-40 8-31C19-33 23-17 13-16z" fill="#fff" ${line}/></g>`,
        };
      }
      if (size === 2) {
        return {
          front: `${drop(-19, -18, 0.3)}${drop(18, -18, 1.2)}<g class="schweben" style="--w:3px"><path class="pulsen" style="--t:2.400s" d="M2-22L-8-7H-1L-5 6L10-11H3L9-22z" fill="${GOLD}" ${line}/><path d="M-26-18C-40-20-37-37-24-35C-22-50 1-54 7-42C20-50 32-39 27-32C39-30 37-18 26-18z" fill="#b9c4dc" ${line}/><path d="M-22-28Q-19-32-14-31M1-37Q7-39 11-35" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`,
        };
      }
      return {
        front: `${drop(-36, -14, 0.2)}${drop(-8, -14, 1)}${drop(35, -14, 1.5)}<g class="schweben" style="--w:3px"><g fill="${GOLD}" ${line}><path class="pulsen" style="--t:2.400s" d="M-17-18L-29-3H-21L-26 9L-9-8H-17L-10-18z"/><path class="pulsen" style="--t:2.400s;--d:-1.200s" d="M20-18L10-3H18L14 9L31-8H23L29-18z"/></g><path d="M-38-14C-57-15-55-35-40-34C-42-48-22-54-15-46C-6-58 14-57 18-46C32-53 45-43 41-33C56-33 56-14 39-14z" fill="#6d7896" ${line}/><path d="M-43-23Q-41-28-35-28M-24-41Q-19-45-14-41M6-48Q12-50 15-45" fill="none" stroke="#b9c4dc" stroke-width="4" stroke-linecap="round"/><g fill="${glow}" stroke="${ink}" stroke-width="2.400" stroke-linejoin="round"><path d="M-20-36L-5-29L-15-23zM20-36L5-29L15-23z"/></g></g>`,
      };
    },
  },
  {
    id: "kopf-krake",
    name: "Kuschelkrake",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => {
      const arm = (d: string) =>
        `<path d="${d}" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#23c4b2" stroke-width="6.500" stroke-linecap="round"/>`;
      return {
        front: `<g class="wippen" style="--o:100% 0%;--w:6deg;--t:2.600s">${arm("M-18-6C-30-4-32 8-31 15C-30 23-41 24-41 16")}</g><g class="wippen" style="--o:0% 0%;--w:6deg;--t:2.600s;--d:-.8s">${arm("M18-6C30-4 32 8 31 15C30 23 41 24 41 16")}</g>${arm("M-10-4C-11 2-14 5-19 5")}${arm("M10-4C11 2 14 5 19 5")}<path d="M-20-2C-34-26-24-52 0-52C24-52 34-26 20-2Q0 5-20-2z" fill="#23c4b2" stroke="${ink}" stroke-width="3"/><path d="M-15-37Q-11-44-4-45" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/><g fill="#fff" stroke="${ink}" stroke-width="2.400"><circle cx="-10" cy="-20" r="8"/><circle cx="10" cy="-20" r="8"/></g><circle cx="-7" cy="-19" r="4" fill="${ink}"/><circle cx="7" cy="-19" r="4" fill="${ink}"/><path d="M-5-7Q0-3 5-7" fill="none" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/>`,
      };
    },
  },
  {
    id: "kopf-spiegelei",
    name: "Spiegelei",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-30-7C-22-20-9-13 2-17C17-22 32-15 32-4C33 4 29 6 29 12C29 20 20 20 19 12C18 5 10 6 2 7C-5 8-9 6-13 10C-17 16-24 14-24 8C-25 3-36 3-30-7z" fill="#fff"/><g class="wippen" style="--o:50% 100%;--w:5deg;--t:2.200s"><path d="M-17-5C-17-29 17-29 17-5Q0 3-17-5z" fill="#ffb81f"/><path d="M-9-13Q-6-19 1-19" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g>`,
    }),
  },
  {
    id: "kopf-hai",
    name: "Haimütze",
    style: "cool",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><g class="wippen" style="--o:50% 100%;--w:5deg;--t:2.800s"><path d="M-12-30C-9-44 2-54 17-55C10-46 12-37 15-29z" fill="#3f76b8"/></g><path d="M-22-3l4 14 7-12 6 13 6-13 7 13 5-13 7 12 3-14z" fill="#fff"/><path d="M-32 6C-38-22-20-37 0-37C20-37 38-22 32 6Q26-3 17-4Q0-7-17-4Q-26-3-32 6z" fill="#5c9be0"/><path d="M-32 6Q-33 0-33-5Q-20-14 0-14Q20-14 33-5Q33 0 32 6Q26-3 17-4Q0-7-17-4Q-26-3-32 6z" fill="#dcecff"/></g><g class="blinzeln" fill="#fff" stroke="${ink}" stroke-width="2.400"><circle cx="-20" cy="-18" r="6"/><circle cx="20" cy="-18" r="6"/></g><circle cx="-18" cy="-17" r="2.800" fill="${ink}"/><circle cx="18" cy="-17" r="2.800" fill="${ink}"/><path d="M-5-23l3 3M5-23l-3 3" stroke="${ink}" stroke-width="2.400" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "kopf-beissbuch",
    name: "Bissiges Wörterbuch",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><path d="M-26-34H28L24 0H-26z" fill="${ink}"/><path d="M-34-3H35V8Q0 13-34 8z" fill="#d6304c"/><path d="M-26-3l6-11 7 11 7-11 7 11zM19-3l6-11 7 11z" fill="#fff" stroke-width="2.4"/><path d="M3-5C5-12 17-12 19-5L22 11Q19 18 13 17L6 11z" fill="${glow}"/><g class="wippen" style="--o:0% 100%;--w:5deg;--t:3s"><path d="M-24-24l7 10 7-10 7 10 7-10 7 10 7-10 7 10 7-10z" fill="#fff" stroke-width="2.4"/><path d="M-34-23H36V-37Q0-42-34-37z" fill="#d6304c"/><g fill="#fff"><circle cx="3" cy="-37" r="8"/><circle cx="21" cy="-37" r="8"/></g><g fill="${ink}" stroke="none"><circle cx="6" cy="-36" r="3.6"/><circle cx="24" cy="-36" r="3.6"/></g><path d="M-26-30H-11" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/></g><path d="M-34-37Q-43-15-34 8Q-26 8-25 5V-35z" fill="#97203a"/></g>`,
    }),
  },
  {
    id: "kopf-planeten",
    name: "Planetenkrone",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink }) => ({
      behind: `<path d="M-43-8C-43-24 43-24 43-8" fill="none" stroke="${ink}" stroke-width="9"/><path d="M-43-8C-43-24 43-24 43-8" fill="none" stroke="${GOLD}" stroke-width="4"/>`,
      front: `<g class="schweben" style="--w:4px;--t:3.600s"><g stroke="${ink}" stroke-width="3"><path d="M-16-33C-32-24-30-20-17-23" fill="none"/><circle cx="0" cy="-34" r="16" fill="${glow}"/><path d="M-14-41Q0-35 15-40M-15-29Q-2-23 12-25" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/><path d="M-15-37C-34-25-28-18-6-24C16-30 34-43 27-47Q23-49 13-44" fill="none" stroke-width="9" stroke-linecap="round"/><path d="M-15-37C-34-25-28-18-6-24C16-30 34-43 27-47Q23-49 13-44" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g></g><path d="M-43-8C-43 8 43 8 43-8" fill="none" stroke="${ink}" stroke-width="9"/><path d="M-43-8C-43 8 43 8 43-8" fill="none" stroke="${GOLD}" stroke-width="4"/><path class="fliessen" style="--w:-34;--t:3s" d="M-43-8C-43 8 43 8 43-8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 33"/><g stroke="${ink}" stroke-width="3"><circle cx="-41" cy="-9" r="9" fill="#3da5ff"/><circle cx="40" cy="-9" r="7" fill="#ff5fc4"/><circle cx="12" cy="3" r="5" fill="#fff"/></g><path d="M-46-10q5-5 9 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    }),
  },
  {
    id: "kopf-drache",
    name: "Kopfdrache",
    style: "cool",
    source: "legende",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const line = `stroke="${ink}" stroke-width="3" stroke-linejoin="round"`;
      /** Kopf von vorn, Mitte bei 0/0, rund 30 breit. */
      const head = `<g ${line}><path d="M-9-9L-16-22L-3-13zM9-9L16-22L3-13z" fill="${GOLD}"/><path d="M-15-4C-15-15 15-15 15-4C15 3 11 5 10 9Q0 15-10 9C-11 5-15 3-15-4z" fill="${glow}"/></g><g class="blinzeln" fill="#fff" stroke="${ink}" stroke-width="2"><path d="M-12-6L-2-2Q-4 4-9 3Q-13 0-12-6zM12-6L2-2Q4 4 9 3Q13 0 12-6z"/></g><path d="M-6-2v3M6-2v3" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><path d="M-3 7v.1M3 7v.1" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/>`;
      if (size === 1) {
        return {
          front: `<g transform="translate(0 -20)"><g class="schweben" style="--w:3px">${head}</g></g><path d="M-19-11L-12-6L-6-13L1-6L8-13L13-7L19-11C22 2 12 8 0 8C-12 8-22 2-19-11z" fill="#fff" ${line}/><g fill="${GOLD}"><circle cx="-8" cy="0" r="3"/><circle cx="6" cy="1" r="2.400"/></g>`,
        };
      }
      const wing =
        size === 2
          ? `<path d="M9-14C18-32 30-38 44-36C40-31 41-26 43-21C36-23 33-19 32-13C26-16 21-12 18-7z" fill="${GOLD}"/><path d="M14-14L43-35M20-15L32-14" fill="none" stroke-width="2"/>`
          : `<path d="M10-12C18-38 38-52 62-50C56-43 57-36 61-29C52-31 49-25 50-16C42-20 36-14 35-6C28-10 21-7 17-2z" fill="${GOLD}"/><path d="M15-12L60-49M22-17L50-17M20-11L35-7" fill="none" stroke-width="2.200"/>`;
      const wings = `<g ${line}>${both(`<g class="flattern" style="--o:0% 100%;--w:.78;--t:1.800s">${wing}</g>`)}</g>`;
      if (size === 2) {
        return {
          front: `${wings}<g ${line}><path d="M-14 8C-23-4-15-22 0-22C15-22 23-4 14 8z" fill="${glow}"/><path d="M-8 8Q-10-8 0-10Q10-8 8 8z" fill="${GOLD}"/><path d="M-20 8q1-8 7-8t7 8zM6 8q1-8 7-8t7 8z" fill="${glow}"/></g><g transform="translate(0 -26)">${head}</g>`,
        };
      }
      return {
        front: `${wings}<g ${line}><g class="wippen" style="--o:100% 100%;--w:7deg;--t:3s"><path d="M-22 4C-38 10-50 2-46-10L-54-10L-43-24L-36-9L-41-9C-41 0-32 0-22-6z" fill="${glow}"/></g><path d="M-34 1C-34-12-16-15 0-15C16-15 34-12 34 1C34 14 14 13 0 13C-14 13-34 14-34 1z" fill="${glow}"/><path d="M-12 1C-16-8-13-16-11-22H11C13-16 16-8 12 1Q0 6-12 1z" fill="${glow}"/><path d="M-7 2C-9-7-8-13-6-19H6C8-13 9-7 7 2Q0 5-7 2z" fill="${GOLD}" stroke-width="2"/><path d="M-7-5H7" fill="none" stroke-width="2"/><path d="M-27-10l5-8 6 6zM16-12l6-6 5 8z" fill="${GOLD}"/><path d="M-20 1q-6 5-4 11M20 1q6 5 4 11" fill="none" stroke-width="2.4" stroke-linecap="round"/></g><g transform="translate(0 -28) scale(1.2)">${head}</g><g stroke="${ink}" stroke-width="2.400" stroke-linejoin="round"><path class="funkeln" d="${star(-31, -47, 7)}" fill="#fff"/><path class="funkeln" style="--d:-.9s" d="${star(38, 6, 7)}" fill="#fff"/></g>`,
      };
    },
  },
];
