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

/** Stein, der Widdergorilla: stützt sich auf die Fäuste, trägt Kristalle. */
export const STEIN: Figure = {
  center: 184,
  cub: 196,
  feet: 190,
  scale: {
    schluepfling: 0.68,
    jung: 0.48,
    halbstark: 0.62,
    koloss: 0.7,
    hoechstform: 0.7,
    vollendet: 0.71,
  },
  shadow: {
    schluepfling: 62,
    jung: 120,
    halbstark: 122,
    koloss: 128,
    hoechstform: 132,
    vollendet: 132,
  },
  draw: (input) =>
    input.stage === "schluepfling" ? pebble(input) : giant(input),
};

const HEAD_POINTS = {
  hut: [222, 92, 2, 1.8, 4],
  hornNah: [210, 98, 1.75, 1.65],
  hornFern: [234, 92, 1.5, 1.45],
  brilleNah: [240, 138, 1.7, 1.6],
  brilleFern: [240, 138, 1.45, 1.5],
} as const;

const GIANT: Points = {
  ...HEAD_POINTS,
  hals: [226, 204, 1.8],
  brust: [180, 226, 2.3, 2.7],
  ruecken: [156, 190, 1.7],
  schweif: [74, 270, 1.15],
  // Im Rahmen des Arms, Schulter bei 0/0, Faust bei 6/110
  handNah: [6, 110, 1.75, 1.6],
  handFern: [6, 110, 1.75, 1.6],
  waffe: [28, 112, 1.15, 1.15, 14],
  schild: [2, 6, 1.45],
  // Im Rahmen des Beins
  fussNah: [0, 46, 1.6],
  fussFern: [0, 46, 1.6],
};

const PEBBLE: Points = {
  ...HEAD_POINTS,
  hals: [212, 326, 1.5],
  // Quer im Maul
  waffe: [286, 184, 1.2, 1.2, 66],
  brust: [196, 326, 1.9, 1.2],
  ruecken: [166, 300, 1.2],
  schweif: [126, 332, 1.1],
  schild: [166, 326, 0.9],
  handNah: [4, 30, 1.6],
  handFern: [4, 30, 1.6],
  fussNah: [0, 46, 1.6],
  fussFern: [0, 46, 1.6],
};

const HORN = "#e9d9b4";
const HORN_SHADE = "rgba(120,70,20,.4)";

export function crystal(
  { pen, glow }: Pick<FigureInput, "pen" | "glow">,
  x: number,
  y: number,
  turn: number,
  size: number,
): string {
  return at(
    x,
    y,
    size,
    pen.shape("M-16 14L-18-34L0-64L18-34L14 14z", glow, {
      shade: "M-18-34L0-24L-2 14H-24z",
      shadeColor: "rgba(10,20,60,.35)",
      light: "M0-64L18-34L0-24z",
      lightColor: mix(glow, "#ffffff", 0.65),
      width: 6 / size,
    }),
    size,
    turn,
  );
}

/** Kristallkamm: sitzt der Reihe nach auf der Rückenkante. */
function crystals(input: FigureInput): string {
  const { stage, brain } = input;
  const grow = 0.62 + brain * 0.1 + (from(stage, "koloss") ? 0.22 : 0);
  const ridge = [
    [66, 212, -72, 0.72],
    [88, 176, -56, 0.95],
    [122, 150, -36, 1.25],
    [164, 138, -14, 1],
  ] as const;
  return ridge
    .map(([x, y, turn, size]) => crystal(input, x, y, turn, size * grow))
    .join("");
}

