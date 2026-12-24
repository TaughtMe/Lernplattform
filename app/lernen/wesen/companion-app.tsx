"use client";

import { useState, useSyncExternalStore } from "react";
import { addonSlot } from "../../../src/domain/companion/addons";
import {
  offeredAddons,
  ownedAddons,
} from "../../../src/domain/companion/finds";
import {
  beginNextRound,
  changeLook,
  chooseSpecies,
  withAddon,
  wornDays,
  type OwnCompanion,
} from "../../../src/domain/companion/own-companion";
import { localDayKey } from "../../../src/domain/local-day";
import { dungeonRepository } from "../../../src/storage/dungeon";
import { ownCompanionRepository } from "../../../src/storage/own-companion";
import { useOwnCompanion } from "../../ui/use-own-companion";
import { CompanionScreen } from "../../views/wesen/companion-screen";

/** Add-ons aus den Truhen des Dungeons. */
function useTreasures(): readonly string[] {
  const stored = useSyncExternalStore(
    dungeonRepository.subscribe,
    dungeonRepository.snapshot,
    () => null,
  );
  return dungeonRepository.read(stored)?.treasures ?? [];
}

/** Container für „Dein Tintenwesen“: speichert jede Wahl sofort. */
export function CompanionApp() {
  const own = useOwnCompanion();
  const treasures = useTreasures();
  const [error, setError] = useState<string>();
  if (!own) {
    return (
      <div className="ui-page">
        <h1 className="ui-h-page">Dein Tintenwesen</h1>
        <p role="status">Wird geladen …</p>
      </div>
    );
  }
  const { companion, history, growth, avatar } = own;

  function save(next: OwnCompanion) {
    try {
      ownCompanionRepository.save(next);
      setError(undefined);
    } catch {
      setError(
        "Das wurde nicht gespeichert: Der Speicher ist voll oder gesperrt.",
      );
    }
  }

  return (
    <CompanionScreen
      companion={companion}
      growth={growth}
      avatar={avatar}
      owned={ownedAddons(companion, treasures)}
      offers={offeredAddons(companion, growth, treasures)}
      wornDays={wornDays(companion, history.days)}
      error={error}
      onName={(name) => save({ ...companion, name })}
      onSpecies={(species) => save(chooseSpecies(companion, species))}
      onLook={(look) =>
        save(changeLook(companion, look, localDayKey(new Date()), history.days))
      }
      onFind={(id) =>
        // Das Neue sitzt sofort; abgelegt ist es mit einem Tippen.
        save({
          ...changeLook(
            companion,
            withAddon(companion.look, addonSlot(id)!, id),
            localDayKey(new Date()),
            history.days,
          ),
          finds: [...companion.finds, id],
        })
      }
      onPath={(path) => save({ ...companion, path })}
      onNextRound={() =>
        save(beginNextRound(companion, new Date().toISOString()))
      }
    />
  );
}
