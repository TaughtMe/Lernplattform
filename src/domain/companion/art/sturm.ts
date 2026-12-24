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
import { at, bob, INK, joint } from "./pen";
import { fixTo, type Fix, type Points } from "./points";

/** Sturm, halb Rabe, halb Rochen: fliegt, hat keine Beine, dafür den Blitz. */
export const STURM: Figure = {
  center: 204,
  cub: 204,
  feet: 200,
  scale: {
    schluepfling: 0.62,
    jung: 0.44,
    halbstark: 0.52,
    koloss: 0.56,
    hoechstform: 0.6,
    vollendet: 0.62,
  },
  shadow: {
    schluepfling: 42,
    jung: 50,
    halbstark: 56,
    koloss: 62,
    hoechstform: 68,
    vollendet: 68,
  },
  draw: (input) =>
    input.stage === "schluepfling" ? chick(input) : flying(input),
};

const HEAD_POINTS = {
  hut: [204, 80, 1.65, 1.55, -4],
  hornNah: [200, 86, 1.65, 1.55],
  hornFern: [214, 82, 1.4, 1.35],
  brilleNah: [236, 130, 2, 1.75],
  brilleFern: [236, 129, 0.7, 1.5],
} as const;

const FLYING: Points = {
  ...HEAD_POINTS,
  hals: [204, 196, 1.5],
  brust: [203, 228, 1.6],
  ruecken: [202, 206, 1.9],
  schweif: [180, 266, 1.5],
  // Im Rahmen des Flügels, Kralle am Handgelenk
  handNah: [104, -112, 0.95, 0.95, 200],
  handFern: [104, -112, 0.95, 0.95, 200],
  waffe: [107, -116, 1.05, 1.05, 12],
  // Der linke Flügel ist gespiegelt, der Schild darf es nicht sein
  schild: [104, -112, -1.15, 1.15],
  fussNah: [186, 372, 1.1],
  fussFern: [238, 368, 1.1],
};

const CHICK: Points = {
  ...FLYING,
  hals: [200, 198, 1.45],
  brust: [200, 286, 1.45],
  ruecken: [198, 272, 1.4],
  schweif: [178, 300, 1.1],
  handNah: [104, -112, 1.5, 1.5, 200],
  handFern: [104, -112, 1.5, 1.5, 200],
  waffe: [107, -116, 1.9, 1.9, 12],
  schild: [104, -112, -1.9, 1.9],
  fussNah: [182, 350, 0.8],
  fussFern: [222, 348, 0.8],
};

export function bolt(
  { pen, glow }: Pick<FigureInput, "pen" | "glow">,
  size: number,
): string {
  return at(
    0,
    0,
    size,
    pen.shape("M-10 8L-30-26L-10-24L-34-66L18-34L0-34L24-4L6 10z", glow, {
      light: "M-34-66L18-34L0-34L24-4L14-2L-10-28L6-28z",
      lightColor: "rgba(255,255,255,.55)",
      width: 6 / size,
    }),
  );
}

/** Blitzkamm: wächst mit dem Gehirn, ab Koloss mit Nebenblitzen. */
function crest(input: FigureInput): string {
  const { stage, brain, pen, glow } = input;
  const size = 0.72 + brain * 0.16;
  const side = size * 0.6;
  const sparks =
    brain >= 4
      ? pen.raw(
          `<g class="pulsen" style="--t:1.3s;--d:0s;--w:.2"><path d="M128 40l-14-6M150 8l-6-14${brain >= 5 ? "M212 20l6-14M118 66h-16" : ""}" stroke="${glow}" stroke-width="6" stroke-linecap="round"/></g>`,
        )
      : "";
  return (
    (from(stage, "koloss")
      ? joint(
          168,
          100,
          4,
          2.6,
          -0.4,
          at(168, 102, 1, bolt(input, side), 1, -52),
        ) +
        joint(226, 84, 4, 2.2, -0.7, at(226, 86, 1, bolt(input, side), 1, 20))
      : "") +
    joint(196, 80, 5, 2.4, 0, at(194, 84, 1, bolt(input, size), 1, -26)) +
    sparks
  );
}

