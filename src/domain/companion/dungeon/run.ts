import {
  createBattle,
  canPlay,
  endTurn,
  playCard,
  redrawHand,
  type Battle,
  type BattleEvent,
} from "./battle";
import { card, type CardId } from "./cards";
import { type SpeciesId } from "../creatures";
import { BASE_HP } from "./traits";
import { DIFFICULTIES, RETRY_FACTOR, type DifficultyLevel } from "./difficulty";
import {
  TASKS_PER_ROOM,
  generateDungeon,
  visibleDoors,
  type Door,
  type DungeonMap,
  type RoomDoor,
} from "./map";
import { ITEM_IDS, item, type ItemId } from "./items";
import type { MonsterId } from "./monsters";
import { skillSum, type SkillId } from "./skills";
import { createRng, seedFromText, shuffle, type Rng } from "../random";
import {
  MISTAKE_INK_BACK,
  buildTask,
  chooseWord,
  isTaskCorrect,
  suitsForm,
  type PracticeWord,
  type Task,
  type TaskForm,
  type WordStanding,
} from "./tasks";

/**
 * Ein Lauf durch den Dungeon als Zustandsautomat:
 *
 *   doors → room → loot → doors → fight → … → chest → done
 *
 * Im Kampf öffnet jede Karte zuerst ihre Aufgabe (`fight-cards` →
 * `fight-challenge` → `fight-cards`); erst die Antwort spielt die Karte.
 *
 * `advanceRun` ist rein. Der Aufrufer gibt den aktuellen Lernstand mit und
 * speichert die gemeldete Antwort (`RunStep.answer`); das Spiel ändert den
 * Lernstand nie selbst.
 */
export type RunPhase =
  | "doors"
  | "room"
  | "loot"
  | "fight-cards"
  | "fight-challenge"
  | "fight-lost"
  | "chest"
  | "done";

export type TaskResult = {
  answer: string;
  correct: boolean;
  /** Was die Aufgabe im Raum gebracht hat. */
  reward: { type: "ink" | "shield" | "heal"; amount: number } | null;
};

/** Erhöhen, wenn ein alter Lauf nach neuen Regeln nicht weitergehen kann. */
export const RUN_VERSION = 2;

export type Run = {
  version: typeof RUN_VERSION;
  /** Kennung der Runde im Lernverlauf. */
  id: string;
  map: DungeonMap;
  difficulty: DifficultyLevel;
  /** Verkürzter Lauf für langsames Tippen (`paceFactor`). */
  pace: number;
  species: SpeciesId;
  skills: SkillId[];
  deck: CardId[];
  hasGoldCard: boolean;
  phase: RunPhase;
  station: number;
  door: Door | null;
  hp: number;
  maxHp: number;
  bonus: { ink: number; shield: number };
  items: ItemId[];
  /** Angebotene Gegenstände und wie viele davon noch genommen werden. */
  loot: { offers: ItemId[]; picks: number } | null;
  task: Task | null;
  result: TaskResult | null;
  taskNumber: number;
  roomCorrect: number;
  battle: Battle | null;
  /** Karte, deren Aufgabe gerade offen ist. */
  casting: { card: CardId; target?: number } | null;
  /**
   * Angesehene Aufgaben je Karte. Sie bleiben, bis die Karte gespielt ist;
   * Zurückgehen tauscht also kein schweres Wort gegen ein leichtes.
   */
  challenges: Partial<Record<CardId, Task>>;
  /** Niederlagen im laufenden Kampf; jede schwächt die Gegner. */
  retries: number;
  recentWords: string[];
  /** Letzte gemeldete Antwort je Wort in diesem Lauf: richtig oder falsch. */
  answers: Record<string, boolean>;
  chest: string[];
  tally: { tasks: number; correct: number; missed: string[] };
  rng: Rng;
};

export type RunContext = {
  words: ReadonlyMap<string, PracticeWord>;
  standings: readonly WordStanding[];
  /** Wörter für den allerersten Lauf, solange nichts geübt ist. */
  fallback: readonly string[];
  /** Fundstücke der Truhe; leer, wenn es heute schon eine gab. */
  chest: (rng: Rng) => string[];
};

