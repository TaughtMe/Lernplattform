"use client";

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { ADDON_SLOTS, addonById } from "../../../src/domain/companion/addons";
import { needsTarget } from "../../../src/domain/companion/dungeon/battle";
import { DIFFICULTIES } from "../../../src/domain/companion/dungeon/difficulty";
import {
  ITEMS,
  type ItemId,
} from "../../../src/domain/companion/dungeon/items";
import {
  ROOM_RULES,
  SCENES,
  TASKS_PER_ROOM,
  type Door,
} from "../../../src/domain/companion/dungeon/map";
import { MONSTERS } from "../../../src/domain/companion/dungeon/monsters";
import {
  currentDoors,
  type Run,
  type RunAction,
  type TaskResult,
} from "../../../src/domain/companion/dungeon/run";
import { TASK_FORMS } from "../../../src/domain/companion/dungeon/tasks";
import type { CardProgress } from "../../../src/domain/companion/dungeon/words";
import { CreatureImage } from "../../ui/creature-image";
import { Button, ButtonLink } from "../../ui/primitives";
import { cx } from "../parts/parts";
import { DoorArt, MonsterImage } from "./art";
import {
  Arena,
  BattleLog,
  Challenge,
  Fallen,
  Hand,
  type Hero,
  type Turn,
} from "./battle-view";
import styles from "./dungeon.module.css";
import { TaskPanel } from "./task-panel";

export type RunScreenProps = {
  run: Run;
  hero: Hero;
  turn: Turn;
  cards: CardProgress;
  /** Die Truhe von heute ist schon geöffnet. */
  chestToday: boolean;
  /** Bild des Wesens mit einem Add-on aus der Truhe. */
  avatarWith: (addonId: string) => string;
  error?: string | undefined;
  /** `seconds`: Schreibzeit der beantworteten Aufgabe. */
  onAct: (action: RunAction, seconds?: number) => void;
  onLeave: () => void;
};

function DoorCard({
  door,
  chestToday,
  onOpen,
}: {
  door: Door;
  chestToday: boolean;
  onOpen: () => void;
}) {
  if (door.type === "room") {
    const { name, text } = ROOM_RULES[door.rule];
    return (
      <button
        type="button"
        className={cx(styles.door, door.secret && styles.secret)}
        onClick={onOpen}
      >
        <span className={styles.doorArt}>
          <DoorArt rule={door.rule} />
        </span>
        <b>{door.secret ? "Geheimer Raum" : SCENES[door.scene]}</b>
        <span>
          <strong>{name}.</strong> {text}
        </span>
        <span>
          {TASKS_PER_ROOM} Aufgaben: {TASK_FORMS[door.form].name}
        </span>
      </button>
    );
  }
  const names = [...new Set(door.monsters)].map((id) => {
    const count = door.monsters.filter((other) => other === id).length;
    return count > 1 ? `${count} × ${MONSTERS[id].name}` : MONSTERS[id].name;
  });
  const guardian = door.type === "guardian";
  const behind = chestToday
    ? "Die Truhe von heute hast du schon"
    : "Dahinter steht die Truhe";
  return (
    <button type="button" className={styles.door} onClick={onOpen}>
      <span className={styles.doorArt}>
        <MonsterImage kind={door.monsters[0]!} decorative />
      </span>
      <b>{guardian ? "Der Wächter" : "Kampf unterwegs"}</b>
      <span>{names.join(", ")}</span>
      <span>{guardian ? behind : "Danach nimmst du einen Gegenstand mit"}</span>
    </button>
  );
}

const STATIONS = ["Raum", "Weggabelung", "Raum", "Wächter"];

function Path({ station }: { station: number }) {
  return (
    <ol className={styles.path} aria-label="Weg durch den Dungeon">
      {STATIONS.map((name, index) => (
        <li
          key={index}
          aria-current={index === station ? "step" : undefined}
          data-done={index < station ? "" : undefined}
        >
          {name}
        </li>
      ))}
    </ol>
  );
}

function rewardText(reward: TaskResult["reward"] | undefined): string {
  switch (reward?.type) {
    case "ink":
      return `${reward.amount} Tinte dazu.`;
    case "shield":
      return `${reward.amount} Schild für den nächsten Kampf.`;
    case "heal":
      return `${reward.amount} Leben zurück.`;
    case undefined:
      return "";
  }
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.panel}>
      <h2 className={styles.heading} tabIndex={-1} data-heading="">
        {title}
      </h2>
      {children}
    </div>
  );
}

/** Kopf der ruhigen Ansichten: Titel, Stand und das eigene Wesen. */
function StageHead({
  title,
  run,
  hero,
  children,
}: {
  title: string;
  run: Run;
  hero: Hero;
  children?: ReactNode;
}) {
  return (
    <div className={styles.head}>
      <div>
        <h1>{title}</h1>
        <p>
          {hero.name}: {run.hp} von {run.maxHp} Leben
          {run.items.length > 0
            ? `. Dabei: ${run.items.map((id) => ITEMS[id].name).join(", ")}`
            : ""}
        </p>
        {children}
      </div>
      <CreatureImage avatar={hero.avatar} size={150} fluid />
    </div>
  );
}

