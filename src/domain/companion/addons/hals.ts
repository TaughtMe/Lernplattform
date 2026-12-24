import { both, type Addon, type AddonSize } from "./types";

const GOLD = "#ffcf33";
const SKIN = "#ffb28a";

/** Punkt auf dem Halsbogen; `at` läuft von -1 (links) bis 1 (rechts). */
function curve(at: number, depth: number): string {
  return `translate(${(at * 24).toFixed(1)} ${(depth * (1 - at * at)).toFixed(1)})`;
}

/** Schnur um den Hals, `depth` tief durchhängend. */
function cord(depth: number, color: string, ink: string, width = 3): string {
  const d = `M-25-2Q0 ${depth * 2} 25-2`;
  return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
}

/** Umhängearme: Händchen, Schlenkerarme, Muskelarme. Rechte Hälfte. */
function arm(size: AddonSize, ink: string, glow: string): string {
  const line = `stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"`;
  const hand = `<path d="M-6-2H6L7 5L11 4Q14 7 9 12L7 14Q8 20 4 20Q2 22 0 20Q-3 22-4 19Q-8 19-7 12z" fill="#fff" ${line}/><path d="M0 14V19M-4 13V17" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`;
  switch (size) {
    case 1:
      return `<g transform="translate(14 7)"><g class="wippen" style="--o:50% 0%;--w:14deg;--t:1.8s">${hand}<path d="M-7-4H7V2H-7z" fill="${glow}" ${line}/></g></g>`;
    case 2:
      return `<g transform="translate(17 2)"><g class="wippen" style="--o:20% 0%;--w:10deg;--t:2s"><g transform="translate(13 27) rotate(-14)">${hand}</g><path d="M-7 0Q0-6 7 0Q15 12 20 24L7 29Q-3 16-7 0z" fill="${glow}" ${line}/><path d="M-2 11L12 6M3 20L17 15" stroke="#fff" stroke-width="4"/></g></g>`;
    case 3:
      return `<g class="wippen" style="--o:0% 100%;--w:5deg;--t:2.2s"><path d="M14 2Q22-6 31 2Q36-1 38-8L36-17L50-19L53-6Q55 14 42 20Q27 25 14 14z" fill="${SKIN}" ${line}/><path d="M26 5Q32-2 39 4M43-2Q46 2 45 8" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/><path d="M34-18Q30-32 40-34Q53-37 55-27Q57-19 51-16Q42-13 34-18z" fill="#fff" ${line}/><path d="M41-33V-26M48-34V-27M36-23Q43-20 48-24" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/><path d="M12-1Q21-7 25 1L21 18Q14 17 10 12z" fill="${glow}" ${line}/></g>`;
  }
}

function flower(color: string, middle: string, ink: string): string {
  const petals = Array.from({ length: 5 }, (_, index) => {
    const angle = (index * 2 * Math.PI) / 5;
    return `<circle cx="${(Math.sin(angle) * 4.6).toFixed(1)}" cy="${(-Math.cos(angle) * 4.6).toFixed(1)}" r="3.8"/>`;
  }).join("");
  return `<g fill="${ink}" stroke="${ink}" stroke-width="4">${petals}</g><g fill="${color}">${petals}</g><circle r="3" fill="${middle}"/>`;
}

