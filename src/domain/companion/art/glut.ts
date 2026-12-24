import {
  extraEye,
  eye,
  from,
  metal,
  spur,
  tattoo,
  waves,
  type Figure,
  type FigureInput,
} from "./figure";
import { at, bob, INK, joint, mix } from "./pen";

/** Glut, der Fuchskobold: aufrecht, frech, mit glühendem Pinselschweif. */
export const GLUT: Figure = {
  center: 160,
  cub: 206,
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

const fireLight = (glow: string) =>
  glow === "#ff6b35" ? "#ffc53d" : mix(glow, "#ffffff", 0.5);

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
      pen.line("M289 156C272 168 248 170 226 158", INK, 5) +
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
      `M288 153C270 163 246 164 222 153C224 ${172 + deep * 0.5} 240 ${180 + deep} 256 ${177 + deep}C272 ${174 + deep} 284 164 288 153z`,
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

function head(input: FigureInput): string {
  const { pen, skin, glow, sight, logic, wear, has } = input;
  const horned = has("hoerner");
  const horns: Parameters<typeof wear>[2] = [212, 92, 1.75, 1.6];
  return [
    wear("hoerner", "behind", horns),
    wear("hoerner", "front", [218, 88, 1.5, 1.35], "rechts"),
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
    wear("kopf", "behind", [208, 88, 1.55]),
    pen.shape(
      "M144 126C142 96 172 78 206 78C240 78 262 96 266 120C284 126 296 137 294 150C290 170 262 182 238 186C214 192 190 190 174 182L156 204L154 180L126 188L138 164L112 158L140 146z",
      skin.base,
      {
        shade: "M100 100L158 88C152 142 190 178 262 176L250 210H100z",
        light: "M196 78C238 78 260 94 268 122L254 120C244 98 224 88 196 90z",
        skin: true,
      },
    ),
    pen.fill(
      "M112 158L140 146L146 158L126 164zM126 188L146 170L156 180L140 184z",
      glow,
    ),
    pen.fill(
      "M240 142C260 134 282 138 292 148C294 162 266 178 240 182C222 180 222 152 240 142z",
      skin.light,
    ),
    pen.shape(
      "M278 136C291 134 299 140 297 148C292 154 282 151 279 145z",
      INK,
      { width: 2 },
    ),
    logic >= 2
      ? pen.line(
          `M184 118L172 104L182 90L200 86${logic >= 3 ? "M176 142L160 132L162 108L176 96" : ""}`,
          glow,
          2.5 + logic * 0.5,
          logic >= 4
            ? ' class="fliessen" style="--w:-26;--t:1.6s;--d:0s" stroke-dasharray="16 10"'
            : "",
        )
      : "",
    sight >= 3
      ? pen.line("M176 142q-10 8-20 6M182 150q-8 9-16 9", glow, 4.5)
      : "",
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
    sight >= 4 ? extraEye(input, 166, 128, 0.85, -20) : "",
    has("kopf") ? "" : tuft(input),
    sight >= 5 ? extraEye(input, 236, 100, 1.05, 12) : "",
    wear("hoerner", "front", [200, 96, 1.75, 1.6], "links"),
    wear("gesicht", "front", [233, 129, 1.6, 1.6], "links"),
    wear("gesicht", "front", [233, 128, 1.4, 1.5], "rechts"),
    wear("kopf", "front", [208, 90, 1.55, 1.5, 4]),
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
        shade: "M-24-20L-8-14C-10 14 0 36 40 58L30 80L-30 60z",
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

function leg(input: FigureInput, color: string, near: boolean): string {
  const { pen, glow, stage, endurance, has } = input;
  return (
    (has("fuesse")
      ? ""
      : at(238, 366, 1, pen.shape(CLAW, "#fff3dc", { width: 3 })) +
        at(228, 369, 1, pen.shape(CLAW, "#fff3dc", { width: 3 }), 1, 4)) +
    spur(input, 180, 340, 0.8, 14) +
    pen.shape(
      "M166 256C152 286 164 306 190 318L178 336C174 344 178 350 184 354C188 360 184 372 196 373L232 373C243 372 242 359 230 356L210 350L206 340L224 318C234 302 234 276 222 254z",
      color,
      {
        shade: near
          ? "M140 240L176 250C172 290 190 306 200 316L190 336L200 376H160z"
          : "",
        light:
          "M214 254C236 272 238 300 224 318L214 316C226 300 224 278 204 258z",
        skin: true,
        inside: metal(
          input,
          "M150 304L240 318L250 380H160z",
          "M170 312L226 320M176 338L212 342M186 356L232 358",
          [
            [196, 328],
            [208, 364],
          ],
        ),
      },
    ) +
    pen.line("M216 362v8M226 363v8", INK, 3) +
    (near && endurance === 3
      ? pen.line("M196 270q18 10 14 30", input.skin.light, 4.5)
      : "") +
    (near && from(stage, "hoechstform")
      ? pen.line("M186 290l12 8M190 306l10 6", glow, 4.5)
      : "")
  );
}

const BRUSH =
  "M-16 6C-46-10-58-44-40-78C-30-98-34-112-46-126C-16-126 4-112 12-92C16-100 16-108 12-116C40-92 48-52 34-22C28-8 20 0 14 6z";

function brush({ pen, skin, glow }: FigureInput, size: number): string {
  return joint(
    0,
    0,
    7,
    1.3,
    -0.2,
    at(
      0,
      0,
      size,
      pen.shape(BRUSH, skin.base, {
        width: 6 / size,
        skin: true,
        shade: "M-60 20L-60-130L-34-130C-20-90-36-40-6 8z",
        inside:
          pen.fill(
            "M-70-66L-40-52L-30-66L-14-46L2-64L14-44L28-60L60-50V-150H-70z",
            glow,
          ) +
          pen.fill(
            "M-60-96L-26-84L-12-98L0-80L16-90L40-150H-60z",
            fireLight(glow),
          ),
      }),
    ),
  );
}

function tail(input: FigureInput, size: number, marked: boolean): string {
  const { pen, skin, speed } = input;
  return joint(
    172,
    276,
    5 + speed * 0.8,
    2.1 - speed * 0.16,
    0,
    pen.shape(
      "M182 262C150 292 104 284 92 244C84 214 98 196 90 164L60 172C66 200 52 220 60 254C72 306 134 330 186 292z",
      skin.base,
      {
        shade:
          "M50 160L74 168C82 200 68 222 76 250C90 292 134 306 184 280L190 320L40 320z",
        skin: true,
      },
    ) +
      at(78, 172, 1, brush(input, size)) +
      (marked ? tattoo(input, 77, 206, 18, 1) : ""),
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
  const { pen, stage, skin, glow, wear, has, endurance, newWings } = input;
  const dressed = has("brust");
  const wild = from(stage, "hoechstform");
  const big = from(stage, "koloss");
  const muscle = (big ? 1.14 : 0.98) * (endurance >= 3 ? 1.08 : 1);
  const young = stage === "jung";
  const headScale = young ? 1.2 : 1;
  const tails = has("schweif")
    ? wear("schweif", "behind", [174, 276, 1.7])
    : (big
        ? `<g transform="translate(20 -18) rotate(-30 172 276)">${tail(input, stage === "koloss" ? 0.9 : 1, false)}</g>`
        : "") +
      tail(
        input,
        0.8 + (young ? 0 : 0.2) + (from(stage, "hoechstform") ? 0.12 : 0),
        true,
      );
  return [
    tails,
    wear("ruecken", "behind", [184, 212, 1.9, 1.9, newWings ? -8 : 0]),
    bob(
      2,
      3.2,
      joint(
        224,
        206,
        5,
        3.4,
        -0.6,
        at(
          224,
          206,
          0.94 * muscle,
          arm(input, skin.dark, false) +
            wear("haende", "front", [44, 50, 1.15]) +
            wear("links", "behind", [50, 50, 1.25]) +
            wear("links", "front", [50, 50, 1.25]),
        ),
      ),
    ),
    wild && dressed ? bob(4, 3.2, mane(input)) : "",
    at(
      36,
      -4,
      1,
      leg(input, skin.dark, false) + wear("fuesse", "front", [204, 366, 1.5]),
    ),
    bob(
      2,
      3.2,
      // Im Shirt steht die Brust breiter, damit der Aufdruck zu sehen ist.
      pen.shape(
        dressed
          ? "M168 176C146 208 146 250 162 276C184 294 226 292 242 272C258 246 258 206 240 176z"
          : "M174 176C156 208 154 250 166 276C184 292 214 290 228 272C240 246 240 206 228 176z",
        skin.base,
        {
          shade: "M140 170L178 170C172 220 176 262 200 292L140 300z",
          skin: true,
          inside:
            pen.fill(
              "M186 186C182 204 188 214 196 224L204 216L212 238L220 218L230 226C236 212 236 196 230 182z",
              skin.light,
            ) + wear("brust", "front", [217, 228, 1.35, 1.45]),
        },
      ) +
        (wild && !dressed
          ? pen.line("M180 252l12 10 12-10 12 10", glow, 5)
          : "") +
        wear("ruecken", "front", [200, 196, 1.5]),
    ),
    wild && !dressed ? bob(4, 3.2, mane(input)) : "",
    leg(input, skin.base, true),
    has("schweif") ? tattoo(input, 196, 290, 17, 2) : "",
    wear("fuesse", "front", [204, 366, 1.5]),
    bob(
      3,
      3.2,
      joint(
        178,
        204,
        6,
        3.4,
        -2,
        at(
          dressed ? 170 : 178,
          206,
          muscle,
          wear("rechts", "behind", [47, 52, 1.2, 1.2, 38]) +
            wear("rechts", "front", [47, 52, 1.2, 1.2, 38]) +
            arm(input, skin.base, from(stage, "hoechstform")) +
            wear("haende", "front", [44, 50, 1.15]),
          muscle,
          dressed ? 24 : 0,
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
        wear("hals", "front", [208, 194, 1.45]) + head(input),
      ),
    ),
  ].join("");
}

/** Schlüpfling: auf vier Pfoten, die Ohren viel zu groß. */
function cub(input: FigureInput): string {
  const { pen, skin, wear, has } = input;
  const paw = (x: number, color: string) =>
    pen.shape(
      `M${x - 13} 336C${x - 15} 360 ${x - 16} 373 ${x - 4} 373H${x + 14}C${x + 22} 372 ${x + 18} 360 ${x + 11} 358V336z`,
      color,
      {
        skin: true,
        inside: metal(input, `M${x - 20} 350h50v30h-50z`, `M${x - 20} 351h50`, [
          [x, 362],
        ]),
      },
    );
  return [
    wear("ruecken", "behind", [176, 300, 1.1]),
    has("schweif")
      ? wear("schweif", "behind", [142, 324, 1.1])
      : joint(
          140,
          330,
          9,
          1.8 - input.speed * 0.15,
          0,
          pen.shape(
            "M156 322C132 336 108 324 108 300L126 296C130 310 144 312 154 304z",
            skin.base,
          ) + at(116, 302, 1, brush(input, 0.6)),
        ),
    paw(166, skin.dark),
    paw(222, skin.dark),
    spur(input, 142, 356, 0.6, 10),
    pen.shape(
      "M136 320C134 288 170 276 204 282C236 286 244 308 238 334C232 354 158 356 144 346C138 340 136 332 136 320z",
      skin.base,
      {
        shade: "M120 280L150 290C150 330 180 340 240 338V370H120z",
        skin: true,
        inside: wear("brust", "front", [196, 312, 1.6, 1.1]),
      },
    ),
    paw(150, skin.base),
    paw(206, skin.base),
    wear("fuesse", "front", [150, 367, 0.8]),
    has("haende")
      ? wear("haende", "front", [212, 358, 0.8])
      : wear("fuesse", "front", [206, 367, 0.8]),
    tattoo(input, 186, 326, 15, 3),
    wear("ruecken", "front", [196, 292, 1]),
    wear("links", "behind", [92, 344, 0.95]),
    wear("links", "front", [92, 344, 0.95]),
    bob(
      3,
      2.4,
      at(66, 124, 0.86, wear("hals", "front", [184, 190, 1.2]) + head(input)),
    ),
    wear("rechts", "behind", [314, 350, 1, 1, 12]),
    wear("rechts", "front", [314, 350, 1, 1, 12]),
  ].join("");
}
