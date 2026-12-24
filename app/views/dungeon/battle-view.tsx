"use client";

import type { CSSProperties } from "react";
import {
  canPlay,
  cardCost,
  intentOf,
  needsTarget,
  type Battle,
  type BattleEvent,
  type Enemy,
} from "../../../src/domain/companion/dungeon/battle";
import {
  card,
  cardText,
  type CardId,
} from "../../../src/domain/companion/dungeon/cards";
import { MONSTERS } from "../../../src/domain/companion/dungeon/monsters";
import type { CardProgress } from "../../../src/domain/companion/dungeon/words";
import type { Run } from "../../../src/domain/companion/dungeon/run";
import { BASE_INK, TRAITS } from "../../../src/domain/companion/dungeon/traits";
import { CreatureImage } from "../../ui/creature-image";
import { Button } from "../../ui/primitives";
import { cx } from "../parts/parts";
import { Burst, CardArt, MonsterImage } from "./art";
import { describeEvents, planText, threatText } from "./battle-copy";
import styles from "./dungeon.module.css";
import { HandCard } from "./play-card";
import { TaskPanel, type TaskPanelProps } from "./task-panel";

export type Hero = { name: string; avatar: string };

/** Letzter Schritt im Kampf; `id` startet die Bewegungen neu. */
export type Turn = { id: number; events: readonly BattleEvent[] };

type SceneProps = {
  battle: Battle;
  hero: Hero;
  turn: Turn;
  /** Gewählter Gegner; `null`, wenn die offene Karte keinen einzelnen trifft. */
  target: number | null;
  /** Fehlt, solange die Aufgabe einer Karte offen ist: Ihr Ziel steht fest. */
  onTarget?: ((enemyId: number) => void) | undefined;
};

function LifeBar({
  have,
  need,
  lost,
}: {
  have: number;
  need: number;
  /** Gerade verloren: Der Balken schrumpft sichtbar. */
  lost: number;
}) {
  const percent = (value: number) =>
    `${Math.min(100, (value / need) * 100).toFixed(0)}%`;
  return (
    <div className={styles.life} aria-hidden="true">
      <i
        className={cx(lost > 0 && styles.sinking)}
        style={
          {
            width: percent(have),
            "--from": percent(have + lost),
          } as CSSProperties
        }
      />
    </div>
  );
}

function Signs({ texts }: { texts: readonly (string | false)[] }) {
  const shown = texts.filter((text) => text !== false);
  if (shown.length === 0) return null;
  return (
    <span className={styles.signs}>
      {shown.map((text) => (
        <span key={text}>{text}</span>
      ))}
    </span>
  );
}

/** Schaden, den ein Gegner in diesem Schritt genommen hat. */
function damageTo(events: readonly BattleEvent[], enemyId: number): number {
  return events.reduce(
    (sum, event) =>
      event.type === "hit" && event.enemyId === enemyId
        ? sum + event.amount
        : sum,
    0,
  );
}

function HeroFigure({ battle, hero, turn }: Omit<SceneProps, "target">) {
  const { hp, maxHp, shield } = battle.hero;
  const { events } = turn;
  const played = events.some(
    (event) => event.type === "played" && card(event.card).kind !== "trick",
  );
  const attacks =
    played && events.some(({ type }) => type === "hit" || type === "blocked");
  const hit = events.find((event) => event.type === "heroHit");
  const lost = hit?.amount ?? 0;
  return (
    <div className={cx(styles.actor, lost > 0 && styles.hit)}>
      <div className={styles.stats}>
        <span>
          {hero.name}: {hp}/{maxHp}
          <span className="ui-sr-only"> Leben</span>
        </span>
        <LifeBar key={turn.id} have={hp} need={maxHp} lost={lost} />
        <Signs
          texts={[
            shield > 0 && `Schild ${shield}`,
            battle.momentum && "Schwung",
            battle.weaken > 0 && `−${battle.weaken} Schaden`,
            battle.web > 0 && "Im Netz: nächste Karte +1",
          ]}
        />
      </div>
      <div
        key={turn.id}
        className={cx(
          styles.figure,
          attacks ? styles.charge : played && styles.hop,
        )}
      >
        <CreatureImage avatar={hero.avatar} size={220} fluid />
        {lost > 0 ? (
          <span className={styles.bang}>
            <Burst />
          </span>
        ) : null}
        {lost > 0 ? (
          <span className={cx(styles.number, styles.red)} aria-hidden="true">
            −{lost}
          </span>
        ) : hit && hit.blocked > 0 ? (
          <span
            className={cx(styles.number, styles.blocked)}
            aria-hidden="true"
          >
            Abgewehrt
          </span>
        ) : null}
      </div>
    </div>
  );
}

