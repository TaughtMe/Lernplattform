import { ButtonLink } from "../../ui/primitives";

/** Karte mit dem besten passenden Text der Textbox nach einer Runde. */
export function TextSuggestionCard({
  title,
  difficulty,
  matches,
  total,
  href,
}: {
  title: string;
  difficulty: string;
  matches: number;
  total: number;
  href: string;
}) {
  return (
    <section
      className="ui-card ui-card--pad ui-stack"
      aria-label="Passender Text"
    >
      <p className="ui-eyebrow">Passender Text in der Textbox</p>
      <p className="ui-h-section">{title}</p>
      <p className="ui-small ui-muted">
        {difficulty} · enthält {matches} deiner {total} Wörter
      </p>
      <ButtonLink variant="gold" href={href}>
        Text üben
      </ButtonLink>
    </section>
  );
}
