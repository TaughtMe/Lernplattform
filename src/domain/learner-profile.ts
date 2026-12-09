import { z } from "zod";
import { FIGURE_IDS, figureName } from "./figures";

export const ADJECTIVES = [
  "Schnell",
  "Flink",
  "Schlau",
  "Mutig",
  "Wild",
  "Kühn",
  "Listig",
  "Stark",
  "Frech",
];
/**
 * Eigenschaftswörter („Mutig“ …) im Namen sind abgeschaltet: der Name ist nur
 * das Tier. Die Liste und das Profilfeld bleiben, damit ältere Profile gültig
 * sind und der Zusatz sich wieder einschalten lässt.
 */
export const USE_ADJECTIVES = false;

export const ANIMALS: Array<{ name: string; g: "m" | "f" | "n" }> = [
  { name: "Koala", g: "m" },
  { name: "Fledermaus", g: "f" },
  { name: "Kamel", g: "n" },
  { name: "Igel", g: "m" },
  { name: "Capybara", g: "n" },
  { name: "Eichhörnchen", g: "n" },
  { name: "Elefant", g: "m" },
  { name: "Qualle", g: "f" },
  { name: "Tiefseefisch", g: "m" },
  { name: "Clownfisch", g: "m" },
  { name: "Schwein", g: "n" },
  { name: "Ente", g: "f" },
  { name: "Phönix", g: "m" },
  { name: "Kiwi", g: "m" },
  { name: "Roter Panda", g: "m" },
  { name: "Giraffe", g: "f" },
  { name: "Löwin", g: "f" },
  { name: "Einhorn", g: "n" },
  { name: "Orca", g: "m" },
  { name: "Schildkröte", g: "f" },
  { name: "Pfau", g: "m" },
  { name: "Affe", g: "m" },
  { name: "Gorilla", g: "m" },
  { name: "Fuchs", g: "m" },
  { name: "Katze", g: "f" },
  { name: "Sphynx-Katze", g: "f" },
  { name: "Lama", g: "n" },
  { name: "Yak", g: "n" },
  { name: "Kobra", g: "f" },
  { name: "Krokodil", g: "n" },
  { name: "Zebra", g: "n" },
  { name: "Flamingo", g: "m" },
  { name: "Oktopus", g: "m" },
  { name: "Chamäleon", g: "n" },
  { name: "Hirsch", g: "m" },
  { name: "Pelikan", g: "m" },
  { name: "Erdmännchen", g: "n" },
  { name: "Käfer", g: "m" },
  { name: "Heuschrecke", g: "f" },
  { name: "Schnabeltier", g: "n" },
  { name: "Mistkäfer", g: "m" },
  { name: "Krabbe", g: "f" },
  { name: "Mammut", g: "n" },
  { name: "Kaninchen", g: "n" },
  { name: "Truthahn", g: "m" },
  { name: "Gottesanbeterin", g: "f" },
  { name: "Esel", g: "m" },
  { name: "Robbe", g: "f" },
  { name: "Strauß", g: "m" },
  { name: "Taube", g: "f" },
  { name: "Gepard", g: "m" },
  { name: "Schmetterling", g: "m" },
  { name: "Libelle", g: "f" },
  { name: "Pudel", g: "m" },
  { name: "Bobtail", g: "m" },
  { name: "Mops", g: "m" },
  { name: "Schäferhund", g: "m" },
  { name: "Collie", g: "m" },
  { name: "Dackel", g: "m" },
  { name: "Perserkatze", g: "f" },
];

const animalNames = ANIMALS.map((animal) => animal.name) as [
  string,
  ...string[],
];
export const animalTokenSchema = z.enum(animalNames);
export type AnimalToken = z.infer<typeof animalTokenSchema>;

const FILENAME_OVERRIDES: Record<string, string> = {
  chamäleon: "chameleon",
  tiefseefisch: "anglerfisch",
  phönix: "phoenix",
  schäferhund: "deutscher_schaeferhund",
  "sphynx-katze": "sphynxkatze",
  hund: "dackel",
};

const FIGURE_PREFIX = "figur:";

/** Bildquelle für ein Tier oder – mit „figur:“-Präfix – eine freigeschaltete Figur. */
export function avatarSrc(animalOrFigure: string | null): string {
  if (animalOrFigure?.startsWith(FIGURE_PREFIX)) {
    return `/figuren/${animalOrFigure.slice(FIGURE_PREFIX.length)}.svg`;
  }
  return `/animals/${animalFileName(animalOrFigure)}.svg`;
}

