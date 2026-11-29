import { Button, Card } from "../../ui/primitives";

/**
 * Karte „Heute üben“ im Kopfrechnen: Ladezustand, Hinweis zur Tagesportion,
 * Zahl der fälligen Aufgaben und der Knopf für Fehler und Wiederholungen.
 * Reine Darstellung; die Zahlen und Aktionen kommen aus `MentalMathApp`.
 */
export function MathReviewCard({
  loadState,
  planNotice,
  due,
  reviews,
  notice,
  onPractice,
}: {
  loadState: "loading" | "ready" | "error";
  planNotice: { text: string; tone: "good" | "bad" } | null;
  due: number;
  reviews: number;
  notice: string;
  onPractice: () => void;
}) {
  return (
    <Card
      look="dark"
      className="ui-stack ui-on-dark"
      aria-labelledby="math-review-title"
    >
      <h2 id="math-review-title" className="ui-h-section">
        Heute üben
      </h2>
      {loadState === "loading" ? (
        <p className="ui-small" role="status">
          Deine Aufgaben werden geladen.
        </p>
      ) : null}
      {loadState === "error" ? (
        <p className="ui-notice ui-notice--bad" role="alert">
          Deine gespeicherten Aufgaben konnten nicht geladen werden. Bitte lade
          die Seite erneut.
        </p>
      ) : null}
      {loadState === "ready" ? (
        <>
          {planNotice ? (
            // Auf der dunklen Karte bleibt der gute Hinweis schlichter Text.
            <p
              className={
                planNotice.tone === "bad"
                  ? "ui-notice ui-notice--bad"
                  : "ui-small"
              }
              role="status"
            >
              {planNotice.text}
            </p>
          ) : null}
          <p className="ui-small">
            {due
              ? due === 1
                ? "Eine Aufgabe wartet auf dich."
                : `${due} Aufgaben warten auf dich.`
              : reviews
                ? "Für heute ist alles geübt. Deine Aufgaben kommen später wieder."
                : "Hier erscheinen deine Fehler und Wiederholungen."}
          </p>
          {due ? (
            <Button variant="gold" onClick={onPractice}>
              Meine Fehler und Wiederholungen üben
            </Button>
          ) : null}
          <p className="ui-tiny ui-muted">
            Deine Antworten bleiben auf diesem Gerät.
          </p>
        </>
      ) : null}
      {notice ? (
        <p className="ui-notice ui-notice--bad" role="alert">
          {notice}
        </p>
      ) : null}
    </Card>
  );
}
