import type { Addon } from "./types";

const line = (ink: string, width = 3) =>
  `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;

/** Vierzackiger Funke um x/y; außen verschoben, innen bewegt. */
const spark = (x: number, y: number, fill: string, ink: string, wait: number) =>
  `<g transform="translate(${x} ${y})"><path class="funkeln" style="--d:-${wait}s" d="M0-9L2.600-2.600L9 0L2.600 2.600L0 9L-2.600 2.600L-9 0L-2.600-2.600z" fill="${fill}" ${line(ink, 2)}/></g>`;

/** Rechte Hand. Ursprung: Griff; Klinge oder Stab zeigt nach oben (y < 0). */
export const rechts: readonly Addon[] = [
  {
    id: "rechts-linealschwert",
    name: "Linealschwert",
    style: "cool",
    source: "start",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:3deg;--t:3s">${
        [
          `<path d="M-5-8H5V14H-5z" fill="${glow}" ${line(ink)}/><path d="M-10-10V-46L10-56V-10z" fill="#fff" ${line(ink)}/><path d="M-9-20h7M-9-30h10M-9-40h7" ${line(ink, 2.6)}/><path d="M-15-9H15" ${line(ink, 10)}/><path d="M-15-9H15" ${line(glow, 5)}/>`,
          `<path d="M-5-8H5V16H-5z" fill="${glow}" ${line(ink)}/><path d="M-10-10V-80L0-97L10-80V-10z" fill="#fff" ${line(ink)}/><path d="M3-12H9V-79L3-89z" fill="#c9d3e6"/><path d="M-9-20h6M-9-29h9M-9-38h6M-9-47h9M-9-56h6M-9-65h9M-9-74h6" ${line(ink, 2.4)}/><path d="M-20-14Q0-4 20-14" fill="none" ${line(ink, 12)}/><path d="M-20-14Q0-4 20-14" fill="none" ${line(glow, 6)}/><circle cy="18" r="5" fill="#ffcf33" ${line(ink)}/>`,
          `<path d="M-6-8H6V20H-6z" fill="${glow}" ${line(ink)}/><path d="M-6 0L6 6M-6 8L6 14" ${line(ink, 2.4)}/><path d="M-18-14V-34L-13-39L-18-44V-84L0-108L18-84V-58L12-52L18-46V-14z" fill="#fff" ${line(ink, 3.4)}/><path d="M8-16H16V-45L10-52L16-59V-83L8-94z" fill="#c9d3e6"/><path d="M-17-24h8M-17-50h7M-17-58h11M-17-66h7M-17-74h11M-17-82h7" ${line(ink, 2.4)}/><path d="M1-20V-92" ${line(ink, 8)}/><path d="M1-20V-92" ${line(glow, 4.4)}/><path class="fliessen" style="--w:-36;--t:1.6s" d="M1-20V-92" ${line("#fff", 2.4)} stroke-dasharray="8 28"/><path d="M-32-26L-10-16H10L32-26L25-6L9-3L0 5L-9-3L-25-6z" fill="#ffcf33" ${line(ink, 3.4)}/><path d="M0-15L7-8L0-1L-7-8z" fill="${glow}" ${line(ink, 2.4)}/><circle cy="23" r="6" fill="#ffcf33" ${line(ink)}/>`,
        ][size - 1]!
      }</g>`,
    }),
  },
  {
    id: "rechts-bleistiftspeer",
    name: "Bleistiftspeer",
    style: "cool",
    source: "start",
    grows: true,
    draw: ({ glow, ink, size }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:3deg;--t:2.8s">${
        [
          `<path d="M-9 4H9V13Q0 19-9 13z" fill="#ff8fa8" ${line(ink)}/><path d="M-9-3H9V5H-9z" fill="#c9d3e6" ${line(ink)}/><path d="M-9-34L-6-30L-9-25L-5-20L-9-15V-3H9V-34z" fill="${glow}" ${line(ink)}/><path d="M-9-34L0-56L9-34L4-31L0-35L-4-31z" fill="#f4d2a0" ${line(ink)}/><path d="M-3.500-47L0-56L3.500-47z" fill="${ink}" ${line(ink, 2)}/>`,
          `<path d="M-7 18H7V26Q0 32-7 26z" fill="#ff8fa8" ${line(ink)}/><path d="M-7 10H7V18H-7z" fill="#c9d3e6" ${line(ink)}/><path d="M-7 10V-68H7V10z" fill="${glow}" ${line(ink)}/><path d="M2 8V-68" ${line(ink, 2)} opacity=".55"/><path d="M-7-68L0-98L7-68L3-64L0-68L-3-64z" fill="#f4d2a0" ${line(ink)}/><path d="M-3-86L0-98L3-86z" fill="${ink}" ${line(ink, 2)}/><path d="M-9-52H9M-9-45H9" ${line(ink, 7)}/><path d="M-9-52H9M-9-45H9" ${line("#ffcf33", 3)}/><path d="M8-48L22-42L15-36L22-28L8-40z" fill="#ffcf33" ${line(ink, 2.6)}/>`,
          `<path d="M-8 18H8V27Q0 34-8 27z" fill="#ff8fa8" ${line(ink)}/><path d="M-8 9H8V18H-8z" fill="#c9d3e6" ${line(ink)}/>${[
            -1, 1,
          ]
            .map(
              (side) =>
                `<path d="M${6 * side}-34L${24 * side}-54V-72L${18 * side}-94L${12 * side}-72V-60L${6 * side}-52z" fill="#ffcf33" ${line(ink)}/><path d="M${12 * side}-72L${18 * side}-94L${24 * side}-72L${18 * side}-68z" fill="#f4d2a0" ${line(ink)}/><path d="M${15.5 * side}-84L${18 * side}-94L${20.5 * side}-84z" fill="${ink}" ${line(ink, 2)}/>`,
            )
            .join(
              "",
            )}<path d="M-9 9V-76H9V9z" fill="${glow}" ${line(ink, 3.4)}/><path d="M3 7V-74" ${line(ink, 2.4)} opacity=".55"/><path d="M-9-76L0-110L9-76L4-71L0-76L-4-71z" fill="#f4d2a0" ${line(ink, 3.4)}/><path d="M-4-95L0-110L4-95z" fill="${ink}" ${line(ink, 2)}/><path d="M-12-40H12M-12-31H12" ${line(ink, 9)}/><path d="M-12-40H12M-12-31H12" ${line("#fff", 4)}/>`,
        ][size - 1]!
      }</g>`,
    }),
  },
  {
    id: "rechts-fuellerlanze",
    name: "Füllerlanze",
    style: "cool",
    source: "truhe",
    draw: ({ ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:2.500deg;--t:3.4s"><path d="M-6 24V-46H6V24Q0 30-6 24z" fill="#2f6bff" ${line(ink)}/><path d="M2 22V-44" ${line("#9fc0ff", 2.4)}/><path d="M-7-46H7L10-56H-10z" fill="${ink}" ${line("#ffcf33", 2.6)}/><path d="M-10-57C-15-72-8-84 0-101C8-84 15-72 10-57z" fill="#ffcf33" ${line(ink)}/><path d="M3-60C9-70 6-80 1-93V-74z" fill="#fff3c4"/><path d="M0-97V-76" ${line(ink, 2.4)}/><circle cy="-72" r="3.600" fill="${ink}"/><path d="M-17 2L-7-24H7L17 2Q0 10-17 2z" fill="#ffcf33" ${line(ink)}/><path d="M-9-2L-3-20" ${line("#fff", 2.6)}/></g><path class="fallen" style="--w:44px;--t:3s" d="M20-88C25-80 27-77 27-73A7 7 0 0 1 13-73C13-77 15-80 20-88z" fill="#2f6bff" ${line(ink, 2.4)}/>`,
    }),
  },
  {
    id: "rechts-radierhammer",
    name: "Radierhammer",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:6deg;--t:2.2s"><path d="M-5-40H5V20Q0 25-5 20z" fill="${glow}" ${line(ink)}/><path d="M-5 2H5M-5 9H5" ${line(ink, 2.4)}/><path d="M-22-82H4V-40H-22Q-29-40-29-47V-75Q-29-82-22-82z" fill="#ff8fa8" ${line(ink)}/><path d="M4-82H22Q29-82 29-75V-47Q29-40 22-40H4z" fill="#4f9dff" ${line(ink)}/><path d="M-24-77H22" ${line("#fff", 3)} opacity=".7"/><circle cx="-17" cy="-62" r="4" fill="${ink}"/><circle cx="0" cy="-62" r="4" fill="${ink}"/><circle cx="-18.500" cy="-63.500" r="1.400" fill="#fff"/><circle cx="-1.500" cy="-63.500" r="1.400" fill="#fff"/><path d="M-13-54Q-8.500-48-4-54" fill="none" ${line(ink, 2.6)}/></g><g fill="#ff8fa8" ${line(ink, 2)}><path class="fallen" style="--w:34px;--t:2.4s" d="M-28-32q6-4 8 1q-5 4-8-1z"/><path class="fallen" style="--w:30px;--t:2.4s;--d:-1.300s" d="M-17-30q6-4 8 1q-5 4-8-1z"/></g>`,
    }),
  },
  {
    id: "rechts-geoaxt",
    name: "Geodreieck-Axt",
    style: "cool",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:4deg;--t:3s"><path d="M-5 22V-92H5V22Q0 27-5 22z" fill="${glow}" ${line(ink)}/>${[
        -1, 1,
      ]
        .map(
          (side) =>
            `<path d="M${3 * side}-62L${31 * side}-94V-30z" fill="#7fe0ff" ${line(ink)}/><path d="M${24 * side}-77V-47L${11 * side}-62z" fill="#e6faff" ${line(ink, 2.4)}/><path d="M${30 * side}-84h${-5 * side}M${30 * side}-76h${-4 * side}M${30 * side}-48h${-4 * side}M${30 * side}-40h${-5 * side}" ${line(ink, 2)}/>`,
        )
        .join(
          "",
        )}<path d="M-7-70H7V-54H-7z" fill="#ffcf33" ${line(ink)}/><path d="M-5 4H5M-5 12H5" ${line(ink, 2.4)}/><g class="pulsen" style="--t:2.6s;--w:0"><path d="M27-88L31-78M-27-88L-31-78" ${line("#fff", 3)}/></g></g>`,
    }),
  },
  {
    id: "rechts-tackermaul",
    name: "Tackermaul",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink, plate }) => ({
      front: `<path d="M-8-22H8V16Q0 24-8 16z" fill="${plate}" ${line(ink)}/><path d="M-9-20C-24-34-28-62-20-90C-10-88-7-78-7-66V-22z" fill="${plate}" ${line(ink)}/><path d="M-8-78L2-73L-7-68L4-62L-7-57L3-51L-7-46L2-41L-7-36z" fill="#fff" ${line(ink, 2.4)}/><g class="wippen" style="--o:0% 100%;--w:6deg;--t:1.5s"><path d="M0-20C2-50 10-78 24-96C36-84 34-46 18-22Q10-12 0-20z" fill="${glow}" ${line(ink)}/><path d="M15-82L4-78L12-71L1-66L9-60L0-54L7-48L-1-42L5-36z" fill="#fff" ${line(ink, 2.4)}/><circle cx="22" cy="-62" r="7.500" fill="#fff" ${line(ink, 2.6)}/><path d="M20-67Q24-62 20-57Q17-62 20-67z" fill="${ink}"/><path d="M14-73L29-67" ${line(ink, 3.4)}/></g><circle cx="0" cy="-19" r="7" fill="#ffcf33" ${line(ink)}/>`,
    }),
  },
  {
    id: "rechts-zauberpinsel",
    name: "Zauberpinsel",
    style: "suess",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:5deg;--t:2.6s"><path d="M-3 24L-6-42H6L3 24Q0 28-3 24z" fill="#ff5fc4" ${line(ink)}/><path d="M-7-58H7V-42H-7z" fill="#dfe6f5" ${line(ink)}/><path d="M-7-51H7" ${line(ink, 2.2)}/><path d="M-7-58C-20-72-8-82 3-101C5-88 18-74 7-58z" fill="#f4d2a0" ${line(ink)}/><path d="M-13-71C-11-82-3-88 3-101C5-90 13-81 12-70Q7-64 3-70Q-1-76-5-69Q-9-64-13-71z" fill="${glow}" ${line(ink, 2.6)}/><path d="M-5-76Q-3-82 0-86" ${line("#fff", 2.6)} fill="none"/></g>${spark(-21, -84, "#ffcf33", ink, 0)}${spark(23, -64, "#7fe0ff", ink, 0.7)}${spark(-20, -48, "#fff", ink, 1.2)}`,
    }),
  },
  {
    id: "rechts-augenfeder",
    name: "Augenfeder",
    style: "grusel",
    source: "truhe",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:30% 100%;--w:5deg;--t:3.6s"><path d="M-4-14H4L3 10L-1 25L-4 10z" fill="#ffcf33" ${line(ink)}/><path d="M-1 6V18" ${line(ink, 2)}/><path d="M0-12C-12-16-19-26-20-36L-13-37L-23-45C-25-56-23-66-19-74L-12-71L-17-82C-8-98 8-108 27-108C24-98 26-90 24-80L16-80L23-71C22-60 20-50 16-41L9-43L13-33C11-24 7-16 0-12z" fill="#7a4dff" ${line(ink)}/><path d="M0-12C-3-34-2-48 0-54M8-80Q14-94 24-105M-1-26L-9-33M-1-34L7-40M10-88L2-92M13-92L20-90" fill="none" ${line("#c9b3ff", 2.6)}/><path d="M-15-64Q1-88 17-68Q3-46-15-64z" fill="#fff" ${line(ink)}/><g class="blinzeln" style="--t:4s"><circle cx="1" cy="-66" r="8.500" fill="${glow}" ${line(ink, 2)}/><path d="M1-73Q5-66 1-59Q-3-66 1-73z" fill="${ink}"/></g></g><path class="fallen" style="--w:16px;--t:2.8s" d="M-1 20C2 25 3 27 3 29A4 4 0 0 1-5 29C-5 27-4 25-1 20z" fill="${glow}" ${line(ink, 2)}/>`,
    }),
  },
  {
    id: "rechts-zirkeldreizack",
    name: "Zirkel-Dreizack",
    style: "cool",
    source: "meister",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:3deg;--t:3.2s"><path d="M-4 26V-36H4V26Q0 31-4 26z" fill="#c9d3e6" ${line(ink)}/><path d="M-4 0H4M-4 7H4M-4-7H4" ${line(ink, 2.4)}/><path d="M-5-40L-25-68L-23-98L-15-70L0-50L15-70L19-86L27-86L25-68L5-40z" fill="#c9d3e6" ${line(ink)}/><path d="M18-84L23-101L28-84z" fill="#f4d2a0" ${line(ink, 2.6)}/><path d="M21.500-94L23-101L24.500-94z" fill="${ink}" ${line(ink, 2)}/><path d="M-5-52L0-95L5-52z" fill="${glow}" ${line(ink)}/><circle cy="-42" r="11" fill="#ffcf33" ${line(ink)}/><circle cy="-42" r="4" fill="${ink}"/></g><path d="M-26-101Q0-120 26-104" fill="none" ${line(ink, 6)}/><path class="fliessen" style="--w:-20;--t:1.8s" d="M-26-101Q0-120 26-104" fill="none" ${line(glow, 3.4)} stroke-dasharray="6 4"/>`,
    }),
  },
  {
    id: "rechts-buntstiftklinge",
    name: "Buntstiftklinge",
    style: "cool",
    source: "legende",
    draw: ({ glow, ink }) => ({
      front: `<g class="wippen" style="--o:50% 100%;--w:3deg;--t:3.4s"><path d="M-5-8H5V18H-5z" fill="${glow}" ${line(ink)}/><path d="M-5 1L5 6M-5 9L5 14" ${line(ink, 2.4)}/>${(
        [
          [-16, -64, "#ff4d5e"],
          [16, -64, "#a45cff"],
          [-8, -80, "#ff9a2e"],
          [8, -80, "#3d8bff"],
          [0, -96, "#2fd18b"],
        ] as const
      )
        .map(
          ([x, top, color]) =>
            `<path d="M${x - 5}-12V${top + 12}H${x + 5}V-12z" fill="${color}" ${line(ink, 2.6)}/><path d="M${x - 5} ${top + 12}L${x} ${top - 8}L${x + 5} ${top + 12}z" fill="#f4d2a0" ${line(ink, 2.6)}/><path d="M${x - 2} ${top}L${x} ${top - 8}L${x + 2} ${top}z" fill="${color}" ${line(color, 2)}/>`,
        )
        .join(
          "",
        )}<path class="fliessen" style="--w:-90;--t:3s" d="M0-24V-78" ${line("#fff", 3)} stroke-dasharray="14 76"/><path d="M-34-30Q-24-18-10-19H10Q24-18 34-30Q34-8 14-5L0 4L-14-5Q-34-8-34-30z" fill="#ffcf33" ${line(ink, 3.4)}/><path d="M0-17L6-9L0-1L-6-9z" fill="#fff" ${line(ink, 2.4)}/><circle cy="21" r="6" fill="#ffcf33" ${line(ink)}/></g>${spark(-26, -90, "#ffcf33", ink, 0.3)}${spark(27, -92, "#ffcf33", ink, 1.2)}`,
    }),
  },
];