/** Ketten, Schals, Umhängearme. Ursprung: Halsansatz; von x = -24 bis 24 breit. */
export const hals: readonly Addon[] = [
  {
    id: "hals-kette",
    name: "Kette mit Tropfen",
    style: "cool",
    source: "start",
    draw: ({ glow, ink }) => {
      const links = Array.from({ length: 7 }, (_, index) => {
        const at = (index - 3) / 3;
        return `<ellipse cx="${(at * 24).toFixed(1)}" cy="${(9 - at * at * 9).toFixed(1)}" rx="5" ry="4"/>`;
      }).join("");
      return {
        front: `<g fill="none" stroke="${ink}" stroke-width="6">${links}</g><g fill="none" stroke="#fff" stroke-width="3">${links}</g><g class="wippen" style="--o:50% 0%;--w:9deg"><path d="M0 8Q11 19 9 24Q7 31 0 31Q-7 31-9 24Q-11 19 0 8z" fill="${glow}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-4 23Q-4 27 0 27" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`,
      };
    },
  },
  {
    id: "hals-schal",
    name: "Ringelschal",
    style: "suess",
    source: "start",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:30% 0%;--w:6deg;--t:2.8s"><path d="M7 6L21 4L26 29L21 27L18 32L14 28L10 32z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M8 20L24 18" stroke="#fff" stroke-width="4.5"/></g><path d="M-28-6Q0 9 28-6Q32 1 28 8Q0 24-28 8Q-32 1-28-6z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-19-1L-21 11M-7 3L-8 15M6 3L7 15M19-1L21 11" stroke="#fff" stroke-width="4.5"/>`,
    }),
  },
  {
    id: "hals-umhaengearme",
    name: "Umhängearme",
    style: "suess",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      front: `${cord(size === 3 ? 6 : 7, "#fff", ink)}${both(arm(size, ink, glow))}`,
    }),
  },
  {
    id: "hals-goldkette",
    name: "Dicke Goldkette",
    style: "cool",
    source: "truhe",
    draw: ({ ink }) => {
      const links = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1]
        .map(
          (at) =>
            `<g transform="${curve(at, 9)}"><ellipse rx="6.500" ry="5"/></g>`,
        )
        .join("");
      return {
        front: `<g fill="none" stroke="${ink}" stroke-width="8">${links}</g><g fill="none" stroke="${GOLD}" stroke-width="4">${links}</g><g class="wippen" style="--o:50% 0%;--w:5deg"><circle cy="19" r="12" fill="${GOLD}" stroke="${ink}" stroke-width="3"/><circle cy="19" r="8" fill="none" stroke="#c98a12" stroke-width="2"/><path d="M2 11L-5 20H0L-2 27L5 18H0z" fill="${ink}"/></g><g transform="translate(9 11)"><path class="funkeln" d="M0-7L2-2L7 0L2 2L0 7L-2 2L-7 0L-2-2z" fill="#fff"/></g>`,
      };
    },
  },
  {
    id: "hals-fliege",
    name: "Riesenfliege",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `${cord(3, "#fff", ink)}<g class="flattern" style="--w:.88;--t:2s">${both(`<path d="M3 5L25-6Q30 6 25 20L3 10z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><g fill="#fff"><circle cx="13" cy="6" r="2.4"/><circle cx="21" cy="1" r="2.4"/><circle cx="21" cy="12" r="2.4"/></g>`)}</g><rect x="-6" y="1" width="12" height="13" rx="4" fill="#fff" stroke="${ink}" stroke-width="3"/>`,
    }),
  },
  {
    id: "hals-zahnkette",
    name: "Monsterzahnkette",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const tooth = (at: number, size: number) =>
        `<g transform="${curve(at, 8)} rotate(${at * -14}) scale(${size})"><g class="wippen" style="--o:50% 0%;--w:7deg;--d:${at - 1}s"><path d="M-6 0H6Q7 12-2 21Q-7 11-6 0z" fill="#fff" stroke="${ink}" stroke-width="2.8" stroke-linejoin="round"/><path d="M-6 0H6V5H-6z" fill="${glow}" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/></g></g>`;
      return {
        front: `${cord(8, "#a8623a", ink)}${tooth(-0.85, 0.7)}${tooth(0.85, 0.7)}${tooth(-0.45, 0.9)}${tooth(0.45, 0.9)}${tooth(0, 1.1)}`,
      };
    },
  },
  {
    id: "hals-kopfhoerer",
    name: "Kopfhörer um den Hals",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => {
      const strap = "M25-9Q34 4 22 13";
      const note = (x: number, delay: string) =>
        `<g class="steigen" style="--w:18px;--t:3.2s;--d:${delay}"><path d="M${x} 2V-11L${x + 9}-13V0" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><g fill="#fff"><path d="M${x} 2V-11L${x + 9}-13V0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><circle cx="${x - 2}" cy="2" r="3"/><circle cx="${x + 7}" r="3"/></g></g>`;
      return {
        front: `${both(`<path d="${strap}" fill="none" stroke="${ink}" stroke-width="11" stroke-linecap="round"/><g transform="translate(14 16) rotate(18)"><ellipse rx="11" ry="14" fill="#fff" stroke="${ink}" stroke-width="3"/><ellipse rx="6.500" ry="9" fill="${ink}"/><ellipse class="pulsen" style="--w:.45;--t:1.4s" rx="4.500" ry="7" fill="${glow}"/></g><path d="${strap}" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>`)}${note(36, "0s")}${note(-45, "-1.6s")}`,
      };
    },
  },
  {
    id: "hals-augenamulett",
    name: "Wachsames Amulett",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `${cord(8, "#cfd6e6", ink)}<g class="wippen" style="--o:50% 0%;--w:5deg;--t:3.4s"><path d="M0 0L15 8V23L0 32L-15 23V8z" fill="#7a3fd1" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><g class="blinzeln" style="--t:3.800s"><path d="M-12 16Q0 4 12 16Q0 28-12 16z" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cy="16" r="5" fill="${glow}"/><path d="M0 10.500q3 5.500 0 11q-3-5.500 0-11z" fill="${ink}"/></g></g>`,
    }),
  },
  {
    id: "hals-blumenkette",
    name: "Blumenkette",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => {
      const colors = ["#ff5fa2", GOLD, "#fff"];
      const flowers = [-1, 1, -0.68, 0.68, -0.35, 0.35, 0]
        .map((at, index) => {
          const color = colors[Math.floor((index + 1) / 2) % 3]!;
          return `<g transform="${curve(at, 14)} scale(${at === 0 ? 1.35 : 1})"><g class="wippen" style="--w:14deg;--t:3s;--d:${at}s">${flower(color, color === GOLD ? "#ff6b35" : GOLD, ink)}</g></g>`;
        })
        .join("");
      return { front: cord(14, "#2fb36d", ink) + flowers };
    },
  },
  {
    id: "hals-schwebekristalle",
    name: "Schwebende Kristalle",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink }) => {
      const crystal = (at: number, size: number) =>
        `<g transform="${curve(at * 1.25, 14)} scale(${size})"><g class="schweben" style="--w:5px;--d:${(at * 1.5 - 1.5).toFixed(1)}s"><path d="M0-10L7-2L0 14L-7-2z" fill="${glow}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M0-7L-4-2L0 9z" fill="#fff" opacity=".75"/></g></g>`;
      const ring = "M-30-3Q0 23 30-3";
      return {
        front: `<path d="${ring}" fill="none" stroke="${glow}" stroke-width="3" stroke-linecap="round" opacity=".5"/><path class="fliessen" d="${ring}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 16"/>${crystal(-1, 0.8)}${crystal(1, 0.8)}${crystal(-0.52, 1)}${crystal(0.52, 1)}${crystal(0, 1.4)}`,
      };
    },
  },
  {
    id: "hals-sonnenkragen",
    name: "Sonnenkragen",
    style: "cool",
    source: "legende",
    draw: ({ glow, ink }) => {
      const rays = Array.from({ length: 16 }, (_, index) => {
        const reach = index % 2 === 0 ? 21 : 12;
        const angle = (index * Math.PI) / 8;
        return `${(Math.cos(angle) * reach).toFixed(1)} ${(Math.sin(angle) * reach).toFixed(1)}`;
      }).join("L");
      return {
        front: `<path d="M-27-7Q0 9 27-7L34 7Q20 24 0 25Q-20 24-34 7z" fill="${GOLD}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-30 1Q0 17 30 1" fill="none" stroke="#fff" stroke-width="3"/><path d="M-22 1L-26 14M22 1L26 14" stroke="#c98a12" stroke-width="3"/><g transform="translate(0 12)"><g class="drehen" style="--t:12s"><path d="M${rays}z" fill="#fff3c4" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/></g><circle r="9" fill="${GOLD}" stroke="${ink}" stroke-width="2.6"/><circle class="pulsen" style="--w:.55" r="6" fill="${glow}"/></g>`,
      };
    },
  },
];
