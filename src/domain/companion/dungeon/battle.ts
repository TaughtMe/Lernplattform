import {
  BASIC_CARD,
  HAND_SIZE,
  card,
  cardEffects,
  type CardEffect,
  type CardId,
  type CardLevel,
} from "./cards";
import { type SpeciesId } from "../creatures";
import {
  BASE_INK,
  BURN_CHARGES,
  BURN_DAMAGE,
  MOMENTUM_DISCOUNT,
  STONE_SHIELD,
} from "./traits";
import { itemSum, type ItemId } from "./items";
import { MAX_ENEMIES, MONSTERS, type Intent, type MonsterId } from "./monsters";
import { shuffle, type Rng } from "../random";
import { skillSum, type SkillId } from "./skills";

/**
 * Rundenkampf mit Karten und Tinte. Reine Logik: Jede Funktion nimmt einen
 * Stand und gibt einen neuen zurück, dazu Ereignisse für die Darstellung. Der
 * Stand ist einfaches JSON und lässt sich speichern.
 *
 * Eine Runde: Die Tinte füllt sich auf, Karten kosten Tinte (`playCard`), dann
 * sind die Gegner dran (`endTurn`). Zu jeder Karte gehört eine Aufgabe; die
 * stellt `run.ts` und meldet hier nur, ob sie gelungen ist.
 */
export type Enemy = {
  id: number;
  kind: MonsterId;
  hp: number;
  maxHp: number;
  shield: number;
  /** So viele Angriffe treffen noch stärker (Glut). */
  burn: number;
  /** Schaden zu Beginn der nächsten Runde (Langer Atem). */
  later: number;
  /** Stelle im Plan. */
  step: number;
  /** Gerade erst entstanden: greift in dieser Runde nicht an. */
  dazed: boolean;
};

export type Battle = {
  status: "active" | "won" | "lost";
  round: number;
  species: SpeciesId;
  hero: { hp: number; maxHp: number; shield: number };
  ink: number;
  /** Schwung (Sturm): Die nächste Karte ist billiger. */
  momentum: boolean;
  /** Netz: Die nächste Karte kostet so viel mehr. */
  web: number;
  weaken: number;
  attacksThisRound: number;
  redrawsLeft: number;
  enemies: Enemy[];
  nextEnemyId: number;
  /** Faktor auf den Schaden der Gegner (Schwierigkeit). */
  attackFactor: number;
  deck: CardId[];
  pile: CardId[];
  hand: CardId[];
  items: ItemId[];
  skills: SkillId[];
  rng: Rng;
};

export type BattleEvent =
  | { type: "started" }
  | { type: "played"; card: CardId; weak: boolean; inkBack: number }
  | { type: "hit"; enemyId: number; kind: MonsterId; amount: number }
  | { type: "blocked"; enemyId: number }
  | { type: "defeated"; enemyId: number; kind: MonsterId }
  | { type: "split"; enemyId: number; kind: MonsterId }
  | { type: "shield"; amount: number }
  | { type: "weaken"; amount: number }
  | { type: "draw"; count: number }
  | { type: "heroHit"; amount: number; blocked: number }
  | { type: "enemyShield"; kind: MonsterId; amount: number }
  | { type: "web"; kind: MonsterId }
  | { type: "won" }
  | { type: "lost" };

export type BattleStep = { battle: Battle; events: BattleEvent[] };

export function createBattle(input: {
  species: SpeciesId;
  hp: number;
  maxHp: number;
  monsters: readonly MonsterId[];
  deck: readonly CardId[];
  items?: readonly ItemId[];
  skills?: readonly SkillId[];
  /** Vorteile aus den Räumen davor. */
  bonus?: { ink?: number; shield?: number };
  hpFactor?: number;
  attackFactor?: number;
  rng: Rng;
}): Battle {
  const items = [...(input.items ?? [])];
  const skills = [...(input.skills ?? [])];
  const battle: Battle = {
    status: "active",
    round: 0,
    species: input.species,
    hero: {
      hp: input.hp,
      maxHp: input.maxHp,
      shield: (input.bonus?.shield ?? 0) + skillSum(skills, "startShield"),
    },
    // Kommt zur Tinte der ersten Runde dazu.
    ink:
      (input.bonus?.ink ?? 0) +
      skillSum(skills, "startInk") +
      itemSum(items, "startInk"),
    momentum: false,
    web: 0,
    weaken: skillSum(skills, "startWeaken"),
    attacksThisRound: 0,
    redrawsLeft: skillSum(skills, "redraws"),
    // Gleiche Gegner fangen versetzt an, damit nicht alle zugleich zuschlagen.
    enemies: input.monsters.slice(0, MAX_ENEMIES).map((kind, index) => {
      const hp = Math.max(
        1,
        Math.round(MONSTERS[kind].hp * (input.hpFactor ?? 1)),
      );
      return newEnemy(index, kind, hp, hp, index);
    }),
    nextEnemyId: input.monsters.length,
    attackFactor: input.attackFactor ?? 1,
    deck: [...input.deck],
    pile: [],
    hand: [],
    items,
    skills,
    rng: { ...input.rng },
  };
  startRound(battle, []);
  return battle;
}

