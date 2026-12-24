import {
  incomingDamage,
  intentOf,
  type Battle,
  type BattleEvent,
  type Enemy,
} from "../../../src/domain/companion/dungeon/battle";
import { card } from "../../../src/domain/companion/dungeon/cards";
import { MONSTERS } from "../../../src/domain/companion/dungeon/monsters";

/** Was gerade geschah, in kurzen Sätzen; auch für die Vorlesehilfe. */
export function describeEvents(events: readonly BattleEvent[]): string {
  let damage = 0;
  let shield = 0;
  let played = "";
  const parts: string[] = [];
  for (const event of events) {
    switch (event.type) {
      case "started":
        parts.push("Wähle eine Karte und löse ihre Aufgabe.");
        break;
      case "played":
        played = event.weak
          ? `${card(event.card).name} wirkt nur halb.`
          : `${card(event.card).name} sitzt!${event.inkBack > 0 ? " Altes Fehlerwort geschafft, 1 Tinte zurück." : ""}`;
        break;
      case "hit":
        damage += event.amount;
        break;
      case "shield":
        shield += event.amount;
        break;
      case "blocked":
        parts.push("Der Schild hält.");
        break;
      case "defeated":
        parts.push(`${MONSTERS[event.kind].name} besiegt.`);
        break;
      case "split":
        parts.push(`${MONSTERS[event.kind].name} bricht in zwei Stücke!`);
        break;
      case "weaken":
        parts.push(`Diese Runde ${event.amount} Schaden weniger.`);
        break;
      case "draw":
        if (event.count > 0) {
          parts.push(
            event.count === 1 ? "1 neue Karte." : `${event.count} neue Karten.`,
          );
        }
        break;
      case "heroHit":
        parts.push(counterAttack(event.amount, event.blocked));
        break;
      case "enemyShield":
        parts.push(
          `${MONSTERS[event.kind].name} baut ${event.amount} Schild auf.`,
        );
        break;
      case "web":
        parts.push("Ein Netz! Die nächste Karte kostet 1 Tinte mehr.");
    }
  }
  if (shield > 0) parts.unshift(`${shield} Schild.`);
  if (damage > 0) parts.unshift(`${damage} Schaden.`);
  if (played) parts.unshift(played);
  return parts.join(" ");
}

function counterAttack(lost: number, blocked: number): string {
  if (lost > 0) {
    return `Gegenschlag: Du verlierst ${lost} Leben.${blocked > 0 ? ` Dein Schild fängt ${blocked} ab.` : ""}`;
  }
  return blocked > 0
    ? `Gegenschlag abgewehrt: Dein Schild fängt ${blocked} Schaden ab.`
    : "Gegenschlag abgewehrt.";
}

/** Was der Gegenschlag kostet, wenn die Runde jetzt endet. */
export function threatText(battle: Battle): string {
  const damage = incomingDamage(battle);
  return damage > 0
    ? `Dann schlagen die Gegner zu: Du verlierst ${damage} Leben.`
    : "Dein Schutz reicht: Der Gegenschlag kostet kein Leben.";
}

export function planText(battle: Battle, enemy: Enemy): string {
  if (enemy.dazed) return "Noch benommen";
  const { attack, shield, web } = intentOf(battle, enemy);
  return [
    `Plant: ${attack} Schaden`,
    ...(shield ? [`${shield} Schild`] : []),
    ...(web ? ["Netz"] : []),
  ].join(", ");
}
