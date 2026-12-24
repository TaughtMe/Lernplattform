import type { SpeciesId } from "../creatures";

/**
 * Gestalten der drei Wesen: vier Körper je Art. Arme und Beine stehen für
 * sich, weil die Ausdauer sie verändert (Muskeln, Roboterglieder).
 *
 * Koordinaten: Boden bei y = 0, Mitte bei x = 0. Halbe Formen (`arm`, `leg`)
 * sind die rechte Seite; die linke entsteht durch Spiegeln.
 */
export type Point = readonly [x: number, y: number];
export type BodyId = "klein" | "jung" | "halbstark" | "gross";

export type Form = {
  body: string;
  /** Hellere Flächen, damit der Körper Form bekommt. */
  planes: string;
  arm: string;
  armPlanes: string;
  leg: string;
  legPlanes: string;
  /** Leuchtende Linien der Höchstform. */
  lines: string;
  face: readonly [x: number, y: number, scale: number];
  /** Scheitel: Sitz von Gehirn und Kopfschmuck; dazu die halbe Kopfbreite. */
  crown: readonly [x: number, y: number, half: number];
  neck: readonly [x: number, y: number, half: number];
  shoulder: Point;
  hand: Point;
  /** Rechter Fuß am Boden; bei Sturm schweben Schuhe neben der Spitze. */
  foot: Point;
  back: Point;
  tail: Point;
  chest: Point;
  /** Maßstab für Teile, die mitwachsen. */
  size: number;
};

export const mirror = (half: string) =>
  half ? `${half}<g transform="scale(-1 1)">${half}</g>` : "";
const shape = (d: string) => `<path d="${d}"/>`;

export const FORMS: Readonly<
  Record<SpeciesId, Readonly<Record<BodyId, Form>>>