function newEnemy(
  id: number,
  kind: MonsterId,
  hp: number,
  maxHp: number,
  step = 0,
  dazed = false,
): Enemy {
  return { id, kind, hp, maxHp, shield: 0, burn: 0, later: 0, step, dazed };
}

function copy(battle: Battle): Battle {
  return {
    ...battle,
    hero: { ...battle.hero },
    enemies: battle.enemies.map((enemy) => ({ ...enemy })),
    pile: [...battle.pile],
    hand: [...battle.hand],
    rng: { ...battle.rng },
  };
}

export function cardCost(battle: Battle, id: CardId): number {
  const base = card(id).cost;
  if (base === 0) return 0;
  return Math.max(
    0,
    base + battle.web - (battle.momentum ? MOMENTUM_DISCOUNT : 0),
  );
}

export function canPlay(battle: Battle, id: CardId): boolean {
  return (
    battle.status === "active" &&
    battle.hand.includes(id) &&
    cardCost(battle, id) <= battle.ink
  );
}

/** Braucht die Karte ein Ziel? Nur dann muss der Schüler einen Gegner wählen. */
export function needsTarget(id: CardId): boolean {
  return card(id).effects.some(
    (effect) => effect.type === "damage" && effect.target === "one",
  );
}

/** Was ein Gegner als Nächstes tut, mit der Schwierigkeit verrechnet. */
export function intentOf(battle: Battle, enemy: Enemy): Intent {
  if (enemy.dazed) return { attack: 0 };
  const { plan } = MONSTERS[enemy.kind];
  const intent = plan[enemy.step % plan.length]!;
  return {
    ...intent,
    attack: Math.max(1, Math.round(intent.attack * battle.attackFactor)),
  };
}

/** Schaden, der nach „weniger Schaden“ und Schild beim Wesen ankommt. */
export function incomingDamage(battle: Battle): number {
  return Math.max(0, totalAttack(battle) - battle.hero.shield);
}

function totalAttack(battle: Battle): number {
  const attack = battle.enemies.reduce(
    (sum, enemy) => sum + intentOf(battle, enemy).attack,
    0,
  );
  return Math.max(0, attack - battle.weaken);
}

/**
 * Spielt eine Karte. Misslingt die Aufgabe dazu (`weak`), wirkt sie nur halb
 * und ohne Extras: kein Zusatz des Wesens, keine Funktion, kein Gegenstand.
 */
export function playCard(
  current: Battle,
  id: CardId,
  targetId?: number,
  outcome: { weak?: boolean; inkBack?: number; level?: CardLevel } = {},
): BattleStep {
  if (!canPlay(current, id)) return { battle: current, events: [] };
  const battle = copy(current);
  const definition = card(id);
  const { weak = false, inkBack = 0, level = 1 } = outcome;
  const events: BattleEvent[] = [{ type: "played", card: id, weak, inkBack }];
  battle.ink += inkBack - cardCost(battle, id);
  if (definition.cost > 0) {
    battle.momentum = false;
    battle.web = 0;
  }
  battle.hand.splice(battle.hand.indexOf(id), 1);

  for (const effect of cardEffects(id, level)) {
    applyEffect(battle, events, id, effect, targetId, weak);
  }
  if (definition.kind === "attack") {
    battle.attacksThisRound += 1;
    if (battle.species === "sturm" && !weak) battle.momentum = true;
    if (battle.species === "stein" && !weak)
      addShield(battle, events, STONE_SHIELD);
  }
  settleEnemies(battle, events);
  return { battle, events };
}

