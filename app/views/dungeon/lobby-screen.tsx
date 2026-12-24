"use client";

import { useState } from "react";
import type { SpeciesId } from "../../../src/domain/companion/creatures";
import {
  CARD_IDS,
  card,
  type CardId,
} from "../../../src/domain/companion/dungeon/cards";
import {
  MAX_COINS,
  PARTS_PER_COIN,
  type CoinBalance,
} from "../../../src/domain/companion/dungeon/coins";
import {
  DIFFICULTIES,
  type DifficultyLevel,
} from "../../../src/domain/companion/dungeon/difficulty";
import {
  CODE_LENGTH,
  normalizeDungeonCode,
} from "../../../src/domain/companion/dungeon/map";
import {
  GUARDIANS,
  MONSTERS,
  type GuardianId,
} from "../../../src/domain/companion/dungeon/monsters";
import {
  SKILL_LEVELS,
  activeSkills,
  skill,
  skillsOf,
} from "../../../src/domain/companion/dungeon/skills";
import { TRAITS } from "../../../src/domain/companion/dungeon/traits";
import type { CardProgress } from "../../../src/domain/companion/dungeon/words";
import {
  VALUES,
  VALUE_IDS,
  type ValueLevels,
} from "../../../src/domain/companion/values";
import { CORE_WORDS_PATH } from "../../../src/domain/core-word-practice";
import { CreatureImage } from "../../ui/creature-image";
import {
  Button,
  ButtonLink,
  Card,
  PageHeader,
  ProgressBar,
} from "../../ui/primitives";
import { cx } from "../parts/parts";
import type { Hero } from "./battle-view";
import styles from "./dungeon.module.css";
import { CardPicture } from "./play-card";

export type LobbyScreenProps = {
  hero: Hero;
  species: SpeciesId;
  /** Noch im Ei: Erst zehn Aufgaben, dann geht es in den Dungeon. */
  hatched: boolean;
  levels: ValueLevels;
  balance: CoinBalance;
  /** Der allererste Lauf kostet nichts. */
  freeRun: boolean;
  /** Die Truhe von heute ist schon geöffnet. */
  chestToday: boolean;
  difficulty: DifficultyLevel;
  guardians: Readonly<Partial<Record<GuardianId, number>>>;
  cards: Readonly<Partial<Record<CardId, CardProgress>>>;
  /** Name des Kernwortpakets je Kennung. */
  packageTitles: Readonly<Record<string, string>>;
  error?: string | undefined;
  onEnter: (code: string | null) => void;
};

const TIER_NAMES = {
  none: "noch nicht geübt",
  bronze: "Bronze",
  silver: "Silber",
  gold: "Gold",
} as const;

const coinText = (coins: number) =>
  coins === 1 ? "1 Münze" : `${coins} Münzen`;

function CodeForm({ onEnter }: Pick<LobbyScreenProps, "onEnter">) {
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <details>
      <summary className={styles.summary}>Mit einem Code spielen</summary>
      <form
        className={styles.answer}
        onSubmit={(event) => {
          event.preventDefault();
          const code = normalizeDungeonCode(text);
          setWrong(code === null);
          if (code) onEnter(code);
        }}
      >
        <label htmlFor="dungeon-code">Code vom Ende eines anderen Laufs</label>
        <input
          id="dungeon-code"
          className={cx("ui-input", styles.code)}
          value={text}
          maxLength={CODE_LENGTH}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={wrong}
          aria-describedby={wrong ? "dungeon-code-fehler" : undefined}
          onChange={(event) => setText(event.target.value)}
        />
        <Button type="submit" variant="ghost">
          Diesen Dungeon betreten
        </Button>
        {wrong ? (
          <p id="dungeon-code-fehler" role="alert">
            Ein Code hat {CODE_LENGTH} Zeichen, ohne 0, 1, I, L und O.
          </p>
        ) : null}
      </form>
    </details>
  );
}

/** Wie weit es bis zur nächsten Münze ist. */
function NextCoin({ balance }: Pick<LobbyScreenProps, "balance">) {
  if (balance.coins >= MAX_COINS) {
    return (
      <p className="ui-small">
        Dein Vorrat ist voll. Erst wenn du eine Münze ausgibst, kommen neue
        dazu.
      </p>
    );
  }
  const missing = PARTS_PER_COIN - balance.parts;
  return (
    <>
      <ProgressBar
        value={balance.parts}
        max={PARTS_PER_COIN}
        label="Teile bis zur nächsten Münze"
      />
      <p className="ui-small">
        Noch {missing} geschaffte {missing === 1 ? "Aufgabe" : "Aufgaben"} in
        Deutsch bis zur nächsten Münze. Dieselbe Aufgabe zählt frühestens am
        nächsten Tag wieder.
      </p>
    </>
  );
}

