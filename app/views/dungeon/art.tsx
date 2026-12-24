import { cardSvg } from "../../../src/domain/companion/dungeon/card-art";
import type { CardId } from "../../../src/domain/companion/dungeon/cards";
import type { RoomRule } from "../../../src/domain/companion/dungeon/map";
import { monsterSvg } from "../../../src/domain/companion/dungeon/monster-art";
import type { MonsterId } from "../../../src/domain/companion/dungeon/monsters";
import { MONSTERS } from "../../../src/domain/companion/dungeon/monsters";
import styles from "./dungeon.module.css";

/** Bilder des Dungeons; alle entstehen als SVG-Text im Spielkern. */
function Drawing({ svg, label = "" }: { svg: string; label?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- im Browser gezeichnetes SVG, kein Bild für next/image
    <img
      src={`data:image/svg+xml,${encodeURIComponent(svg)}`}
      alt={label}
      decoding="sync"
    />
  );
}

export function MonsterImage({
  kind,
  health = 1,
  decorative = false,
}: {
  kind: MonsterId;
  health?: number;
  decorative?: boolean;
}) {
  return (
    <Drawing
      svg={monsterSvg(kind, health)}
      label={decorative ? "" : MONSTERS[kind].name}
    />
  );
}

export function CardArt({ id }: { id: CardId }) {
  return (
    <span className={styles.motif}>
      <Drawing svg={cardSvg(id)} />
    </span>
  );
}

const DOOR_SIGNS: Readonly<Record<RoomRule, React.ReactNode>> = {
  quelle: <path d="M0-78q26 34 0 46q-26-12 0-46z" fill="#3da5ff" />,
  kammer: <path d="M-22-78H22V-56Q20-36 0-28Q-20-36-22-56z" fill="#c9ccd8" />,
  echo: (
    <g fill="none" stroke="#ff8fa3" strokeWidth="6">
      <circle cy="-54" r="6" />
      <circle cy="-54" r="17" />
      <circle cy="-54" r="28" />
    </g>
  ),
  falltuer: (
    <>
      <path d="M-26-66H26L18-36H-18z" fill="#ffcf33" />
      <path d="M0-66V-36" stroke="#15131f" strokeWidth="4" />
    </>
  ),
};

/** Tür mit einem Zeichen für die Raumregel. */
export function DoorArt({ rule }: { rule: RoomRule }) {
  return (
    <svg viewBox="-70 -118 140 124" aria-hidden="true">
      <path d="M-46 0V-64Q-46-108 0-112Q46-108 46-64V0z" fill="#15131f" />
      <path d="M-37 0V-62Q-37-99 0-103Q37-99 37-62V0z" fill="#35304a" />
      {DOOR_SIGNS[rule]}
      <circle cx="26" cy="-18" r="4" fill="#f2c94c" />
    </svg>
  );
}

export function Burst() {
  return (
    <svg viewBox="-60 -60 120 120" aria-hidden="true">
      <path
        d="M0-56 11-24 38-42 27-13 57-6 29 9 42 38 13 26 2 57-11 27-39 41-27 12-57 4-28-10-41-38-13-25Z"
        fill="#fff"
        stroke="#15131f"
        strokeWidth="6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