/** Abbrechen kostet die Münze; darum fragt der Knopf einmal nach. */
function Quit({ onLeave }: { onLeave: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Lauf abbrechen
      </Button>
    );
  }
  return (
    <div className="ui-row ui-wrap" role="group" aria-label="Lauf abbrechen">
      <span>
        Der Lauf ist dann zu Ende, und der nächste kostet wieder eine Münze.
        Deine Antworten zählen trotzdem.
      </span>
      <Button variant="bad" onClick={onLeave}>
        Ja, abbrechen
      </Button>
      <Button variant="ghost" onClick={() => setAsking(false)}>
        Weiterspielen
      </Button>
    </div>
  );
}

type ViewProps = RunScreenProps & {
  hidden: boolean;
  onHide: () => void;
  onAnswer: (answer: string) => void;
  target: number | null;
  onTarget: (enemyId: number) => void;
  skipped: boolean;
  onSkip: () => void;
};

/** Bühne (oben, gelb) und Feld (unten) je Abschnitt des Laufs. */
function sections(props: ViewProps): { stage: ReactNode; panel: ReactNode } {
  const { run, hero, turn, chestToday, onAct, onLeave } = props;
  const task = {
    hidden: props.hidden,
    onHide: props.onHide,
    onAnswer: props.onAnswer,
    onNext: () => onAct({ type: "nextTask" }),
  };
  const arena = (
    aim: Pick<ComponentProps<typeof Arena>, "target" | "onTarget">,
  ) => (
    <>
      <h1 className="ui-sr-only">Kampf</h1>
      <Arena
        {...aim}
        battle={run.battle!}
        hero={hero}
        turn={props.skipped ? { ...turn, events: [] } : turn}
        onSkip={props.onSkip}
      />
    </>
  );
  switch (run.phase) {
    case "doors":
      return {
        stage: (
          <StageHead title={`Wohin geht ${hero.name}?`} run={run} hero={hero}>
            <p>
              Dungeon {run.map.code}, Gegner:{" "}
              {DIFFICULTIES[run.difficulty].name}
            </p>
          </StageHead>
        ),
        panel: (
          <Panel title="Wähle eine Tür">
            <Path station={run.station} />
            <div className={styles.doors}>
              {currentDoors(run).map((door, index) => (
                <DoorCard
                  key={index}
                  door={door}
                  chestToday={chestToday}
                  onOpen={() => onAct({ type: "chooseDoor", index })}
                />
              ))}
            </div>
            <Quit onLeave={onLeave} />
          </Panel>
        ),
      };
    case "room": {
      const door = run.door?.type === "room" ? run.door : null;
      const rule = door && ROOM_RULES[door.rule];
      return {
        stage: (
          <StageHead
            title={door ? SCENES[door.scene] : "Raum"}
            run={run}
            hero={hero}
          >
            {rule ? (
              <p>
                {rule.name}: {rule.text}
              </p>
            ) : null}
          </StageHead>
        ),
        panel: (
          <TaskPanel
            {...task}
            task={run.task!}
            result={run.result}
            heading={`Aufgabe ${run.taskNumber + 1} von ${TASKS_PER_ROOM}`}
            reward={rewardText(run.result?.reward)}
          />
        ),
      };
    }
    case "loot": {
      const { offers, picks } = run.loot!;
      return {
        stage: (
          <>
            <StageHead title="Geschafft" run={run} hero={hero} />
            <Fallen turn={turn} />
          </>
        ),
        panel: (
          <Panel
            title={
              picks > 1
                ? "Nimm zwei Gegenstände mit"
                : "Nimm einen Gegenstand mit"
            }
          >
            <BattleLog turn={turn} />
            <div className={styles.choices}>
              {offers.map((id: ItemId) => (
                <button
                  key={id}
                  type="button"
                  className={styles.choice}
                  onClick={() => onAct({ type: "takeItem", item: id })}
                >
                  <b>{ITEMS[id].name}</b>
                  <span>{ITEMS[id].text}</span>
                </button>
              ))}
            </div>
            <p className="ui-muted">Gilt nur für diesen Lauf.</p>
          </Panel>
        ),
      };
    }
    case "fight-cards":
      return {
        stage: arena({ target: props.target, onTarget: props.onTarget }),
        panel: (
          <Hand
            battle={run.battle!}
            cards={props.cards}
            turn={turn}
            onCard={(id) =>
              onAct({
                type: "chooseCard",
                card: id,
                ...(props.target === null ? {} : { target: props.target }),
              })
            }
            onRedraw={() => onAct({ type: "redraw" })}
            onEnd={() => onAct({ type: "endTurn" })}
          />
        ),
      };
    case "fight-challenge": {
      const { card: id, target } = run.casting!;
      return {
        stage: arena({ target: needsTarget(id) ? (target ?? null) : null }),
        panel: (
          <Challenge
            {...task}
            run={run}
            cards={props.cards}
            onBack={() => onAct({ type: "backToHand" })}
          />
        ),
      };
    }
    case "fight-lost":
      return {
        stage: (
          <StageHead
            title={`${hero.name} ist zerlaufen`}
            run={run}
            hero={hero}
          />
        ),
        panel: (
          <Panel title="Nichts ist verloren">
            <p>
              Deine geübten Wörter zählen, und {hero.name} sammelt sich gleich
              wieder. Die Gegner sind angeschlagen: Beim nächsten Versuch haben
              sie weniger Leben.
            </p>
            <Button
              variant="dark"
              onClick={() => onAct({ type: "retryFight" })}
            >
              Noch einmal kämpfen
            </Button>
            <Quit onLeave={onLeave} />
          </Panel>
        ),
      };
    case "chest":
      return {
        stage: (
          <>
            <StageHead title="Die Truhe ist offen" run={run} hero={hero} />
            <Fallen turn={turn} />
          </>
        ),
        panel: (
          <Panel title="Nimm ein Add-on. Es bleibt für immer.">
            <div className={styles.choices}>
              {run.chest.map((id) => {
                const addon = addonById(id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    className={cx(styles.choice, styles.treasure)}
                    onClick={() => onAct({ type: "takeFind", find: id })}
                  >
                    <CreatureImage
                      avatar={props.avatarWith(id)}
                      size={150}
                      fluid
                    />
                    <b>{addon.name}</b>
                    <span>{ADDON_SLOTS[addon.slot]}</span>
                  </button>
                );
              })}
            </div>
          </Panel>
        ),
      };
    case "done": {
      const { tasks, correct, missed } = run.tally;
      return {
        stage: <StageHead title="Dungeon geschafft" run={run} hero={hero} />,
        panel: (
          <Panel title={`${correct} von ${tasks} Aufgaben richtig`}>
            {missed.length > 0 ? (
              <p>Diese Wörter kommen beim Üben wieder: {missed.join(", ")}</p>
            ) : null}
            {run.chest.length === 0 ? (
              <p>Heute gibt es keine neue Truhe mehr. Morgen wieder!</p>
            ) : null}
            <div>
              <Button variant="dark" onClick={onLeave}>
                Fertig
              </Button>
            </div>
            <p className="ui-muted">
              Mit dem Code {run.map.code} kann jemand anderes denselben Dungeon
              spielen, mit eigenen Wörtern.
            </p>
          </Panel>
        ),
      };
    }
  }
}