/** Rechter Flügel; Schulter bei 0/0, Kralle am Handgelenk oben. */
function wing(
  input: FigureInput,
  fix: Fix,
  side: "links" | "rechts",
  bone: string,
  web: string,
): string {
  const { pen, skin, glow, speed, endurance, newWings } = input;
  const right = side === "rechts";
  // Fremde Flügel ersetzen die Flughaut, die Arme bleiben.
  const skinPart = newWings
    ? ""
    : pen.shape(
        "M-8-4C14-36 44-70 92-88L100-108L112-90C142-84 160-50 162 6C150-10 138-14 126-8C130 14 124 34 110 52C104 36 94 28 80 30C76 48 62 60 44 64C42 48 30 38 8 40z",
        web,
        {
          shade: "M-10 60L-10 0C40-20 80-30 126-8C130 20 130 60 100 70z",
          skin: true,
        },
      ) +
      pen.line(
        "M98-84C104-50 112-26 126-8M96-84C84-40 80 0 80 30M92-86C60-50 48 10 44 60",
        skin.dark,
        4.5,
      ) +
      pen.line(
        "M155-6C146-12 136-14 128-8M124-2C124 14 120 28 110 40M104 32C98 24 90 22 80 24M74 32C70 44 60 52 48 54",
        glow,
        3 + speed,
      );
  return (
    skinPart +
    (right ? fix("waffe") : "") +
    pen.shape(
      "M-10-10C14-42 46-76 90-94L98-114L112-92C110-80 100-76 92-78C60-62 34-32 14 4C4 20-14 10-10-10z",
      bone,
      {
        light: "M10-30C40-64 70-84 96-94L98-86C70-74 40-50 16-18z",
        width: endurance >= 3 ? 7 : 6,
        inside: metal(
          input,
          "M22-70L60-10L130-60L110-130z",
          "M30-52L48-32M52-72L66-54M76-90L84-70",
          [
            [46, -54],
            [72, -73],
          ],
        ),
      },
    ) +
    pen.shape(
      "M98-114C96-128 104-138 116-140C112-130 114-120 113-106z",
      "#fff",
      {
        width: 4,
      },
    ) +
    fix(right ? "handFern" : "handNah") +
    (right ? "" : fix("schild"))
  );
}

function wings(
  input: FigureInput,
  fix: Fix,
  size: number,
  y: number,
  back: boolean,
): string {
  const { skin } = input;
  const bone = back ? skin.dark : skin.base;
  const web = back ? skin.base : skin.light;
  return (
    joint(
      170,
      y,
      6,
      2.8,
      0,
      at(168, y, -size, wing(input, fix, "links", skin.dark, skin.base), size),
    ) +
    joint(
      236,
      y,
      -6,
      2.8,
      0,
      at(236, y, size * 0.94, wing(input, fix, "rechts", bone, web)),
    )
  );
}

function beak(input: FigureInput): string {
  const { pen, speech, glow } = input;
  const bone = "#eef4fb";
  const shade = "rgba(60,90,160,.4)";
  if (speech === 1) {
    return (
      pen.shape(
        "M246 126C272 116 304 134 318 170C300 160 284 160 262 172C246 162 240 140 246 126z",
        bone,
        {
          shade: "M240 152C264 144 296 146 318 170L250 186z",
          shadeColor: shade,
        },
      ) +
      pen.line("M254 152C272 144 292 150 308 162", INK, 3.5) +
      pen.line("M262 134l9-1")
    );
  }
  const open = 4 + speech * 4;
  const teeth =
    speech >= 3
      ? pen.fill(
          `M262 154l5 ${6 + speech} 6-${6 + speech}zM278 151l5 ${6 + speech} 6-${5 + speech}z${speech >= 4 ? "M294 153l5 9 4-6z" : ""}`,
          "#fff",
        ) +
        pen.line(
          `M262 154l5 ${6 + speech} 6-${6 + speech}M278 151l5 ${6 + speech} 6-${5 + speech}`,
          INK,
          2.5,
        )
      : "";
  return (
    // Unterschnabel und Rachen
    pen.shape(
      `M246 148C262 152 280 ${152 + open * 0.4} 294 ${158 + open}C280 ${168 + open} 262 ${172 + open * 0.8} 250 ${168 + open * 0.6}z`,
      bone,
      {
        shade: `M240 ${160 + open * 0.6}L300 ${158 + open}V210H240z`,
        shadeColor: shade,
        width: 5,
      },
    ) +
    pen.shape(
      `M250 146C270 144 288 150 300 156L288 ${152 + open}C274 ${150 + open * 0.7} 262 ${152 + open * 0.6} 250 ${154 + open * 0.5}z`,
      INK,
      {
        width: 3,
        inside: pen.fill(
          `M258 ${158 + open * 0.6}L284 ${154 + open}L276 152L258 150z`,
          glow,
        ),
      },
    ) +
    teeth +
    pen.shape(
      "M246 124C272 114 304 132 318 168C300 154 280 148 254 154C244 146 242 134 246 124z",
      bone,
      { shade: "M244 146C268 136 296 142 318 168L250 160z", shadeColor: shade },
    ) +
    pen.line("M262 132l9-1") +
    (speech >= 5 ? waves(input, 330, 150) : "")
  );
}

