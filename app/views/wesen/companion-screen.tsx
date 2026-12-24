"use client";

import { useState } from "react";
import {
  ADDONS,
  ADDON_SLOTS,
  ADDON_SLOT_IDS,
  addonById,
  type AddonSlot,
} from "../../../src/domain/companion/addons";
import { avatarWithLook } from "../../../src/domain/companion/avatar";
import {
  LOOK_OPTIONS,
  SPECIES,
  SPECIES_IDS,
  toggleAddon,
  type Look,
  type SpeciesId,
} from "../../../src/domain/companion/creatures";
import { LOOK_COLORS } from "../../../src/domain/companion/creature-art";
import {
  COMPANION_NAME_MAX,
  withAddon,
  type OwnCompanion,
  type OwnGrowth,
} from "../../../src/domain/companion/own-companion";
import { PATH_LEVEL } from "../../../src/domain/companion/rounds";
import {
  BASE_VALUE_IDS,
  FORM_NAMES,
  MAX_LEVEL,
  VALUES,
  VALUE_IDS,
  type BaseValueId,
} from "../../../src/domain/companion/values";
import { CreatureImage } from "../../ui/creature-image";
import { useAreaVisible } from "../../release/release-context";
import {
  Button,
  ButtonLink,
  Card,
  PageHeader,
  ProgressBar,
} from "../../ui/primitives";
import { cx } from "../parts/parts";
import { VALUE_SOURCES, growthNote } from "./companion-copy";
import styles from "./companion-screen.module.css";

export type CompanionScreenProps = {
  companion: OwnCompanion;
  growth: OwnGrowth;
  avatar: string;
  /** Add-ons, die das Kind anlegen darf. */
  owned: readonly string[];
  /** Drei Add-ons zur Wahl oder keine. */
  offers: readonly string[];
  /** Übungstage je Add-on. */
  wornDays: Readonly<Record<string, number>>;
  /** Im Dungeon wartet ein angefangener Lauf. */
  dungeonRunning?: boolean;
  /** Meldung, wenn eine Änderung nicht gespeichert wurde. */
  error?: string | undefined;
  onName: (name: string) => void;
  onSpecies: (species: SpeciesId) => void;
  onLook: (look: Look) => void;
  onFind: (id: string) => void;
  onPath: (path: BaseValueId) => void;
  onNextRound: () => void;
};

type Section = Pick<CompanionScreenProps, "avatar" | "companion" | "growth">;

function Stage({ avatar, companion, growth }: Section) {
  const { progress, next } = growth;
  const name = companion.name.trim() || growth.formName;
  return (
    <section className={styles.stage} aria-labelledby="wesen-name">
      <CreatureImage avatar={avatar} size={280} fluid className={styles.own} />
      <div className={styles.about}>
        <h2 id="wesen-name" className={styles.name}>
          {name}
        </h2>
        <p>
          {name === growth.formName ? "" : `${growth.formName}, `}
          {growth.stageName}
          {growth.round === "basis" ? "" : `, ${growth.roundName}`}
        </p>
        <p className={styles.level}>Level {growth.level} von 25</p>
        {progress ? (
          <ProgressBar
            value={progress.have}
            max={progress.need}
            label={`Punkte bis Level ${growth.level + 1}`}
          />
        ) : null}
        <p className="ui-small">
          {growth.stage === "ei"
            ? "Schaffe zehn Aufgaben, dann schlüpft dein Wesen."
            : next
              ? `Ab Level ${next.from}: ${next.name}. ${next.text}.`
              : "Dein Wesen ist vollendet."}
        </p>
      </div>
    </section>
  );
}