export type RunAction =
  | { type: "chooseDoor"; index: number }
  | { type: "answer"; answer: string }
  | { type: "nextTask" }
  | { type: "takeItem"; item: ItemId }
  | { type: "chooseCard"; card: CardId; target?: number }
  | { type: "backToHand" }
  | { type: "redraw" }
  | { type: "endTurn" }
  | { type: "retryFight" }
  | { type: "takeFind"; find: string | null };

export type RunAnswer = {
  wordId: string;
  word: string;
  form: TaskForm;
  correct: boolean;
  /** Erste Antwort zu diesem Wort in diesem Lauf. */
  first: boolean;
};

export type RunStep = {
  run: Run;
  events: BattleEvent[];
  /** Für den Lernstand: diese Antwort muss der Aufrufer speichern. */
  answer?: RunAnswer;
  /** Ausgang eines Kampfs, für die Anpassung der Schwierigkeit. */
  fight?: "won" | "lost";
};

export function startRun(input: {
  id: string;
  code: string;
  difficulty: DifficultyLevel;
  pace?: number;
  species: SpeciesId;
  skills: readonly SkillId[];
  deck: readonly CardId[];
  hasGoldCard: boolean;
  /** Macht Kartenfolge und Wortwahl je Lauf verschieden. */
  seed: number;
}): Run {
  const maxHp = BASE_HP;
  return {
    version: RUN_VERSION,
    id: input.id,
    map: generateDungeon(input.code),
    difficulty: input.difficulty,
    pace: input.pace ?? 1,
    species: input.species,
    skills: [...input.skills],
    deck: [...input.deck],
    hasGoldCard: input.hasGoldCard,
    phase: "doors",
    station: 0,
    door: null,
    hp: maxHp,
    maxHp,
    bonus: { ink: 0, shield: 0 },
    items: [],
    loot: null,
    task: null,
    result: null,
    taskNumber: 0,
    roomCorrect: 0,
    battle: null,
    casting: null,
    challenges: {},
    retries: 0,
    recentWords: [],
    answers: {},
    chest: [],
    tally: { tasks: 0, correct: 0, missed: [] },
    rng: createRng(seedFromText(`${input.code}:${input.seed}`)),
  };
}

export function currentDoors(run: Run): Door[] {
  return visibleDoors(run.map, run.station, run.hasGoldCard);
}

/** Unpassende Aktionen lassen den Lauf unverändert (z. B. Doppeltipp). */
export function advanceRun(
  current: Run,
  action: RunAction,
  context: RunContext,
): RunStep {
  const run: Run = { ...current, rng: { ...current.rng } };
  const unchanged: RunStep = { run: current, events: [] };
  switch (action.type) {
    case "chooseDoor": {
      const door = currentDoors(run)[action.index];
      if (run.phase !== "doors" || !door) return unchanged;
      run.door = door;
      run.taskNumber = 0;
      run.roomCorrect = 0;
      if (door.type === "room") {
        run.phase = "room";
        nextRoomTask(run, context);
      } else {
        startFight(run, door.monsters);
        return { run, events: [{ type: "started" }] };
      }
      return { run, events: [] };
    }
    case "answer":
      return answerTask(run, action.answer, context) ?? unchanged;
    case "nextTask":
      if (!run.result) return unchanged;
      if (run.phase === "fight-challenge") return castCard(run, false, context);
      continueRoom(run, context);
      return { run, events: [] };
    case "takeItem":
      return takeItem(run, action.item) ?? unchanged;
    case "chooseCard":
      if (
        run.phase !== "fight-cards" ||
        !run.battle ||
        !canPlay(run.battle, action.card)
      ) {
        return unchanged;
      }
      openChallenge(run, action.card, action.target, context);
      return { run, events: [] };
    case "backToHand":
      if (run.phase !== "fight-challenge" || run.result) return unchanged;
      closeChallenge(run);
      return { run, events: [] };
    case "redraw":
      if (run.phase !== "fight-cards" || !run.battle) return unchanged;
      return settleFight(run, redrawHand(run.battle), context);
    case "endTurn":
      if (run.phase !== "fight-cards" || !run.battle) return unchanged;
      return settleFight(run, endTurn(run.battle), context);
    case "retryFight":
      if (run.phase !== "fight-lost" || !run.door || run.door.type === "room") {
        return unchanged;
      }
      run.retries += 1;
      run.hp = run.maxHp;
      startFight(run, run.door.monsters);
      return { run, events: [{ type: "started" }] };
    case "takeFind":
      if (
        run.phase !== "chest" ||
        (action.find !== null && !run.chest.includes(action.find))
      ) {
        return unchanged;
      }
      run.phase = "done";
      return { run, events: [] };
  }
}

