import type { CSSProperties } from "react";
import type { SpeciesId } from "../../../src/domain/companion/creatures";
import {
  card,
  cardText,
  type CardDefinition,
  type CardId,
  type CardStanding,
} from "../../../src/domain/companion/dungeon/cards";
import { TRAITS } from "../../../src/domain/companion/dungeon/traits";
import { CardArt } from "./art";
import styles from "./dungeon.module.css";

const CHALLENGE_NAMES: Readonly<Record<CardDefinition["challenge"], string>> = {
  gap: "Lücke",
  write: "Schreiben",
  sentence: "Im Satz",
};

type Props = {
  id: CardId;
  species: SpeciesId;
  /** Fehlt beim Klecks: Er steigt nicht auf. */
  standing: CardStanding | undefined;
  /** Kosten im Kampf; sonst die der Karte. */
  cost?: number;
};

/** Nur für die Vorlesehilfe, damit aus den Teilen der Karte ein Satz wird. */
function Spoken({ children }: { children: string }) {
  return <span className="ui-sr-only">{children}</span>;
}

/** Level und Ladebalken in einem: Voll heißt nächstes Level. */
export function LevelBar({ standing }: { standing: CardStanding }) {
  const { level, next } = standing;
  const percent = next ? (next.have / next.need) * 100 : 100;
  return (
    <span className={styles.level} data-level={level}>
      <i style={{ width: `${percent}%` }} />
      <span>
        Level {level}
        <Spoken>
          {next ? `, ${next.have} von ${next.need} bis zum nächsten. ` : ". "}
        </Spoken>
      </span>
    </span>
  );
}

/** Spielkarte im Hochformat: Kosten und Name, Bild, Level, Wirkung, Aufgabe. */
function Face({ id, species, standing, cost }: Props) {
  const definition = card(id);
  return (
    <>
      <b className={styles.cardName}>
        <i>
          {cost ?? definition.cost}
          <Spoken> Tinte, </Spoken>
        </i>
        {definition.name}
      </b>
      <CardArt id={id} />
      {standing ? <LevelBar standing={standing} /> : null}
      <span className={styles.effect}>
        {cardText(id, standing?.level ?? 1)}
        {definition.kind === "attack" ? (
          <em>+ {TRAITS[species].trait}</em>
        ) : null}
      </span>
      <span className={styles.challengeName}>
        <Spoken>Aufgabe: </Spoken>
        {CHALLENGE_NAMES[definition.challenge]}
      </span>
    </>
  );
}

/** Karte in der Sammlung: Antippen öffnet die Einzelheiten. */
export function CollectionCard({
  locked,
  onOpen,
  ...face
}: Props & { locked: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={styles.card}
      data-level={face.standing?.level}
      data-locked={locked ? "" : undefined}
      onClick={onOpen}
    >
      <span className={styles.info} aria-hidden="true">
        i
      </span>
      <Face {...face} />
      <Spoken> Einzelheiten</Spoken>
    </button>
  );
}

/** Karte auf der Hand, aufgefächert: Die Mitte steht höher. */
export function HandCard({
  index,
  count,
  playable,
  onPlay,
  ...face
}: Props & {
  index: number;
  count: number;
  playable: boolean;
  onPlay: () => void;
}) {
  const offset = index - (count - 1) / 2;
  const fan = {
    "--turn": `${(offset * 3).toFixed(1)}deg`,
    "--drop": `${(offset * offset * 3.5).toFixed(1)}px`,
  } as CSSProperties;
  return (
    <button
      type="button"
      className={styles.card}
      data-level={face.standing?.level}
      style={fan}
      disabled={!playable}
      onClick={onPlay}
    >
      <Face {...face} />
    </button>
  );
}
