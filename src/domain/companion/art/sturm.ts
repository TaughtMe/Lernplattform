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
function wing(input: FigureInput, bone: string, web: string): string {
  const { pen, skin, glow, speed, wear, endurance } = input;
  return (
    pen.shape(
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
    ) +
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
    wear("haende", "front", [104, -112, 0.95, 0.95, 200])
  );
}

function wings(
  input: FigureInput,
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
      at(168, y, -size, wing(input, skin.dark, skin.base), size),
    ) +
    joint(236, y, -6, 2.8, 0, at(236, y, size * 0.94, wing(input, bone, web)))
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

function head(input: FigureInput): string {
  const { pen, skin, glow, sight, logic, wear, has } = input;
  return [
    wear("hoerner", "behind", [206, 88, 1.6]),
    wear("hoerner", "front", [214, 82, 1.4, 1.35], "rechts"),
    has("kopf") ? "" : crest(input),
    wear("kopf", "behind", [204, 80, 1.6]),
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
          `M182 118L166 110L172 92L190 82${logic >= 3 ? "M226 116L236 104L226 90L212 82" : ""}`,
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
    pen.line(
      `M160 150l12 6M158 162l13 4${sight >= 3 ? "M162 174l12 1M150 144l10 2" : ""}`,
      glow,
      4.5,
    ),
    sight >= 4 ? extraEye(input, 226, 164, 0.8, -8) : "",
    sight >= 5 ? extraEye(input, 216, 94, 1.1, 8) : "",
    wear("hoerner", "front", [200, 86, 1.65, 1.55], "links"),
    wear("gesicht", "front", [236, 130, 2, 1.75], "links"),
    wear("gesicht", "front", [236, 129, 0.7, 1.5], "rechts"),
    wear("kopf", "front", [204, 80, 1.65, 1.55, -4]),
  ].join("");
}

const FIN =
  "M156 344C140 330 118 332 104 344C118 344 122 350 118 362C134 366 150 360 164 352z";

function ribbon(input: FigureInput, color: string): string {
  const { pen, skin, glow, speed } = input;
  const fin = 0.8 + speed * 0.14;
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
      color,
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
    (color === skin.dark ? "" : tattoo(input, 226, 316, 14, 1))
  );
}

function torso(input: FigureInput): string {
  const { pen, skin, wear, stage, glow, has } = input;
  return (
    pen.shape(
      "M160 176C150 214 160 252 176 272C194 286 214 284 226 268C244 244 250 210 240 176z",
      skin.base,
      {
        shade: "M140 170L172 176C166 220 180 262 206 286L140 290z",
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
          wear("brust", "front", [203, 228, 1.6]),
      },
    ) +
    (from(stage, "hoechstform") && !has("brust")
      ? pen.line("M212 200l-10 18h14l-10 22", glow, 5)
      : "")
  );
}

function flying(input: FigureInput): string {
  const { stage, skin, wear, newWings } = input;
  const four = from(stage, "hoechstform");
  const wide =
    { jung: 0.86, koloss: 1.12 }[stage as string] ?? (four ? 1.16 : 1);
  const headScale = stage === "jung" ? 1.2 : 1;
  const beside = (
    slot: "rechts" | "links",
    x: number,
    y: number,
    turn: number,
  ) => {
    const held =
      wear(slot, "behind", [x, y, 1.15, 1.15, turn]) +
      wear(slot, "front", [x, y, 1.15, 1.15, turn]);
    return bob(8, 2.6, held);
  };
  return bob(
    10,
    3,
    [
      newWings
        ? wear("ruecken", "behind", [202, 212, 2])
        : wear("ruecken", "behind", [198, 204, 1.7]),
      four
        ? joint(
            200,
            262,
            5,
            3.6,
            -1,
            at(
              402,
              0,
              -1,
              `<g transform="rotate(6 200 262)">${ribbon(input, skin.dark)}</g>`,
              1,
            ),
          )
        : "",
      joint(200, 262, 4, 3.6, 0, ribbon(input, skin.base)),
      four && !newWings ? wings(input, wide * 0.72, 236, true) : "",
      newWings
        ? wear("haende", "front", [286, 254, 1.2, 1.2, 20]) +
          wear("haende", "front", [122, 254, -1.2, 1.2, -20])
        : wings(input, wide, 194, false),
      wear("schweif", "behind", [178, 270, 1.5]),
      torso(input),
      wear("ruecken", "front", [202, 196, 1.5]),
      wear("hals", "front", [204, 194, 1.5]),
      bob(
        3,
        3,
        at(
          202 - 202 * headScale,
          190 - 190 * headScale,
          headScale,
          head(input),
        ),
      ),
      wear("fuesse", "front", [186, 372, 1.1]),
      wear("fuesse", "front", [238, 368, 1.1]),
      beside("rechts", 292, 322, 18),
      beside("links", 108, 306, 0),
    ].join(""),
  );
}

/** Schlüpfling: ein Kopf mit Stummelflügeln. */
function chick(input: FigureInput): string {
  const { pen, skin, wear, newWings } = input;
  return bob(
    7,
    1.8,
    [
      wear("ruecken", "behind", [198, 272, newWings ? 1.5 : 1.2]),
      joint(
        200,
        300,
        8,
        3.2,
        0,
        pen.shape(
          "M178 306C180 330 204 334 196 350C220 344 226 322 216 302z",
          skin.base,
        ),
      ),
      newWings
        ? wear("haende", "front", [270, 306, 0.9])
        : joint(
            160,
            262,
            14,
            0.9,
            0,
            at(160, 262, -0.44, wing(input, skin.dark, skin.base), 0.44),
          ),
      newWings
        ? wear("haende", "front", [130, 306, -0.9, 0.9])
        : joint(
            240,
            262,
            -14,
            0.9,
            0,
            at(240, 262, 0.44, wing(input, skin.base, skin.light)),
          ),
      wear("schweif", "behind", [176, 300, 1.1]),
      pen.shape(
        "M160 250C150 290 176 318 204 316C232 314 248 284 238 250z",
        skin.base,
        {
          shade: "M140 240L172 250C172 290 190 306 220 312L190 330L140 320z",
          skin: true,
          inside: wear("brust", "front", [200, 284, 1.45]),
        },
      ),
      tattoo(input, 206, 304, 14, 3),
      wear("ruecken", "front", [200, 280, 1]),
      bob(
        3,
        1.8,
        at(
          34,
          120,
          0.84,
          wear("hals", "front", [200, 198, 1.45]) + head(input),
        ),
      ),
      wear("fuesse", "front", [180, 350, 0.8]),
      wear("fuesse", "front", [224, 348, 0.8]),
      wear("rechts", "behind", [300, 344, 0.95, 0.95, 14]),
      wear("rechts", "front", [300, 344, 0.95, 0.95, 14]),
      wear("links", "behind", [108, 338, 0.95]),
      wear("links", "front", [108, 338, 0.95]),
    ].join(""),
  );
}
