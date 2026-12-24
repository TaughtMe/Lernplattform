import { VALUE_IDS, type ValueId, type ValueLevels } from "../values";

/** Funktionen im Kampf: Was die Stufen des Wertebogens im Dungeon bringen. */
export type SkillDefinition = {
  name: string;
  value: ValueId;
  text: string;
  firstAttack?: number;
  finisher?: number;
  redraws?: number;
  startInk?: number;
  /** So viel übrige Tinte bleibt für die nächste Runde. */
  keepInk?: number;
  startShield?: number;
  /** So viel weniger Schaden in der ersten Runde jedes Kampfs. */
  startWeaken?: number;
  healAfterFight?: number;
  shieldPerRound?: number;
  /** Mehr Schaden für Karten ohne Kosten (Klecks). */
  basicAttack?: number;
  thirdAttack?: number;
  /** Mehr Handkarten in der ersten Runde. */
  firstHand?: number;
};

/** Zwei Funktionen je Wert. Keine macht eine Aufgabe leichter. */
export const SKILLS = {
  schwachstelle: {
    name: "Schwachstelle",
    value: "blick",
    text: "Dein erster Angriff jeder Runde macht 1 Schaden mehr",
    firstAttack: 1,
  },
  weitblick: {
    name: "Weitblick",
    value: "blick",
    text: "Einmal je Kampf ziehst du eine neue Hand",
    redraws: 1,
  },
  reserve: {
    name: "Geistesblitz",
    value: "gehirn",
    text: "1 Tinte extra in der ersten Runde jedes Kampfs",
    startInk: 1,
  },
  vorrat: {
    name: "Großer Speicher",
    value: "gehirn",
    text: "Bis zu 2 übrige Tinte bleiben für die nächste Runde",
    keepInk: 2,
  },
  vorsprung: {
    name: "Vorsprung",
    value: "tempo",
    text: "Jeder Kampf beginnt mit 4 Schild",
    startShield: 4,
  },
  nachsetzen: {
    name: "Nachsetzen",
    value: "tempo",
    text: "Angriffe auf Gegner unter halbem Leben machen 1 Schaden mehr",
    finisher: 1,
  },
  dickhaut: {
    name: "Dickes Fell",
    value: "ausdauer",
    text: "Jede Runde 1 Schild",
    shieldPerRound: 1,
  },
  aufstehen: {
    name: "Durchatmen",
    value: "ausdauer",
    text: "Nach jedem Kampf 4 Leben zurück",
    healAfterFight: 4,
  },
  gebruell: {
    name: "Gebrüll",
    value: "sprache",
    text: "In der ersten Runde jedes Kampfs trifft dich 3 Schaden weniger",
    startWeaken: 3,
  },
  zuruf: {
    name: "Zuruf",
    value: "sprache",
    text: "Der Klecks macht 1 Schaden mehr",
    basicAttack: 1,
  },
  kette: {
    name: "Kettenschluss",
    value: "logik",
    text: "Dein dritter Angriff in einer Runde macht 3 Schaden mehr",
    thirdAttack: 3,
  },
  plan: {
    name: "Guter Plan",
    value: "logik",
    text: "In der ersten Runde jedes Kampfs 1 Handkarte mehr",
    firstHand: 1,
  },
} as const satisfies Record<string, SkillDefinition>;

export type SkillId = keyof typeof SKILLS;
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

export function skill(id: SkillId): SkillDefinition {
  return SKILLS[id];
}

export function skillsOf(value: ValueId): SkillId[] {
  return SKILL_IDS.filter((id) => skill(id).value === value);
}

type NumericSkillField = Exclude<
  keyof SkillDefinition,
  "name" | "value" | "text"
>;

export function skillSum(skills: readonly SkillId[], field: NumericSkillField) {
  return skills.reduce((sum, id) => sum + (skill(id)[field] ?? 0), 0);
}

/** Ab Stufe 2 eines Werts wirkt seine erste Funktion, ab Stufe 4 auch die zweite. */
export const SKILL_LEVELS = [2, 4] as const;

export function activeSkills(levels: ValueLevels): SkillId[] {
  return VALUE_IDS.flatMap((value) =>
    skillsOf(value).filter(
      (_, index) => levels[value] >= (SKILL_LEVELS[index] ?? Infinity),
    ),
  );
}