function applyEffect(
  battle: Battle,
  events: BattleEvent[],
  id: CardId,
  effect: CardEffect,
  targetId: number | undefined,
  weak: boolean,
) {
  const scaled = (amount: number) =>
    weak ? Math.max(1, Math.floor(amount / 2)) : amount;
  switch (effect.type) {
    case "damage": {
      const chosen =
        battle.enemies.find((enemy) => enemy.id === targetId) ??
        battle.enemies[0];
      const targets =
        effect.target === "all" ? battle.enemies : chosen ? [chosen] : [];
      const base =
        battle.attacksThisRound > 0
          ? (effect.afterAttack ?? effect.amount)
          : effect.amount;
      for (const enemy of targets) {
        const damage = weak
          ? scaled(base)
          : attackDamage(battle, id, enemy, base);
        hurt(events, enemy, damage, effect.pierce === true);
        if (effect.later) enemy.later += scaled(effect.later);
      }
      return;
    }
    case "shield":
      addShield(battle, events, scaled(effect.amount));
      return;
    case "weaken":
      battle.weaken += scaled(effect.amount);
      events.push({ type: "weaken", amount: scaled(effect.amount) });
      return;
    case "draw":
      drawCards(battle, scaled(effect.amount));
      events.push({ type: "draw", count: scaled(effect.amount) });
      return;
    case "ink":
      if (!weak) battle.ink += effect.amount;
      return;
    case "swapHand": {
      const count = replaceHand(battle, weak);
      const extra = weak ? 0 : effect.amount;
      drawCards(battle, extra);
      events.push({ type: "draw", count: count + extra });
    }
  }
}

/** Schaden samt Funktionen, Gegenständen und Brand; verbraucht den Brand. */
function attackDamage(
  battle: Battle,
  id: CardId,
  enemy: Enemy,
  base: number,
): number {
  let damage = base;
  if (card(id).cost === 0) damage += skillSum(battle.skills, "basicAttack");
  if (card(id).kind === "attack") {
    damage += itemSum(battle.items, "attackBonus");
    if (battle.attacksThisRound === 0) {
      damage += skillSum(battle.skills, "firstAttack");
    }
    if (battle.attacksThisRound === 2) {
      damage += skillSum(battle.skills, "thirdAttack");
    }
    if (enemy.hp * 2 <= enemy.maxHp)
      damage += skillSum(battle.skills, "finisher");
    if (enemy.burn > 0) {
      damage += BURN_DAMAGE;
      enemy.burn -= 1;
    }
    if (battle.species === "glut") enemy.burn = BURN_CHARGES;
  }
  return damage;
}

function hurt(
  events: BattleEvent[],
  enemy: Enemy,
  amount: number,
  pierce: boolean,
) {
  const absorbed = pierce ? 0 : Math.min(enemy.shield, amount);
  enemy.shield -= absorbed;
  const dealt = Math.min(enemy.hp, amount - absorbed);
  enemy.hp -= dealt;
  events.push(
    dealt > 0
      ? { type: "hit", enemyId: enemy.id, kind: enemy.kind, amount: dealt }
      : { type: "blocked", enemyId: enemy.id },
  );
}

function addShield(battle: Battle, events: BattleEvent[], amount: number) {
  battle.hero.shield += amount;
  events.push({ type: "shield", amount });
}

/** Besiegte entfernen, angeschlagene teilen, Sieg feststellen. */
function settleEnemies(battle: Battle, events: BattleEvent[]) {
  const alive = battle.enemies.filter((enemy) => enemy.hp > 0);
  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) {
      events.push({ type: "defeated", enemyId: enemy.id, kind: enemy.kind });
    }
  }
  let room = MAX_ENEMIES - alive.length;
  battle.enemies = alive.flatMap((enemy) => {
    const into = MONSTERS[enemy.kind].split;
    if (!into || enemy.hp * 2 > enemy.maxHp || enemy.hp < 2 || room < 1) {
      return [enemy];
    }
    room -= 1;
    events.push({ type: "split", enemyId: enemy.id, kind: enemy.kind });
    return [0, 1].map(() => {
      const piece = newEnemy(
        battle.nextEnemyId,
        into,
        enemy.hp,
        enemy.hp,
        0,
        true,
      );
      battle.nextEnemyId += 1;
      return piece;
    });
  });
  if (battle.enemies.length === 0 && battle.status === "active") {
    battle.status = "won";
    events.push({ type: "won" });
  }
}

