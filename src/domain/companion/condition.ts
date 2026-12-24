import { localDayKey } from "../local-day";
import type { AddonSlot } from "./addons/types";
import type { Look } from "./creatures";
import type { PracticeHistory } from "./practice-history";

/**
 * Ohne Übung wird das Wesen zuerst schlapp, danach ruhen einzelne Add-ons, bis
 * ein paar geschaffte Aufgaben sie zurückholen. Alles folgt aus dem
 * Lernverlauf: Level, Name und gespeicherte Gestaltung bleiben unberührt.
 */
export const CONDITION_START = "2027-02-15";
export const TIRED_AFTER = 3;
export const FIRST_LOSS_AFTER = 10;
export const NEXT_LOSS_EVERY = 5;
export const MAX_LOSSES = 3;
/** Geschaffte Aufgaben, die ein Add-on zurückholen. */
export const REPAIR_TASKS = 5;

/** Schulferien in Bayern, jeweils erster und letzter Tag. */
const HOLIDAYS = [
  ["2027-03-22", "2027-04-02"],
  ["2027-05-18", "2027-05-28"],
  ["2027-08-02", "2027-09-13"],
] as const;

const DAY_MS = 86_400_000;

/** Schultage nach `from` bis einschließlich `to`, frühestens ab dem Start. */
export function missedSchoolDays(from: string, to: string): number {
  let missed = 0;
  const end = Date.parse(to);
  for (let time = Date.parse(from) + DAY_MS; time <= end; time += DAY_MS) {
    const date = new Date(time);
    const day = date.toISOString().slice(0, 10);
    const weekend = date.getUTCDay() % 6 === 0;
    const holiday = HOLIDAYS.some(([a, b]) => day >= a && day <= b);
    if (day >= CONDITION_START && !weekend && !holiday) missed += 1;
  }
  return missed;
}

function lossesAfter(missed: number): number {
  if (missed < FIRST_LOSS_AFTER) return 0;
  const more = Math.floor((missed - FIRST_LOSS_AFTER) / NEXT_LOSS_EVERY);
  return Math.min(MAX_LOSSES, 1 + more);
}

export type Condition = {
  tired: boolean;
  /** So viele Add-ons ruhen. */
  losses: number;
  /** Aufgaben bis zum nächsten Add-on, 0 ohne Verlust. */
  tasksLeft: number;
};

export function conditionOn(
  { steps }: Pick<PracticeHistory, "steps">,
  today: string,
): Condition {
  let last: string | null = null;
  let losses = 0;
  let repaired = 0;
  const pauseUntil = (day: string) => {
    const missed = last === null ? 0 : missedSchoolDays(last, day);
    const lost = lossesAfter(missed);
    if (lost > 0) repaired = 0;
    losses = Math.max(losses, lost);
    return missed;
  };
  for (const { at } of steps) {
    const day = localDayKey(Date.parse(at));
    pauseUntil(day);
    last = day;
    if (losses > 0 && ++repaired >= REPAIR_TASKS) {
      losses -= 1;
      repaired = 0;
    }
  }
  const tired = pauseUntil(today) >= TIRED_AFTER;
  return { tired, losses, tasksLeft: losses > 0 ? REPAIR_TASKS - repaired : 0 };
}

/** Auffällige Teile ruhen zuerst. */
const RESTING_ORDER: readonly AddonSlot[] = ["hoerner", "ruecken", "schweif"];

/** Gestaltung ohne ruhende Add-ons, nur für das Bild, nie zum Speichern. */
export function lookInCondition(look: Look, losses: number): Look {
  const worn = Object.keys(look.addons) as AddonSlot[];
  const order = [
    ...RESTING_ORDER.filter((slot) => worn.includes(slot)),
    ...worn.filter((slot) => !RESTING_ORDER.includes(slot)).sort(),
  ];
  const addons = { ...look.addons };
  for (const slot of order.slice(0, losses)) delete addons[slot];
  return { ...look, addons };
}
