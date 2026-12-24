import {
  extraEye,
  eye,
  from,
  metal,
  tattoo,
  waves,
  type Figure,
  type FigureInput,
} from "./figure";
import { at, bob, INK, joint, mix } from "./pen";
import { fixTo, type Fix, type Points } from "./points";

/** Glut, der Fuchskobold: aufrecht, frech, mit glühendem Pinselschweif. */
export const GLUT: Figure = {
  center: 180,
  cub: 211,
  feet: 206,
  scale: {
    schluepfling: 0.56,
    jung: 0.47,
    halbstark: 0.57,
    koloss: 0.62,
    hoechstform: 0.66,
    vollendet: 0.68,
  },
  shadow: {
    schluepfling: 64,
    jung: 66,
    halbstark: 72,
    koloss: 78,
    hoechstform: 84,
    vollendet: 84,
  },
  draw: (input) =>
    input.stage === "schluepfling" ? cub(input) : standing(input),
};

/** Kopfpunkte gelten im Rahmen des Kopfes, er sieht in jeder Stufe gleich aus. */
const HEAD_POINTS = {
  hut: [208, 90, 1.55, 1.5, 4],
  hornNah: [200, 96, 1.75, 1.6],
  hornFern: [218, 88, 1.5, 1.35],
  brilleNah: [233, 129, 1.6],
  brilleFern: [233, 128, 1.4, 1.5],
} as const;

const STANDING: Points = {
  ...HEAD_POINTS,
  hals: [206, 194, 1.5],
  brust: [217, 234, 1.6, 1.55],
  ruecken: [184, 214, 1.9],
  schweif: [160, 288, 1.7],
  // Im Rahmen des Arms, Schulter bei 0/0
  handNah: [44, 50, 1.2],
  handFern: [44, 50, 1.2],
  waffe: [48, 50, 1.05, 1.05, 44],
  schild: [22, 42, 1.2, 1.2, -26],
  fussNah: [182, 364, 1.55],
  fussFern: [228, 359, 1.55],
};

const CUB: Points = {
  ...HEAD_POINTS,
  // Halsband und Waffe (quer im Maul) sitzen am Kopf
  hals: [190, 192, 1.25],
  waffe: [286, 162, 1.1, 1.1, 66],
  brust: [196, 312, 1.6, 1.1],
  ruecken: [180, 298, 1.2],
  schweif: [146, 326, 1.1],
  schild: [176, 318, 0.85],
  handNah: [212, 358, 0.8],
  handFern: [230, 356, 0.75],
  fussNah: [150, 367, 0.8],
  fussFern: [168, 366, 0.75],
};
/** Schuhe der Vorderpfoten, wenn dort keine Handschuhe sitzen. */
const FRONT_PAWS = [
  [224, 366, 0.75],
  [206, 367, 0.8],
] as const;

const fireLight = (glow: string) =>
  glow === "#ff6b35" ? "#ffc53d" : mix(glow, "#ffffff", 0.5);

/** Flamme am Knöchel, wächst mit dem Tempo. */
function ember({ pen, glow, speed }: FigureInput, x: number, y: number) {
  if (speed < 2) return "";
  const size = 0.5 + speed * 0.14;
  return joint(
    x,
    y,
    6,
    0.9,
    0,
    at(
      x,
      y,
      size,
      pen.shape(
        "M8-12C-6-20-14-30-16-42C-28-34-34-22-32-10C-38-12-42-16-44-22C-50-4-38 12-18 14C-6 16 4 12 8 6z",
        glow,
        {
          width: 6 / size,
          light: "M4-4C-8-8-16-14-20-22C-28-8-24 6-8 8z",
          lightColor: fireLight(glow),
        },
      ),
    ),
  );
}

function ear({ pen, glow }: FigureInput, color: string): string {
  return (
    pen.shape(
      "M-20 6C-34-26-30-58-4-92C-4-74 2-66 10-58C14-66 14-72 12-80C34-54 38-22 22 8z",
      color,
      { shade: "M-40 10C-40-40-20-70-4-92C-14-50-8-20 0 10z", skin: true },
    ) +
    pen.fill("M-6 0C-12-24-10-40-2-54C4-42 14-40 16-46C22-26 18-10 12 0z", glow)
  );
}