> = {
  glut: {
    klein: {
      body: shape(
        "M-38 0C-48-24-35-38-37-62C-26-56-21-50-19-45C-18-64-6-74 2-94C11-77 16-66 16-50C22-54 27-62 30-72C38-48 48-24 38 0z",
      ),
      planes: shape("M24-8C32-24 28-40 27-52C38-34 44-20 36-4z"),
      arm: shape(
        "M32-34C48-38 58-28 58-16L62-6L54-9L49-2L45-10L38-7C40-16 38-22 32-22z",
      ),
      armPlanes: "",
      leg: shape("M8-8L28-8L36 2Q20 6 8 2z"),
      legPlanes: "",
      lines: mirror('<path d="M10-14L18-8L26-14"/>'),
      face: [0, -37, 0.86],
      crown: [0, -58, 17],
      neck: [0, -17, 26],
      shoulder: [34, -28],
      hand: [52, -12],
      foot: [22, 0],
      back: [28, -34],
      tail: [30, -8],
      chest: [0, -8],
      size: 0.62,
    },
    jung: {
      body:
        shape(
          "M-36-70C-52-96-34-110-37-132C-22-120-17-112-13-102C-12-130 4-142 8-162C21-138 22-124 18-104C28-110 32-122 35-134C49-108 47-90 36-68C34-48 18-44 0-44C-18-44-34-48-36-70z",
        ) + shape("M-26-56L26-56C36-40 34-24 24-14L-24-14C-34-24-36-40-26-56z"),
      planes:
        shape(
          "M22-90C34-94 40-104 40-114C46-96 42-80 32-68C32-78 28-84 22-90z",
        ) + shape("M14-44C24-42 26-26 20-16C16-26 14-34 14-44z"),
      arm: shape(
        "M22-52C40-54 52-42 54-28L60-18L52-20L50-11L44-19L37-14C38-26 34-34 22-36z",
      ),
      armPlanes: "",
      leg: shape("M4-20L27-20L25-12L34-1Q20 4 7 0L4-12z"),
      legPlanes: "",
      lines: mirror('<path d="M0-34L9-28L6-20"/>'),
      face: [0, -77, 0.92],
      crown: [0, -104, 22],
      neck: [0, -48, 24],
      shoulder: [30, -48],
      hand: [48, -20],
      foot: [20, 0],
      back: [22, -44],
      tail: [22, -20],
      chest: [0, -30],
      size: 0.78,
    },
    halbstark: {
      body:
        shape(
          "M-30-104C-62-108-58-134-68-152C-50-148-42-142-36-134C-42-154-26-168-26-188C-12-176-6-166-4-154C2-172 12-180 14-198C28-178 30-164 26-148C36-152 44-160 48-172C58-146 58-116 30-104z",
        ) +
        shape(
          "M-29-116C-33-138-18-148 0-148C18-148 33-138 29-116C24-98 12-92 0-92C-12-92-24-98-29-116z",
        ) +
        shape("M-40-104L40-104C54-88 44-60 26-38L-26-38C-44-60-54-88-40-104z"),
      planes:
        mirror(shape("M8-94C22-96 34-92 38-84C32-76 18-74 8-78z")) +
        shape("M10-66C20-66 26-60 24-54L8-46z"),
      arm: shape(
        "M32-106C62-108 78-84 72-58L84-38L74-42L74-27L64-39L55-29L54-44C54-60 48-72 30-78z",
      ),
      armPlanes: shape("M58-88C68-78 66-66 64-54L58-52C60-66 58-78 50-90z"),
      leg: shape(
        "M2-50L30-48C48-38 40-22 33-14L48-3Q34 4 18 0C18-12 14-20 2-26z",
      ),
      legPlanes: "",
      lines: mirror('<path d="M0-72L10-66L8-54L20-46M62-74L66-62L60-54"/>'),
      face: [0, -122, 0.86],
      crown: [0, -146, 22],
      neck: [0, -92, 26],
      shoulder: [46, -98],
      hand: [68, -40],
      foot: [32, 0],
      back: [30, -88],
      tail: [18, -40],
      chest: [0, -62],
      size: 0.94,
    },
    gross: {
      body:
        shape(
          "M-34-112C-70-112-70-142-88-158C-66-160-52-152-44-142C-54-164-36-178-40-202C-20-190-12-176-10-160C-6-178 6-186 6-204C24-190 30-174 27-156C38-162 46-172 48-188C64-168 60-152 54-140C66-144 76-150 86-160C82-132 66-112 34-112z",
        ) +
        shape(
          "M-31-120C-36-144-20-154 0-154C20-154 36-144 31-120C27-98 14-90 0-90C-14-90-27-98-31-120z",
        ) +
        shape("M-52-112L52-112C68-94 52-60 30-40L-30-40C-52-60-68-94-52-112z"),
      planes: mirror(
        shape("M8-100C28-104 46-98 50-88C42-78 22-76 8-82z") +
          shape("M10-70C22-72 30-66 30-58L10-48z"),
      ),
      arm: shape(
        "M40-114C72-122 74-140 92-146C88-132 92-126 90-116C104-120 106-128 114-134C112-114 104-100 96-94C104-78 100-64 96-56L112-32L98-38L98-18L86-35L74-20L73-40C74-58 68-72 40-84z",
      ),
      armPlanes: shape("M78-94C88-80 86-68 82-54L74-52C78-68 74-82 66-94z"),
      leg: shape(
        "M2-54L36-50C58-38 48-22 40-14L60-3Q40 5 20 0C22-14 16-22 2-28z",
      ),
      legPlanes: "",
      lines: mirror(
        '<path d="M0-78L12-70L8-56L26-46M12-70L30-72M80-82L88-68L80-58M30-34L38-24L30-14"/>',
      ),
      face: [0, -124, 0.94],
      crown: [0, -152, 24],
      neck: [0, -92, 30],
      shoulder: [58, -106],
      hand: [92, -34],
      foot: [42, -1],
      back: [36, -94],
      tail: [22, -42],
      chest: [0, -64],
      size: 1.1,
    },
  },
  sturm: {
    klein: {
      body: shape(
        "M-8-3C-27-10-46-27-45-50C-43-75-18-86 5-83C22-82 37-91 58-88C46-78 43-70 43-62C48-64 54-64 62-59C48-53 46-42 37-30C27-18 13-16 18-5C8-1 2-1-8-3z",
      ),
      planes: shape("M20-24C32-34 38-46 36-60C44-46 38-28 22-18z"),
      arm: shape(
        "M46-38C58-40 66-30 64-20L69-11L61-13L57-5L52-13L46-9C48-18 44-26 42-28z",
      ),
      armPlanes: "",
      leg: "",
      legPlanes: "",
      lines: '<path d="M-22-22Q-4-14 16-22"/>',
      face: [-5, -52, 0.86],
      crown: [-6, -78, 20],
      neck: [-3, -26, 28],
      shoulder: [48, -32],
      hand: [58, -14],
      foot: [16, 0],
      back: [26, -48],
      tail: [16, -10],
      chest: [-4, -24],
      size: 0.62,
    },
    jung: {
      body:
        shape(
          "M-42-86C-60-92-56-116-38-116C-36-136-10-142 0-128C10-142 34-140 38-122C54-124 66-134 84-130C70-120 64-110 62-100C68-102 76-102 82-96C68-90 58-78 46-74C38-64 20-60 0-60C-24-60-40-70-42-86z",
        ) +
        shape(
          "M-28-66C-32-40-12-30 0-22C8-16 4-8-8-8C10 4 32-6 26-24C24-38 34-50 30-66z",
        ),
      planes:
        shape(
          "M30-112C44-112 52-106 52-96C46-84 34-78 22-76C34-86 38-98 30-112z",
        ) + shape("M16-58C22-46 16-36 18-26C10-34 8-46 16-58z"),
      arm: shape(
        "M34-58C48-58 58-46 56-34L62-24L53-26L49-18L43-27L36-24C38-36 34-44 28-46z",
      ),
      armPlanes: "",
      leg: "",
      legPlanes: "",
      lines: '<path d="M-18-48Q0-40 20-48M-6-28Q8-22 20-28"/>',
      face: [-2, -93, 0.92],
      crown: [-2, -126, 24],
      neck: [0, -62, 26],
      shoulder: [36, -56],
      hand: [50, -26],
      foot: [17, 0],
      back: [24, -56],
      tail: [14, -16],
      chest: [0, -42],
      size: 0.78,
    },
    halbstark: {
      body:
        shape(
          "M-30-116C-54-122-48-146-32-146C-28-166-4-170 4-156C16-170 38-166 40-150C62-150 72-166 98-164C80-152 72-142 70-132C80-136 90-134 96-126C74-124 60-108 30-106C14-96-20-98-30-116z",
        ) +
        shape(
          "M-44-104C-28-112 28-112 44-104C56-84 34-62 24-50C36-40 18-32 6-26C22-18 6-12-6-9C2-4 10-2 16 0C-14 4-32-6-18-20C-34-28-34-40-22-50C-36-62-56-84-44-104z",
        ),
      planes:
        mirror(shape("M8-98C24-100 38-96 42-88C32-80 18-80 8-84z")) +
        shape("M14-60C24-56 22-48 12-44z") +
        shape("M10-30C16-26 10-20 0-17z"),
      arm:
        shape("M42-106C58-110 70-98 68-84C62-76 50-78 44-86z") +
        shape(
          "M60-74C72-80 84-70 84-56L96-38L86-41L86-26L76-39L66-29L64-46C58-56 54-68 60-74z",
        ),
      armPlanes: "",
      leg: "",
      legPlanes: "",
      lines:
        '<path d="M-22-50Q0-42 24-50M-20-22Q-6-14 8-26"/>' +
        mirror('<path d="M72-64L78-54L72-46"/>'),
      face: [0, -128, 0.86],
      crown: [0, -154, 24],
      neck: [0, -100, 28],
      shoulder: [54, -98],
      hand: [78, -40],
      foot: [20, 0],
      back: [30, -92],
      tail: [8, -14],
      chest: [0, -74],
      size: 0.94,
    },
    gross: {
      body:
        shape(
          "M-34-122C-64-126-58-154-38-154C-36-176-10-182 0-166C12-184 40-180 42-160C64-158 76-180 112-178C90-164 82-152 80-142C92-146 104-142 112-130C84-130 68-112 34-112C14-100-24-102-34-122z",
        ) +
        shape(
          "M-56-112C-34-122 34-122 56-112C70-86 42-64 28-52C46-40 26-32 8-26C28-16 8-10-6-8C4-3 14-1 22 2C-20 6-42-6-22-20C-44-28-44-42-28-52C-44-64-70-86-56-112z",
        ),
      planes: mirror(
        shape("M8-106C30-110 50-104 54-94C42-84 22-84 8-90z") +
          shape("M8-62C20-64 26-58 22-52C16-48 10-48 8-50z"),
      ),
      arm:
        shape("M52-116C74-122 88-106 84-90C76-80 62-84 54-94z") +
        shape(
          "M74-82C90-90 104-76 103-60L120-38L107-42L108-22L95-39L82-26L80-46C72-58 68-74 74-82z",
        ) +
        shape(
          "M44-66C54-70 62-62 61-52L70-38L62-41L60-30L53-41L45-34L45-47C40-54 39-62 44-66z",
        ),
      armPlanes: shape("M88-74C98-68 98-60 96-52L88-52C90-60 90-68 84-74z"),
      leg: "",
      legPlanes: "",
      lines:
        '<path d="M-28-52Q0-42 28-52M-24-22Q-6-12 10-26M-6-94L6-82L-4-80L8-66"/>' +
        mirror('<path d="M92-68L98-58L90-48M52-58L56-50"/>'),
      face: [0, -134, 0.94],
      crown: [0, -164, 26],
      neck: [0, -102, 32],
      shoulder: [66, -106],
      hand: [100, -38],
      foot: [22, 0],
      back: [36, -98],
      tail: [8, -14],
      chest: [0, -78],
      size: 1.1,
    },
  },
  stein: {
    klein: {
      body: shape("M-52 0L-57-27L-40-59L-14-66L-5-75L18-70L43-53L56-24L51 0z"),
      planes:
        shape("M20-68L43-53L55-26L30-36z") + shape("M-52-2L-56-27L-38-18z"),
      arm: shape("M48-34L62-36L72-22L70-6L56-2L50-12L52-22z"),
      armPlanes: shape("M60-20L72-20L69-7L60-8z"),
      leg: shape("M14-10L36-10L40 4H14z"),
      legPlanes: "",
      lines: mirror('<path d="M8-10L20-6L30-14"/>'),
      face: [-2, -42, 0.9],
      crown: [0, -68, 20],
      neck: [0, -20, 34],
      shoulder: [54, -30],
      hand: [62, -14],
      foot: [27, 2],
      back: [34, -46],
      tail: [40, -10],
      chest: [0, -8],
      size: 0.62,
    },
    jung: {
      body:
        shape(
          "M-40-56L-46-84L-34-108L-14-116L-2-126L20-120L38-104L46-80L38-54z",
        ) + shape("M-36-58L-30-16H30L36-58z"),
      planes:
        shape("M20-120L38-104L46-80L26-88z") +
        shape("M10-50L30-54L26-28L12-24z"),
      arm: shape("M34-60L52-62L62-46L70-34L66-16L48-12L42-24L44-38z"),
      armPlanes: shape("M54-34L70-34L66-18L56-20z"),
      leg: shape("M8-20L30-20L36-8L34 0H8z"),
      legPlanes: "",
      lines: mirror('<path d="M0-36L10-30L6-22"/>'),
      face: [0, -87, 0.92],
      crown: [0, -118, 24],
      neck: [0, -56, 28],
      shoulder: [44, -56],
      hand: [58, -20],
      foot: [22, 0],
      back: [30, -56],
      tail: [22, -20],
      chest: [0, -36],
      size: 0.78,
    },
    halbstark: {
      body:
        shape(
          "M-26-112L-32-134L-22-152L-4-160L18-156L32-138L28-112L12-102H-12z",
        ) + shape("M-52-114L-20-122H20L54-114L48-74L26-44H-26L-48-74z"),
      planes:
        shape("M18-156L32-138L28-114L16-132z") +
        mirror(shape("M8-112L34-114L46-106L36-88L10-86z")) +
        shape("M12-76L34-78L22-54L10-52z"),
      arm:
        shape("M46-120L70-124L86-104L82-84L62-80L48-92z") +
        shape("M62-82L84-84L100-60L104-34L92-14L68-14L60-32L66-58z"),
      armPlanes:
        shape("M70-122L86-104L82-86L70-100z") +
        shape("M86-78L100-60L104-36L88-44z"),
      leg: shape("M4-52L34-54L44-30L42-20L50-8L48 0H10L8-26z"),
      legPlanes: "",
      lines: mirror(
        '<path d="M0-82L12-72L6-60M74-66L82-52L74-40M22-40L30-28"/>',
      ),
      face: [0, -130, 0.82],
      crown: [0, -156, 22],
      neck: [0, -104, 26],
      shoulder: [66, -108],
      hand: [84, -24],
      foot: [29, 0],
      back: [38, -104],
      tail: [22, -46],
      chest: [0, -78],
      size: 0.94,
    },
    gross: {
      body:
        shape(
          "M-28-122L-36-144L-24-164L-4-174L20-168L36-148L30-122L14-108H-14z",
        ) + shape("M-64-126L-24-136H24L66-126L58-80L32-46H-32L-58-80z"),
      planes:
        shape("M20-168L36-148L30-124L18-142z") +
        mirror(shape("M8-124L38-126L56-116L44-96L10-94z")) +
        shape("M12-82L42-84L28-58L10-56z"),
      arm:
        shape(
          "M56-132L64-158L74-136L88-152L90-128L102-112L98-88L74-84L58-98z",
        ) + shape("M76-88L100-90L118-62L122-32L108-8L78-8L70-30L78-60z"),
      armPlanes:
        shape("M86-126L102-112L98-90L84-104z") +
        shape("M102-82L118-62L122-34L104-42z"),
      leg: shape("M4-56L42-58L54-32L50-22L62-8L60 0H12L8-28z"),
      legPlanes: shape("M20-48L42-52L50-34L30-30z"),
      lines: mirror(
        '<path d="M0-90L14-78L6-64L18-52M14-78L34-86M90-70L100-54L88-38L96-24M28-40L38-26L30-14"/>',
      ),
      face: [0, -140, 0.9],
      crown: [0, -170, 25],
      neck: [0, -110, 30],
      shoulder: [80, -114],
      hand: [98, -20],
      foot: [36, 0],
      back: [46, -112],
      tail: [26, -48],
      chest: [0, -84],
      size: 1.1,
    },
  },
};
