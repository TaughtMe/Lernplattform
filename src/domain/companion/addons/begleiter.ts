import { both, type Addon, type AddonSize } from "./types";

type Pen = {
  /** Fläche mit Tintenumriss. */
  area: (color: string) => string;
  /** Freie Linie, etwa Beine oder Schwanz. */
  line: (color: string, width: number) => string;
  /** Einzelheiten innerhalb der Flächen; zählen nicht zum weißen Rand. */
  inside: (svg: string) => string;
};

/**
 * Zeichnet zweimal: erst alles als weißen Rand, dann in Farbe. So läuft der
 * Rand nur außen um die ganze Figur, auch um Teile, die sich bewegen.
 */
function sticker(ink: string, draw: (pen: Pen) => string): string {
  const rim = draw({
    area: () => 'fill="#fff" stroke="#fff" stroke-width="8"',
    line: (_, width) =>
      `fill="none" stroke="#fff" stroke-width="${width + 5.5}"`,
    inside: () => "",
  });
  const paint = draw({
    area: (color) => `fill="${color}" stroke="${ink}" stroke-width="2.5"`,
    line: (color, width) =>
      `fill="none" stroke="${color}" stroke-width="${width}"`,
    inside: (svg) => svg,
  });
  return `<g stroke-linejoin="round" stroke-linecap="round">${rim}${paint}</g>`;
}

const bySize = (size: AddonSize, one: string, two: string, three: string) =>
  [one, two, three][size - 1]!;

/** Zwei runde Augen mit Pupillen, die zum Wesen schielen. */
function eyes(x: number, y: number, r: number, color: string, ink: string) {
  const one = (cx: number) =>
    `<circle cx="${cx}" cy="${y}" r="${r}" fill="${color}"/><circle cx="${cx + r * 0.25}" cy="${y}" r="${r * 0.5}" fill="${ink}"/>`;
  return `<g class="blinzeln">${one(-x)}${one(x)}</g>`;
}

/** Zwei Katzenaugen mit Schlitz. */
function slits(x: number, y: number, r: number, color: string, ink: string) {
  const one = (cx: number) =>
    `<circle cx="${cx}" cy="${y}" r="${r}" fill="${color}"/><ellipse cx="${cx}" cy="${y}" rx="${r * 0.28}" ry="${r * 0.8}" fill="${ink}"/>`;
  return `<g class="blinzeln" style="--t:4.2s">${one(-x)}${one(x)}</g>`;
}

const groundShadow = (half: number, ink: string) =>
  `<ellipse cx="0" cy="-1" rx="${half}" ry="3" fill="${ink}" opacity=".25"/>`;

