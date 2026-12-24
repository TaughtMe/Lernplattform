"use client";

import { addonSlot } from "../../../../src/domain/companion/addons";
import { avatarWithLook } from "../../../../src/domain/companion/avatar";
import type { PracticeWord } from "../../../../src/domain/companion/dungeon/tasks";
import {
  changeLook,
  withAddon,
} from "../../../../src/domain/companion/own-companion";
import { localDayKey } from "../../../../src/domain/local-day";
import { ownCompanionRepository } from "../../../../src/storage/own-companion";
import { useFullscreenFrame } from "../../../ui/shell/fullscreen";
import { StudentPage } from "../../../ui/shell/student-page";
import {
  useOwnCompanion,
  type OwnCompanionState,
} from "../../../ui/use-own-companion";
import { LobbyScreen } from "../../../views/dungeon/lobby-screen";
import { RunScreen } from "../../../views/dungeon/run-screen";
import { useDungeon } from "./use-dungeon";

const PATH = "/lernen/wesen/dungeon";

type Props = {
  words: readonly PracticeWord[];
  packageTitles: Readonly<Record<string, string>>;
};

/** Container für den Dungeon: Eingang oder laufender Lauf. */
export function DungeonApp(props: Props) {
  const own = useOwnCompanion();
  return own ? <Dungeon {...props} own={own} /> : <Loading />;
}

function Loading() {
  return (
    <StudentPage activePath={PATH}>
      <div className="ui-page">
        <h1 className="ui-h-page">Dungeon</h1>
        <p role="status">Wird geladen …</p>
      </div>
    </StudentPage>
  );
}

function Dungeon({
  words,
  packageTitles,
  own,
}: Props & { own: OwnCompanionState }) {
  const game = useDungeon(words, own);
  const run = game?.progress.run ?? null;
  useFullscreenFrame(run !== null);
  if (!game) return <Loading />;

  const { companion, history, growth, avatar } = own;
  const hero = { name: companion.name.trim() || growth.formName, avatar };
  const lookWith = (id: string) =>
    withAddon(companion.look, addonSlot(id)!, id);

  /** Der Fund sitzt sofort; abgelegt ist er mit einem Tippen. */
  function wear(id: string) {
    try {
      ownCompanionRepository.save(
        changeLook(
          companion,
          lookWith(id),
          localDayKey(new Date()),
          history.days,
        ),
      );
    } catch {
      // Der Fund selbst ist schon gespeichert und lässt sich später anlegen.
    }
  }

  if (run) {
    return (
      <StudentPage activePath={PATH} bare>
        <RunScreen
          run={run}
          hero={hero}
          turn={game.turn}
          cards={game.cards}
          chestToday={game.chestToday}
          avatarWith={(id) => avatarWithLook(avatar, lookWith(id))}
          error={game.error}
          onAct={(action, seconds) => {
            const done = game.act(action, seconds);
            if (done && action.type === "takeFind" && action.find) {
              wear(action.find);
            }
          }}
          onLeave={game.leave}
        />
      </StudentPage>
    );
  }
  const { progress } = game;
  return (
    <StudentPage activePath={PATH}>
      <LobbyScreen
        hero={hero}
        species={companion.species}
        hatched={growth.stage !== "ei"}
        levels={growth.levels}
        balance={game.balance}
        freeRun={!progress.freeRunUsed}
        chestToday={game.chestToday}
        difficulty={progress.difficulty.level}
        guardians={progress.guardians}
        cards={game.cards}
        packageTitles={packageTitles}
        error={game.error}
        onEnter={game.enter}
      />
    </StudentPage>
  );
}
