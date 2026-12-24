import { deliveredCorePackages } from "../../core-content";
import { isCoreWordsPackage } from "../../core-word-practice";
import type { SpeciesId } from "../creatures";
import { createRng, nextRandom } from "../random";
import { canPlay, incomingDamage, playCard, type Battle } from "./battle";
import { STARTER_DECK, card, type CardId } from "./cards";
import type { DifficultyLevel } from "./difficulty";
import {
  advanceRun,
  currentDoors,
  startRun,
  type Run,
  type RunAction,
} from "./run";
import { dungeonWords, starterWords } from "./words";

/**
 * Nur für Tests: ein fast fehlerfrei taktierender Schüler mit fester
 * Trefferquote bei den Aufgaben. Er misst, ob Läufe enden und zu schaffen
 * sind, nicht, wie echte Schüler spielen.
 */
export const TEST_WORDS = dungeonWords(
  deliveredCorePackages().filter(isCoreWordsPackage),
);

const context = {
  words: new Map(TEST_WORDS.map((word) => [word.id, word])),
  standings: [],
  starters: starterWords(TEST_WORDS),
  levels: {},
  chest: () => [],
};

function value(battle: Battle): number {
  if (battle.status === "won") return 1000 + battle.hero.hp;
  const incoming = incomingDamage(battle);
  const weight: Partial<Record<string, number>> = {
    geodreieck: 1.6,
    bruchstueck: 1.3,
  };
  const enemies = battle.enemies.reduce(
    (sum, enemy) =>
      sum +
      (enemy.hp + enemy.shield - enemy.later) * (weight[enemy.kind] ?? 1) +
      1.5 -
      enemy.burn * 0.6,
    0,
  );
  return (
    -enemies -
    incoming * 1.1 +
    Math.min(8, battle.hero.shield) * 0.35 +
    (battle.momentum ? 0.8 : 0) -
    (incoming >= battle.hero.hp ? 200 : 0)
  );
}

type Move = { card: CardId; target?: number };

/** Sucht in der Runde die beste Kartenfolge (Tiefe höchstens fünf). */
function bestMove(start: Battle): Move | null {
  let best = { value: value(start), move: null as Move | null };
  const search = (battle: Battle, first: Move | null, depth: number) => {
    const score = value(battle);
    if (score > best.value + 1e-9) best = { value: score, move: first };
    if (battle.status !== "active" || depth === 5) return;
    for (const id of battle.hand) {
      if (!canPlay(battle, id)) continue;
      const single = card(id).effects.some(
        (effect) => effect.type === "damage" && effect.target === "one",
      );
      const seen = new Set<string>();
      for (const enemy of single
        ? battle.enemies
        : battle.enemies.slice(0, 1)) {
        const key = `${enemy.kind}:${enemy.hp}:${enemy.shield}:${enemy.burn}:${enemy.step}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const move = { card: id, target: enemy.id };
        search(playCard(battle, id, enemy.id).battle, first ?? move, depth + 1);
      }
    }
  };
  search(start, null, 0);
  return best.move;
}

type Result = {
  won: boolean;
  tasks: number;
};

export function playRun(input: {
  species: SpeciesId;
  accuracy: number;
  difficulty: DifficultyLevel;
  seed: number;
}): Result {
  const rng = createRng(input.seed * 7919 + 13);
  let run: Run = startRun({
    id: "lauf",
    code: `S${input.seed}`,
    difficulty: input.difficulty,
    species: input.species,
    skills: [],
    deck: STARTER_DECK,
    hasGoldCard: false,
    seed: input.seed,
  });
  for (let step = 0; step < 2000; step += 1) {
    let action: RunAction;
    switch (run.phase) {
      case "doors":
        action = {
          type: "chooseDoor",
          index: Math.floor(nextRandom(rng) * currentDoors(run).length),
        };
        break;
      case "room":
      case "fight-challenge":
        action = run.result
          ? { type: "nextTask" }
          : {
              type: "answer",
              answer:
                nextRandom(rng) < input.accuracy
                  ? run.task!.solution
                  : "falsch",
            };
        break;
      case "loot":
        action = {
          type: "takeItem",
          item: run.loot!.offers[
            Math.floor(nextRandom(rng) * run.loot!.offers.length)
          ]!,
        };
        break;
      case "fight-cards": {
        const move = bestMove(run.battle!);
        action = move ? { type: "chooseCard", ...move } : { type: "endTurn" };
        break;
      }
      default:
        return {
          won: run.phase === "done",
          tasks: run.tally.tasks,
        };
    }
    const next = advanceRun(run, action, context);
    if (next.run === run)
      throw new Error(`Aktion ohne Wirkung: ${action.type}`);
    run = next.run;
  }
  throw new Error("Der Lauf endet nicht.");
}
