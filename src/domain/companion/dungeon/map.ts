import { GUARDIANS, PACKS, type GuardianId, type MonsterId } from "./monsters";
import { createRng, pick, seedFromText, shuffle, type Rng } from "../random";
import { TASK_FORM_IDS, type TaskForm } from "./tasks";

/**
 * Dungeon-Generator. Ein Lauf hat vier Stationen: Raum, Weggabelung, Raum,
 * Wächter. Räume entstehen aus Grundraum × Aufgabenform × Raumregel. Derselbe
 * Code ergibt denselben Dungeon; welche Wörter kommen, entscheidet dagegen der
 * Lernstand.
 */
export const SCENES = {
  spitzerecke: "Spitzerecke",
  tintenkeller: "Tintenkeller",
  heftarchiv: "Heftarchiv",
  kreidehoehle: "Kreidehöhle",
  federmappe: "Federmappe",
} as const;

export type SceneId = keyof typeof SCENES;
export const SCENE_IDS = Object.keys(SCENES) as SceneId[];

export const ROOM_RULES = {
  quelle: {
    name: "Tintenquelle",
    text: "Jede richtige Aufgabe: 1 Tinte extra in der ersten Runde des nächsten Kampfs",
  },
  kammer: {
    name: "Rüstkammer",
    text: "Jede richtige Aufgabe: 2 Schild für den nächsten Kampf",
  },
  echo: {
    name: "Echo",
    text: "Alte Fehlerwörter kommen zuerst. Jede richtige Aufgabe heilt 2 Leben",
  },
  falltuer: {
    name: "Falltür",
    text: "Alle Aufgaben richtig: Du nimmst danach zwei Gegenstände mit",
  },
} as const;

export type RoomRule = keyof typeof ROOM_RULES;
export const ROOM_RULE_IDS = Object.keys(ROOM_RULES) as RoomRule[];

export type RoomDoor = {
  type: "room";
  scene: SceneId;
  form: TaskForm;
  rule: RoomRule;
  /** Nur mit einer Goldkarte offen. */
  secret?: true;
};
export type FightDoor = { type: "fight"; monsters: readonly MonsterId[] };
export type GuardianDoor = {
  type: "guardian";
  monsters: readonly GuardianId[];
};
export type Door = RoomDoor | FightDoor | GuardianDoor;

export type DungeonMap = {
  code: string;
  /** Türen je Station; der Schüler wählt jeweils eine. */
  stations: readonly (readonly Door[])[];
  guardian: GuardianId;
};

export const TASKS_PER_ROOM = 3;

/** Ohne 0/O, 1/I/L, damit ein Code sich an der Tafel abschreiben lässt. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 4;

export function createDungeonCode(rng: Rng): string {
  return Array.from({ length: CODE_LENGTH }, () =>
    pick(rng, [...CODE_ALPHABET]),
  ).join("");
}

export function normalizeDungeonCode(input: string): string | null {
  const code = input.trim().toUpperCase();
  return code.length === CODE_LENGTH &&
    [...code].every((char) => CODE_ALPHABET.includes(char))
    ? code
    : null;
}

export function generateDungeon(code: string): DungeonMap {
  const rng = createRng(seedFromText(`tintenwesen-1:${code}`));
  const scenes = shuffle(rng, SCENE_IDS);
  const rules = shuffle(rng, ROOM_RULE_IDS);
  const guardian = pick(rng, GUARDIANS);

  // Der erste Raum ist leicht: nur Auswahlaufgaben.
  const easy = shuffle<TaskForm>(rng, ["gap", "strategy"]);
  const first: Door[] = [0, 1].map((index) => ({
    type: "room",
    scene: scenes[index]!,
    form: easy[index]!,
    rule: rules[index]!,
  }));

  // Danach wird geschrieben; dieselbe Form kommt nie zweimal nacheinander.
  const written = shuffle<TaskForm>(rng, ["write", "sentence"]);
  const fork: Door[] = [
    { type: "fight", monsters: pick(rng, PACKS) },
    {
      type: "room",
      scene: scenes[2]!,
      form: written[0]!,
      rule: rules[2]!,
    },
  ];

  const lastForms = TASK_FORM_IDS.filter((form) => form !== written[0]);
  const last: Door[] = [
    {
      type: "room",
      scene: scenes[3]!,
      form: written[1]!,
      rule: rules[3]!,
    },
    {
      type: "room",
      scene: scenes[4]!,
      form: pick(rng, lastForms),
      rule: rules[0]!,
    },
    {
      type: "room",
      scene: pick(rng, SCENE_IDS),
      form: pick(rng, lastForms),
      rule: "falltuer",
      secret: true,
    },
  ];

  return {
    code,
    guardian,
    stations: [first, fork, last, [{ type: "guardian", monsters: [guardian] }]],
  };
}

/** Türen, die dieser Schüler sieht. Der Geheimraum braucht eine Goldkarte. */
export function visibleDoors(
  map: DungeonMap,
  station: number,
  hasGoldCard: boolean,
): Door[] {
  return (map.stations[station] ?? []).filter(
    (door) => door.type !== "room" || !door.secret || hasGoldCard,
  );
}
