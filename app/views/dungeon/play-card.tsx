import type { CSSProperties } from "react";
import type { SpeciesId } from "../../../src/domain/companion/creatures";
import { card, type CardId } from "../../../src/domain/companion/dungeon/cards";
import type { TaskForm } from "../../../src/domain/companion/dungeon/tasks";
import { TRAITS } from "../../../src/domain/companion/dungeon/traits";
import { CardArt } from "./art";
import styles from "./dungeon.module.css";

export const CHALLENGE_NAMES: Readonly<Record<TaskForm, string>> = {
  gap: "Lücke",
  strategy: "Trick",
  write: "Schreiben",
  sentence: "Im Satz",
};

type Props = {
  id: CardId;
  species: SpeciesId;
  /** Kosten im Kampf; sonst die der Karte. */
  cost?: number;
};

/** Nur für die Vorlesehilfe, damit aus den Teilen der Karte ein Satz wird. */
function Spoken({ children }: { children: string }) {
  return <span className="ui-sr-only">{children}</span>;
}

/** Spielkarte im Hochformat: Kosten und Name, Bild, Wirkung, Aufgabe. */
function Face({ id, species, cost }: Props) {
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
      <span className={styles.effect}>
        {definition.text}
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

/** Karte zum Ansehen. */
export function CardPicture(props: Props) {
  return (
    <div className={styles.card}>
      <Face {...props} />
    </div>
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
      style={fan}
      disabled={!playable}
      onClick={onPlay}
    >
      <Face {...face} />
    </button>
  );
}