function EnemyFigure({
  battle,
  enemy,
  index,
  turn,
  chosen,
  onTarget,
}: Pick<SceneProps, "battle" | "turn"> & {
  enemy: Enemy;
  index: number;
  /** Bei einem einzigen Gegner gibt es nichts zu wählen. */
  chosen: boolean | undefined;
  onTarget?: (() => void) | undefined;
}) {
  const damage = damageTo(turn.events, enemy.id);
  const strikes =
    turn.events.some(({ type }) => type === "heroHit") &&
    intentOf(battle, enemy).attack > 0;
  const content = (
    <>
      <span className={styles.stats}>
        <span className={styles.plan}>{planText(battle, enemy)}</span>
        <span>
          {MONSTERS[enemy.kind].name}: {enemy.hp}/{enemy.maxHp}
          <span className="ui-sr-only"> Leben</span>
        </span>
        <LifeBar
          key={turn.id}
          have={enemy.hp}
          need={enemy.maxHp}
          lost={damage}
        />
        <Signs
          texts={[
            enemy.shield > 0 && `Schild ${enemy.shield}`,
            enemy.burn > 0 && `Brennt ${enemy.burn}×`,
            enemy.later > 0 && `Gleich ${enemy.later} Schaden`,
          ]}
        />
      </span>
      <span
        key={turn.id}
        className={cx(styles.figure, strikes && styles.strike)}
        style={{ "--nr": index } as CSSProperties}
      >
        <MonsterImage
          kind={enemy.kind}
          health={enemy.hp / enemy.maxHp}
          decorative
        />
        {damage > 0 ? (
          <>
            <span className={styles.bang}>
              <Burst />
            </span>
            <span className={styles.number} aria-hidden="true">
              −{damage}
            </span>
          </>
        ) : null}
      </span>
    </>
  );
  const look = cx(
    styles.actor,
    damage > 0 && styles.hit,
    chosen !== undefined && styles.targetable,
  );
  return onTarget ? (
    <button
      type="button"
      className={look}
      aria-pressed={chosen}
      onClick={onTarget}
    >
      {content}
    </button>
  ) : (
    <div className={look} data-chosen={chosen ? "" : undefined}>
      {content}
    </div>
  );
}

/** Besiegte kippen noch einmal sichtbar um, auch wenn der Kampf schon aus ist. */
export function Fallen({ turn }: { turn: Turn }) {
  const kinds = turn.events.flatMap((event) =>
    event.type === "defeated" ? [event.kind] : [],
  );
  if (kinds.length === 0) return null;
  return (
    <div key={turn.id} className={styles.fallen} aria-hidden="true">
      {kinds.map((kind, index) => (
        <MonsterImage key={index} kind={kind} health={0.1} decorative />
      ))}
    </div>
  );
}

/**
 * Kampfauftakt: Zwei schräg geteilte Bilder prallen aufeinander, blitzen und
 * ziehen sich wieder auseinander. Reines CSS; Antippen überspringt ihn.
 */
function Opening({
  battle,
  hero,
  onSkip,
}: Pick<SceneProps, "battle" | "hero"> & { onSkip: () => void }) {
  const names = [...new Set(battle.enemies.map(({ kind }) => kind))];
  return (
    <div className={styles.opening} aria-hidden="true" onClick={onSkip}>
      <span className={cx(styles.half, styles.theirs)}>
        <span className={styles.lineup}>
          {battle.enemies.map(({ id, kind }) => (
            <MonsterImage key={id} kind={kind} decorative />
          ))}
        </span>
        <b>{names.map((kind) => MONSTERS[kind].name).join(" und ")}</b>
      </span>
      <span className={cx(styles.half, styles.ours)}>
        <span className={styles.lineup}>
          <CreatureImage avatar={hero.avatar} size={320} fluid />
        </span>
        <b>{hero.name}</b>
      </span>
      <span className={styles.spark}>
        <Burst />
      </span>
      <span className={styles.flash} />
    </div>
  );
}

