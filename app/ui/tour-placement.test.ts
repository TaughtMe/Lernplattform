import { describe, expect, it } from "vitest";
import {
  placeTourCard,
  spotlightBox,
  tourCardWidth,
  TOUR_GAP,
  TOUR_MARGIN,
} from "./tour-placement";

const phone = { width: 390, height: 844 };
const desktop = { width: 1280, height: 800 };
const card = { width: 366, height: 300 };

const overlaps = (
  a: { top: number; left: number; width: number; height: number },
  b: { top: number; left: number; width: number; height: number },
) =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;

describe("spotlightBox", () => {
  it("legt einen Rand um das Element und beschneidet am Bildrand", () => {
    expect(
      spotlightBox({ top: 2, left: 100, width: 50, height: 40 }, phone),
    ).toEqual({ top: 0, left: 94, width: 62, height: 48 });
  });

  it("meldet unsichtbare Elemente als null", () => {
    expect(
      spotlightBox({ top: 0, left: 0, width: 0, height: 0 }, phone),
    ).toBeNull();
    expect(
      spotlightBox({ top: 900, left: 0, width: 40, height: 40 }, phone),
    ).toBeNull();
  });
});

describe("placeTourCard", () => {
  it("stellt die Karte über eine Tab-Leiste unten am Handy", () => {
    const hole = { top: 770, left: 100, width: 80, height: 70 };
    const place = placeTourCard(hole, phone, card);
    expect(place.side).toBe("above");
    expect(place.top + card.height).toBe(hole.top - TOUR_GAP);
    expect(overlaps({ ...place, ...card }, hole)).toBe(false);
  });

  it("stellt die Karte rechts neben eine Seitenleiste am Desktop", () => {
    const hole = { top: 120, left: 10, width: 220, height: 50 };
    const place = placeTourCard(hole, desktop, card);
    expect(place).toEqual({ top: 120, left: 244, side: "right" });
  });

  it("stellt die Karte unter ein Element oben", () => {
    const hole = { top: 100, left: 300, width: 600, height: 100 };
    const narrow = { width: 900, height: 800 };
    const place = placeTourCard(hole, narrow, card);
    expect(place.side).toBe("below");
    expect(overlaps({ ...place, ...card }, hole)).toBe(false);
  });

  it("bleibt immer ganz im Bild", () => {
    for (const left of [0, 150, 340]) {
      const hole = { top: 770, left, width: 50, height: 60 };
      const place = placeTourCard(hole, phone, card);
      expect(place.left).toBeGreaterThanOrEqual(TOUR_MARGIN);
      expect(place.left + card.width).toBeLessThanOrEqual(
        phone.width - TOUR_MARGIN,
      );
    }
  });

  it("ohne Ziel: mittig am Desktop, unten am Handy", () => {
    expect(placeTourCard(null, desktop, card).side).toBe("center");
    const place = placeTourCard(null, phone, card);
    expect(place).toEqual({
      top: phone.height - card.height - TOUR_MARGIN,
      left: TOUR_MARGIN,
      side: "bottom",
    });
  });

  it("Kartenbreite passt sich bis 320 px an", () => {
    expect(tourCardWidth({ width: 320, height: 600 })).toBe(296);
    expect(tourCardWidth(desktop)).toBe(420);
  });
});
