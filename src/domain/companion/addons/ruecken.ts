import { both, type Addon } from "./types";

type Point = readonly [x: number, y: number];

const WHITE = "#fff";
const SHADE = "#d5ddf2";
const GOLD = "#ffcf33";
const ORANGE = "#ff8a1f";
const RED = "#e0344b";

const round = (value: number) => Math.round(value * 10) / 10;

/** Umriss für alles, was in den folgenden Zeichenhilfen steckt. */
const outlined = (ink: string, content: string, width = 3) =>
  `<g stroke="${ink}" stroke-width="${width}" stroke-linejoin="round">${content}</g>`;

/** Schlägt vom Rücken aus; `beat` ist die Dauer eines Flügelschlags. */
const flap = (beat: number, content: string, narrow = 0.84) =>
  `<g class="flattern" style="--o:0% 100%;--t:${beat}s;--w:${narrow}">${content}</g>`;

/** Winkel in Grad: 0 nach außen, -90 nach oben. */
type Quill = readonly [x: number, y: number, angle: number, length: number];

function feathers(
  quills: readonly Quill[],
  half: number,
  fill: string,
): string {
  return quills
    .map(
      ([x, y, angle, length]) =>
        `<path transform="translate(${x} ${y}) rotate(${angle})" fill="${fill}" d="M0-${half * 0.6}C${round(length * 0.4)}-${half * 1.3} ${round(length * 0.9)}-${half} ${length} 0C${round(length * 0.85)} ${half} ${round(length * 0.4)} ${half} 0 ${half * 0.6}z"/>`,
    )
    .join("");
}

/** Flammenzunge statt Feder: spitz und leicht geschwungen. */
function flames(quills: readonly Quill[], half: number, fill: string): string {
  return quills
    .map(
      ([x, y, angle, length]) =>
        `<path transform="translate(${x} ${y}) rotate(${angle})" fill="${fill}" d="M-4 0C${round(length * 0.2)}-${half * 1.5} ${round(length * 0.6)}-${half * 0.9} ${length}-${half}C${round(length * 0.8)}-${half * 0.1} ${round(length * 0.6)} ${half * 1.3} ${round(length * 0.2)} ${half}z"/>`,
    )
    .join("");
}

/** Metallblatt mit Lichtkante und Leuchtspitze. */
function blades(
  quills: readonly Quill[],
  half: number,
  plate: string,
  glow: string,
): string {
  return quills
    .map(
      ([x, y, angle, length]) =>
        `<g transform="translate(${x} ${y}) rotate(${angle})"><path fill="${plate}" d="M0-${half}H${length - 14}L${length} ${half}H0z"/><path stroke="none" fill="#fff" opacity=".3" d="M3-${half - 2}H${length - 15}l3 3H3z"/><path fill="${glow}" d="M${length - 14}-${half}L${length} ${half}H${length - 20}z"/></g>`,
    )
    .join("");
}

/** Gefaltetes Heftblatt: Fächer um den Ansatz, mit Linien und rotem Rand. */
function paperFan(
  angles: readonly number[],
  reach: readonly number[],
  ink: string,
): string {
  const at = (index: number, part: number): string => {
    const turn = (angles[index]! * Math.PI) / 180;
    const length = reach[index]! * part;
    return `${round(14 + Math.cos(turn) * length)} ${round(4 + Math.sin(turn) * length)}`;
  };
  const line = (part: number) =>
    `M${angles.map((_, index) => at(index, part)).join("L")}`;
  const folds = angles
    .slice(1)
    .map(
      (_, index) =>
        `<path fill="${index % 2 ? SHADE : WHITE}" d="M14 4L${at(index, 1)}L${at(index + 1, 1)}z"/>`,
    )
    .join("");
  return `${outlined(ink, folds)}<g fill="none" stroke-width="2"><path stroke="#5b8def" d="${[0.58, 0.68, 0.78].map(line).join("")}"/><path stroke="${RED}" stroke-width="2.4" d="${line(0.89)}"/></g>`;
}

