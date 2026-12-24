import { MOTION_STYLE } from "../art/motion";
import { at, bob, createPen, INK, joint } from "../art/pen";
import { MONSTERS, type MonsterId } from "./monsters";

/** Zeichnungen der Monster als SVG-Text; Boden bei y = 0, Blick nach links. */
export function monsterSvg(
  kind: MonsterId,
  /** Anteil des übrigen Lebens, 0 bis 1: Der Radierfüßler verliert Glieder. */
  health = 1,
): string {
  const drawing: Record<MonsterId, () => string> = {
    radierfuessler: () => eraser(health),
    geodreieck: crocodile,
    bruchstueck: jaw,
    splitter: shard,
    spanling: shaving,
    zirkelspinne: compass,
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-116 -172 232 180" role="img" aria-label="${MONSTERS[kind].name}">${MOTION_STYLE}${drawing[kind]()}</svg>`;
}

function ground(x: number, half: number) {
  return `<ellipse cx="${x}" cy="0" rx="${half}" ry="6" fill="${INK}" opacity=".18"/>`;
}

const SEGMENTS = [
  [-10, -88, 62],
  [2, -62, 80],
  [5, -37, 55],
  [25, -24, 12],
  [50, -22, -3],
  [73, -26, -18],
  [92, -38, -42],
] as const;
const RUBBERS = ["#ff8fa3", "#3b6fd6", "#ffffff"] as const;

/** Tausendfüßler aus Radiergummis; Glieder brechen vom Schwanz her ab. */
function eraser(health: number): string {
  const left = Math.ceil(health * SEGMENTS.length);
  // Verliert er fast alles, sinkt der Rest auf den Boden und steht dort.
  const last = Math.max(0, Math.min(2, left - 1));
  const drop = SEGMENTS[2][1] - SEGMENTS[last]![1];
  /** Vorn greifen Arme nach beiden Seiten, hinten stehen Beine am Boden. */
  const legs = (index: number) => {
    const [x, y] = SEGMENTS[index]!;
    const floor = -3 - (index <= 2 ? drop : 0);
    const path =
      index < last
        ? `M${x - 10} ${y}l-17 3-5 11M${x + 10} ${y + 4}l17 1 6 10`
        : `M${x - 8} ${y + 6}L${x - 10} ${floor}h-7M${x + 8} ${y + 6}L${x + 7} ${floor}h-7`;
    return `<path d="${path}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
  };
  const segment = (index: number) => {
    const [x, y, turn] = SEGMENTS[index]!;
    return `${legs(index)}<g class="schweben" style="--w:3px;--t:1.6s;--d:-${index * 0.2}s"><g transform="translate(${x} ${y}) rotate(${turn})"><path d="M-15-12l5-4H12l5 5V11l-6 5H-12l-5-6z" fill="${RUBBERS[index % 3]}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M-14 8l4 6H11l4-5V4Q0 9-14 4z" fill="${INK}" opacity=".28"/><path d="M-6-10l5 4-3 5M7-9l-3 5" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g></g>`;
  };
  const body = SEGMENTS.slice(0, left)
    .map((_, index) => segment(index))
    .reverse()
    .join("");
  const crumbs = SEGMENTS.slice(left)
    .map(
      (_, index) =>
        `<path d="M${46 + index * 9} ${-1 - (index % 2) * 5}l4-8 8 2 1 7z" fill="${RUBBERS[index % 3]}" stroke="${INK}" stroke-width="2"/>`,
    )
    .join("");
  const head = `<g transform="translate(-34 -116)"><g class="wippen" style="--w:3deg;--t:2.8s"><path d="M12-22q12-20 30-16M-4-24q-2-20-22-22" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-22 14q-26 0-24 24q8-12 26-10zM0 20q-14 12-4 28q2-14 18-20z" fill="${INK}"/><path d="M-34-12l12-14 38-2 14 12-2 30-14 12-36-2-14-12z" fill="#ff8fa3" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-34-12l12-14 38-2 14 12-12 4-10-6-12 8-10-6z" fill="${INK}"/><g fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="-19" cy="-1" r="9"/><circle cx="5" cy="-3" r="7"/><circle cx="21" cy="-1" r="4.5"/></g><g fill="#e0123c"><circle cx="-22" cy="0" r="4"/><circle cx="2" cy="-2" r="3.2"/><circle cx="20" cy="-1" r="2"/></g><path d="M-32 10L22 8l-6 12-7-6-7 10-7-9-8 10-6-9-7 7z" fill="${INK}"/><path d="M-27 11l4 7 4-8zM-13 10l4 8 4-8zM2 9l4 7 4-7z" fill="#fff"/></g></g>`;
  return `${ground(6 + left * 5, 34 + left * 6)}<g transform="translate(0 ${drop})">${body}${head}</g>${crumbs}`;
}

/** Durchsichtiges Plastik der Geodreiecke. */
const GLASS = "#a9e8f2";
const GLASS_SHADE = "rgba(20,90,130,.32)";
const RED = "#e0123c";
const WOOD = "#e8b27a";
const WOOD_SHADE = "rgba(120,50,0,.3)";

/** Legt eine Zeichnung im Raster 400 × 400 (Boden bei 372) auf die Bühne. */
function stage(scale: number, center: number, svg: string): string {
  return `<g transform="scale(${scale}) translate(${-center} -372)">${svg}</g>`;
}

/** Zahnreihe oder Teilstriche: dasselbe Stück mehrmals entlang einer Linie. */
function row(
  count: number,
  [x, y]: readonly [number, number],
  [dx, dy]: readonly [number, number],
  piece: string,
): string {
  return Array.from(
    { length: count },
    (_, index) =>
      `M${(x + dx * index).toFixed(1)} ${(y + dy * index).toFixed(1)}${piece}`,
  ).join("");
}

/** Zorniges Auge, Blick nach links. */
function glare(x: number, y: number, size: number): string {
  const pen = createPen("farbe", INK, false);
  return at(
    x,
    y,
    size,
    pen.shape("M-24 0C-20-24 16-24 24 4C14 18-14 16-24 0z", "#fff", {
      width: 5,
    }) +
      pen.fill("M-4-13C6-13 10-4 8 8C0 14-8 10-10 2C-10-6-8-11-4-13z", RED) +
      pen.fill("M-3-8q5 8 0 16q-5-8 0-16z", INK) +
      pen.line("M-30-4L8-24L30-6", INK, 8),
  );
}

/** Winkelkroko: Die Kiefer sind zwei Winkel, die Teilstriche liegen daneben. */
function crocodile(): string {
  const pen = createPen("farbe", INK, false);
  const leg = (d: string, shade: string) =>
    pen.shape(d, GLASS, { shade, shadeColor: GLASS_SHADE });
  const upper = joint(
    284,
    300,
    4,
    1.8,
    0,
    pen.shape(row(6, [56, 214], [36, 14], "l19 33 17-19z"), "#fff", {
      width: 4,
    }) +
      pen.shape(
        "M24 196L300 330L316 306C322 252 300 196 262 168C250 150 226 150 220 168C160 170 92 178 24 196z",
        GLASS,
        {
          shade: "M24 196L300 330L316 306L300 296C200 260 110 216 24 196z",
          shadeColor: GLASS_SHADE,
          light:
            "M50 192C110 180 170 176 222 176L216 186C160 186 110 190 70 200z",
          lightColor: "rgba(255,255,255,.75)",
          inside:
            pen.line(row(10, [66, 210], [22, 10.6], "l5-12")) +
            pen.line("M196 262A54 54 0 0 1 262 206"),
        },
      ) +
      pen.line("M44 196l8-6", INK, 5) +
      glare(242, 176, 1),
  );
  const lower = at(
    0,
    -28,
    1,
    pen.shape("M286 300L380 344L372 366L280 356z", GLASS, {
      shade: "M280 340L390 356V380H270z",
      shadeColor: GLASS_SHADE,
      inside: pen.line("M300 322l-4 22M322 330l-5 22M344 340l-4 20"),
    }) +
      pen.shape(row(6, [58, 318], [34, 2], "l17-24 17 26z"), "#fff", {
        width: 4,
      }) +
      pen.shape("M40 318L292 330L272 366H92C70 366 48 344 40 318z", GLASS, {
        shade: "M30 346L300 350V380H30z",
        shadeColor: GLASS_SHADE,
        inside: pen.line(row(9, [72, 326], [22, 1], "v12")),
      }),
  );
  return `${ground(0, 88)}${stage(
    0.61,
    206,
    leg("M118 330L104 372H146L152 330z", "M100 320H122V376H100z") +
      leg("M238 330L236 372H280L276 330z", "M230 320H250V376H230z") +
      lower +
      upper +
      pen.raw(
        `<circle cx="292" cy="318" r="15" fill="#ffcf33" stroke="${INK}" stroke-width="6"/>`,
      ) +
      pen.line("M284 318h16"),
  )}`;
}

/** Bruchstück des Krokos: ein Kiefer, der auf eigenen Füßen weiterläuft. */
function jaw(): string {
  const pen = createPen("farbe", INK, false);
  const foot = (x: number) =>
    pen.shape(
      `M${x} 318L${x - 4} 352L${x - 26} 372H${x + 26}L${x + 24} 318z`,
      GLASS,
      {
        shade: `M${x + 8} 310H${x + 40}V376H${x + 4}z`,
        shadeColor: GLASS_SHADE,
      },
    );
  return `${ground(4, 74)}${stage(
    0.72,
    196,
    foot(160) +
      foot(236) +
      bob(
        4,
        1.6,
        pen.shape(row(5, [84, 290], [34, 8], "l16 32 18-24z"), "#fff", {
          width: 4,
        }) +
          pen.shape(
            "M52 278L276 336L306 318L296 262L314 244L288 224L292 196C262 172 220 176 204 200C150 216 96 242 52 278z",
            GLASS,
            {
              shade: "M52 278L276 336L306 318L298 290C210 296 120 282 52 278z",
              shadeColor: GLASS_SHADE,
              light:
                "M88 262C120 242 160 226 200 216L200 228C160 238 124 252 100 268z",
              lightColor: "rgba(255,255,255,.75)",
              inside:
                pen.line(row(7, [104, 288], [24, 6.2], "l4-13")) +
                pen.line("M296 262l-26-6 10-18-20-10"),
            },
          ) +
          glare(228, 206, 0.95),
      ),
  )}`;
}

/** Splitter: eine Spitze mit einem Auge und zu großem Maul. */
function shard(): string {
  const pen = createPen("farbe", INK, false);
  return `${ground(0, 46)}${stage(
    0.72,
    200,
    pen.shape("M166 326L152 372H184L192 330z", GLASS) +
      pen.shape("M220 326L218 372H252L242 326z", GLASS, {
        shade: "M230 310H260V376H232z",
        shadeColor: GLASS_SHADE,
      }) +
      joint(
        204,
        350,
        3,
        1.1,
        0,
        pen.shape(
          "M140 316L154 262L176 256L186 178L212 214L232 208L262 322L236 344H160z",
          GLASS,
          {
            shade:
              "M212 214L232 208L262 322L236 344H200C232 310 226 250 212 214z",
            shadeColor: GLASS_SHADE,
            light: "M186 192L194 206L186 254L178 256z",
            lightColor: "rgba(255,255,255,.75)",
            inside: pen.line("M250 276l-13 3M255 294l-13 3M245 258l-13 3"),
          },
        ) +
          pen.shape("M148 300L226 300L212 328H164z", INK, { width: 3 }) +
          pen.fill(
            "M154 301l9 14 9-14zM174 301l9 14 9-14zM194 301l9 14 9-14z",
            "#fff",
          ) +
          glare(186, 274, 0.9),
      ),
  )}`;
}

/** Spanling: eine Kragenechse aus Holz; der Kragen ist der Anspitzspan. */
function shaving(): string {
  const pen = createPen("farbe", INK, false);
  const rim =
    "M52 238L62 218L40 206L54 188L36 170L56 156L46 134L70 128L70 104L94 106L104 82L126 92L144 70L162 86L184 68L198 88L220 70L234 90L258 76L268 98L294 90L300 114L324 114L322 138L346 146L336 168L356 184L340 200L350 220L330 232";
  const collar = joint(
    200,
    208,
    3,
    1.6,
    0,
    pen.shape(
      `M200 210C150 260 96 268 ${rim.slice(1)}C290 266 246 256 200 210z`,
      "#f0c08a",
      {
        inside:
          pen.line(rim, RED, 30) +
          pen.line(
            "M200 200L84 230M200 200L68 176M200 200L90 124M200 200L148 96M200 200L212 90M200 200L276 106M200 200L322 152M200 200L328 212",
            "#b87436",
          ),
      },
    ),
  );
  const head = bob(
    3,
    1.6,
    pen.shape(
      "M144 178C146 136 176 122 204 122C236 122 262 142 262 182C262 214 236 226 224 250L204 276L186 250C168 226 144 214 144 178z",
      WOOD,
      {
        shade: "M262 120L236 130C246 180 232 230 204 276H280z",
        shadeColor: WOOD_SHADE,
        inside: pen.fill("M176 246H232L204 282z", "#3a3150"),
      },
    ) +
      pen.shape("M152 164L190 178C186 200 156 200 152 164z", "#fff", {
        width: 5,
      }) +
      pen.shape("M248 164L210 178C214 200 244 200 248 164z", "#fff", {
        width: 5,
      }) +
      pen.fill(
        "M166 183a6 6 0 1 0 12 0a6 6 0 1 0-12 0zM216 183a6 6 0 1 0 12 0a6 6 0 1 0-12 0z",
        INK,
      ) +
      pen.line("M146 156L192 174M254 156L208 174", INK, 8) +
      pen.line("M176 224L188 232L200 224L212 232L224 224", INK, 5),
  );
  return `${ground(0, 62)}${stage(
    0.56,
    200,
    joint(
      250,
      320,
      6,
      1.5,
      0,
      pen.shape(
        "M232 290C280 300 310 330 344 304C350 340 290 362 232 336z",
        WOOD,
        {
          shade: "M230 320L350 310V370H230z",
          shadeColor: WOOD_SHADE,
        },
      ),
    ) +
      pen.shape("M168 326L150 372H184L196 334z", WOOD) +
      pen.shape("M224 326L232 372H266L246 322z", "#d79a5f") +
      pen.shape(
        "M160 246C148 300 160 340 200 344C242 342 252 300 240 246z",
        WOOD,
        {
          shade: "M260 240H222C232 300 214 330 170 344H260z",
          shadeColor: WOOD_SHADE,
          inside: pen.line(
            "M178 270c10 4 20 4 28 0M176 290c10 4 22 4 30 0M176 310c10 4 20 4 28 0",
            "#b87436",
          ),
        },
      ) +
      collar +
      head,
  )}`;
}

/** Spinne aus Zirkeln: vier Beinpaare mit Nadelspitzen, Gelenk als Kopf. */
function compass(): string {
  const legs = [
    "M22-84L62-138L104 0",
    "M24-74L74-108L84 2",
    "M22-64L58-82L58 4",
    "M16-58L36-62L30 5",
  ]
    .map((path, index) => {
      const [, ...joints] = path.split("L");
      const [knee, foot] = joints as [string, string];
      const [kx, ky] = split(knee);
      const [fx, fy] = split(foot);
      const nx = kx + (fx - kx) * 0.82;
      const ny = ky + (fy - ky) * 0.82;
      return `<g class="wippen" style="--w:2deg;--o:0% 50%;--t:1.900s;--d:-${index * 0.45}s"><path d="${path}" fill="none" stroke="${INK}" stroke-width="13" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#c9ccd8" stroke-width="6" stroke-linejoin="round"/><path d="M${nx.toFixed(1)} ${ny.toFixed(1)}L${fx} ${fy}" stroke="${INK}" stroke-width="7"/><circle cx="${kx}" cy="${ky}" r="7" fill="#ffcf33" stroke="${INK}" stroke-width="4"/></g>`;
    })
    .join("");
  const thread = `<path class="fliessen" style="--w:-24;--t:3s" d="M0-172V-124" stroke="#fff" stroke-width="4" stroke-dasharray="8 4"/>`;
  return `${ground(0, 96)}${thread}${legs}<g transform="scale(-1 1)">${legs}</g><g class="schweben" style="--w:4px;--t:2.2s"><path d="M-9-128H9V-104H-9z" fill="#c9ccd8" stroke="${INK}" stroke-width="5"/><path d="M-9-120H9M-9-112H9" stroke="${INK}" stroke-width="3"/><path d="M0-108C30-108 40-88 36-68C32-46 16-38 0-38C-16-38-32-46-36-68C-40-88-30-108 0-108z" fill="#e0123c" stroke="${INK}" stroke-width="6"/><path d="M14-104C34-98 38-82 35-66C31-50 20-42 8-39C26-58 28-82 14-104z" fill="${INK}" opacity=".25"/><g fill="#fff" stroke="${INK}" stroke-width="3.5"><circle cx="-13" cy="-78" r="10"/><circle cx="13" cy="-78" r="10"/><circle cx="-23" cy="-94" r="5"/><circle cx="23" cy="-94" r="5"/><circle cx="-7" cy="-97" r="4.5"/><circle cx="7" cy="-97" r="4.5"/></g><g fill="${INK}"><circle cx="-11" cy="-76" r="4.5"/><circle cx="11" cy="-76" r="4.5"/><circle cx="-22" cy="-94" r="2"/><circle cx="22" cy="-94" r="2"/></g><path d="M-28-92L-4-84M28-92L4-84" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-18-60Q0-52 18-60L12-46 6-54 0-45-6-54-12-46z" fill="${INK}"/><path d="M-10-50L-14-32M10-50L14-32" stroke="#c9ccd8" stroke-width="5" stroke-linecap="round"/></g>`;
}

function split(point: string): [number, number] {
  const [, x, y] = /^(-?\d+) ?(-?\d+)$/.exec(point)!;
  return [Number(x), Number(y)];
}
