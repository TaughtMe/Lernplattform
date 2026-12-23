import { streakLabel } from "../../src/domain/practice-streak";
import { Icon } from "./icons";

/** Richtig-Serie einer laufenden Runde (M24-5); unter drei bleibt sie aus. */
export function Streak({ count }: { count: number }) {
  const label = streakLabel(count);
  return label ? (
    <span className="ui-streak">
      <Icon name="flame" size={16} /> {label}
    </span>
  ) : null;
}