const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r}L${x + r * 0.3} ${y - r * 0.3}L${x + r} ${y}L${x + r * 0.3} ${y + r * 0.3}L${x} ${y + r}L${x - r * 0.3} ${y + r * 0.3}L${x - r} ${y}L${x - r * 0.3} ${y - r * 0.3}z`;

/** Kleine Begleiter links neben dem Wesen. Ursprung: Boden; Platz von x = -24 bis 24 und y = -56 bis 0. */
export const begleiter: readonly Addon[] = [
  {
    id: "begleiter-klecks",
    name: "Mini-Klecks",
    style: "suess",
    source: "start",
    grows: true,
    draw: ({ glow, ink, plane, size }) => ({
      front: sticker(ink, ({ area, inside }) =>
        bySize(
          size,
          `<g class="schweben" style="--t:1.4s;--w:7px"><path d="M-12 0C-18-10-11-17-4-22C-1-25 0-28 0-33C6-27 18-16 13-3Q12 0 9 0z" ${area(ink)}/>${inside(`<g class="blinzeln"><circle cx="1" cy="-12" r="6" fill="${glow}"/><circle cx="2.500" cy="-12" r="2.800" fill="${ink}"/></g>`)}</g>`,
          `<g class="schweben" style="--t:1.8s;--w:6px"><path d="M-17 0C-24-14-16-28-5-33C-1-35 1-39 0-45C9-40 12-34 13-30C22-22 23-10 17 0Q12-4 8 0Q3-4-2 0Q-9-4-17 0z" ${area(ink)}/>${inside(`${eyes(7.5, -19, 5.5, glow, ink)}<path d="M-5-9Q0-4 6-9" fill="none" stroke="${glow}" stroke-width="2.500"/>`)}</g>`,
          `<g class="schweben" style="--t:2.6s;--w:4px"><path d="M-23 0C-29-14-25-32-14-39C-15-45-18-48-22-52C-12-52-6-48-4-43H4C6-48 12-52 22-52C18-48 15-45 14-39C25-32 29-14 23 0Q17-5 12 0Q6-5 0 0Q-6-5-12 0Q-17-5-23 0z" ${area(ink)}/>${inside(`<path d="M17-32C22-24 23-14 20-6C15-14 18-22 17-32z" fill="${plane}"/>${eyes(8.5, -27, 7, glow, ink)}<path d="M-13-15Q0-10 13-15Q9-4 0-4Q-9-4-13-15z" fill="${glow}"/><path d="M-9-14l2.500 5 2.500-4zM9-14l-2.500 5-2.500-4z" fill="${ink}"/>`)}</g>`,
        ),
      ),
    }),
  },
  {
    id: "begleiter-katze",
    name: "Schattenkatze",
    style: "cool",
    source: "start",
    grows: true,
    draw: ({ glow, ink, plane, size }) => ({
      front: sticker(ink, ({ area, line, inside }) =>
        bySize(
          size,
          `<g class="wippen" style="--o:0% 100%;--w:9deg"><path d="M7-4C17-2 19-9 15-15" ${line(ink, 4.5)}/></g><path d="M-9 0C-12-9-8-14 0-14C8-14 12-9 9 0z" ${area(ink)}/><path d="M-13-16C-15-24-14-32-13-37L-5-30H5L13-37C14-32 15-24 13-16C9-9-9-9-13-16z" ${area(ink)}/>${inside(`${slits(6, -20, 4.6, glow, ink)}<path d="M-1.500-14.500h3l-1.500 2z" fill="${glow}"/>`)}`,
          `<g class="wippen" style="--o:0% 100%;--w:8deg"><path d="M10-4C24-1 26-14 20-24" ${line(ink, 5.5)}/></g><path d="M-13 0C-18-14-9-26 0-26C9-26 18-14 13 0z" ${area(ink)}/><path d="M-15-29C-17-38-16-46-15-52L-6-44H6L15-52C16-46 17-38 15-29C10-21-10-21-15-29z" ${area(ink)}/>${inside(`<path d="M-3 0V-7M3 0V-7" stroke="${plane}" stroke-width="2.500"/>${slits(7, -34, 5, glow, ink)}<path d="M-2-27.500h4l-2 2.500z" fill="#fff"/><path d="M-9-21Q0-16 9-21" fill="none" stroke="${glow}" stroke-width="3"/><circle cy="-16" r="3.200" fill="#ffcf33"/>`)}`,
          `<g class="wippen" style="--o:0% 100%;--w:6deg"><path d="M12-5C28-4 29-18 23-28" ${line(ink, 5.5)}/>${inside(`<path d="M24.500-24L23-28" stroke="${glow}" stroke-width="5.500"/>`)}</g><g class="wippen" style="--o:100% 100%;--w:6deg;--d:-.8s"><path d="M-12-5C-28-4-29-18-23-28" ${line(ink, 5.5)}/>${inside(`<path d="M-24.500-24L-23-28" stroke="${glow}" stroke-width="5.500"/>`)}</g><path d="M-19 0C-25-17-13-30 0-30C13-30 25-17 19 0z" ${area(ink)}/><path d="M-17-31C-22-36-20-46-18-56L-8-47H8L18-56C20-46 22-36 17-31L10-23H-10z" ${area(ink)}/>${inside(`<path d="M-15-50l1 7 4-2zM15-50l-1 7-4-2z" fill="${glow}"/><path d="M-18-14l7 2M-19-8l7 1M18-14l-7 2M19-8l-7 1M0-46v5M-4-45v3M4-45v3" stroke="${glow}" stroke-width="2.400"/><path d="M-4 0V-9M4 0V-9" stroke="${plane}" stroke-width="2.500"/><g class="blinzeln"><path d="M-14-38L-3-34Q-8-28-14-38zM14-38L3-34Q8-28 14-38z" fill="${glow}"/></g><path d="M-7-27l2 6 2.500-6zM7-27l-2 6-2.500-6z" fill="#fff"/>`)}`,
        ),
      ),
    }),
  },
  {
    id: "begleiter-spinne",
    name: "Hausspinne",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, size }) => ({
      front: sticker(ink, ({ area, line, inside }) =>
        bySize(
          size,
          `<g class="schweben" style="--w:8px"><path d="M0-56V-26" ${line(ink, 1.6)}/>${both(`<path d="M6-20L14-27L17-19M7-17L17-16L18-8M6-13L13-9L11-2" ${line(ink, 2.6)}/>`)}<circle cy="-17" r="9.500" ${area(ink)}/>${inside(eyes(4, -17, 3.6, glow, ink))}</g>`,
          `${both(`<g class="wippen" style="--o:0% 50%;--w:3deg;--t:1.6s"><path d="M8-20L15-35L21-22M10-17L21-25L25-6M9-13L18-14L20 0M7-11L12-8L11 0" ${line(ink, 3)}/></g>`)}<ellipse cy="-28" rx="13" ry="12" ${area(ink)}/><circle cy="-15" r="11" ${area(ink)}/>${inside(`<path d="M-7-33L0-29L7-33M-5-38L0-35L5-38" fill="none" stroke="${glow}" stroke-width="2.600"/>${eyes(4.5, -14, 4, glow, ink)}<circle cx="-7" cy="-20" r="1.800" fill="${glow}"/><circle cx="7" cy="-20" r="1.800" fill="${glow}"/>`)}`,
          `${both(`<g class="wippen" style="--o:0% 60%;--w:3deg;--t:2s"><path d="M9-26L17-54L25-38M11-22L25-37L29-15M11-17L23-20L27 0M9-13L15-12L16 0" ${line(ink, 4)}/>${inside(`<path d="M17-54v0M25-37v0M23-20v0" stroke="${glow}" stroke-width="5"/>`)}</g>`)}<ellipse cy="-38" rx="16" ry="16" ${area(ink)}/><ellipse cy="-18" rx="14" ry="13" ${area(ink)}/>${inside(`<path d="M12-46C16-40 14-32 10-28C9-36 12-40 12-46z" fill="${plane}"/><path d="M0-51L6-44L0-37L-6-44zM-9-38L0-33L9-38" fill="${glow}" stroke="${glow}" stroke-width="2"/><path d="M-9-38L0-33L9-38L0-36z" fill="${ink}"/>${eyes(5.5, -19, 5, glow, ink)}<g fill="${glow}"><circle cx="-10.500" cy="-25" r="1.900"/><circle cx="10.500" cy="-25" r="1.900"/><circle cx="-3.500" cy="-27" r="1.900"/><circle cx="3.500" cy="-27" r="1.900"/></g><path d="M-6-11l2 8 3-7zM6-11l-2 8-3-7z" fill="#fff"/>`)}`,
        ),
      ),
    }),
  },
  {
    id: "begleiter-fledermaus",
    name: "Flatterling",
    style: "suess",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, size }) => {
      const shape = (wing: string, body: string, face: string) =>
        sticker(
          ink,
          ({ area, inside }) =>
            `<g class="schweben" style="--w:5px;--t:2.2s">${both(`<g class="flattern" style="--o:0% 50%;--w:.6;--t:.8s"><path d="${wing}" ${area(glow)}/></g>`)}<path d="${body}" ${area(ink)}/>${inside(face)}</g>`,
        );
      return {
        front: bySize(
          size,
          groundShadow(8, ink) +
            shape(
              "M5-24C9-34 16-35 21-32C18-29 18-26 20-22C15-24 11-21 6-17z",
              "M-9-21C-10-28-9-33-8-38L-3-32H3L8-38C9-33 10-28 9-21C7-11-7-11-9-21z",
              eyes(4, -23, 3.6, "#fff", ink),
            ),
          groundShadow(12, ink) +
            shape(
              "M7-28C11-43 20-46 28-41C24-37 24-32 27-25C21-27 18-24 17-18C14-22 11-20 7-16z",
              "M-11-25C-13-34-12-42-11-50L-4-39H4L11-50C12-42 13-34 11-25C9-11-9-11-11-25z",
              `${eyes(5, -29, 4.6, "#fff", ink)}<path d="M-5-21Q0-17 5-21" fill="none" stroke="#fff" stroke-width="2"/><path d="M1.500-19.500h3.500l-1.700 4.500z" fill="#fff"/>`,
            ),
          groundShadow(16, ink) +
            shape(
              "M7-32C8-48 18-57 30-54C25-47 26-40 30-31C24-33 22-28 24-19C18-23 15-19 15-10C12-15 10-15 6-14z",
              "M-13-27C-16-36-17-46-17-56L-6-42H6L17-56C17-46 16-36 13-27C14-16 8-8 5-3L0-8L-5-3C-8-8-14-16-13-27z",
              `<path d="M-14-49l2 9 5-2zM14-49l-2 9-5-2z" fill="${plane}"/>${eyes(6, -32, 5.4, "#fff", ink)}<path d="M-8-23Q0-19 8-23Q6-14 0-14Q-6-14-8-23z" fill="${glow}"/><path d="M-6-22l1.500 6 2.500-5zM6-22l-1.500 6-2.500-5z" fill="#fff"/>`,
            ),
        ),
      };
    },
  },
  {
    id: "begleiter-drache",
    name: "Taschendrache",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plane, size }) => ({
      front: sticker(ink, ({ area, inside }) =>
        bySize(
          size,
          `<g class="schweben" style="--w:3px;--t:2.2s"><path d="M-10-8C-13-24-8-31 0-31C8-31 13-24 10-8z" ${area(glow)}/><path d="M-10-28L-5-24L0-28L5-24L10-28C9-39-9-39-10-28z" ${area("#fff")}/>${inside(eyes(4.5, -19, 3.8, "#fff", ink))}</g><path d="M-14-13L-8-9L-4-14L1-9L6-14L10-9L14-13C17-4 9 0 0 0C-9 0-17-4-14-13z" ${area("#fff")}/>${inside(`<circle cx="-6" cy="-4.500" r="2.200" fill="${glow}"/><circle cx="6" cy="-5" r="1.800" fill="${glow}"/>`)}`,
          `${both(`<g class="flattern" style="--o:0% 50%;--w:.75"><path d="M9-13L18-30L20-22L26-20L22-13L24-7L12-5z" ${area(plane)}/></g>`)}<path d="M-12 0C-17-13-9-23 0-23C9-23 17-13 12 0z" ${area(glow)}/>${both(`<path d="M5-40L13-52L13-36z" ${area("#ffcf33")}/>`)}<path d="M-14-29C-16-39-9-45 0-45S16-39 14-29C11-19-11-19-14-29z" ${area(glow)}/>${inside(`<path d="M-6-1C-9-9-5-16 0-16S9-9 6-1z" fill="#fff" opacity=".6"/>${eyes(6.5, -33, 5, "#fff", ink)}<path d="M-6-25Q0-21 6-25M-2-28v0M2-28v0" fill="none" stroke="${ink}" stroke-width="2.200"/>`)}`,
          `${both(`<g class="flattern" style="--o:0% 50%;--w:.8;--t:2.2s"><path d="M10-20L20-50L23-39L30-36L25-27L30-19L24-14L25-6L12-6z" ${area(plane)}/>${inside(`<path d="M13-20L20-42M14-16L26-34M15-12L25-19" stroke="${glow}" stroke-width="1.800" opacity=".8"/>`)}</g>`)}<path d="M-15 0C-20-17-11-28 0-28C11-28 20-17 15 0z" ${area(glow)}/>${both(`<path d="M4-46C6-54 12-57 18-57C15-52 16-46 15-41z" ${area("#ffcf33")}/>`)}<path d="M-16-36C-18-46-10-51 0-51S18-46 16-36L10-26H-10z" ${area(glow)}/>${inside(`<path d="M-8-1C-11-11-6-19 0-19S11-11 8-1z" fill="#fff" opacity=".6"/><path d="M-7-5H7M-7-9H7" stroke="${ink}" stroke-width="1.600" opacity=".5"/><path d="M-14-43L-3-38Q-8-32-14-43zM14-43L3-38Q8-32 14-43z" fill="#fff"/><circle cx="-8" cy="-38.500" r="1.900" fill="${ink}"/><circle cx="8" cy="-38.500" r="1.900" fill="${ink}"/><path d="M-9-31Q0-28 9-31L6-26H-6z" fill="${ink}"/><g class="flattern" style="--w:.7;--t:.9s"><path d="M-5-28C-10-19-6-16-6-11L-2-14L0-6L3-14L6-11C6-16 10-19 5-28z" fill="#ff7a1a" stroke="${ink}" stroke-width="1.800"/><path d="M-2.500-27C-4-21-2-18 0-14C2-18 4-21 2.500-27z" fill="#ffe14d"/></g>`)}`,
        ),
      ),
    }),
  },
  {
    id: "begleiter-kaktus",
    name: "Bissiger Kaktus",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ ink, size }) => {
      const green = "#34b56f";
      const light = "#c9f7c5";
      const pot = (half: number, top: number) =>
        `M${-half} ${top}H${half}V${top + 5}H${half - 2}L${half - 5} 0H${5 - half}L${2 - half} ${top + 5}H${-half}z`;
      const flower = (x: number, y: number, r: number) =>
        `<g fill="#ff5fa2" stroke="${ink}" stroke-width="1.500"><circle cx="${x - r}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y - r}" r="${r}"/></g><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="#ffcf33"/>`;
      return {
        front: sticker(ink, ({ area, line, inside }) =>
          bySize(
            size,
            `<g class="wippen" style="--o:50% 100%"><circle cx="0" cy="-20" r="12" ${area(green)}/>${inside(`${flower(0, -32, 3)}<path d="M-8-24v0M8-14v0M-7-14v0" stroke="${light}" stroke-width="2.400"/><g class="blinzeln"><circle cy="-21" r="5.500" fill="#fff"/><circle cx="1.500" cy="-21" r="2.700" fill="${ink}"/></g>`)}</g><path d="${pot(12, -13)}" ${area("#e0703a")}/>`,
            `<g class="wippen" style="--o:50% 100%;--w:5deg"><path d="M9-22H19V-32" ${line(ink, 10)}/><path d="M9-22H19V-32" ${line(green, 5.5)}/><path d="M-12-10V-34C-12-50 12-50 12-34V-10z" ${area(green)}/>${inside(`${flower(0, -47, 3)}<path d="M-8-17v0M8-15v0M0-15v0M19-28v0" stroke="${light}" stroke-width="2.400"/>${eyes(5, -35, 4.4, "#fff", ink)}<path d="M-8-27H8Q7-18 0-18Q-7-18-8-27z" fill="${ink}"/><path d="M-7-27l2.300 4.500 2.300-4.500 2.400 4.500 2.300-4.500 2.300 4.500 2.300-4.500z" fill="#fff"/>`)}</g><path d="${pot(15, -13)}" ${area("#e0703a")}/>${inside(`<path d="M-9-4H9" stroke="#ffd2a6" stroke-width="2.500"/>`)}`,
            `<g class="wippen" style="--o:50% 100%;--w:4deg"><path d="M12-20H23V-38M-12-24H-23V-42" ${line(ink, 11)}/><path d="M12-20H23V-38M-12-24H-23V-42" ${line(green, 6.5)}/><path d="M-16-10V-36C-16-56 16-56 16-36V-10z" ${area(green)}/>${inside(`<path d="M-13-13v0M13-12v0M23-32v0M-23-36v0M-12-46v0M12-46v0" stroke="${light}" stroke-width="2.600"/><path d="M-12-46L-2-41Q-6-34-12-38zM12-46L2-41Q6-34 12-38z" fill="#fff"/><circle cx="-6" cy="-40" r="1.900" fill="${ink}"/><circle cx="7" cy="-40" r="1.900" fill="${ink}"/><path d="M-13-33Q0-28 13-33Q14-14 0-14Q-14-14-13-33z" fill="${ink}"/><path d="M-6-17Q0-24 6-17Q0-13-6-17z" fill="#ff5fa2"/><path d="M-12-32.500l3 7 3-5.700 3 6.200 3-6.200 3 6.200 3-6.200 3 5.700 3-7Q0-28-12-32.500z" fill="#fff"/>${flower(0, -51, 3.4)}`)}</g><path d="${pot(19, -14)}" ${area("#e0703a")}/>${inside(`<path d="M-12-5l4-3 4 3 4-3 4 3 4-3 4 3" fill="none" stroke="#ffd2a6" stroke-width="2.200"/>`)}`,
          ),
        ),
      };
    },
  },
  {
    id: "begleiter-schnecke",
    name: "Turboschnecke",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plate, size }) => {
      const skin = "#ffc48a";
      const flame = (d: string, core: string) =>
        `<g class="flattern" style="--o:100% 50%;--w:.65;--t:.7s"><path d="${d}" fill="#ff7a1a" stroke="${ink}" stroke-width="2"/><path d="${core}" fill="#ffe14d"/></g>`;
      return {
        front: sticker(ink, ({ area, line, inside }) =>
          bySize(
            size,
            `<path d="M10-15L8-25M14-15L17-25" ${line(ink, 2.4)}/><path d="M-19 0C-14-6-2-5 5-7C6-11 5-19 12-19C20-19 20-10 18-5Q16 0 10 0z" ${area(skin)}/><g class="wippen" style="--w:4deg;--o:50% 100%"><circle cx="-4" cy="-14" r="11" ${area(glow)}/>${inside(`<path d="M-4-14C-4-17 0-17 0-13.500C0-9-9-9-9-14.500C-9-21 3-22 3.500-13" fill="none" stroke="${ink}" stroke-width="2.400"/>`)}</g><circle cx="8" cy="-26" r="3.200" ${area("#fff")}/><circle cx="17" cy="-26" r="3.200" ${area("#fff")}/>${inside(`<path d="M12-9Q15-7 17-10" fill="none" stroke="${ink}" stroke-width="2"/>`)}`,
            `${inside(flame("M-15-11C-22-17-25-13-30-10C-25-9-27-5-28-2C-22-1-17-3-14-6z", "M-15-10C-19-13-21-11-24-9C-20-8-18-6-14-7z"))}<path d="M13-20L10-34M17-20L21-34" ${line(ink, 2.8)}/><path d="M-20 0C-14-7 0-6 7-8C8-14 7-24 15-24C24-24 25-14 22-6Q20 0 12 0z" ${area(skin)}/><g class="wippen" style="--w:3deg;--o:50% 100%;--t:1.2s"><path d="M-22-33L-10-31L-12-24z" ${area(plate)}/><circle cx="-4" cy="-19" r="14.500" ${area(glow)}/>${inside(`<circle cx="-4" cy="-19" r="8" fill="#fff" stroke="${ink}" stroke-width="2"/><path d="M-6-22L-3-24V-14" fill="none" stroke="${ink}" stroke-width="2.800"/>`)}</g><circle cx="10" cy="-35" r="4" ${area("#fff")}/><circle cx="21" cy="-35" r="4" ${area("#fff")}/>${inside(`<circle cx="11" cy="-35" r="1.700" fill="${ink}"/><circle cx="22" cy="-35" r="1.700" fill="${ink}"/><path d="M14-12Q18-9 21-13" fill="none" stroke="${ink}" stroke-width="2.200"/>`)}`,
            `${inside(flame("M-17-34C-24-40-28-36-33-32C-28-30-31-26-32-22C-25-21-20-24-17-27z", "M-17-32C-22-35-24-33-27-30C-23-29-21-27-17-28z") + flame("M-17-16C-24-20-28-16-33-12C-28-11-30-7-31-3C-24-2-19-5-16-8z", "M-17-14C-22-16-24-13-27-11C-23-10-20-8-16-9z"))}<path d="M15-26L11-44M20-26L22-44" ${line(ink, 3)}/><path d="M-20 0C-14-8 2-7 8-9C9-16 8-31 17-31C28-31 28-17 25-7Q23 0 14 0z" ${area(skin)}/><path d="M-19-37H-6V-24H-19zM-19-19H-6V-5H-19z" ${area(plate)}/><circle cx="-2" cy="-24" r="18" ${area(glow)}/>${inside(`<path d="M-2-24C-2-30 6-29 5.500-22.500C5-15-10-14-11-25C-12-37 10-39 11-23" fill="none" stroke="${ink}" stroke-width="3"/><path d="M-14-34Q-9-39-3-39" fill="none" stroke="#fff" stroke-width="2.600"/>`)}<path d="M4-54H16V-43Q10-39 4-43zM16-54H28V-43Q22-39 16-43z" ${area("#fff")}/>${inside(`<path d="M6-52H14V-46H6zM18-52H26V-46H18z" fill="${glow}"/><circle cx="11.500" cy="-47" r="2" fill="${ink}"/><circle cx="23.500" cy="-47" r="2" fill="${ink}"/><path d="M14-18Q21-11 25-19z" fill="#fff" stroke="${ink}" stroke-width="2"/>`)}`,
          ),
        ),
      };
    },
  },
  {
    id: "begleiter-fisch",
    name: "Fisch im Glas",
    style: "suess",
    source: "truhe",
    grows: true,
    draw: ({ ink, size }) => {
      const glass = "#dff5ff";
      const water = "#4db8f5";
      const bubble = (x: number, y: number, delay: number) =>
        `<circle class="steigen" style="--w:10px;--d:-${delay}s" cx="${x}" cy="${y}" r="2" fill="#fff"/>`;
      return {
        front: sticker(ink, ({ area, inside }) =>
          bySize(
            size,
            `<path d="M-9-29H9L8-25C18-20 17-5 9 0H-9C-17-5-18-20-8-25z" ${area(glass)}/>${inside(`<path d="M-13-17H13C14-9 12-4 8-1.500H-8C-12-4-14-9-13-17z" fill="${water}"/><g class="schweben" style="--w:3px"><path d="M-4-8L-11-13V-3zM-6-8C-3-15 7-14 10-8C7-2-3-1-6-8z" fill="#ff8a1f" stroke="${ink}" stroke-width="1.800"/><circle cx="5" cy="-9.500" r="1.600" fill="${ink}"/></g>`)}`,
            `<path d="M-14-42H14L12-37C27-30 26-7 14 0H-14C-26-7-27-30-12-37z" ${area(glass)}/>${inside(`<path d="M-20-27H20C22-14 18-6 13-1.500H-13C-18-6-22-14-20-27z" fill="${water}"/>${bubble(14, -19, 0.6)}<g class="schweben" style="--w:3px"><path d="M-7-13L-17-21V-5z" fill="#e4495b" stroke="${ink}" stroke-width="2"/><path d="M-10-13C-7-26 10-26 14-16L7-13L14-9C9-2-6-2-10-13z" fill="#e4495b" stroke="${ink}" stroke-width="2"/><path d="M14-16l-2 4-1.500-2.700-2 4-1.500-2.300 7-1zM14-9l-2.500-3-1.500 2-2-2.500z" fill="#fff"/><circle cx="5" cy="-18.500" r="3.200" fill="#fff"/><circle cx="6" cy="-18" r="1.600" fill="${ink}"/><path d="M1-23l7 2.500" stroke="${ink}" stroke-width="2"/></g>`)}`,
            `<g class="schweben" style="--w:3px;--t:3.6s"><path d="M-6-36C-5-48 1-54 9-56C7-49 9-42 12-36z" ${area("#6d86a8")}/></g><path d="M-20-44H20L18-39C31-31 30-7 18 0H-18C-30-7-31-31-18-39z" ${area(glass)}/>${inside(`<path d="M-24-32H24C27-17 23-6 17-1.500H-17C-23-6-27-17-24-32z" fill="${water}"/><g class="schweben" style="--w:3px;--t:3.6s"><path d="M-14-17L-24-27L-21-15L-24-6z" fill="#6d86a8" stroke="${ink}" stroke-width="2"/><path d="M-17-16C-12-32 14-34 22-19L10-15L18-8C6 0-11-3-17-16z" fill="#6d86a8" stroke="${ink}" stroke-width="2.200"/><path d="M-13-12C-6-1 8-1 17-8L10-13C2-9-6-9-13-12z" fill="#fff"/><path d="M21-19l-2.500 5.500-2-4-2.500 5.500-2-4-3 4 1.500-5zM17-8.500l-2-4.500-2 2.500-3-4z" fill="#fff" stroke="${ink}" stroke-width=".8"/><circle cx="9" cy="-23" r="2.200" fill="${ink}"/><path d="M5-28l8 3" stroke="${ink}" stroke-width="2.200"/><path d="M-4-20v6M0-20v6" stroke="${ink}" stroke-width="1.800"/></g><path d="M-22-28Q-24-18-20-10" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M15-44l-4 7 5 3-3 6" fill="none" stroke="${ink}" stroke-width="1.800"/>`)}`,
          ),
        ),
      };
    },
  },
  {
    id: "begleiter-roboter",
    name: "Taschenroboter",
    style: "cool",
    source: "meister",
    grows: true,
    draw: ({ glow, ink, plate, size }) => ({
      front: sticker(ink, ({ area, line, inside }) =>
        bySize(
          size,
          `<g class="wippen" style="--o:50% 100%;--w:5deg"><path d="M0-24V-32" ${line(ink, 2.6)}/><circle cy="-34" r="3.500" ${area(glow)}/><rect x="-13" y="-26" width="26" height="19" rx="5" ${area(plate)}/>${inside(`<rect x="-9" y="-22" width="18" height="11" rx="3" fill="${ink}"/><g class="blinzeln"><circle cx="-4" cy="-16.500" r="2.500" fill="${glow}"/><circle cx="4" cy="-16.500" r="2.500" fill="${glow}"/></g>`)}</g><circle cy="-5" r="5" ${area(ink)}/>${inside(`<circle cy="-5" r="2" fill="${glow}"/>`)}`,
          `<path d="M-11-14L-21-10V-18M11-14L21-10V-18" ${line(ink, 4)}/><path d="M-11-20H11L9-6H-9z" ${area(plate)}/><rect x="-14" y="-7" width="28" height="8" rx="4" ${area(ink)}/><g class="wippen" style="--o:50% 100%;--w:4deg"><path d="M-9-41L-13-50M9-41L13-50" ${line(ink, 2.8)}/><circle cx="-13" cy="-51" r="3" ${area(glow)}/><circle cx="13" cy="-51" r="3" ${area(glow)}/><rect x="-17" y="-43" width="34" height="23" rx="6" ${area(plate)}/>${inside(`<rect x="-13" y="-39" width="26" height="15" rx="4" fill="${ink}"/><path d="M-9-32l3-3 3 3M3-32l3-3 3 3M-4-28H4" fill="none" stroke="${glow}" stroke-width="2.600"/>`)}</g>${inside(`<circle cx="0" cy="-13" r="3" fill="${glow}"/><path d="M-9-3v0M0-3v0M9-3v0" stroke="${glow}" stroke-width="3"/>`)}`,
          `${inside(`${groundShadow(16, ink)}<g class="flattern" style="--w:.7;--t:.8s"><path d="M-12-9L-8 0L-4-9zM12-9L8 0L4-9z" fill="${glow}" stroke="${ink}" stroke-width="1.500"/></g>`)}<g class="schweben" style="--w:3px"><path d="M-16-29L-25-21V-13M16-29L25-21V-13" ${line(ink, 6)}/><path d="M-30-14H-20V-6L-23-9L-25-5L-27-9L-30-6zM30-14H20V-6L23-9L25-5L27-9L30-6z" ${area(plate)}/><path d="M-19-33H19L14-13L6-9H-6L-14-13z" ${area(plate)}/>${both(`<path d="M13-38L24-41L28-29L17-26z" ${area(ink)}/>`)}<path d="M-13-52L-19-57M13-52L19-57" ${line(ink, 3)}/><path d="M-13-54H13L16-44L11-34H-11L-16-44z" ${area(plate)}/>${inside(`<path d="M-11-49H11L12.500-44L10-40H-10L-12.500-44z" fill="${ink}"/><path class="fliessen" style="--w:-22;--t:1.600s" d="M-10-44.500H10" stroke="${glow}" stroke-width="4" stroke-dasharray="6 5"/><circle cy="-23" r="6.500" fill="${ink}"/><circle cy="-23" r="4" fill="${glow}"/><path d="M-13-29l5 2M13-29l-5 2M-19-35l5-1M19-35l-5-1" stroke="${glow}" stroke-width="2.200"/>`)}</g>`,
        ),
      ),
    }),
  },
  {
    id: "begleiter-fuchs",
    name: "Sternenfuchs",
    style: "suess",
    source: "legende",
    grows: true,
    draw: ({ glow, ink, size }) => {
      const fur = "#5a45c9";
      const gold = "#ffcf33";
      return {
        front: sticker(ink, ({ area, inside }) => {
          /** Fächer aus Schweifen um die Hüfte. */
          const tails = (
            fan: (readonly [angle: number, scale: number])[],
            d: string,
            tip: string,
          ) =>
            `<g class="wippen" style="--o:50% 100%;--w:4deg;--t:3s">${fan
              .map(
                ([angle, scale]) =>
                  `<g transform="rotate(${angle} 0 -5) scale(${scale})"><path d="${d}" ${area(fur)}/>${inside(`<path d="${tip}" fill="${glow}"/>`)}</g>`,
              )
              .join("")}</g>`;
          return bySize(
            size,
            `${tails([[52, 1]], "M0-4C-9-12-8-22 1-31C9-22 9-12 0-4z", "M1-29C-3-25-5-21-5-18L0-21L6-18C6-22 4-26 1-29z")}<path d="M-8 0C-11-8-7-13 0-13C7-13 11-8 8 0z" ${area(fur)}/><path d="M-13-23L-12-37L-5-30H5L12-37L13-23L0-9z" ${area(fur)}/>${inside(`<path d="M-12-22L-4-19L0-10L4-19L12-22L0-10z" fill="#fff"/>${eyes(5.5, -22, 3, "#fff", ink)}<circle cy="-11.500" r="2" fill="${ink}"/>`)}`,
            `${tails(
              [
                [-56, 0.9],
                [56, 0.9],
                [26, 1.05],
              ],
              "M0-4C-11-14-10-26 1-38C11-26 11-14 0-4z",
              "M1-35C-4-30-6-25-6.500-22L0-26L7-22C7-26 5-31 1-35z",
            )}<path d="M-11 0C-15-12-8-20 0-20C8-20 15-12 11 0z" ${area(fur)}/><path d="M-17-33L-15-52L-6-43H6L15-52L17-33L0-16z" ${area(fur)}/>${inside(`<path d="M-15.500-32L-5-28L0-17L5-28L15.500-32L0-17z" fill="#fff"/><path d="M-5-13L0-3L5-13L0-15z" fill="#fff"/>${eyes(7, -33, 3.8, "#fff", ink)}<circle cy="-19" r="2.500" fill="${ink}"/><path d="${star(0, -39, 4)}" fill="${gold}"/>`)}`,
            `${tails(
              [
                [-78, 0.66],
                [78, 0.66],
                [-52, 0.8],
                [52, 0.8],
                [-28, 1],
                [28, 1],
              ],
              "M0-4C-10-18-10-34 1-49C12-34 11-18 0-4z",
              "M1-46C-5-40-6.500-34-7-30L0-35L8-30C8-35 6-41 1-46z",
            )}<path d="M-13 0C-18-14-10-24 0-24C10-24 18-14 13 0z" ${area(fur)}/><path d="M-19-34L-18-56L-7-45H7L18-56L19-34L0-16z" ${area(fur)}/>${inside(`<path d="M-15-49l1 8 4-3zM15-49l-1 8-4-3z" fill="${glow}"/><path d="M-17.500-33L-6-29L0-17L6-29L17.500-33L0-17z" fill="#fff"/><path d="M-6-14L0-2L6-14L0-16z" fill="#fff"/><path d="M-13-38L-3-33Q-8-28-13-38zM13-38L3-33Q8-28 13-38z" fill="${gold}"/><circle cy="-19" r="2.800" fill="${ink}"/><path class="funkeln" style="--t:2.600s" d="${star(0, -40, 6)}" fill="${gold}"/>`)}`,
          );
        }),
      };
    },
  },
];