/** Runde beenden: Die Gegner führen aus, was sie angezeigt haben. */
export function endTurn(current: Battle): BattleStep {
  if (current.status !== "active") return { battle: current, events: [] };
  const battle = copy(current);
  const events: BattleEvent[] = [];
  const attack = totalAttack(battle);
  const blocked = Math.min(battle.hero.shield, attack);
  battle.hero.shield -= blocked;
  battle.hero.hp = Math.max(0, battle.hero.hp - attack + blocked);
  events.push({ type: "heroHit", amount: attack - blocked, blocked });
  battle.weaken = 0;
  battle.web = 0;
  for (const enemy of battle.enemies) {
    const intent = intentOf(battle, enemy);
    if (intent.shield) {
      enemy.shield += intent.shield;
      events.push({
        type: "enemyShield",
        kind: enemy.kind,
        amount: intent.shield,
      });
    }
    if (intent.web) {
      battle.web = Math.max(battle.web, intent.web);
      events.push({ type: "web", kind: enemy.kind });
    }
    if (enemy.dazed) enemy.dazed = false;
    else enemy.step += 1;
  }
  if (battle.hero.hp === 0) {
    battle.status = "lost";
    events.push({ type: "lost" });
    return { battle, events };
  }
  startRound(battle, events);
  return { battle, events };
}

function startRound(battle: Battle, events: BattleEvent[]) {
  battle.round += 1;
  battle.attacksThisRound = 0;
  for (const enemy of battle.enemies) {
    if (enemy.later > 0) {
      hurt(events, enemy, enemy.later, false);
      enemy.later = 0;
    }
  }
  settleEnemies(battle, events);
  // Vor der ersten Runde steht hier nur, was Räume und Gegenstände bringen.
  const kept =
    battle.round === 1
      ? battle.ink
      : Math.min(battle.ink, skillSum(battle.skills, "keepInk"));
  battle.ink = BASE_INK + kept + itemSum(battle.items, "inkPerRound");
  battle.hero.shield +=
    itemSum(battle.items, "shieldPerRound") +
    skillSum(battle.skills, "shieldPerRound");
  battle.hand = [BASIC_CARD];
  const extra = battle.round === 1 ? skillSum(battle.skills, "firstHand") : 0;
  drawCards(battle, HAND_SIZE + itemSum(battle.items, "handBonus") + extra);
}

/**
 * Zieht Karten, die nicht schon auf der Hand liegen. Ist der Stapel leer,
 * werden die übrigen Karten neu gemischt.
 */
function drawCards(battle: Battle, count: number) {
  for (let drawn = 0; drawn < count; drawn += 1) {
    if (battle.pile.length === 0) {
      battle.pile = shuffle(
        battle.rng,
        battle.deck.filter((id) => !battle.hand.includes(id)),
      );
    }
    const next = battle.pile.shift();
    if (next === undefined) return;
    if (battle.hand.includes(next)) drawn -= 1;
    else battle.hand.push(next);
  }
}

/** Tauscht die Handkarten außer dem Klecks, bei `half` nur die halbe Hand. */
function replaceHand(battle: Battle, half = false): number {
  const cards = battle.hand.filter((id) => id !== BASIC_CARD);
  const old = half
    ? cards.slice(0, Math.max(1, Math.floor(cards.length / 2)))
    : cards;
  battle.hand = battle.hand.filter((id) => !old.includes(id));
  battle.pile = [...battle.pile.filter((id) => !old.includes(id)), ...old];
  drawCards(battle, old.length);
  return old.length;
}

/** Funktion „Weitblick“: neue Hand, ohne Tinte zu bezahlen. */
export function redrawHand(current: Battle): BattleStep {
  if (current.status !== "active" || current.redrawsLeft < 1) {
    return { battle: current, events: [] };
  }
  const battle = copy(current);
  battle.redrawsLeft -= 1;
  const count = replaceHand(battle);
  return { battle, events: [{ type: "draw", count }] };
}
