/**
 * Bewegungen für Wesen und Add-ons, als Klassen im SVG. Sie laufen auch, wenn
 * das SVG als Bild eingebunden ist, und stehen bei „Bewegung reduzieren“.
 *
 *   <g class="schweben" style="--t:3s;--d:-1s"> … </g>
 *
 * `--t` Dauer, `--d` Versatz, `--o` Drehpunkt (Standard: Mitte des Elements),
 * `--w` Weite. `gelenk` dreht um den Nullpunkt der Gruppe (`joint` in
 * `pen.ts`) statt um die Mitte. Ein Element mit Klasse darf kein eigenes `transform` haben.
 */
export const MOTIONS = [
  "schweben",
  "wippen",
  "flattern",
  "pulsen",
  "funkeln",
  "drehen",
  "fliessen",
  "blinzeln",
  "fallen",
  "steigen",
  "atmen",
  "gelenk",
] as const;

const time = (name: string, seconds: number, extra = "ease-in-out") =>
  `.${name}{animation:${name} var(--t,${seconds}s) ${extra} var(--d,0s) infinite}`;

export const MOTION_STYLE = `<style>${MOTIONS.map((name) => `.${name}`).join(",")}{transform-box:fill-box;transform-origin:var(--o,50% 50%)}${[
  time("schweben", 3),
  "@keyframes schweben{50%{transform:translateY(calc(var(--w,6px)*-1))}}",
  time("wippen", 2.4),
  "@keyframes wippen{0%,100%{transform:rotate(calc(var(--w,6deg)*-1))}50%{transform:rotate(var(--w,6deg))}}",
  time("flattern", 1.6),
  "@keyframes flattern{50%{transform:scaleX(var(--w,.82))}}",
  time("pulsen", 2),
  "@keyframes pulsen{50%{opacity:var(--w,.35)}}",
  time("funkeln", 1.8),
  "@keyframes funkeln{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.35);opacity:.2}}",
  time("drehen", 8, "linear"),
  "@keyframes drehen{to{transform:rotate(360deg)}}",
  time("fliessen", 2.4, "linear"),
  "@keyframes fliessen{to{stroke-dashoffset:var(--w,-40)}}",
  time("blinzeln", 5),
  "@keyframes blinzeln{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}",
  time("fallen", 2.6, "ease-in"),
  "@keyframes fallen{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(var(--w,40px));opacity:0}}",
  time("steigen", 2.6, "ease-out"),
  "@keyframes steigen{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(calc(var(--w,40px)*-1));opacity:0}}",
  time("atmen", 3.4),
  "@keyframes atmen{50%{transform:scaleY(1.02)}}",
  ".gelenk{transform-box:view-box;transform-origin:0 0}",
  time("gelenk", 3),
  "@keyframes gelenk{0%,100%{transform:rotate(calc(var(--w,4deg)*-1))}50%{transform:rotate(var(--w,4deg))}}",
  // Einstellungen des ganzen Wesens sollen sich nicht auf seine Teile vererben.
  ".atmen>*{--o:initial;--t:initial;--d:initial;--w:initial}",
].join(
  "",
)}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`;