function head(input: FigureInput, fix: Fix): string {
  const { pen, skin, glow, sight, logic, has } = input;
  return [
    fix("hornNah", "behind"),
    fix("hornFern"),
    has("kopf") ? "" : crest(input),
    fix("hut", "behind"),
    pen.shape(
      "M150 136C134 122 116 118 92 122C108 104 128 100 144 102C152 80 178 68 206 70C242 72 262 96 264 124C266 150 250 178 222 188L214 206L204 192L190 208L184 190L166 200L166 180C154 168 150 152 150 136z",
      skin.base,
      {
        shade: "M80 110L166 84C156 130 190 180 250 176L240 220H130z",
        light: "M206 70C242 72 262 96 264 124L252 122C246 98 232 86 206 82z",
        skin: true,
      },
    ),
    logic >= 2
      ? pen.line(
          `M170 126C160 122 154 116 152 106${logic >= 3 ? "M170 142C152 138 138 124 122 116" : ""}`,
          glow,
          2.5 + logic * 0.5,
          logic >= 4
            ? ' class="fliessen" style="--w:-26;--t:1.6s;--d:0s" stroke-dasharray="16 10"'
            : "",
        )
      : "",
    beak(input),
    eye(input, {
      shape: "M178 126C186 112 218 112 230 128C226 148 192 152 180 140z",
      x: 206,
      y: 131,
      radius: 13,
      brow: "M174 128C188 111 214 110 234 124",
      browWidth: 8,
    }),
    sight >= 3 ? pen.line("M184 154C196 163 216 162 228 150", glow, 4.5) : "",
    sight >= 4 ? extraEye(input, 172, 160, 0.85, 8) : "",
    sight >= 5 ? extraEye(input, 216, 94, 1.1, 8) : "",
    fix("hornNah", "front"),
    fix("brilleNah"),
    fix("brilleFern"),
    fix("hut", "front"),
  ].join("");
}

const FIN =
  "M156 344C140 330 118 332 104 344C118 344 122 350 118 362C134 366 150 360 164 352z";

function ribbon(input: FigureInput): string {
  const { pen, skin, glow, speed } = input;
  const fin =
    0.8 + speed * 0.14 + (from(input.stage, "hoechstform") ? 0.25 : 0);
  const small = (x: number, y: number, turn: number) =>
    at(
      x,
      y,
      1,
      pen.shape("M-6-8C8-20 24-18 34-8C22-8 18 0 20 10C8 12-4 6-8 0z", glow, {
        width: 5,
      }),
      1,
      turn,
    );
  return (
    (speed >= 3 ? small(236, 318, -10) : "") +
    (speed >= 5 ? small(196, 290, 170) : "") +
    pen.shape(
      "M176 262C178 300 214 306 214 330C214 352 176 352 150 342C168 366 226 372 242 336C254 304 226 292 226 256z",
      skin.base,
      {
        shade:
          "M160 250L188 256C190 290 226 306 226 332C224 352 200 360 176 358L140 340L150 300z",
        skin: true,
      },
    ) +
    at(
      158 - 158 * fin,
      348 - 348 * fin,
      fin,
      pen.shape(FIN, glow, { width: 5 / fin }),
    ) +
    tattoo(input, 226, 316, 14, 1)
  );
}