/** Fangarm entlang zweier Bézierbögen, zur Spitze hin schmaler. */
function tentacle(
  [a, b, c, d, e, f, g]: readonly [
    Point,
    Point,
    Point,
    Point,
    Point,
    Point,
    Point,
  ],
  half: number,
  fill: string,
): string {
  const spine: { x: number; y: number; nx: number; ny: number }[] = [];
  for (const [index, [p, q, r, s]] of [
    [a, b, c, d] as const,
    [d, e, f, g] as const,
  ].entries()) {
    for (let step = index; step <= 7; step += 1) {
      const t = step / 7;
      const u = 1 - t;
      const mix = (axis: 0 | 1) =>
        u * u * u * p[axis] +
        3 * u * u * t * q[axis] +
        3 * u * t * t * r[axis] +
        t * t * t * s[axis];
      const slope = (axis: 0 | 1) =>
        u * u * (q[axis] - p[axis]) +
        2 * u * t * (r[axis] - q[axis]) +
        t * t * (s[axis] - r[axis]);
      const length = Math.hypot(slope(0), slope(1)) || 1;
      spine.push({
        x: mix(0),
        y: mix(1),
        nx: -slope(1) / length,
        ny: slope(0) / length,
      });
    }
  }
  const width = (index: number) => half * (1 - index / (spine.length + 2));
  const side = (sign: 1 | -1) =>
    spine.map(
      ({ x, y, nx, ny }, index) =>
        `${round(x + sign * nx * width(index))} ${round(y + sign * ny * width(index))}`,
    );
  const suckers = spine
    .map(({ x, y, nx, ny }, index) =>
      index > 3 && index % 2 === 0
        ? `<circle cx="${round(x + nx * width(index) * 0.35)}" cy="${round(y + ny * width(index) * 0.35)}" r="${round(width(index) * 0.36)}"/>`
        : "",
    )
    .join("");
  return `<path fill="${fill}" d="M${[...side(1), ...side(-1).reverse()].join("L")}z"/><g fill="#ffb8dd" stroke="none">${suckers}</g>`;
}

const star = (x: number, y: number, size: number) =>
  `M${x} ${y - size}l${round(size * 0.3)} ${round(size * 0.7)} ${round(size * 0.7)} ${round(size * 0.3)}-${round(size * 0.7)} ${round(size * 0.3)}-${round(size * 0.3)} ${round(size * 0.7)}-${round(size * 0.3)}-${round(size * 0.7)}-${round(size * 0.7)}-${round(size * 0.3)} ${round(size * 0.7)}-${round(size * 0.3)}z`;

/** Flicken der Kuscheldecke: Reihen werden nach unten breiter. */
function patches(colors: readonly string[]): string {
  const rows = [-8, 14, 36, 58, 80];
  const at = (column: number, row: number) =>
    `${round((column - 3) * (9 + row * 6.4))} ${round(rows[row]! - Math.abs(column - 3) * row * 1.6)}`;
  let drawn = "";
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 6; column += 1) {
      drawn += `<path fill="${colors[(column + row * 2) % colors.length]}" d="M${at(column, row)}L${at(column + 1, row)}L${at(column + 1, row + 1)}L${at(column, row + 1)}z"/>`;
    }
  }
  return drawn;
}