/** Widderhorn: Wurzel am Schädel bei 0/0, rollt nach hinten und wieder vor. */
function horn({ pen }: FigureInput, size: number): string {
  return at(
    0,
    0,
    size,
    pen.shape(
      "M4-16C-20-46-70-40-80 2C-88 40-50 66-22 50C-2 38-4 12-24 10C-36 10-42 22-34 30C-50 28-54 6-40-6C-26-16-8-8 2 14C12 10 12-6 4-16z",
      HORN,
      {
        shade:
          "M-90-10C-80 40-50 56-22 46C-4 36-6 20-14 12L4 30L-20 70L-90 60z",
        shadeColor: HORN_SHADE,
        inside: pen.line(
          "M-12-36L-14-12M-38-40L-32-10M-62-28L-46-4M-80 0L-50 6M-80 28L-50 18M-58 50L-42 28M-28 56L-32 32M-6 40L-20 26",
          INK,
          3.5,
        ),
        width: 6 / size,
      },
    ),
  );
}

function head(
  input: FigureInput,
  fix: Fix,
  hornSvg: string,
  farHorn: string,
): string {
  const { pen, skin, glow, sight, logic, speech, has } = input;
  const tusk = 0.7 + speech * 0.2;
  return [
    fix("hornNah", "behind"),
    fix("hornFern"),
    has("hoerner") ? "" : farHorn,
    fix("hut", "behind"),
    pen.shape(
      "M158 126L176 92L222 84L262 98L280 128L288 160L272 188L222 200L176 186L158 158z",
      skin.base,
      {
        shade: "M140 80L184 96L178 150L226 178L288 168L270 220L140 210z",
        light: "M222 84L262 98L280 128L262 124L250 106L216 98z",
        skin: true,
      },
    ),
    logic >= 2
      ? pen.line(
          `M222 100L240 109L257 102${logic >= 3 ? "M226 90L240 97L253 92" : ""}`,
          glow,
          2.5 + logic * 0.5,
          logic >= 4
            ? ' class="fliessen" style="--w:-26;--t:1.6s;--d:0s" stroke-dasharray="16 10"'
            : "",
        )
      : "",
    speech >= 3
      ? pen.shape("M196 160L240 164L288 154L286 182L242 190L200 182z", INK, {
          width: 3,
          inside: pen.fill("M200 176L240 180L288 170V200H200z", glow),
        })
      : "",
    // Unterkiefer: sackt mit der Sprache tiefer, die Hauer wachsen.
    at(
      0,
      speech >= 3 ? (speech - 2) * 5 : 0,
      1,
      pen.shape(
        "M196 164L240 172L290 160L288 186L268 206L222 208L194 192z",
        skin.light,
        { shade: "M190 180L240 196L292 180V214H190z", skin: true },
      ) +
        at(219, 171, tusk, pen.shape("M-7 2L0-18L9 4z", "#fff", { width: 4 })) +
        at(271, 168, tusk, pen.shape("M-6 2L1-16L8 0z", "#fff", { width: 4 })) +
        (speech >= 4
          ? pen.shape("M236 172l5-12 6 11zM252 169l5-11 5 9z", "#fff", {
              width: 3,
            })
          : ""),
    ),
    eye(input, {
      shape: "M198 130L228 126L230 146L212 152L200 146z",
      x: 215,
      y: 139,
      radius: 10,
      brow: "",
      browWidth: 0,
    }),
    eye(input, {
      shape: "M250 126L273 129L272 146L260 149L251 144z",
      x: 262,
      y: 138,
      radius: 8.5,
      brow: "",
      browWidth: 0,
    }),
    input.eyes === "suess"
      ? ""
      : pen.shape(
          "M190 126L198 110L234 116L240 128L254 116L278 120L282 134L252 130L238 136L230 130z",
          skin.dark,
          { width: 5 },
        ),
    pen.line("M240 146l-4 11h11"),
    sight >= 3 ? pen.line("M200 157L229 155M251 153L272 151", glow, 4.5) : "",
    sight >= 4 ? extraEye(input, 182, 150, 0.85, -10) : "",
    sight >= 5 ? extraEye(input, 242, 106, 1.05, 6) : "",
    has("hoerner") ? "" : hornSvg,
    fix("hornNah", "front"),
    fix("brilleNah"),
    fix("brilleFern"),
    fix("hut", "front"),
    speech >= 5 ? waves(input, 306, 168) : "",
  ].join("");
}