/** Glutbüschel auf der Stirn: wächst mit dem Gehirn. */
function tuft({ pen, glow, brain }: FigureInput): string {
  const size = 0.62 + brain * 0.17;
  const embers =
    brain >= 4
      ? pen.raw(
          `<g fill="${glow}" stroke="${INK}" stroke-width="3"><circle class="steigen" style="--w:34px;--t:2.2s;--d:0s" cx="-16" cy="-52" r="5"/><circle class="steigen" style="--w:40px;--t:2.2s;--d:-1.1s" cx="14" cy="-56" r="${brain >= 5 ? 6 : 4}"/></g>`,
        )
      : "";
  return at(
    204,
    88,
    size,
    joint(
      0,
      0,
      3,
      0.9,
      0,
      pen.shape(
        "M-16-2C-28-16-24-34-12-46C-10-34-4-32 0-40C10-32 12-26 10-18C16-20 18-24 18-30C30-16 26-4 14 4C4 6-8 6-16-2z",
        glow,
        {
          light: "M-6 6C-12-10-6-20 2-26C4-16 10-12 8 2z",
          lightColor: fireLight(glow),
          width: 6 / size,
        },
      ),
    ) + embers,
  );
}

function mouth(input: FigureInput): string {
  const { pen, speech, glow } = input;
  if (speech === 1) {
    return (
      pen.line("M300 152C282 166 252 172 228 162", INK, 5) +
      pen.fill("M243 166l5 14 8-13z", "#fff") +
      pen.line("M243 166l5 14 8-13", INK, 2.5)
    );
  }
  const deep = 2 + speech * 3;
  const teeth =
    speech === 2
      ? "M232 157l6 13 8-10zM268 160l4 9 6-12z"
      : `M230 156l6 ${11 + speech} 8-${9 + speech}zM248 160l5 ${6 + speech} 6-${7 + speech}zM264 160l4 ${7 + speech} 7-${9 + speech}z${speech >= 4 ? `M240 ${179 + deep * 0.6}l5-11 6 11zM256 ${179 + deep * 0.6}l5-11 6 9z` : ""}`;
  return (
    pen.shape(
      `M296 151C274 163 246 165 222 154C224 ${172 + deep * 0.5} 240 ${180 + deep} 256 ${177 + deep}C272 ${174 + deep} 288 164 296 151z`,
      INK,
      {
        width: 4,
        inside: pen.fill(
          `M234 ${186 + deep}C240 ${168 + deep * 0.5} 264 ${166 + deep * 0.5} 274 ${182 + deep}z`,
          glow,
        ),
      },
    ) +
    pen.fill(teeth, "#fff") +
    (speech >= 5 ? waves(input, 312, 158) : "")
  );
}