/** Flügel und Umhänge. Ursprung: Rückenmitte auf Schulterhöhe. */
export const ruecken: readonly Addon[] = [
  {
    id: "ruecken-fledermaus",
    name: "Fledermausflügel",
    style: "grusel",
    source: "start",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      behind: both(
        [
          flap(
            0.9,
            `<path d="M18 4C26-36 44-62 74-76C69-64 71-54 80-46C70-46 64-40 65-30C55-34 46-28 42-14z" fill="${ink}" stroke="${glow}" stroke-width="3" stroke-linejoin="round"/>`,
          ),
          flap(
            1.6,
            `<path d="M14 6C26-46 52-76 94-86C86-70 87-58 98-46C82-48 74-40 76-24C62-30 50-20 42 12z" fill="${ink}" stroke="${glow}" stroke-width="3" stroke-linejoin="round"/><path d="M24-4C40-42 60-64 86-78M34 0C48-24 64-38 86-46" fill="none" stroke="${glow}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>`,
          ),
          flap(
            2.6,
            `<path d="M12 10C18-50 36-82 62-92C78-94 94-92 108-86C98-72 98-58 108-46C95-46 90-34 98-16C82-20 72-8 76 14C62 8 48 14 40 34z" fill="${ink}" stroke="${glow}" stroke-width="3.4" stroke-linejoin="round"/><path d="M62-90C76-88 88-86 100-82M60-88C74-74 86-60 100-48M58-86C66-60 76-40 90-20M56-84C56-50 62-20 70 6" fill="none" stroke="${glow}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/><path d="M54-86L50-96L64-94L68-88z" fill="${WHITE}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`,
          ),
        ][size - 1]!,
      ),
    }),
  },
  {
    id: "ruecken-engel",
    name: "Engelsflügel",
    style: "suess",
    source: "start",
    grows: true,
    draw: ({ ink, size }) => ({
      behind: both(
        [
          flap(
            1,
            outlined(
              ink,
              feathers(
                [
                  [46, -46, 26, 30],
                  [48, -52, -6, 34],
                  [48, -56, -38, 34],
                ],
                8,
                WHITE,
              ) +
                `<path fill="${WHITE}" d="M20 0C22-34 36-60 58-64C66-62 64-54 56-52C44-44 36-24 32 0z"/>`,
            ),
          ),
          flap(
            1.8,
            outlined(
              ink,
              feathers(
                [
                  [34, -18, 44, 42],
                  [42, -34, 28, 48],
                  [50, -46, 10, 48],
                  [54, -54, -10, 46],
                  [54, -58, -32, 44],
                ],
                9,
                SHADE,
              ) +
                feathers(
                  [
                    [34, -30, 32, 30],
                    [42, -44, 12, 32],
                    [48, -56, -14, 30],
                  ],
                  8,
                  WHITE,
                ) +
                `<path fill="${WHITE}" d="M14 6C18-38 36-74 62-78C72-76 70-67 61-65C44-56 34-28 28 4z"/>`,
            ),
          ),
          flap(
            3,
            outlined(
              ink,
              feathers(
                [
                  [30, 0, 58, 48],
                  [38, -14, 46, 58],
                  [46, -30, 34, 64],
                  [52, -44, 20, 60],
                  [58, -56, 4, 50],
                  [60, -64, -14, 47],
                  [60, -70, -32, 44],
                ],
                9,
                SHADE,
              ) +
                feathers(
                  [
                    [30, -12, 50, 36],
                    [38, -28, 36, 40],
                    [46, -44, 20, 38],
                    [52, -58, 2, 36],
                    [56, -68, -18, 32],
                  ],
                  9,
                  WHITE,
                ) +
                `<path fill="${WHITE}" d="M12 10C14-46 34-88 66-94C77-92 76-82 65-80C46-70 32-34 26 8z"/><path fill="none" stroke="${SHADE}" stroke-linecap="round" d="M21-20C26-50 38-74 60-87"/>`,
            ),
            0.88,
          ),
        ][size - 1]!,
      ),
    }),
  },
  {
    id: "ruecken-drache",
    name: "Drachenflügel",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plate, size }) => {
      const bone = (path: string, width: number) =>
        `<path d="${path}" fill="none" stroke="${ink}" stroke-width="${width + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${plate}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
      const claw = (x: number, y: number) =>
        `<path d="M${x - 6} ${y + 2}L${x + 1} ${y - 14}L${x + 7} ${y + 2}z" fill="${GOLD}" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>`;
      return {
        behind: both(
          [
            flap(
              1,
              `<path d="M20 4L46-66L80-58L68-46L74-28L54-32L42-8z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>${bone("M20 4L46-66L76-58", 3)}`,
            ),
            flap(
              1.8,
              `<path d="M14 8L48-76L98-70L84-54L94-30L72-34L66-8L46-14L36 14z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>${bone("M48-74L88-34", 2)}${bone("M14 8L48-74L92-69", 4)}${claw(47, -78)}`,
            ),
            flap(
              2.8,
              `<path d="M12 12L36-50L58-80L108-76L94-58L108-34L92-26L98 4L78 2L70 28L54 14L36 38z" fill="${glow}" stroke="${ink}" stroke-width="3.4" stroke-linejoin="round"/><path d="M58-78L94-58L78-46L92-26L70-26L78 2L56-8L54 14L38-6z" fill="${ink}" opacity=".22"/>${bone("M58-78L101-36M58-78L92-1M54-74L68 20", 2.4)}${bone("M12 12L36-50L58-78L102-75", 5)}${claw(57, -80)}${claw(35, -50)}`,
              0.88,
            ),
          ][size - 1]!,
        ),
      };
    },
  },
  {
    id: "ruecken-schmetterling",
    name: "Falterflügel",
    style: "suess",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      behind: both(
        [
          flap(
            1.1,
            `<path d="M18 2C26-40 48-76 78-78C94-72 92-44 74-34C84-28 80-14 66-14C48-10 32-6 18 2z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M62-71C76-78 88-74 88-60C86-48 80-40 72-38C78-52 74-64 62-71z" fill="${ink}"/><circle cx="62" cy="-50" r="6.500" fill="${WHITE}"/>`,
          ),
          flap(
            1.8,
            outlined(
              ink,
              `<path fill="${WHITE}" d="M18-2C56-24 94-14 92 8C88 30 56 26 18 6z"/><path fill="${glow}" d="M14 4C20-48 58-92 90-84C108-74 94-26 46-10z"/>`,
            ) +
              `<path d="M44-34C54-58 70-72 84-74C92-66 86-46 70-34z" fill="${ink}"/><circle cx="74" cy="-56" r="8" fill="${WHITE}"/><circle cx="80" cy="4" r="5" fill="${glow}"/>`,
            0.7,
          ),
          flap(
            2.8,
            outlined(
              ink,
              `<path fill="${WHITE}" d="M16-4C60-30 104-22 106 4C106 18 98 26 90 30C94 42 92 54 84 62C82 50 74 42 62 40C40 36 26 20 16 6z"/><path fill="${glow}" d="M12 6C14-52 50-96 88-95C112-92 112-60 98-42C82-22 52-10 16 6z"/>`,
              3.4,
            ) +
              `<path d="M86-89C106-86 106-62 94-46C92-52 88-52 84-46C84-54 78-56 72-50C78-62 76-68 68-68C78-72 84-80 86-89z" fill="${ink}"/><g fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"><path d="M28-20C38-52 52-72 72-84M32-16C46-36 56-46 70-52M44-4C62-8 80-8 94 2M44 4C58 12 68 20 80 34"/></g><circle cx="56" cy="-62" r="11" fill="${WHITE}" stroke="${ink}" stroke-width="3"/><circle cx="57" cy="-62" r="4.5" fill="${ink}"/><g fill="${WHITE}"><circle cx="96" cy="-74" r="3.4"/><circle cx="93" cy="-60" r="2.8"/></g><circle cx="90" cy="16" r="6" fill="${glow}" stroke="${ink}" stroke-width="2.4"/>`,
            0.7,
          ),
        ][size - 1]!,
      ),
    }),
  },
  {
    id: "ruecken-roboter",
    name: "Roboterflügel",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ glow, ink, plate, size }) => {
      const joint = (x: number, y: number, r: number) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${plate}" stroke="${ink}" stroke-width="3"/><circle class="pulsen" cx="${x}" cy="${y}" r="${r * 0.45}" fill="${glow}"/>`;
      const arm = (path: string) =>
        `<path d="${path}" fill="none" stroke="${ink}" stroke-width="13" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${plate}" stroke-width="7" stroke-linejoin="round"/>`;
      const swing = (content: string, slow: number) =>
        `<g class="wippen" style="--o:0% 100%;--w:2deg;--t:${slow}s">${content}</g>`;
      return {
        behind: both(
          [
            swing(
              `${arm("M18 4L48-48")}${outlined(
                ink,
                blades(
                  [
                    [48, -44, -8, 34],
                    [48, -50, -42, 36],
                  ],
                  6,
                  plate,
                  glow,
                ),
              )}${joint(48, -48, 8)}`,
              2.4,
            ),
            swing(
              `${arm("M14 6L36-34L52-54")}${outlined(
                ink,
                blades(
                  [
                    [42, -34, 22, 48],
                    [50, -46, -4, 48],
                    [54, -56, -32, 46],
                  ],
                  8,
                  plate,
                  glow,
                ),
              )}${joint(50, -52, 10)}`,
              3,
            ),
            swing(
              `<g fill="${GOLD}" stroke="${ORANGE}" stroke-width="3" stroke-linejoin="round"><path class="flattern" style="--t:.8s;--w:.6" d="M80 26L87 54L94 26z"/></g>${arm("M12 10L34-36L56-68")}${outlined(
                ink,
                `${blades(
                  [
                    [34, -14, 38, 56],
                    [42, -32, 18, 60],
                    [50, -48, -2, 56],
                    [56, -60, -20, 53],
                    [58, -70, -40, 38],
                  ],
                  8,
                  plate,
                  glow,
                )}<path fill="${plate}" d="M76 0H98L95 28H79z"/><path fill="${glow}" d="M77 10H97L96 17H78z"/>`,
              )}${joint(54, -62, 12)}${joint(35, -30, 9)}`,
              3.6,
            ),
          ][size - 1]!,
        ),
      };
    },
  },
  {
    id: "ruecken-papier",
    name: "Heftflügel",
    style: "cool",
    source: "truhe",
    grows: true,
    draw: ({ ink, size }) => {
      const wing = [
        flap(1, paperFan([-64, -50, -36], [82, 88, 78], ink)),
        flap(
          1.8,
          paperFan([-68, -53, -38, -23, -8], [92, 104, 94, 98, 82], ink),
        ),
        flap(
          2.8,
          paperFan(
            [-76, -62, -49, -36, -23, -9, 6, 22],
            [94, 108, 104, 108, 96, 94, 86, 90],
            ink,
          ),
        ),
      ][size - 1]!;
      return { behind: both(wing) };
    },
  },
  {
    id: "ruecken-tentakel",
    name: "Tentakel",
    style: "grusel",
    source: "truhe",
    grows: true,
    draw: ({ ink, size }) => {
      const wave = (turn: number, late: number, content: string) =>
        `<g class="wippen" style="--o:0% 100%;--w:${turn}deg;--t:3.4s;--d:-${late}s">${outlined(ink, content)}</g>`;
      const small = tentacle(
        [
          [20, 4],
          [34, -20],
          [38, -46],
          [58, -56],
          [72, -62],
          [82, -76],
          [68, -80],
        ],
        9,
        "#8b5cf0",
      );
      const upper = tentacle(
        [
          [18, 4],
          [30, -26],
          [40, -46],
          [50, -60],
          [62, -78],
          [88, -90],
          [92, -72],
        ],
        12,
        "#8b5cf0",
      );
      const middle = tentacle(
        [
          [20, 10],
          [44, -14],
          [62, -36],
          [82, -34],
          [98, -32],
          [108, -48],
          [94, -54],
        ],
        11,
        "#6f42d6",
      );
      const lower = tentacle(
        [
          [20, 16],
          [44, 10],
          [66, -6],
          [86, 6],
          [100, 16],
          [104, 38],
          [88, 38],
        ],
        11,
        "#8b5cf0",
      );
      return {
        behind: both(
          [
            wave(4, 0, small),
            wave(3, 1.2, middle) + wave(4, 0, upper),
            wave(2, 2.2, lower) +
              wave(2, 1.2, middle) +
              wave(
                2,
                0,
                tentacle(
                  [
                    [16, 6],
                    [22, -40],
                    [38, -62],
                    [56, -76],
                    [76, -92],
                    [104, -88],
                    [92, -72],
                  ],
                  15,
                  "#8b5cf0",
                ),
              ),
          ][size - 1]!,
        ),
      };
    },
  },
  {
    id: "ruecken-raketenranzen",
    name: "Raketenranzen",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      behind: `<path d="M-34-16H34V40H-34z" fill="${plate}" stroke="${ink}" stroke-width="3"/>${both(
        `<g class="schweben" style="--w:4px;--t:1.8s"><g transform="translate(66 -30) rotate(26)"><g class="flattern" style="--t:.8s;--w:.7"><path d="M-10 14C-14 34-4 40 0 56C4 40 14 34 10 14z" fill="${ORANGE}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-4 16C-6 28 0 30 0 38C0 30 6 28 4 16z" fill="${GOLD}"/></g>${outlined(
          ink,
          `<path fill="${glow}" d="M-12-4L-24 14H-10zM12-4L24 14H10z"/><path fill="${GOLD}" d="M-12-32H12V8H-12z"/><path fill="#f6d7ae" d="M-12-32L0-60L12-32L6-28L0-32L-6-28z"/><path fill="${ink}" d="M-4-50L0-60L4-50z"/><path fill="${plate}" d="M-13 4H13V16H-13z"/>`,
        )}<path d="M-5-24V2" stroke="${WHITE}" stroke-width="4" opacity=".7"/></g></g>`,
      )}`,
      front: both(
        `<path d="M18-10C28 6 28 20 24 36" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><path d="M18-10C28 6 28 20 24 36" fill="none" stroke="${glow}" stroke-width="6" stroke-linecap="round"/><rect x="19" y="10" width="15" height="11" rx="2" fill="${GOLD}" stroke="${ink}" stroke-width="2.6"/>`,
      ),
    }),
  },
  {
    id: "ruecken-umhang",
    name: "Schattenumhang",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink, plane }) => ({
      behind: `<g class="wippen" style="--o:50% 0%;--w:2deg;--t:3.4s"><path d="M-24-12L-40-36L-10-20H10L40-36L24-12C52 8 74 28 103 26C95 36 97 44 104 52C92 50 84 58 86 74C70 64 58 70 54 88L36 74L18 90L0 76L-18 90L-36 74L-54 88C-58 70-70 64-86 74C-84 58-88 52-96 48C-70 40-50 10-24-12z" fill="${plane}" stroke="${glow}" stroke-width="3" stroke-linejoin="round"/><path d="M-22 0C-34 30-52 52-74 60M22 0C40 26 64 42 90 42M26 14C34 40 44 56 52 72M-24 14C-30 40-40 56-50 72" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/></g>`,
      front: `<path d="M-34-12C-18 2 18 2 34-12L38 4C20 18-20 18-38 4z" fill="${plane}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-34 2C-18 13 18 13 34 2" fill="none" stroke="${glow}" stroke-width="3" stroke-linecap="round"/><path class="pulsen" style="--w:.6" d="M0-4L9 7L0 18L-9 7z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>`,
    }),
  },
  {
    id: "ruecken-vampir",
    name: "Vampirumhang",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      behind: `<g class="flattern" style="--w:.95;--t:3.6s"><path d="M-22-8H22C48 12 72 22 98 22C90 38 94 54 102 68C84 60 70 66 64 84C50 70 32 72 22 86C12 74-12 74-22 86C-32 72-50 70-64 84C-70 66-84 60-102 68C-94 54-90 38-98 22C-72 22-48 12-22-8z" fill="${RED}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="M24 4C44 28 60 50 64 78M34 6C56 24 78 40 94 58M-24 4C-44 28-60 50-64 78M-34 6C-56 24-78 40-94 58" fill="none" stroke="#8f1730" stroke-width="4" stroke-linecap="round"/></g>${both(`<path d="M8 6L20-34L68-78C70-50 62-22 38 4z" fill="${RED}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><path d="M20 0C40-18 54-38 60-60" fill="none" stroke="#8f1730" stroke-width="4" stroke-linecap="round"/>`)}`,
      front: `<path d="M-34-6C-18 10 18 10 34-6" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M-34-6C-18 10 18 10 34-6" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/><path d="M0-4L10 6L0 22L-10 6z" fill="${glow}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path class="pulsen" d="M-4 5L0 0L4 5z" fill="${WHITE}"/>`,
    }),
  },
  {
    id: "ruecken-koenig",
    name: "Königsmantel",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      behind: `<g class="flattern" style="--w:.96;--t:4s">${outlined(ink, `<path fill="${WHITE}" d="M-26-14H26C52 14 78 34 106 44C104 62 98 78 90 92H-90C-98 78-104 62-106 44C-78 34-52 14-26-14z"/><path fill="#5a48e0" stroke-width="2.4" d="M-24-12H24C46 14 68 32 92 42C90 56 86 66 80 76H-80C-86 66-90 56-92 42C-68 32-46 14-24-12z"/>`)}<path d="M30 6C48 28 60 48 64 72M-30 6C-48 28-60 48-64 72" fill="none" stroke="#3a2ba6" stroke-width="4" stroke-linecap="round"/><g fill="${GOLD}"><path d="${star(76, 50, 8)}${star(-76, 50, 8)}${star(48, 56, 8)}${star(-48, 56, 8)}${star(54, 28, 7)}${star(-54, 28, 7)}"/></g><path d="M97 52l-3 8M89 78l-3 8M-97 52l3 8M-89 78l3 8" stroke="${ink}" stroke-width="4" stroke-linecap="round"/></g>`,
      front: `<path d="M-32-14C-18-2 18-2 32-14C46-8 50 4 46 14C36 14 32 20 28 24C18 20 12 26 0 28C-12 26-18 20-28 24C-32 20-36 14-46 14C-50 4-46-8-32-14z" fill="${WHITE}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-34 0v7M-20 7v7M20 7v7M34 0v7" stroke="${ink}" stroke-width="4" stroke-linecap="round"/><circle cy="10" r="10" fill="${GOLD}" stroke="${ink}" stroke-width="3"/><circle class="pulsen" style="--w:.6" cy="10" r="4.500" fill="${glow}"/>`,
    }),
  },
  {
    id: "ruecken-kuscheldecke",
    name: "Kuscheldecke",
    style: "suess",
    source: "truhe",
    draw: ({ ink }) => ({
      behind: `<g class="wippen" style="--o:50% 0%;--w:2deg;--t:3.8s">${outlined(ink, patches(["#ff8fb8", "#fff1d6", "#58c9c4", GOLD, "#8f7bf0"]), 2.6)}<path d="${star(70, 40, 9)}${star(-52, 46, 9)}" fill="${WHITE}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/></g>`,
      front: `<path d="M-32-12C-16 0 16 0 32-12L36 4C24 14 12 16 6 14L12 34L0 26L-12 34L-6 14C-12 16-24 14-36 4z" fill="#ff8fb8" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><path d="M-26 1C-14 8 14 8 26 1" fill="none" stroke="${WHITE}" stroke-width="2.6" stroke-dasharray="5 5" stroke-linecap="round"/><g class="wippen" style="--w:8deg;--o:0% 50%"><path d="M-14 12H12M-14 12C-22 12-22 20-14 20H12" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><path d="M-14 12H12M-14 12C-22 12-22 20-14 20H12" fill="none" stroke="#e9edf7" stroke-width="3" stroke-linecap="round"/><rect x="9" y="7" width="12" height="17" rx="5" fill="${GOLD}" stroke="${ink}" stroke-width="2.6"/></g>`,
    }),
  },
  {
    id: "ruecken-sternenumhang",
    name: "Sternenumhang",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink }) => ({
      behind: `<linearGradient id="ruecken-sternenumhang-nacht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1b5e"/><stop offset=".6" stop-color="#4a2fb5"/><stop offset="1" stop-color="#c04fd0"/></linearGradient><g class="wippen" style="--o:50% 0%;--w:1.5deg;--t:4.4s"><path d="M-20-10H20C46 16 76 22 103 8C100 30 104 50 104 66C90 60 76 72 62 88C42 74 22 78 0 88C-22 78-42 74-62 88C-76 72-90 60-104 66C-104 50-100 30-103 8C-76 22-46 16-20-10zM4 6L74-38C76-56 64-74 46-82C40-58 22-40 0-32C-22-40-40-58-46-82C-64-74-76-56-74-38L-4 6z" fill="url(#ruecken-sternenumhang-nacht)" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><path d="M-20-10H20C46 16 76 22 103 8C100 30 104 50 104 66C90 60 76 72 62 88C42 74 22 78 0 88C-22 78-42 74-62 88C-76 72-90 60-104 66C-104 50-100 30-103 8C-76 22-46 16-20-10zM4 6L74-38C76-56 64-74 46-82C40-58 22-40 0-32C-22-40-40-58-46-82C-64-74-76-56-74-38L-4 6z" fill="none" stroke="${GOLD}" stroke-width="2.4" stroke-linejoin="round"/><path d="${star(92, 28, 8)}${star(-72, 34, 8)}${star(60, 62, 9)}${star(-52, -62, 7)}" fill="${GOLD}"/><g fill="${WHITE}"><path class="funkeln" style="--t:3s" d="${star(-92, 46, 9)}"/><path class="funkeln" style="--t:3s;--d:-1s" d="${star(76, 46, 10)}"/><path class="funkeln" style="--t:3s;--d:-2s" d="${star(-52, 60, 10)}"/><path class="funkeln" style="--t:3s;--d:-1.5s" d="${star(54, -58, 9)}"/><circle cx="56" cy="34" r="2.4"/><circle cx="-54" cy="30" r="2.4"/><circle cx="94" cy="54" r="2.4"/><circle cx="-80" cy="58" r="2.4"/></g></g>`,
      front: `<path d="M-30-8C-16 6 16 6 30-8" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M-30-8C-16 6 16 6 30-8" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/><path d="${star(0, 6, 17)}" fill="${GOLD}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><circle cy="6" r="3.6" fill="${glow}"/>`,
    }),
  },
  {
    id: "ruecken-feuerschwingen",
    name: "Feuerschwingen",
    style: "cool",
    source: "legende",
    grows: true,
    draw: ({ ink, size }) => {
      const spark = (x: number, y: number, late: number) =>
        `<path class="steigen" style="--w:16px;--t:3s;--d:-${late}s" d="${star(x, y, 6)}" fill="${GOLD}" stroke="${ink}" stroke-width="1.600"/>`;
      return {
        behind: both(
          [
            flap(
              1,
              outlined(
                ink,
                `${flames(
                  [
                    [44, -40, 6, 36],
                    [46, -48, -22, 40],
                    [46, -54, -52, 34],
                  ],
                  8,
                  RED,
                )}<path fill="${ORANGE}" d="M20 2C22-34 34-60 54-66C62-56 60-46 52-40C46-30 40-16 34 0z"/>`,
              ) +
                `<path fill="${GOLD}" d="M26-6C28-32 38-48 50-54C50-44 40-32 34-10z"/>`,
            ),
            flap(
              1.7,
              outlined(
                ink,
                `${flames(
                  [
                    [36, -18, 32, 46],
                    [42, -32, 12, 52],
                    [48, -46, -10, 48],
                    [50, -56, -32, 48],
                    [48, -62, -56, 30],
                  ],
                  9,
                  RED,
                )}${flames(
                  [
                    [36, -28, 16, 34],
                    [42, -44, -8, 36],
                    [46, -56, -34, 32],
                  ],
                  7,
                  ORANGE,
                )}<path fill="${ORANGE}" d="M14 6C16-38 34-70 62-78C68-68 64-60 58-56C44-46 34-20 30 4z"/>`,
              ) +
                `<path fill="${GOLD}" d="M20-4C22-38 38-60 57-70C55-58 36-44 27-8z"/>`,
            ),
            `${flap(
              2.8,
              outlined(
                ink,
                `${flames(
                  [
                    [30, 0, 54, 50],
                    [38, -14, 38, 62],
                    [46, -30, 20, 62],
                    [52, -44, 2, 54],
                    [56, -56, -14, 50],
                    [58, -64, -30, 46],
                    [54, -70, -50, 28],
                  ],
                  10,
                  RED,
                )}${flames(
                  [
                    [32, -12, 42, 42],
                    [40, -28, 22, 46],
                    [48, -44, 2, 42],
                    [52, -58, -18, 38],
                  ],
                  9,
                  ORANGE,
                )}<path fill="${ORANGE}" d="M12 10C12-46 32-86 66-94C74-84 70-74 62-70C46-58 36-26 30 6z"/>`,
              ) +
                `<g fill="${GOLD}"><path d="M18 0C19-44 36-74 62-86C60-72 38-56 27-4z"/>${flames(
                  [
                    [42, -24, 22, 28],
                    [50, -42, 2, 26],
                    [54, -58, -18, 24],
                  ],
                  5,
                  GOLD,
                )}</g>`,
              0.88,
            )}${spark(98, -40, 0)}${spark(80, -78, 1.4)}`,
          ][size - 1]!,
        ),
      };
    },
  },
];