/** Arm; oben ohne Kontur, damit die Schulter aus dem Rumpf wächst. */
function arm(
  input: FigureInput,
  fix: Fix,
  color: string,
  near: boolean,
): string {
  const { pen, glow, skin, endurance, stage, wear, has } = input;
  return (
    pen.shape(
      "M-34-40L10-48L38-24L44 14L36 44L50 92L46 130L30 142H-22L-36 126L-32 88L-22 50L-44 10z",
      color,
      {
        edge: near
          ? "M36-18L44 14L36 44L50 92L46 130L30 142H-22L-36 126L-32 88L-22 50L-44 10L-40-10"
          : undefined,
        shade: "M-60 0L-24 6L-20 24L-4 60L-10 142H-60z",
        light: near ? "M36-18L44 14L36 44L24 42L30 12L24-14z" : "",
        skin: true,
        inside:
          pen.line("M-24 46L8 54L38 44M-34 90L4 98L50 92", INK, 4.5) +
          metal(
            input,
            "M-60 50L8 56L60 42V94L4 100L-60 92z",
            "M-60 50L8 56L60 42M-60 92L4 100L60 93M-30 71L6 78L46 68",
            [
              [-14, 64],
              [22, 86],
            ],
          ) +
          // Der Ärmel trägt den Aufdruck: Die Brust liegt hinter dem Arm.
          (near ? wear("brust", "front", [4, 0, 1.5, 1.45]) : "") +
          (endurance === 3
            ? pen.line("M-12-22q24 6 28 30M-8 66q18 4 32-2", skin.light, 5)
            : ""),
      },
    ) +
    pen.line("M-12 126v14M6 128v12M24 126v14") +
    (near ? "" : fix("waffe")) +
    fix(near ? "handNah" : "handFern") +
    (near && from(stage, "hoechstform") && !has("brust")
      ? pen.line(
          `M-6-20L12-4L4 18L18 34${endurance < 4 ? "M0 62l12 12-6 14" : ""}`,
          glow,
          5,
        )
      : "") +
    (near ? fix("schild") : "")
  );
}

function leg(input: FigureInput, color: string, open = true): string {
  const { pen } = input;
  return (
    pen.shape("M-28-40L24-44L34 0L28 30L38 52H-24L-26 20z", color, {
      edge: open ? "M31-10L34 0L28 30L38 52H-24L-26 20L-30-36" : undefined,
      shade: "M-40-50L-16-40L-14 0L-10 60H-40z",
      skin: true,
      inside:
        pen.line("M-26 18L30 14") +
        metal(input, "M-40 16L40 12V60H-40z", "M-40 17L40 13", [[2, 30]]),
    }) + pen.line("M4 42v10M20 42v10", INK, 3.5)
  );
}

/** Kristall an der Ferse, wächst mit dem Tempo. */
function heel(input: FigureInput, x: number, y: number, size: number) {
  return input.speed < 2
    ? ""
    : crystal(input, x, y, -72, size * (0.3 + input.speed * 0.1));
}

