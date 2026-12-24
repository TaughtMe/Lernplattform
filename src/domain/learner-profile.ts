import { z } from "zod";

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

export const learnerProfileSchema = z
  .object({
    version: z.literal(1),
    animal: animalTokenSchema.nullable(),
    adjective: z.string().refine((value) => ADJECTIVES.includes(value)),
    /**
     * Frühere Bilder (Figuren aus Coco Material). Sie werden nicht mehr
     * gezeigt, bleiben aber gespeichert, damit ältere Profile gültig sind.
     */
    figuresUnlocked: z.boolean().optional(),
    figure: z.string().max(40).nullable().optional().catch(null),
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

/** Anonymer Name im Raum; das Bild dazu zeichnet `companion/avatar-svg.ts`. */
export function learnerDisplayName(profile: LearnerProfile) {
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
