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

/** Kristalle auf dem Rücken: werden mit dem Gehirn größer. */
function crystals(input: FigureInput): string {
  const { stage, brain, pen, glow } = input;
  const grow = 0.7 + brain * 0.1;
  const big = from(stage, "koloss");
  const hum =
    brain >= 4
      ? pen.raw(
          `<g class="pulsen" style="--t:1.8s;--d:0s;--w:.25"><path d="M70 96l-10-12M112 52l-4-16${brain >= 5 ? "M40 150l-16-6M158 44l4-14" : ""}" stroke="${glow}" stroke-width="6" stroke-linecap="round"/></g>`,
        )
      : "";
  return joint(
    120,
    190,
    1,
    4,
    0,
    crystal(input, 100, 156, -38, grow * (big ? 1.2 : 0.95)) +
      crystal(input, 138, 130, -20, grow * (big ? 1.5 : 1.2)) +
      (big ? crystal(input, 184, 126, -2, grow * 1.15) : "") +
      crystal(input, 74, 204, -58, grow * (big ? 0.95 : 0.72)) +
      hum,
  );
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

function head(input: FigureInput, hornSvg: string): string {
  const { pen, skin, glow, sight, logic, speech, wear, has } = input;
  const tusk = 0.7 + speech * 0.2;
  return [
    wear("hoerner", "behind", [222, 92, 1.7]),
    wear("hoerner", "front", [234, 92, 1.5, 1.45], "rechts"),
    wear("kopf", "behind", [224, 90, 2]),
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
          `M204 126L196 112L176 108L166 122${logic >= 3 ? "M262 124L256 106L236 96L212 100" : ""}`,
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
    sight >= 3 ? pen.line("M192 146l-12 6M194 156l-10 7", glow, 4.5) : "",
    sight >= 4 ? extraEye(input, 178, 134, 0.85, -10) : "",
    sight >= 5 ? extraEye(input, 242, 106, 1.05, 6) : "",
    has("hoerner") ? "" : hornSvg,
    wear("hoerner", "front", [210, 98, 1.75, 1.65], "links"),
    wear("gesicht", "front", [240, 138, 1.7, 1.6], "links"),
    wear("gesicht", "front", [240, 138, 1.45, 1.5], "rechts"),
    wear("kopf", "front", [222, 92, 2, 1.8, 4]),
    speech >= 5 ? waves(input, 306, 168) : "",
  ].join("");
}

function arm(input: FigureInput, color: string, near: boolean): string {
  const { pen, glow, skin, endurance, stage, wear, has } = input;
  return (
    spur(input, -30, 48, 0.9, 20) +
    pen.shape(
      "M-34-40L10-48L38-24L44 14L36 44L50 92L46 130L30 142H-22L-36 126L-32 88L-22 50L-44 10z",
      color,
      {
        shade: "M-60-50L-18-40L-20 20L-4 60L-10 142H-60z",
        light: near ? "M10-48L38-24L44 14L30 12L22-18L4-32z" : "",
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
    (near && from(stage, "hoechstform") && !has("brust")
      ? pen.line(
          `M-6-20L12-4L4 18L18 34${endurance < 4 ? "M0 62l12 12-6 14" : ""}`,
          glow,
          5,
        )
      : "")
  );
}

function leg(input: FigureInput, color: string): string {
  const { pen } = input;
  return (
    pen.shape("M-28-40L24-44L34 0L28 30L38 52H-24L-26 20z", color, {
      shade: "M-40-50L-10-40L-8 60H-40z",
      skin: true,
      inside:
        pen.line("M-26 18L30 14") +
        metal(input, "M-40 16L40 12V60H-40z", "M-40 17L40 13", [[2, 30]]),
    }) + pen.line("M4 42v10M20 42v10", INK, 3.5)
  );
}

function giant(input: FigureInput): string {
  const { pen, stage, skin, glow, wear, has, endurance } = input;
  const big = from(stage, "koloss");
  const lit = from(stage, "hoechstform");
  const young = stage === "jung";
  const headScale = young ? 1.16 : 1;
  const muscle = (big ? 1.08 : 1) * (endurance >= 3 ? 1.03 : 1);
  // Die Fäuste bleiben am Boden, egal wie kräftig der Arm ist.
  const armAt = (x: number, color: string, near: boolean) =>
    at(
      x,
      372 - 142 * muscle,
      muscle,
      arm(input, color, near) + wear("haende", "front", [6, 110, 1.75, 1.6]),
    );
  const hornSize =
    { jung: 0.62, halbstark: 0.98, koloss: 1.16 }[stage as string] ?? 1.32;
  return [
    wear("ruecken", "behind", [156, 190, 1.7]),
    wear("schweif", "behind", [76, 268, 1.15]),
    has("ruecken") ? "" : crystals(input),
    at(
      124,
      320,
      0.95,
      leg(input, skin.dark) + wear("fuesse", "front", [0, 46, 1.6]),
    ),
    joint(282, 230, 1.4, 4.4, -1.2, armAt(278, skin.dark, false)),
    bob(
      3,
      4.4,
      pen.shape(
        "M66 286L62 226L88 172L136 138L200 132L250 152L276 196L270 256L226 292L150 314L96 316z",
        skin.base,
        {
          shade: "M40 200L92 190L110 250L200 280L280 240L240 330L50 330z",
          light: "M136 138L200 132L250 152L262 176L236 168L196 148L142 154z",
          skin: true,
          inside:
            pen.line(
              "M92 190L128 206L120 250L150 274M128 206L172 186M120 250L84 268",
              lit ? glow : INK,
              lit ? 5 : 4.5,
            ) + wear("brust", "front", [180, 226, 2.3, 2.7]),
        },
      ) + wear("ruecken", "front", [214, 200, 1.8]),
    ),
    spur(input, 66, 352, 0.9, 6),
    at(
      96,
      322,
      1,
      leg(input, skin.base) + wear("fuesse", "front", [0, 46, 1.6]),
    ),
    joint(176, 220, 1.4, 4.4, -0.5, armAt(172, skin.base, true)),
    has("brust") ? "" : tattoo(input, 172, 262, 24, 2),
    wear("hals", "front", [226, 204, 1.8]),
    bob(
      4,
      4.4,
      at(
        180 - 180 * headScale,
        190 - 190 * headScale,
        headScale,
        head(
          input,
          joint(
            190,
            118,
            1.5,
            4.4,
            -0.5,
            at(190, 118, 1, horn(input, hornSize)),
          ),
        ),
      ),
    ),
    // Schild an der Schulter, Waffe in der vorderen Faust
    wear("links", "behind", [160, 244, 1.6]),
    wear("links", "front", [160, 244, 1.6]),
    wear("rechts", "behind", [308, 342, 1.35, 1.35, 12]),
    wear("rechts", "front", [308, 342, 1.35, 1.35, 12]),
  ].join("");
}

/** Schlüpfling: ein Kiesel auf kurzen Beinen, mit einem Hornstummel. */
function pebble(input: FigureInput): string {
  const { pen, skin, wear, has, brain } = input;
  const grow = 0.8 + brain * 0.12;
  const stub = at(
    186,
    108,
    1,
    pen.shape("M-14 14C-28 4-32-14-22-28C-16-16-4-14 10-4z", HORN, {
      shade: "M-34-30C-24-6-10 4 0 8L-14 20L-40 10z",
      shadeColor: HORN_SHADE,
    }),
    1,
    20,
  );
  return [
    wear("ruecken", "behind", [160, 300, 1.2]),
    wear("schweif", "behind", [126, 330, 1.1]),
    at(228, 346, 0.5, leg(input, skin.dark)),
    at(164, 346, 0.5, leg(input, skin.dark)),
    has("ruecken")
      ? ""
      : crystal(input, 136, 302, -32, 0.45 * grow) +
        crystal(input, 158, 288, -16, 0.6 * grow),
    pen.shape(
      "M124 346L120 316L142 292L190 284L236 300L246 336L232 354L144 358z",
      skin.base,
      {
        shade: "M100 300L146 310L160 340L250 340V370H100z",
        skin: true,
        inside: wear("brust", "front", [196, 326, 1.9, 1.2]),
      },
    ),
    at(
      144,
      346,
      0.52,
      leg(input, skin.base) + wear("fuesse", "front", [0, 46, 1.6]),
    ),
    at(
      212,
      346,
      0.52,
      leg(input, skin.base) +
        (has("haende")
          ? wear("haende", "front", [4, 30, 1.6])
          : wear("fuesse", "front", [0, 46, 1.6])),
    ),
    tattoo(input, 170, 336, 14, 2),
    wear("ruecken", "front", [186, 300, 1.1]),
    wear("hals", "front", [212, 326, 1.5]),
    bob(3, 2.8, at(48, 176, 0.8, head(input, stub))),
    wear("links", "behind", [104, 344, 1]),
    wear("links", "front", [104, 344, 1]),
    wear("rechts", "behind", [300, 350, 1, 1, 12]),
    wear("rechts", "front", [300, 350, 1, 1, 12]),
  ].join("");
}