/** Anzeigename zu `avatarSrc`-Werten: Figurname bzw. Tiername, nie die interne Kennung. */
export function avatarLabel(animalOrFigure: string): string {
  if (!animalOrFigure.startsWith(FIGURE_PREFIX)) return animalOrFigure;
  const id = animalOrFigure.slice(FIGURE_PREFIX.length);
  return figureName(id) ?? id;
}

/** Was im eigenen Profil als Bild erscheint: Figur, sonst Tier. */
export function profileAvatar(
  profile: Pick<LearnerProfile, "animal" | "figure"> | null,
): string | null {
  if (profile?.figure) return `${FIGURE_PREFIX}${profile.figure}`;
  return profile?.animal ?? null;
}

export function animalFileName(animal: string | null): string {
  const lower = (animal ?? "koala").toLowerCase().trim();
  if (FILENAME_OVERRIDES[lower]) return FILENAME_OVERRIDES[lower];
  return lower
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, "_")
    .replace(/-/g, "");
}

export const learnerProfileSchema = z
  .object({
    version: z.literal(1),
    animal: animalTokenSchema.nullable(),
    adjective: z.string().refine((value) => ADJECTIVES.includes(value)),
    /** Freigeschaltete Figuren; ältere Profile ohne das Feld bleiben gültig. */
    figuresUnlocked: z.boolean().optional(),
    /**
     * Bild statt Tier im eigenen Profil; Name und Raum bleiben beim Tier.
     * Eine entfernte Figur (Entscheidung 89) gilt als keine Figur, damit das
     * Profil mit Tier und Name gültig bleibt.
     */
    figure: z.enum(FIGURE_IDS).nullable().optional().catch(null),
  })
  .strict();
export type LearnerProfile = z.infer<typeof learnerProfileSchema>;

export function createLearnerProfile(
  animalName?: string,
  _random: () => number = Math.random,
): LearnerProfile {
  const animal = ANIMALS.find((animal) => animal.name === animalName) ?? null;
  const adjective =
    ADJECTIVES[
      Math.min(
        ADJECTIVES.length - 1,
        Math.max(0, Math.floor(_random() * ADJECTIVES.length)),
      )
    ]!;
  return { version: 1, animal: animal?.name ?? null, adjective };
}

/**
 * Erstes Profil ohne eigene Wahl: zufälliges Tier (Entscheidung 47), im
 * Profil jederzeit änderbar.
 */
export function createRandomLearnerProfile(
  random: () => number = Math.random,
): LearnerProfile {
  const index = Math.min(
    ANIMALS.length - 1,
    Math.max(0, Math.floor(random() * ANIMALS.length)),
  );
  return createLearnerProfile(ANIMALS[index]!.name, random);
}

export function learnerDisplayName(profile: LearnerProfile) {
  // Eine gewählte Figur heißt so wie sie selbst, nicht wie das Tier davor.
  const figure = figureName(profile.figure);
  if (figure) return figure;
  if (!profile.animal) return "Lernender";
  const animal = ANIMALS.find((animal) => animal.name === profile.animal)!;
  if (!USE_ADJECTIVES) return animal.name;
  const ending = animal.g === "m" ? "er" : animal.g === "f" ? "e" : "es";
  return `${profile.adjective}${ending} ${animal.name}`;
}

export function animalTokenFromDisplayName(value: string): AnimalToken | null {
  const name = value
    .trim()
    .replace(/\s+\d+$/, "")
    .toLocaleLowerCase("de-DE");
  return (
    ANIMALS.find(
      (animal) =>
        name === animal.name.toLocaleLowerCase("de-DE") ||
        name.endsWith(` ${animal.name.toLocaleLowerCase("de-DE")}`),
    )?.name ?? null
  );
}

/** Server-assigned numeric suffixes distinguish pupils without changing the animal. */
export function studentAnimalFileName(studentName: string): string {
  const name = studentName
    .trim()
    .replace(/\s+\d+$/, "")
    .toLocaleLowerCase("de-DE");
  const animal = ANIMALS.find(
    (animal) =>
      name === animal.name.toLocaleLowerCase("de-DE") ||
      name.endsWith(` ${animal.name.toLocaleLowerCase("de-DE")}`),
  );
  if (animal) return animalFileName(animal.name);
  return name === "hund" || name.endsWith(" hund") ? "dackel" : "koala";
}
