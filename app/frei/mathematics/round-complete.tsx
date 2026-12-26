import type { LearningEventV1 } from "../../../src/domain/learning-bundle";
import { LevelUpOffer } from "../../components/level-up-offer";
import { Icon } from "../../ui/icons";
import { Button, ButtonLink } from "../../ui/primitives";

/** Gleiche Übung heißt gleiche Einstellung, auch bei der Anzahl. */
export function mathExerciseOf(event: LearningEventV1) {
  return event.math ? JSON.stringify(event.math.options) : undefined;
}

/** Abschluss einer Kopfrechen-Runde. */
export function RoundComplete({
  total,
  mistakes,
  helpCount,
  comparison,
  onErrorPractice,
  onNewRound,
}: {
  total: number;
  mistakes: number;
  helpCount: number;
  /** Nur bei einer besseren Runde: „2 Fehler weniger als letztes Mal!“ (M24-5). */
  comparison?: string | undefined;
  /** Nur wenn Aufgaben zur Wiederholung warten. */
  onErrorPractice?: () => void;
  onNewRound: () => void;
}) {
  return (
    <section className="ui-page" aria-labelledby="math-complete-title">
      <div className="ui-game__done">
        <span className="ui-game__done-ring">
          <Icon name="trophy" size={56} />
        </span>
        <p className="ui-eyebrow">Runde geschafft</p>
        <h1 id="math-complete-title" className="ui-h-fun">
          Gut gerechnet
        </h1>
        <p className="ui-small">
          Du hast {total} Aufgaben bearbeitet.{" "}
          {helpCount > 0
            ? "Du hast mit Lösungshilfe geübt. Diese Aufgaben bleiben zur Wiederholung."
            : mistakes === 0
              ? "Alle Antworten waren direkt richtig."
              : `${mistakes} Fehlversuche zeigen, was du gleich noch einmal festigen kannst.`}
        </p>
        {comparison ? (
          <p>
            <strong>{comparison}</strong>
          </p>
        ) : null}
        <LevelUpOffer subject="math" />
        {onErrorPractice ? (
          <Button block onClick={onErrorPractice}>
            Passende Aufgaben zu meinen Fehlern
          </Button>
        ) : null}
        <p className="ui-tiny ui-muted">
          Aufgaben mit Fehlern kommen später noch einmal.
        </p>
        <div className="ui-grid2">
          <Button variant="ghost" onClick={onNewRound}>
            Neue Runde zusammenstellen
          </Button>
          <ButtonLink variant="ghost" href="/">
            Für heute fertig
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