function head(input: FigureInput, fix: Fix): string {
  const { pen, skin, glow, sight, logic, has } = input;
  const horned = has("hoerner");
  return [
    fix("hornNah", "behind"),
    fix("hornFern", "behind"),
    fix("hornFern", "front"),
    // Mit Hörnern legt Glut die Ohren an, damit beides Platz hat.
    joint(
      170,
      100,
      4,
      2.1,
      -0.6,
      horned
        ? at(158, 126, 0.8, ear(input, skin.dark), 0.8, -78)
        : at(172, 98, 0.95, ear(input, skin.dark)),
    ),
    horned
      ? ""
      : joint(
          236,
          92,
          3,
          2.4,
          -1.1,
          at(234, 92, 0.88, ear(input, skin.base), 0.88, 20),
        ),
    fix("hut", "behind"),
    pen.shape(
      "M144 126C142 96 172 78 206 78C240 78 262 96 268 118C288 122 306 132 308 144C304 162 272 180 240 188C214 193 190 191 174 183L160 202L154 181L130 188L138 165L116 158L139 146z",
      skin.base,
      {
        shade: "M100 100L158 92C152 142 190 180 262 178L250 212H100z",
        light: "M196 78C238 78 260 94 268 118L254 118C244 98 224 88 196 90z",
        skin: true,
      },
    ),
    pen.fill(
      "M238 146C260 134 286 128 304 140C304 158 268 180 240 185C220 184 216 160 238 146z",
      skin.light,
    ),
    pen.shape(
      "M290 131C302 128 312 135 310 144C304 150 294 147 291 140z",
      INK,
      { width: 2 },
    ),
    // Streifen vom Auge nach hinten
    logic >= 2
      ? pen.line(
          `M176 124C164 122 156 114 154 104${logic >= 3 ? "M174 140C158 140 150 134 146 124" : ""}`,
          glow,
          3 + logic * 0.5,
          logic >= 4
            ? ' class="fliessen" style="--w:-26;--t:1.6s;--d:0s" stroke-dasharray="16 10"'
            : "",
        )
      : "",
    sight >= 3 ? pen.line("M188 154C198 161 212 160 222 152", glow, 4.5) : "",
    mouth(input),
    eye(input, {
      shape: "M182 128C190 110 214 110 226 130C222 148 196 152 184 142z",
      x: 210,
      y: 131,
      radius: 12.5,
      brow: "M178 122C190 104 212 104 230 122",
      browWidth: 8,
    }),
    eye(input, {
      shape: "M245 126C250 113 266 114 270 128C267 139 251 141 246 136z",
      x: 260,
      y: 127,
      radius: 9,
      brow: "M243 116C252 104 264 105 272 114",
      browWidth: 7,
    }),
    sight >= 4 ? extraEye(input, 170, 160, 0.85, -10) : "",
    has("kopf") ? "" : tuft(input),
    sight >= 5 ? extraEye(input, 236, 100, 1.05, 12) : "",
    fix("hornNah", "front"),
    fix("brilleNah"),
    fix("brilleFern"),
    fix("hut", "front"),
  ].join("");
}

const CLAW = "M-4-6C6-8 14-2 16 6C8 5 0 6-5 4z";

function arm(input: FigureInput, color: string, lines: boolean): string {
  const { pen, glow, endurance } = input;
  const claw = (x: number, y: number, turn: number) =>
    at(x, y, 1, pen.shape(CLAW, "#fff3dc", { width: 3 }), 1, turn);
  return (
    claw(49, 55, 40) +
    claw(42, 63, 62) +
    claw(60, 45, 15) +
    pen.shape(
      "M-15-8C-20 10-14 34-2 46C6 54 20 56 30 62C40 68 56 62 60 50C62 40 52 34 42 34C34 34 26 32 21 26C16 18 18 4 14-8C8-18-10-18-15-8z",
      color,
      {
        edge: "M-15-8C-20 10-14 34-2 46C6 54 20 56 30 62C40 68 56 62 60 50C62 40 52 34 42 34C34 34 26 32 21 26C16 18 18 6 15-4",
        shade: "M-30 4L-14 2C-10 22 2 38 40 58L30 80L-30 60z",
        skin: true,
        inside:
          metal(
            input,
            "M-30 22L24 16L44 30L34 72L-30 70z",
            "M-22 24L24 18M4 58L26 28M18 66L38 30",
            [
              [6, 34],
              [24, 46],
            ],
          ) +
          (endurance === 3
            ? pen.line("M10-4q6 10-2 20M-6 14q4 8 12 10", input.skin.light, 4)
            : ""),
      },
    ) +
    (lines ? pen.line("M-6-6l10 6-6 8 10 7", glow, 4) : "")
  );
}

