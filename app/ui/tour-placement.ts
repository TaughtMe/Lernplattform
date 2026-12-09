/**
 * Lage von Lichtkegel und Karte im Rundgang (rein, ohne DOM). Der Lichtkegel
 * umrahmt das erklärte Element; die Karte steht daneben, ohne es zu verdecken,
 * und bleibt immer ganz im Bild.
 */
export type Box = { top: number; left: number; width: number; height: number };
export type Size = { width: number; height: number };
export type CardSide = "right" | "below" | "above" | "center" | "bottom";
export type CardPlacement = { top: number; left: number; side: CardSide };

/** Abstand zum Bildrand und zwischen Lichtkegel und Karte. */
export const TOUR_MARGIN = 12;
export const TOUR_GAP = 14;
/** Rand des Lichtkegels um das Element. */
export const TOUR_PADDING = 6;
/** Unter dieser Breite steht die Karte ohne Ziel unten (wie ein Blatt). */
export const TOUR_NARROW = 600;

/** Breite der Karte: höchstens 420 px, sonst Bildbreite minus Rand. */
export function tourCardWidth(viewport: Size): number {
  return Math.max(0, Math.min(420, viewport.width - 2 * TOUR_MARGIN));
}

/** Lichtkegel: Element plus Rand, auf das Bild beschnitten; `null` = nicht sichtbar. */
export function spotlightBox(target: Box, viewport: Size): Box | null {
  const top = Math.max(0, target.top - TOUR_PADDING);
  const left = Math.max(0, target.left - TOUR_PADDING);
  const bottom = Math.min(
    viewport.height,
    target.top + target.height + TOUR_PADDING,
  );
  const right = Math.min(
    viewport.width,
    target.left + target.width + TOUR_PADDING,
  );
  if (target.width <= 0 || target.height <= 0) return null;
  if (bottom - top <= 0 || right - left <= 0) return null;
  return { top, left, width: right - left, height: bottom - top };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/** Wohin die Karte kommt. */
export function placeTourCard(
  hole: Box | null,
  viewport: Size,
  card: Size,
): CardPlacement {
  const maxLeft = viewport.width - card.width - TOUR_MARGIN;
  const maxTop = viewport.height - card.height - TOUR_MARGIN;
  if (!hole) {
    if (viewport.width < TOUR_NARROW)
      return {
        top: Math.max(TOUR_MARGIN, maxTop),
        left: TOUR_MARGIN,
        side: "bottom",
      };
    return {
      top: clamp((viewport.height - card.height) / 2, TOUR_MARGIN, maxTop),
      left: clamp((viewport.width - card.width) / 2, TOUR_MARGIN, maxLeft),
      side: "center",
    };
  }
  const holeRight = hole.left + hole.width;
  const holeBottom = hole.top + hole.height;
  // Seitenleiste am Desktop: Karte rechts daneben, auf Höhe des Elements.
  if (viewport.width - holeRight - TOUR_GAP - TOUR_MARGIN >= card.width)
    return {
      top: clamp(hole.top, TOUR_MARGIN, maxTop),
      left: holeRight + TOUR_GAP,
      side: "right",
    };
  const left = clamp(
    hole.left + hole.width / 2 - card.width / 2,
    TOUR_MARGIN,
    maxLeft,
  );
  const below = viewport.height - holeBottom - TOUR_GAP - TOUR_MARGIN;
  const above = hole.top - TOUR_GAP - TOUR_MARGIN;
  if (below >= card.height)
    return { top: holeBottom + TOUR_GAP, left, side: "below" };
  if (above >= card.height)
    return { top: hole.top - TOUR_GAP - card.height, left, side: "above" };
  // Passt nirgends ganz: auf die größere Seite, notfalls über den Rand des Kegels.
  return below >= above
    ? {
        top: clamp(holeBottom + TOUR_GAP, TOUR_MARGIN, maxTop),
        left,
        side: "below",
      }
    : { top: TOUR_MARGIN, left, side: "above" };
}