function startFight(run: Run, monsters: readonly MonsterId[]) {
  const { hp, attack } = DIFFICULTIES[run.difficulty];
  const rng = createRng(seedFromText(`${run.rng.state}:${run.station}`));
  run.battle = createBattle({
    species: run.species,
    hp: run.hp,
    maxHp: run.maxHp,
    monsters,
    deck: run.deck,
    items: run.items,
    skills: run.skills,
    bonus: run.bonus,
    hpFactor: hp * run.pace * RETRY_FACTOR ** run.retries,
    attackFactor: attack,
    rng,
  });
  run.phase = "fight-cards";
  run.challenges = {};
}

function openChallenge(
  run: Run,
  id: CardId,
  target: number | undefined,
  context: RunContext,
) {
  const { challenge, packageId } = card(id);
  const task =
    run.challenges[id] ??
    createTask(run, context, {
      form: challenge,
      // Innerhalb eines Pakets hilft fast immer derselbe Trick; zu raten gäbe
      // es dort nichts.
      packageId: challenge === "strategy" ? undefined : packageId,
    });
  run.challenges = { ...run.challenges, [id]: task };
  run.casting = { card: id, ...(target === undefined ? {} : { target }) };
  run.task = task;
  run.result = null;
  run.phase = "fight-challenge";
}

function closeChallenge(run: Run) {
  run.casting = null;
  run.task = null;
  run.result = null;
  run.phase = "fight-cards";
}

/** Die Antwort ist da: Jetzt wirkt die Karte, ganz oder nur halb. */
function castCard(run: Run, correct: boolean, context: RunContext): RunStep {
  const { card: id, target } = run.casting!;
  const inkBack = correct && run.task!.mistake ? MISTAKE_INK_BACK : 0;
  run.challenges = { ...run.challenges };
  delete run.challenges[id];
  closeChallenge(run);
  return settleFight(
    run,
    playCard(run.battle!, id, target, { weak: !correct, inkBack }),
    context,
  );
}

function nextRoomTask(run: Run, context: RunContext) {
  const { form, rule } = run.door as RoomDoor;
  run.task = createTask(run, context, { form, mistakesFirst: rule === "echo" });
  run.result = null;
}

function createTask(
  run: Run,
  context: RunContext,
  wish: {
    form: TaskForm;
    mistakesFirst?: boolean;
    packageId?: string | undefined;
  },
): Task {
  const { form } = wish;
  const { word, mistake } = chooseWord({
    words: context.words,
    standings: context.standings,
    fallback: context.fallback,
    recent: run.recentWords,
    solved: new Set(
      Object.keys(run.answers).filter((id) => run.answers[id] === true),
    ),
    mistakesFirst: wish.mistakesFirst ?? false,
    packageId: wish.packageId,
    suits: (entry) => suitsForm(entry, form),
    rng: run.rng,
  });
  run.recentWords = [...run.recentWords, word.id].slice(-8);
  return buildTask({ word, mistake, form, rng: run.rng });
}

function answerTask(
  run: Run,
  answer: string,
  context: RunContext,
): RunStep | null {
  const { task } = run;
  if (
    !task ||
    run.result ||
    (run.phase !== "room" && run.phase !== "fight-challenge") ||
    answer.trim() === ""
  ) {
    return null;
  }
  const correct = isTaskCorrect(task, answer);
  run.tally = {
    tasks: run.tally.tasks + 1,
    correct: run.tally.correct + (correct ? 1 : 0),
    missed:
      correct || run.tally.missed.includes(task.word)
        ? run.tally.missed
        : [...run.tally.missed, task.word],
  };
  const report = reportAnswer(run, task, correct);
  if (run.phase === "fight-challenge" && correct) {
    // Kein Zwischenschritt: Die richtige Antwort ist der Schlag.
    return { ...castCard(run, true, context), ...report };
  }
  let reward: TaskResult["reward"] = null;
  if (correct) {
    run.roomCorrect += 1;
    reward = roomReward(run, (run.door as RoomDoor).rule);
  }
  run.result = { answer, correct, reward };
  return { run, events: [], ...report };
}