function Entrance(props: LobbyScreenProps) {
  const { hatched, balance, freeRun, chestToday, onEnter } = props;
  if (!hatched) {
    return (
      <>
        <p>
          Dein Wesen ist noch im Ei. Schaffe zehn Aufgaben, dann schlüpft es und
          kann in den Dungeon.
        </p>
        <div>
          <ButtonLink href={CORE_WORDS_PATH} variant="dark">
            Kernwörter üben
          </ButtonLink>
        </div>
      </>
    );
  }
  const open = freeRun || balance.coins > 0;
  return (
    <>
      <p className={styles.coins}>
        <strong>{coinText(balance.coins)}</strong>
      </p>
      <NextCoin balance={balance} />
      {open && chestToday ? (
        <p>
          Die Truhe von heute hast du schon. Ein weiterer Lauf ist heute reine
          Übung.
        </p>
      ) : null}
      <div className="ui-row ui-wrap">
        {open ? (
          <Button variant="dark" onClick={() => onEnter(null)}>
            {freeRun
              ? "Ersten Lauf starten, er ist frei"
              : "Für 1 Münze betreten"}
          </Button>
        ) : (
          <ButtonLink href={CORE_WORDS_PATH} variant="dark">
            Münzen verdienen: Kernwörter üben
          </ButtonLink>
        )}
      </div>
      {open ? <CodeForm onEnter={onEnter} /> : null}
    </>
  );
}

function Skills({ levels }: Pick<LobbyScreenProps, "levels">) {
  const active = activeSkills(levels);
  return (
    <ul className={styles.skills}>
      {VALUE_IDS.flatMap((value) =>
        skillsOf(value).map((id, index) => (
          <li key={id} data-on={active.includes(id) ? "" : undefined}>
            <strong>{skill(id).name}</strong>
            <span>{skill(id).text}</span>
            <span className="ui-muted">
              {active.includes(id)
                ? `Wirkt durch ${VALUES[value].name}`
                : `Ab ${VALUES[value].name} Stufe ${SKILL_LEVELS[index]}`}
            </span>
          </li>
        )),
      )}
    </ul>
  );
}

function Collection({
  species,
  cards,
  packageTitles,
}: Pick<LobbyScreenProps, "species" | "cards" | "packageTitles">) {
  return (
    <ul className={styles.collection}>
      {CARD_IDS.map((id) => {
        const { packageId, unlock } = card(id);
        const progress = cards[id];
        const tier = progress?.tier ?? "none";
        const locked = unlock && tier !== "silver" && tier !== "gold";
        return (
          <li key={id} data-tier={tier} data-locked={locked ? "" : undefined}>
            <CardPicture id={id} species={species} />
            <span>
              {packageId && progress ? (
                <>
                  {packageTitles[packageId]}: {progress.secure} von{" "}
                  {progress.total} sicher,{" "}
                  {locked ? "ab Silber im Stapel" : TIER_NAMES[tier]}
                </>
              ) : (
                "Immer auf der Hand"
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Eingang: Münzen, eigene Stärken und Karten. */
export function LobbyScreen(props: LobbyScreenProps) {
  const { hero, species, levels, difficulty, guardians, error } = props;
  const beaten = GUARDIANS.filter((id) => (guardians[id] ?? 0) > 0);
  return (
    <div className="ui-page">
      <PageHeader title="Dungeon" />
      {error ? (
        <p className="ui-notice ui-notice--bad" role="alert">
          {error}
        </p>
      ) : null}
      <section className={cx(styles.stage, styles.entrance)}>
        <CreatureImage avatar={hero.avatar} size={280} fluid />
        <div className="ui-stack">
          <Entrance {...props} />
        </div>
      </section>
      <Card>
        <section className="ui-stack" aria-labelledby="dungeon-regeln">
          <h2 id="dungeon-regeln" className="ui-h-section">
            So geht es
          </h2>
          <p>
            Wähle Türen, sammle Gegenstände und besiege den Wächter. Jede Karte
            kostet Tinte. Bevor sie wirkt, löst du ihre Aufgabe: Richtig heißt
            volle Wirkung, falsch nur halbe. Danach schlagen die Gegner zurück.
          </p>
          <p>
            <strong>{TRAITS[species].trait}, dein Vorteil:</strong>{" "}
            {TRAITS[species].text}
          </p>
          <p>
            Gegner gerade: {DIFFICULTIES[difficulty].name}. Nach drei Siegen
            hintereinander werden sie stärker, nach zwei Niederlagen schwächer.
            {beaten.length > 0
              ? ` Besiegte Wächter: ${beaten
                  .map((id) => `${MONSTERS[id].name} ${guardians[id]}-mal`)
                  .join(", ")}.`
              : ""}
          </p>
        </section>
      </Card>
      <Card>
        <details>
          <summary className={styles.summary}>Deine Karten</summary>
          <p className="ui-muted">
            Zu jeder Regel gehört eine Karte. Ist die Hälfte ihrer Wörter
            sicher, wird sie silbern, bei vier von fünf golden. Eine Goldkarte
            öffnet geheime Türen.
          </p>
          <Collection {...props} />
        </details>
      </Card>
      <Card>
        <details>
          <summary className={styles.summary}>Was deine Werte bringen</summary>
          <Skills levels={levels} />
        </details>
      </Card>
    </div>
  );
}