function Sections(props: ViewProps) {
  const { stage, panel } = sections(props);
  return (
    <>
      <section className={styles.stage}>{stage}</section>
      {props.error ? (
        <p className="ui-notice ui-notice--bad" role="alert">
          {props.error}
        </p>
      ) : null}
      {panel}
    </>
  );
}

/** Ein Lauf durch den Dungeon. Der Spielstand kommt von außen. */
export function RunScreen(props: RunScreenProps) {
  const { run, turn, onAct } = props;
  const page = useRef<HTMLDivElement>(null);
  const [hiddenTask, setHiddenTask] = useState<string | null>(null);
  const [skippedTurn, setSkippedTurn] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const writingSince = useRef<number | null>(null);

  // Jede Aufgabe beginnt offen; verdeckt gilt nur für diese eine.
  const taskKey = run.task
    ? `${run.phase}:${run.station}:${run.tally.tasks}:${run.task.wordId}`
    : null;
  const hidden = taskKey !== null && hiddenTask === taskKey;
  const enemies = run.battle?.enemies ?? [];
  const target =
    enemies.find(({ id }) => id === chosen)?.id ?? enemies[0]?.id ?? null;

  const { phase } = run;
  const shownPhase = useRef(phase);
  const step = `${phase}:${taskKey}:${hidden}:${run.result !== null}:${turn.id}`;
  useEffect(() => {
    const changed = shownPhase.current !== phase;
    shownPhase.current = phase;
    if (changed) window.scrollTo(0, 0);
    const next =
      page.current?.querySelector<HTMLElement>("[data-focus]") ??
      page.current?.querySelector<HTMLElement>("[data-heading]");
    next?.focus({ preventScroll: next.dataset["heading"] !== undefined });
  }, [phase, step]);

  function hide() {
    writingSince.current = performance.now();
    setHiddenTask(taskKey);
  }
  function answer(text: string) {
    const since = writingSince.current;
    writingSince.current = null;
    onAct(
      { type: "answer", answer: text },
      since === null ? undefined : (performance.now() - since) / 1000,
    );
  }

  return (
    <div ref={page} className={cx("ui", styles.run)}>
      <Sections
        {...props}
        hidden={hidden}
        onHide={hide}
        onAnswer={answer}
        target={target}
        onTarget={setChosen}
        skipped={skippedTurn === turn.id}
        onSkip={() => setSkippedTurn(turn.id)}
      />
      {phase === "done" ? null : (
        <ButtonLink
          href="/lernen/wesen"
          variant="link"
          size="sm"
          className={styles.pause}
        >
          Pause: später hier weiterspielen
        </ButtonLink>
      )}
    </div>
  );
}
