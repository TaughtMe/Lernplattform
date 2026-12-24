import * as z from "zod";
import { openChest } from "../chest";
import type { SpeciesId } from "../creatures";
import { createRng } from "../random";
import type { RoundStyle } from "../rounds";
import type { ValueLevels } from "../values";
import { buildDeck, type CardId } from "./cards";
import {
  PACE_SAMPLE,
  START_DIFFICULTY,
  afterFight,
  paceFactor,
} from "./difficulty";
import { createDungeonCode } from "./map";
import { GUARDIANS } from "./monsters";
import {
  RUN_VERSION,
  advanceRun,
  startRun,
  type Run,
  type RunAction,
  type RunContext,
  type RunStep,
} from "./run";
import { activeSkills } from "./skills";
import { TASK_FORMS } from "./tasks";
import type { CardProgress } from "./words";

/**
 * Was der Dungeon auf dem Gerät speichert. Münzen und Lernstand stehen nicht
 * darin; beides folgt aus dem Lernverlauf (`coins.ts`, `words.ts`).
 */
const count = z.number().int().min(0);

const difficultySchema = z.object({
  level: z.literal([1, 2, 3, 4, 5]),
  wins: count,
  losses: count,
});

/** Ein Lauf nach älteren Regeln lässt sich nicht fortsetzen und entfällt. */
const runSchema = z
  .custom<Run>(
    (value) =>
      typeof value === "object" &&
      value !== null &&
      "version" in value &&
      value.version === RUN_VERSION,
  )
  .nullable()
  .catch(null);

export const dungeonProgressSchema = z.object({
  version: z.literal(1),
  run: runSchema,
  /** Der allererste Lauf ist frei. */
  freeRunUsed: z.boolean(),
  /** Zeitpunkte, zu denen eine Münze ausgegeben wurde. */
  spent: z.array(z.iso.datetime()).max(5000),
  difficulty: difficultySchema,
  /** Sekunden der letzten geschriebenen Aufgaben; verkürzt nur Läufe. */
  pace: z.array(z.number().min(0)).max(PACE_SAMPLE),
  /** Siege je Wächter. */
  guardians: z.partialRecord(z.enum(GUARDIANS), count),
  /** Tag der letzten Truhe, `JJJJ-MM-TT`. */
  lastChestDay: z.string().nullable(),
  /** Add-ons aus Truhen. */
  treasures: z.array(z.string().min(1).max(40)).max(1000),
});

export type DungeonProgress = z.infer<typeof dungeonProgressSchema>;

export const NEW_DUNGEON: DungeonProgress = {
  version: 1,
  run: null,
  freeRunUsed: false,
  spent: [],
  difficulty: START_DIFFICULTY,
  pace: [],
  guardians: {},
  lastChestDay: null,
  treasures: [],
};

/** Beginnt einen Lauf; `null`, wenn die Münze dafür fehlt. */
export function enterDungeon(
  progress: DungeonProgress,
  input: {
    id: string;
    /** Code von jemand anderem; sonst ein zufälliger Dungeon. */
    code: string | null;
    coins: number;
    species: SpeciesId;
    levels: ValueLevels;
    cards: Readonly<Partial<Record<CardId, CardProgress>>>;
    now: string;
    seed: number;
  },
): DungeonProgress | null {
  if (progress.freeRunUsed && input.coins < 1) return null;
  const rng = createRng(input.seed);
  const code = input.code ?? createDungeonCode(rng);
  const tiers = Object.fromEntries(
    Object.entries(input.cards).map(([id, { tier }]) => [id, tier]),
  );
  return {
    ...progress,
    freeRunUsed: true,
    spent: progress.freeRunUsed
      ? [...progress.spent, input.now]
      : progress.spent,
    run: startRun({
      id: input.id,
      code,
      difficulty: progress.difficulty.level,
      pace: paceFactor(progress.pace),
      species: input.species,
      skills: activeSkills(input.levels),
      deck: buildDeck(tiers),
      hasGoldCard: Object.values(tiers).includes("gold"),
      seed: rng.state,
    }),
  };
}

/** Das Wesen lässt sich in der Pause wechseln; sein Vorteil wechselt mit. */
export function withSpecies(
  progress: DungeonProgress,
  species: SpeciesId,
): DungeonProgress {
  const { run } = progress;
  if (!run || run.species === species) return progress;
  const battle = run.battle && { ...run.battle, species };
  return { ...progress, run: { ...run, species, battle } };
}

export type DungeonContext = Omit<RunContext, "chest"> & {
  today: string;
  /** Add-ons, die schon da sind, samt Truhenfunden. */
  owned: readonly string[];
  round: RoundStyle;
};

const LONGEST_PACE = 120;

/** Ein Schritt im Lauf. Ohne Wirkung bleibt `progress` dasselbe Objekt. */
export function playDungeon(
  progress: DungeonProgress,
  action: RunAction,
  context: DungeonContext,
  /** Schreibzeit der Aufgabe, falls gemessen. */
  seconds?: number,
): { progress: DungeonProgress; step: RunStep | null } {
  const { run } = progress;
  if (!run) return { progress, step: null };
  const step = advanceRun(run, action, {
    words: context.words,
    standings: context.standings,
    starters: context.starters,
    // Einmal am Tag; weitere Läufe bringen nur Übung.
    chest: (rng) =>
      progress.lastChestDay === context.today
        ? []
        : openChest({ owned: context.owned, round: context.round, rng }),
  });
  if (step.run === run) return { progress, step: null };
  const next: DungeonProgress = { ...progress, run: step.run };
  if (
    seconds !== undefined &&
    step.answer?.correct &&
    TASK_FORMS[step.answer.form].written
  ) {
    next.pace = [...progress.pace, Math.min(LONGEST_PACE, seconds)].slice(
      -PACE_SAMPLE,
    );
  }
  if (step.fight) {
    next.difficulty = afterFight(progress.difficulty, step.fight);
  }
  if (action.type === "takeFind" && action.find) {
    next.treasures = [...progress.treasures, action.find];
    next.lastChestDay = context.today;
  }
  if (step.run.phase === "done" && run.phase !== "done") {
    const { guardian } = run.map;
    next.guardians = {
      ...progress.guardians,
      [guardian]: (progress.guardians[guardian] ?? 0) + 1,
    };
  }
  return { progress: next, step };
}