/**
 * Meldung für den Lernstand. Einen Trick zu nennen, sagt nichts darüber, ob
 * das Kind das Wort schreibt; das bleibt darum ohne Meldung.
 */
function reportAnswer(
  run: Run,
  { wordId, word, form }: Task,
  correct: boolean,
): Pick<RunStep, "answer"> {
  if (form === "strategy") return {};
  const first = run.answers[wordId] === undefined;
  run.answers = { ...run.answers, [wordId]: correct };
  return { answer: { wordId, word, form, correct, first } };
}

function roomReward(run: Run, rule: RoomDoor["rule"]): TaskResult["reward"] {
  switch (rule) {
    case "quelle":
      run.bonus = { ...run.bonus, ink: run.bonus.ink + 1 };
      return { type: "ink", amount: 1 };
    case "kammer":
      run.bonus = { ...run.bonus, shield: run.bonus.shield + 2 };
      return { type: "shield", amount: 2 };
    case "echo": {
      const amount = Math.min(2, run.maxHp - run.hp);
      run.hp += amount;
      return amount > 0 ? { type: "heal", amount } : null;
    }
    case "falltuer":
      return null;
  }
}

function continueRoom(run: Run, context: RunContext) {
  run.taskNumber += 1;
  if (run.taskNumber < TASKS_PER_ROOM) {
    nextRoomTask(run, context);
    return;
  }
  run.task = null;
  run.result = null;
  run.taskNumber = 0;
  const trapdoor =
    (run.door as RoomDoor).rule === "falltuer" &&
    run.roomCorrect === TASKS_PER_ROOM;
  offerLoot(run, trapdoor ? 2 : 1);
}

function offerLoot(run: Run, picks: number) {
  const missing = ITEM_IDS.filter((id) => !run.items.includes(id));
  // Ein Löschblatt bei vollem Leben wäre eine Niete.
  const useful = missing.filter((id) => !item(id).heal || run.hp < run.maxHp);
  const offers = shuffle(run.rng, useful).slice(0, 3);
  run.loot = { offers, picks: Math.min(picks, offers.length) };
  run.phase = "loot";
  if (offers.length === 0) nextStation(run);
}

function takeItem(run: Run, id: ItemId): RunStep | null {
  if (run.phase !== "loot" || !run.loot?.offers.includes(id)) return null;
  const heal = item(id).heal ?? 0;
  run.hp = Math.min(run.maxHp, run.hp + heal);
  run.items = [...run.items, id];
  run.loot = {
    offers: run.loot.offers.filter((offer) => offer !== id),
    picks: run.loot.picks - 1,
  };
  if (run.loot.picks < 1) nextStation(run);
  return { run, events: [] };
}

function nextStation(run: Run) {
  run.loot = null;
  run.door = null;
  run.station += 1;
  run.phase = "doors";
}

function settleFight(
  run: Run,
  step: { battle: Battle; events: BattleEvent[] },
  context: RunContext,
): RunStep {
  run.battle = step.battle;
  run.hp = step.battle.hero.hp;
  if (step.battle.status === "lost") {
    run.phase = "fight-lost";
    return { run, events: step.events, fight: "lost" };
  }
  if (step.battle.status === "won") {
    run.hp = Math.min(
      run.maxHp,
      run.hp + skillSum(run.skills, "healAfterFight"),
    );
    run.bonus = { ink: 0, shield: 0 };
    run.retries = 0;
    if (run.door?.type === "guardian") {
      run.chest = context.chest(run.rng);
      run.phase = run.chest.length > 0 ? "chest" : "done";
    } else {
      offerLoot(run, 1);
    }
    return { run, events: step.events, fight: "won" };
  }
  return { run, events: step.events };
}