/** Kräftiger Schenkel, der oben ohne Naht in den Rumpf übergeht. */
function leg(input: FigureInput, color: string, near: boolean): string {
  const { pen, glow, stage, endurance, has } = input;
  const claws = [210, 221].map((x) =>
    at(x, 366, 0.95, pen.shape(CLAW, "#fff3dc", { width: 3 })),
  );
  return (
    (has("fuesse") ? "" : claws.join("")) +
    (near ? ember(input, 160, 350) : "") +
    pen.shape(
      "M142 266C136 304 148 322 157 334L153 352C151 366 157 373 168 373H212C225 372 224 357 212 354L197 350L199 334C213 318 216 292 204 262z",
      color,
      {
        edge: near
          ? "M141 278C138 306 149 322 157 334L153 352C151 366 157 373 168 373H212C225 372 224 357 212 354L197 350L199 334C211 320 214 304 211 288"
          : undefined,
        shade: "M120 255H149C148 312 164 324 172 334L168 352L176 376H140z",
        skin: true,
        inside: metal(
          input,
          "M130 328L240 322V380H130z",
          "M130 331L236 324M140 353L224 351",
          [
            [182, 340],
            [196, 363],
          ],
        ),
      },
    ) +
    pen.line("M196 363v8M207 364v7", INK, 3) +
    (near && endurance === 3
      ? pen.line("M186 296q12 8 8 20", input.skin.light, 4.5)
      : "") +
    (near && from(stage, "hoechstform")
      ? pen.line("M158 292l14 6M162 308l12 4", glow, 4.5)
      : "")
  );
}

/** Buschiger Schweif aus einem Stück; die Spitze glüht. Wurzel bei 172/282. */
function tail(input: FigureInput, size: number, marked: boolean): string {
  const { pen, skin, glow, speed } = input;
  return joint(
    172,
    282,
    4 + speed * 0.7,
    2.1 - speed * 0.16,
    0,
    at(
      172 - 172 * size,
      282 - 282 * size,
      size,
      pen.shape(
        "M178 260C152 268 134 244 132 204C132 168 120 122 80 90C68 102 64 114 66 128C58 126 50 120 46 108C26 136 26 164 36 186C48 214 44 238 62 268C84 302 130 320 184 302z",
        skin.base,
        {
          width: 6 / size,
          skin: true,
          shade:
            "M10 170L46 180C62 214 58 236 76 260C100 292 140 300 190 284V330H10z",
          inside:
            pen.fill(
              "M0 40H150V176L122 192L106 168L88 194L70 170L52 196L20 178z",
              glow,
            ) +
            pen.fill(
              "M30 60H150V130L114 142L98 118L82 144L64 124L46 152L20 140z",
              fireLight(glow),
            ),
        },
      ) + (marked ? tattoo(input, 92, 226, 21, 1) : ""),
    ),
  );
}

function mane({ pen, glow }: FigureInput): string {
  return joint(
    200,
    180,
    3,
    1.2,
    0,
    pen.shape(
      "M118 150C96 120 104 84 126 60C126 84 136 90 146 84C140 52 164 26 190 6C188 34 200 40 210 34C214 22 212 12 208 0C240 22 252 50 248 78C262 74 266 64 266 52C286 82 290 130 262 170C250 214 236 224 222 240C212 226 204 226 196 240C186 218 176 222 166 236C164 214 152 212 138 218C146 196 134 190 116 192C126 176 124 164 118 150z",
      glow,
      {
        shade: "M90 40L140 60C120 120 140 190 200 236L90 260z",
        shadeColor: "rgba(150,10,40,.4)",
        light:
          "M140 160C130 130 140 104 154 92C160 104 172 100 172 86C180 62 194 60 200 50C222 72 236 100 234 150C226 196 210 200 200 214C180 200 150 190 140 160z",
        lightColor: fireLight(glow),
      },
    ),
  );
}