function Finds({
  avatar,
  companion,
  growth,
  offers,
  onFind,
}: Section & Pick<CompanionScreenProps, "offers" | "onFind">) {
  if (offers.length === 0) return null;
  return (
    <Card look="pop">
      <section className="ui-stack" aria-labelledby="wesen-funde">
        <h2 id="wesen-funde" className="ui-h-section">
          Such dir ein Add-on aus
        </h2>
        <p className="ui-small ui-muted">
          Jedes neue Level bringt eines. Es gehört dann dir.
          {growth.openFinds > 1
            ? ` Du darfst noch ${growth.openFinds}-mal wählen.`
            : ""}
        </p>
        <div className={styles.offers}>
          {offers.map((id) => {
            const addon = addonById(id)!;
            return (
              <button
                key={id}
                type="button"
                className={styles.tile}
                onClick={() => onFind(id)}
              >
                <CreatureImage
                  avatar={avatarWithLook(
                    avatar,
                    withAddon(companion.look, addon.slot, id),
                  )}
                  size={132}
                  fluid
                />
                <strong>{addon.name}</strong>
                <span>{ADDON_SLOTS[addon.slot]}</span>
              </button>
            );
          })}
        </div>
      </section>
    </Card>
  );
}

function Values({ growth }: Pick<CompanionScreenProps, "growth">) {
  return (
    <Card>
      <section className="ui-stack" aria-labelledby="wesen-werte">
        <h2 id="wesen-werte" className="ui-h-section">
          Werte
        </h2>
        <ul className={styles.values}>
          {VALUE_IDS.map((id) => (
            <li key={id}>
              <span className={styles.valueHead}>
                <strong>{VALUES[id].name}</strong>
                <span className="ui-sr-only">
                  Stufe {growth.levels[id]} von {MAX_LEVEL}
                </span>
                <span className={styles.dots} aria-hidden="true">
                  {Array.from({ length: MAX_LEVEL }, (_, index) => (
                    <i
                      key={index}
                      data-on={index < growth.levels[id] ? "" : undefined}
                    />
                  ))}
                </span>
              </span>
              <span className="ui-small">{VALUE_SOURCES[id]}</span>
              <span className="ui-small ui-muted">{VALUES[id].look}</span>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}

function Path({
  companion,
  growth,
  onPath,
}: Pick<CompanionScreenProps, "companion" | "growth" | "onPath">) {
  if (growth.level < PATH_LEVEL) return null;
  return (
    <Card>
      <section className="ui-stack" aria-labelledby="wesen-pfad">
        <h2 id="wesen-pfad" className="ui-h-section">
          Entwicklungspfad
        </h2>
        <p className="ui-small ui-muted">
          Dieser Wert zeigt sich an deinem Wesen am stärksten. Du kannst
          jederzeit wechseln.
        </p>
        <div className={styles.chips}>
          {BASE_VALUE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={styles.chip}
              aria-pressed={growth.path === id}
              onClick={() => onPath(id)}
            >
              {FORM_NAMES[companion.species][id]}
              <small>{VALUES[id].name}</small>
            </button>
          ))}
        </div>
      </section>
    </Card>
  );
}

function Looks({
  avatar,
  companion,
  owned,
  wornDays,
  onName,
  onSpecies,
  onLook,
}: Omit<CompanionScreenProps, "error" | "offers">) {
  const [slot, setSlot] = useState<AddonSlot>("kopf");
  const { look } = companion;
  const mine = ADDONS[slot].filter(({ id }) => owned.includes(id));
  const missing = ADDONS[slot].length - mine.length;
  return (
    <Card>
      <section className="ui-stack" aria-labelledby="wesen-gestalten">
        <h2 id="wesen-gestalten" className="ui-h-section">
          Gestalten
        </h2>
        <label className={styles.field}>
          <span>Name</span>
          <input
            className="ui-input"
            value={companion.name}
            maxLength={COMPANION_NAME_MAX}
            placeholder={SPECIES[companion.species].name}
            autoComplete="off"
            aria-describedby="wesen-name-hinweis"
            onChange={(event) => onName(event.target.value)}
          />
          <small id="wesen-name-hinweis" className="ui-muted">
            Der Name bleibt auf diesem Gerät.
          </small>
        </label>
        <fieldset className={styles.group}>
          <legend>Wesen</legend>
          <div className={styles.chips}>
            {SPECIES_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={styles.chip}
                aria-pressed={companion.species === id}
                onClick={() => onSpecies(id)}
              >
                {SPECIES[id].name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend>Leuchtfarbe</legend>
          <div className={styles.chips}>
            {Object.entries(LOOK_OPTIONS.color).map(([id, name]) => (
              <button
                key={id}
                type="button"
                className={styles.color}
                style={{ background: LOOK_COLORS[id as Look["color"]] }}
                aria-label={name}
                aria-pressed={look.color === id}
                onClick={() => onLook({ ...look, color: id as Look["color"] })}
              />
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend>Augen</legend>
          <div className={styles.chips}>
            {Object.entries(LOOK_OPTIONS.eyes).map(([id, name]) => (
              <button
                key={id}
                type="button"
                className={styles.chip}
                aria-pressed={look.eyes === id}
                onClick={() => onLook({ ...look, eyes: id as Look["eyes"] })}
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className={styles.group}>
          <legend>Add-ons</legend>
          <div className={styles.chips}>
            {ADDON_SLOT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={cx(styles.chip, look.addons[id] && styles.worn)}
                aria-pressed={slot === id}
                onClick={() => setSlot(id)}
              >
                {ADDON_SLOTS[id]}
                {look.addons[id] ? (
                  <span className="ui-sr-only">, angelegt</span>
                ) : null}
              </button>
            ))}
          </div>
          <div className={styles.tiles}>
            {mine.map(({ id, name }) => (
              <button
                key={id}
                type="button"
                className={styles.tile}
                aria-pressed={look.addons[slot] === id}
                onClick={() => onLook(toggleAddon(look, id))}
              >
                <CreatureImage
                  avatar={avatarWithLook(avatar, withAddon(look, slot, id))}
                  size={112}
                  fluid
                  still
                />
                <strong>{name}</strong>
                <span>{growthNote(id, wornDays[id] ?? 0)}</span>
              </button>
            ))}
          </div>
          {missing > 0 ? (
            <p className="ui-small ui-muted">
              {ADDON_SLOTS[slot]}: noch {missing} zu entdecken.
            </p>
          ) : null}
        </fieldset>
      </section>
    </Card>
  );
}

/** „Dein Tintenwesen“: Stand, Werte, neue Add-ons und Gestaltung. */
export function CompanionScreen(props: CompanionScreenProps) {
  const { growth, dungeonRunning, error, onNextRound } = props;
  const dungeon = useAreaVisible("dungeon");
  return (
    <div className="ui-page">
      <PageHeader title="Dein Tintenwesen" />
      {error ? (
        <p className="ui-notice" role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.layout}>
        <Stage {...props} />
        <div className="ui-stack">
          {growth.canStartNextRound ? (
            <Card look="pop">
              <section className="ui-stack" aria-labelledby="wesen-durchlauf">
                <h2 id="wesen-durchlauf" className="ui-h-section">
                  Bereit für den nächsten Durchlauf
                </h2>
                <p>
                  Dein Wesen kann noch einmal klein anfangen und in neuem Glanz
                  wachsen. Name, Add-ons und dein Lernstand bleiben.
                </p>
                <Button onClick={onNextRound}>Neu schlüpfen</Button>
              </section>
            </Card>
          ) : null}
          <Finds {...props} />
          {dungeon ? (
            <Card>
              <section className="ui-stack" aria-labelledby="wesen-dungeon">
                <h2 id="wesen-dungeon" className="ui-h-section">
                  Dungeon
                </h2>
                <p>
                  Kämpfe mit Karten gegen Schulsachen, die lebendig geworden
                  sind. Hinter dem Wächter wartet eine Truhe.
                </p>
                <div>
                  <ButtonLink href="/lernen/wesen/dungeon" variant="dark">
                    {dungeonRunning ? "Lauf fortsetzen" : "Zum Dungeon"}
                  </ButtonLink>
                </div>
              </section>
            </Card>
          ) : null}
          <Looks {...props} />
          <Path {...props} />
          <Values growth={growth} />
        </div>
      </div>
    </div>
  );
}
