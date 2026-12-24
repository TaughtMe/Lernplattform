import type { CardId } from "./cards";

/**
 * Bild jeder Karte: ein einziges kräftiges Zeichen, das auch auf dem Handy in
 * der aufgefächerten Hand sofort zu erkennen ist. Fläche −50 bis 50.
 */
const line = (width: number) =>
  `stroke="#15131f" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
const LINE = line(4);

const eye = (x: number, y: number, size = 5) =>
  `<circle cx="${x}" cy="${y}" r="${size}" fill="#fff" ${line(3)}/><circle cx="${x + 1}" cy="${y}" r="${size * 0.4}" fill="#15131f"/>`;

const ART: Readonly<Record<CardId, string>> = {
  klecks: `<path d="M0-34C10-34 10-20 20-22S36-14 30-4 42 12 30 18 18 28 12 26 6 42-4 38-10 26-20 28-38 20-32 8-42-8-30-14-12-34 0-34Z" fill="#3a3560" ${LINE}/><circle cx="36" cy="-28" r="6" fill="#3a3560" ${LINE}/><circle cx="-36" cy="34" r="5" fill="#3a3560" ${LINE}/><path d="M-16-14Q-10-24 0-24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${eye(-8, 2, 7)}${eye(10, 2, 7)}`,
  haken: `<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="M-38-6-22 14 6-30M-12 16 4 36 38-20" stroke="#15131f" stroke-width="19"/><path d="M-38-6-22 14 6-30" stroke="#ff8a3d" stroke-width="11"/><path d="M-12 16 4 36 38-20" stroke="#ffcf33" stroke-width="11"/></g>`,
  blitz: `<path d="M12-44-26 8H-4L-14 44 28-10H6L22-44Z" fill="#ffdf33" ${LINE}/><path d="M-36-26-28-18M34 22 42 30M-38 22-28 20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  arm: `<path d="M-44 30Q-24 40-14 16T6-6 18-14" fill="none" stroke="#15131f" stroke-width="25" stroke-linecap="round"/><path d="M-44 30Q-24 40-14 16T6-6 18-14" fill="none" stroke="#6bd06f" stroke-width="17" stroke-linecap="round"/><path d="M10-30Q14-44 28-40 44-42 44-24 46-4 28-4 10-2 8-18Z" fill="#6bd06f" ${LINE}/><path d="M22-40V-26M33-41V-26M10-20H26" fill="none" ${LINE}/>`,
  spurt: `<path d="M-26 44V-40" ${line(7)}/><path d="M-24-40Q0-50 14-38T42-38V2Q28 12 12 2T-24 2Z" fill="#fff" ${LINE}/><path d="M-22-38Q-12-43-4-43V-22H-22ZM14-37Q24-31 40-36V-18Q28-14 14-19ZM-4-22Q6-24 14-19V1Q6-4-4-3Z" fill="#15131f"/><path d="M-48 20H-34M-50 32H-36M-46 8H-36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  echo: `<path d="M-44-12H-28L-10-28V28L-28 12H-44Z" fill="#ff8fa3" ${LINE}/><g fill="none" stroke-linecap="round"><path d="M4-14Q14 0 4 14M18-25Q36 0 18 25M32-36Q58 0 32 36" stroke="#15131f" stroke-width="12"/><path d="M4-14Q14 0 4 14M18-25Q36 0 18 25M32-36Q58 0 32 36" stroke="#fff" stroke-width="5"/></g>`,
  dehn: `<path d="M0-44Q18-32 36-32V-4Q34 28 0 44-34 28-36-4V-32Q-18-32 0-44Z" fill="#8fa3c8" ${LINE}/><path d="M0-32Q14-23 25-23V-4Q23 19 0 31Z" fill="#c9d6ee"/><path d="M-12-18V18M-12 2Q0-10 12 2V18" fill="none" stroke="#15131f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
  zisch: `<path d="M-30 36Q-46 24-26 14T14 12 22-6 0-18" fill="none" stroke="#15131f" stroke-width="24" stroke-linecap="round"/><path d="M-30 36Q-46 24-26 14T14 12 22-6 0-18" fill="none" stroke="#54c9a5" stroke-width="16" stroke-linecap="round"/><path d="M14-34Q6-46-10-42-30-38-28-22-24-8-8-8 12-8 14-20Z" fill="#54c9a5" ${LINE}/><path d="M-28-20-42-16M-42-16-49-22M-42-16-48-9" fill="none" stroke="#ff4d6a" stroke-width="4" stroke-linecap="round"/>${eye(-8, -28, 7)}`,
  atem: `<path d="M-22-24Q-14-44 4-36 24-42 26-22 44-16 36 0 30 10 16 6H-18Q-40 8-40-8-40-24-22-24Z" fill="#fff" ${LINE}/>${eye(-10, -14)}${eye(10, -14)}<path d="M-4 0H4" ${LINE}/><g fill="none" stroke-linecap="round"><path d="M-36 20H20Q34 20 32 30T20 34M-26 34H4Q14 34 12 42" stroke="#15131f" stroke-width="10"/><path d="M-36 20H20Q34 20 32 30T20 34M-26 34H4Q14 34 12 42" stroke="#9fe0ff" stroke-width="4"/></g>`,
  trick: `<g ${LINE}><rect x="-30" y="-42" width="24" height="36" rx="4" fill="#fff" transform="rotate(-18 -18 -24)"/><rect x="2" y="-44" width="24" height="36" rx="4" fill="#ffcf33" transform="rotate(16 14 -26)"/><path d="M-24-6H24L18 38H-18Z" fill="#4b3f86"/><ellipse cx="0" cy="-6" rx="38" ry="8" fill="#4b3f86"/></g><path d="M-22 6H22L21 15H-21Z" fill="#ff4d6a"/>`,
  wandel: `<g ${LINE}><path d="M-3-8Q-14-44-36-36-50-22-36-2-20 6-3 2ZM3-8Q14-44 36-36 50-22 36-2 20 6 3 2Z" fill="#c77dff"/><path d="M-3 4Q-34 6-30 26-22 44-3 16ZM3 4Q34 6 30 26 22 44 3 16Z" fill="#ff9de2"/><path d="M0-14V30" stroke-width="10"/><path d="M-2-16Q-6-32-14-34M2-16Q6-32 14-34" fill="none"/></g><circle cx="-28" cy="-20" r="6" fill="#fff"/><circle cx="28" cy="-20" r="6" fill="#fff"/>`,
};

export function cardSvg(id: CardId): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -54 108 108">${ART[id]}</svg>`;
}