function standing(input: FigureInput): string {
  const { pen, stage, skin, glow, has, endurance, wear } = input;
  const fix = fixTo(STANDING, wear);
  const dressed = has("brust");
  const armed = has("rechts");
  const wild = from(stage, "hoechstform");
  const big = from(stage, "koloss");
  const muscle = (big ? 1.18 : 1.05) * (endurance >= 3 ? 1.06 : 1);
  const headScale = stage === "jung" ? 1.2 : 1;
  const size = { jung: 0.76, halbstark: 0.92 }[stage as string] ?? 1.02;
  return [
    has("schweif")
      ? fix("schweif", "behind")
      : (big
          ? `<g transform="rotate(-27 172 282)">${tail(input, size * 0.84, false)}</g>`
          : "") + tail(input, size, true),
    fix("ruecken", "behind"),
    wild && dressed ? bob(4, 3.2, mane(input)) : "",
    // Hinterer Arm: hält die Waffe
    bob(
      2,
      3.2,
      joint(
        232,
        210,
        5,
        3.4,
        -0.6,
        at(
          230,
          212,
          0.96 * muscle,
          fix("waffe") + arm(input, skin.dark, false) + fix("handFern"),
          0.96 * muscle,
          armed ? -16 : 0,
        ),
      ),
    ),
    at(46, -5, 1, leg(input, skin.dark, false)),
    fix("fussFern"),
    // Rumpf und Hüfte aus einem Stück
    bob(
      2,
      3.2,
      pen.shape(
        "M164 172C150 200 140 236 141 270C143 304 168 321 198 321C232 321 254 302 253 268C252 234 244 200 234 172z",
        skin.base,
        {
          shade:
            "M130 226L150 222C146 262 158 292 200 304C226 308 244 300 256 286V330H130z",
          skin: true,
          inside:
            pen.fill(
              "M204 170C194 208 198 262 218 300C240 292 254 274 254 246V170z",
              skin.light,
            ) + fix("brust", "front"),
        },
      ) +
        (wild && !dressed ? pen.line("M206 262l12 9 12-9 12 9", glow, 5) : "") +
        fix("ruecken", "front"),
    ),
    leg(input, skin.base, true),
    has("schweif") ? tattoo(input, 176, 304, 17, 2) : "",
    fix("fussNah"),
    wild && !dressed ? bob(4, 3.2, mane(input)) : "",
    // Vorderer Arm: trägt den Schild; für Shirt und Schild schwingt er zurück
    bob(
      2,
      3.2,
      joint(
        176,
        210,
        6,
        3.4,
        -2,
        at(
          174,
          214,
          muscle,
          arm(input, skin.base, wild) + fix("handNah") + fix("schild"),
          muscle,
          dressed || has("links") ? 26 : 0,
        ),
      ),
    ),
    bob(
      4,
      3.2,
      at(
        200 - 200 * headScale,
        188 - 188 * headScale,
        headScale,
        fix("hals") + head(input, fix),
      ),
    ),
  ].join("");
}

/** Schlüpfling: auf vier Pfoten, die Ohren viel zu groß. */
function cub(input: FigureInput): string {
  const { pen, skin, wear, has } = input;
  const fix = fixTo(CUB, wear);
  const shoes = (paw: 0 | 1) =>
    has("haende")
      ? fix(paw ? "handNah" : "handFern")
      : wear("fuesse", "front", FRONT_PAWS[paw]);
  const paw = (x: number, color: string) => {
    const edge = `M${x - 13} 340C${x - 15} 360 ${x - 16} 373 ${x - 4} 373H${x + 14}C${x + 22} 372 ${x + 18} 360 ${x + 11} 358V340`;
    return pen.shape(`${edge}V328H${x - 13}z`, color, {
      edge,
      skin: true,
      inside: metal(input, `M${x - 20} 350h50v30h-50z`, `M${x - 20} 351h50`, [
        [x, 362],
      ]),
    });
  };
  return [
    fix("ruecken", "behind"),
    has("schweif")
      ? fix("schweif", "behind")
      : at(66, 182, 0.52, tail(input, 1, false)),
    paw(168, skin.dark),
    fix("fussFern"),
    paw(224, skin.dark),
    shoes(0),
    at(48, 122, 0.66, ember(input, 146, 356)),
    pen.shape(
      "M136 320C134 288 170 276 204 282C236 286 244 308 238 334C232 354 158 356 144 346C138 340 136 332 136 320z",
      skin.base,
      {
        shade: "M120 316H138C146 342 190 346 240 330V370H120z",
        skin: true,
        inside:
          pen.fill(
            "M214 280C206 304 210 334 222 352L250 340V280z",
            skin.light,
          ) + fix("brust", "front"),
      },
    ),
    paw(150, skin.base),
    paw(206, skin.base),
    fix("fussNah"),
    shoes(1),
    has("links") ? "" : tattoo(input, 180, 324, 15, 3),
    fix("ruecken", "front"),
    fix("schild"),
    bob(
      3,
      2.4,
      at(66, 124, 0.86, fix("hals") + head(input, fix) + fix("waffe")),
    ),
  ].join("");
}