function giant(input: FigureInput): string {
  const { pen, stage, skin, glow, wear, has, endurance } = input;
  const fix = fixTo(GIANT, wear);
  const big = from(stage, "koloss");
  const lit = from(stage, "hoechstform");
  const headScale = stage === "jung" ? 1.16 : 1;
  const muscle = (big ? 1.08 : 1) * (endurance >= 3 ? 1.03 : 1);
  // Die Fäuste bleiben am Boden, egal wie kräftig der Arm ist.
  const armAt = (x: number, color: string, near: boolean) =>
    at(x, 372 - 142 * muscle, muscle, arm(input, fix, color, near));
  const hornSize =
    { jung: 0.62, halbstark: 0.86, koloss: 0.98 }[stage as string] ?? 1.08;
  const nearHorn = joint(
    190,
    118,
    1.5,
    4.4,
    -0.5,
    at(190, 118, 1, horn(input, hornSize)),
  );
  // Das zweite Horn schaut hinter dem Schädel hervor.
  const farHorn = at(
    262,
    112,
    -0.62 * hornSize,
    horn(input, 1),
    0.72 * hornSize,
  );
  return [
    fix("ruecken", "behind"),
    fix("schweif", "behind"),
    has("ruecken") ? "" : crystals(input),
    at(124, 320, 0.95, leg(input, skin.dark, false) + fix("fussFern")),
    joint(282, 230, 1.4, 4.4, -1.2, armAt(278, skin.dark, false)),
    bob(
      3,
      4.4,
      pen.shape(
        "M66 286L62 226L88 172L136 138L200 132L250 152L276 196L270 256L226 292L150 314L96 316z",
        skin.base,
        {
          shade:
            "M50 214L74 226L80 290V330H50zM146 262L200 280L280 240L240 330L146 330z",
          light: "M136 138L200 132L250 152L262 176L236 168L196 148L142 154z",
          skin: true,
          inside:
            pen.line(
              "M92 190L122 210L112 246",
              lit ? glow : INK,
              lit ? 5 : 4.5,
            ) + fix("brust", "front"),
        },
      ) + fix("ruecken", "front"),
    ),
    heel(input, 74, 352, 1),
    at(96, 322, 1, leg(input, skin.base) + fix("fussNah")),
    joint(
      176,
      220,
      1.4,
      4.4,
      -0.5,
      armAt(172, skin.base, true) +
        (has("brust") || has("links") ? "" : tattoo(input, 172, 262, 24, 2)),
    ),
    fix("hals"),
    bob(
      4,
      4.4,
      at(
        180 - 180 * headScale,
        190 - 190 * headScale,
        headScale,
        head(input, fix, nearHorn, farHorn),
      ),
    ),
  ].join("");
}

/** Schlüpfling: ein Kiesel auf kurzen Beinen, mit zwei Hornstummeln. */
function pebble(input: FigureInput): string {
  const { pen, skin, wear, has, brain } = input;
  const fix = fixTo(PEBBLE, wear);
  const grow = 0.8 + brain * 0.12;
  const stub = (x: number, y: number, turn: number, size: number) =>
    at(
      x,
      y,
      size,
      pen.shape("M-14 14C-28 4-32-14-22-28C-16-16-4-14 10-4z", HORN, {
        shade: "M-34-30C-24-6-10 4 0 8L-14 20L-40 10z",
        shadeColor: HORN_SHADE,
        width: 6 / size,
      }),
      size,
      turn,
    );
  const legAt = (x: number, near: boolean, front: boolean) =>
    at(
      x,
      346,
      0.52,
      leg(input, near ? skin.base : skin.dark, near) +
        (front && has("haende")
          ? fix(near ? "handNah" : "handFern")
          : fix(near ? "fussNah" : "fussFern")),
    );
  return [
    fix("ruecken", "behind"),
    fix("schweif", "behind"),
    legAt(230, false, true),
    legAt(164, false, false),
    has("ruecken")
      ? ""
      : crystal(input, 130, 306, -52, 0.42 * grow) +
        crystal(input, 148, 294, -34, 0.56 * grow) +
        crystal(input, 170, 288, -14, 0.46 * grow),
    pen.shape(
      "M124 346L120 316L142 292L190 284L236 300L246 336L232 354L144 358z",
      skin.base,
      {
        shade: "M100 322L140 326L160 344L250 344V370H100z",
        skin: true,
        inside: fix("brust", "front"),
      },
    ),
    legAt(144, true, false),
    legAt(212, true, true),
    has("links") ? "" : tattoo(input, 172, 326, 14, 2),
    fix("ruecken", "front"),
    fix("schild"),
    fix("hals"),
    bob(
      3,
      2.8,
      at(
        48,
        176,
        0.8,
        head(input, fix, stub(186, 108, 20, 1), stub(252, 98, 62, 0.8)) +
          fix("waffe"),
      ),
    ),
  ].join("");
}