function torso(input: FigureInput, fix: Fix): string {
  const { pen, skin, stage, glow, has } = input;
  return (
    pen.shape(
      "M160 176C150 214 160 252 176 272L181 278H225L226 268C244 244 250 210 240 176z",
      skin.base,
      {
        // Unten offen: Der Rumpf läuft ohne Naht in den Schweif aus.
        edge: "M178 274C160 252 150 214 160 176M225 270C244 244 250 210 240 176",
        shade: "M140 170L172 176C166 220 178 256 189 290L140 290z",
        skin: true,
        inside:
          pen.fill(
            "M206 188C196 212 200 240 212 262C230 240 238 212 232 186z",
            skin.light,
          ) +
          pen.line(
            "M210 206c8 5 16 5 23 0M210 222c7 5 14 5 20 0M212 238c5 4 9 4 14 0",
            skin.dark,
          ) +
          fix("brust", "front"),
      },
    ) +
    (from(stage, "hoechstform") && !has("brust")
      ? pen.line("M212 200l-10 18h14l-10 22", glow, 5)
      : "")
  );
}

function flying(input: FigureInput): string {
  const { stage, wear, newWings } = input;
  const fix = fixTo(FLYING, wear);
  const four = from(stage, "hoechstform");
  const wide =
    { jung: 0.86, koloss: 1.12 }[stage as string] ?? (four ? 1.16 : 1);
  const headScale = stage === "jung" ? 1.2 : 1;
  return bob(
    10,
    3,
    [
      fix("ruecken", "behind"),
      joint(200, 262, 4, 3.6, 0, ribbon(input)),
      // Das zweite Flügelpaar trägt nichts.
      four && !newWings ? wings(input, () => "", wide * 0.72, 236, true) : "",
      wings(input, fix, newWings ? 0.8 : wide, 194, false),
      fix("schweif", "behind"),
      torso(input, fix),
      fix("ruecken", "front"),
      fix("hals"),
      bob(
        3,
        3,
        at(
          202 - 202 * headScale,
          190 - 190 * headScale,
          headScale,
          head(input, fix),
        ),
      ),
      fix("fussNah"),
      fix("fussFern"),
    ].join(""),
  );
}

/** Schlüpfling: ein Tropfen mit Stummelflügeln. */
function chick(input: FigureInput): string {
  const { pen, skin, wear } = input;
  const fix = fixTo(CHICK, wear);
  const flap = (side: "links" | "rechts") => {
    const x = side === "links" ? 164 : 236;
    const turn = side === "links" ? 14 : -14;
    return joint(
      x,
      264,
      turn,
      0.9,
      0,
      at(
        x,
        264,
        side === "links" ? -0.46 : 0.46,
        side === "links"
          ? wing(input, fix, side, skin.dark, skin.base)
          : wing(input, fix, side, skin.base, skin.light),
        0.46,
      ),
    );
  };
  return bob(
    7,
    1.8,
    [
      fix("ruecken", "behind"),
      flap("links"),
      flap("rechts"),
      fix("schweif", "behind"),
      pen.shape(
        "M160 250C152 284 170 304 182 318C190 330 202 338 194 352C222 346 228 326 230 306C242 290 246 270 238 250z",
        skin.base,
        {
          shade: "M140 240L172 250C170 286 190 304 204 322L200 356H140z",
          skin: true,
          inside:
            pen.fill(
              "M208 250C200 272 204 296 216 312L240 300V250z",
              skin.light,
            ) + fix("brust", "front"),
        },
      ),
      tattoo(input, 204, 306, 14, 3),
      fix("ruecken", "front"),
      bob(3, 1.8, at(34, 120, 0.84, fix("hals") + head(input, fix))),
      fix("fussNah"),
      fix("fussFern"),
    ].join(""),
  );
}