/** Die Bühne im Kampf: links das eigene Wesen, rechts die Gegner. */
export function Arena(props: SceneProps & { onSkip: () => void }) {
  const { battle, hero, turn, target, onTarget, onSkip } = props;
  const { enemies } = battle;
  const many = enemies.length > 1;
  return (
    <>
      <div className={cx(styles.arena, many && styles.crowded)}>
        <HeroFigure {...props} />
        <div className={styles.pack} data-count={enemies.length}>
          {enemies.map((enemy, index) => (
            <EnemyFigure
              key={enemy.id}
              battle={battle}
              enemy={enemy}
              index={index}
              turn={turn}
              chosen={many ? enemy.id === target : undefined}
              onTarget={many && onTarget ? () => onTarget(enemy.id) : undefined}
            />
          ))}
        </div>
      </div>
      <Fallen turn={turn} />
      {turn.events.some(({ type }) => type === "started") ? (
        <Opening battle={battle} hero={hero} onSkip={onSkip} />
      ) : null}
    </>
  );
}

export function BattleLog({ turn }: { turn: Turn }) {
  return (
    <p role="status" className={styles.log}>
      {describeEvents(turn.events)}
    </p>
  );
}

function Ink({ have }: { have: number }) {
  return (
    <span className={styles.ink}>
      {Array.from({ length: Math.max(BASE_INK, have) }, (_, index) => (
        <i key={index} data-full={index < have ? "" : undefined} />
      ))}
      <span>{have} Tinte</span>
    </span>
  );
}

/** Karten auf der Hand, Tinte und das Ende der Runde. */
export function Hand({
  battle,
  cards,
  turn,
  onCard,
  onRedraw,
  onEnd,
}: {
  battle: Battle;
  cards: CardProgress;
  turn: Turn;
  onCard: (id: CardId) => void;
  onRedraw: () => void;
  onEnd: () => void;
}) {
  const choose =
    battle.enemies.length > 1 && battle.hand.some((id) => needsTarget(id));
  return (
    <div className={styles.panel}>
      <div className="ui-between ui-wrap">
        <h2 className={styles.heading} tabIndex={-1} data-heading="">
          Runde {battle.round}
        </h2>
        <Ink have={battle.ink} />
      </div>
      <BattleLog turn={turn} />
      {choose ? <p>Tippe erst den Gegner an, den du treffen willst.</p> : null}
      {/* Je Runde neu, damit ein Doppeltipp nicht gleich weiterspielt. */}
      <div key={`hand-${battle.round}`} className={styles.hand}>
        {battle.hand.map((id, index) => (
          <div key={id}>
            <HandCard
              id={id}
              species={battle.species}
              standing={cards[id]}
              cost={cardCost(battle, id)}
              index={index}
              count={battle.hand.length}
              playable={canPlay(battle, id)}
              onPlay={() => onCard(id)}
            />
          </div>
        ))}
      </div>
      <div className="ui-row ui-wrap">
        <Button key={battle.round} variant="dark" onClick={onEnd}>
          Runde beenden
        </Button>
        {battle.redrawsLeft > 0 ? (
          <Button variant="ghost" onClick={onRedraw}>
            Neue Hand (einmal)
          </Button>
        ) : null}
        <span className="ui-muted">{threatText(battle)}</span>
      </div>
    </div>
  );
}

/** Die Karte liegt auf dem Tisch: Ihre Aufgabe entscheidet, wie stark sie wirkt. */
export function Challenge({
  run,
  cards,
  onBack,
  ...task
}: { run: Run; cards: CardProgress; onBack: () => void } & Omit<
  TaskPanelProps,
  "task" | "result" | "heading"
>) {
  const id = run.casting!.card;
  const { name, kind } = card(id);
  return (
    <div className={styles.table}>
      <div className={styles.played}>
        <CardArt id={id} />
        <div>
          <b>{name}</b>
          <span>{cardText(id, cards[id]?.level ?? 1)}</span>
          {kind === "attack" ? <span>{TRAITS[run.species].short}</span> : null}
        </div>
      </div>
      <TaskPanel
        {...task}
        task={run.task!}
        result={run.result}
        heading={run.result ? "Die Karte wirkt nur halb" : "Löse die Aufgabe"}
        next="Halb ausspielen"
        mistakeBonus=": Schaffst du es, bekommst du 1 Tinte zurück"
        aside={
          run.result ? null : (
            <Button variant="ghost" size="sm" onClick={onBack}>
              Andere Karte
            </Button>
          )
        }
      />
    </div>
  );
}
