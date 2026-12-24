import * as z from "zod";
import { ADDON_SLOT_IDS, type AddonSlot } from "./addons/types";
import {
  DEFAULT_LOOK,
  LOOK_OPTIONS,
  SPECIES,
  SPECIES_IDS,
  type Look,
  type SpeciesId,
} from "./creatures";
import { replayRounds, type PracticeHistory } from "./practice-history";
import { seedFromText } from "./random";
import {
  MAX_ROUND_LEVEL,
  PATH_LEVEL,
  canStartNextRound,
  levelFor,
  nextStage,
  roundName,
  roundProgress,
  roundStyle,
  stageFor,
  totalPoints,
  type RoundStyle,
  type Stage,
  type StageId,
} from "./rounds";
import {
  BASE_VALUE_IDS,
  FORM_NAMES,
  strongestValue,
  valueLevels,
  type BaseValueId,
  type ValueLevels,
  type ValuePoints,
} from "./values";

/**
 * Was ein Kind an seinem Tintenwesen selbst bestimmt. Alles andere (Level,
 * Werte, Gestalt) folgt aus dem Lernverlauf und steht nicht darin.
 */
const ids = <T extends string>(values: readonly T[]) =>
  z.enum(values as [T, ...T[]]);
const keys = <T extends string>(record: Readonly<Record<T, unknown>>) =>
  ids(Object.keys(record) as T[]);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const addonId = z.string().min(1).max(40);

export const COMPANION_NAME_MAX = 14;

export const ownCompanionSchema = z
  .object({
    version: z.literal(1),
    species: ids(SPECIES_IDS),
    /** Bleibt auf dem Gerät: Kinder könnten hier echte Namen eintragen. */
    name: z.string().max(COMPANION_NAME_MAX),
    look: z
      .object({
        color: keys(LOOK_OPTIONS.color),
        eyes: keys(LOOK_OPTIONS.eyes),
        /** Unbekannte Kennungen bleiben stehen und werden nicht gezeichnet. */
        addons: z.partialRecord(ids(ADDON_SLOT_IDS), addonId),
      })
      .strict(),
    /** Gewählter Entwicklungspfad im laufenden Durchlauf. */
    path: ids(BASE_VALUE_IDS).nullable(),
    /** Beginn von Meister, Legende und so weiter. */
    restarts: z.array(z.iso.datetime()).max(100),
    /** Ausgesuchte Add-ons; die Startteile gehören allen. */
    finds: z.array(addonId).max(1000),
    /** Übungstage mit angelegtem Add-on; `since` läuft gerade. */
    worn: z.record(
      addonId,
      z
        .object({ days: z.number().int().min(0), since: day.nullable() })
        .strict(),
    ),
    /** Macht die Auswahl neuer Add-ons je Kind verschieden. */
    seed: z.number().int().min(0),
  })
  .strict();

export type OwnCompanion = z.infer<typeof ownCompanionSchema>;

/**
 * Wesen, solange noch nichts gewählt ist. Es hängt am Profil und bleibt
 * deshalb nach jedem Öffnen dasselbe.
 */
export function defaultCompanion(profileToken: string | null): OwnCompanion {
  const seed = seedFromText(profileToken ?? "");
  return newCompanion(SPECIES_IDS[seed % SPECIES_IDS.length]!, seed);
}

function newCompanion(species: SpeciesId, seed: number): OwnCompanion {
  return {
    version: 1,
    species,
    name: "",
    look: structuredClone(DEFAULT_LOOK[species]) as Look,
    path: null,
    restarts: [],
    finds: [],
    worn: {},
    seed,
  };
}

/** Anderes Wesen: Der Fortschritt gehört zum Üben und bleibt. */
export function chooseSpecies(
  companion: OwnCompanion,
  species: SpeciesId,
): OwnCompanion {
  const ownColor =
    companion.look.color !== DEFAULT_LOOK[companion.species].color;
  return {
    ...companion,
    species,
    look: {
      ...companion.look,
      color: ownColor ? companion.look.color : DEFAULT_LOOK[species].color,
    },
  };
}

/** Übungstage je Add-on. Der Tag des Anlegens zählt noch nicht. */
export function wornDays(
  { worn }: Pick<OwnCompanion, "worn">,
  days: readonly string[],
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(worn).map(([id, entry]) => {
      const { since } = entry;
      const running =
        since === null ? 0 : days.filter((it) => it > since).length;
      return [id, entry.days + running];
    }),
  );
}

/** Neue Gestaltung; abgelegte Add-ons behalten ihre Übungstage. */
export function changeLook(
  companion: OwnCompanion,
  look: Look,
  today: string,
  days: readonly string[],
): OwnCompanion {
  const now = new Set(Object.values(look.addons));
  const total = wornDays(companion, days);
  const worn = { ...companion.worn };
  for (const [id, { since }] of Object.entries(worn)) {
    if (since !== null && !now.has(id)) {
      worn[id] = { days: total[id] ?? 0, since: null };
    }
  }
  for (const id of now) {
    if ((worn[id]?.since ?? null) === null) {
      worn[id] = { days: worn[id]?.days ?? 0, since: today };
    }
  }
  return { ...companion, look, worn };
}

/** Weniger geschaffte Aufgaben: Das Wesen ist noch im Ei. */
export const HATCH_POINTS = 10;

export type OwnGrowth = {
  level: number;
  /** `null` auf dem letzten Level. */
  progress: { have: number; need: number } | null;
  stage: StageId;
  stageName: string;
  next: Stage | null;
  round: RoundStyle;
  roundName: string;
  points: ValuePoints;
  levels: ValueLevels;
  /** Prägender Wert ab Level 10: gewählt, sonst der stärkste. */
  path: BaseValueId | null;
  /** „Glut“, ab „Halbstark“ zum Beispiel „Spähfeuer“. */
  formName: string;
  canStartNextRound: boolean;
  /** So viele Add-ons darf das Kind noch aussuchen, eines je Level. */
  openFinds: number;
};

export function growthOf(
  companion: OwnCompanion,
  history: PracticeHistory,
): OwnGrowth {
  const state = replayRounds(history, companion.restarts);
  const level = levelFor(state.points);
  const hatched = state.round > 1 || totalPoints(state.points) >= HATCH_POINTS;
  const stage = hatched
    ? stageFor(level)
    : ({ id: "ei", name: "Noch im Ei" } as const);
  const path =
    hatched && level >= PATH_LEVEL
      ? (companion.path ?? strongestValue(state.points))
      : null;
  const reached = (state.round - 1) * (MAX_ROUND_LEVEL - 1) + level - 1;
  return {
    level,
    progress: roundProgress(state.points),
    stage: stage.id,
    stageName: stage.name,
    next: nextStage(level),
    round: roundStyle(state.round),
    roundName: roundName(state.round),
    points: state.points,
    levels: valueLevels(state.points),
    path,
    formName: path
      ? FORM_NAMES[companion.species][path]
      : SPECIES[companion.species].name,
    canStartNextRound: canStartNextRound(state),
    openFinds: hatched ? Math.max(0, reached - companion.finds.length) : 0,
  };
}

export function beginNextRound(
  companion: OwnCompanion,
  now: string,
): OwnCompanion {
  return { ...companion, path: null, restarts: [...companion.restarts, now] };
}

/** Gestaltung mit einem anderen Teil auf seinem Platz, für die Vorschau. */
export function withAddon(look: Look, slot: AddonSlot, id: string): Look {
  return { ...look, addons: { ...look.addons, [slot]: id } };
}
