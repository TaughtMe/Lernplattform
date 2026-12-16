import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "../ui/icons";

/** Seiten zum Weitergeben (F30-9, L25-14), gleiche Lesespalte wie Impressum. */
export const HINWEIS_PAGES = [
  {
    href: "/hinweise/kurzanleitung",
    label: "Kurzanleitung für Lehrkräfte",
    short: "Anleitung",
  },
  {
    href: "/hinweise/schulleitung",
    label: "Für die Schulleitung",
    short: "Schulleitung",
  },
  {
    href: "/hinweise/messen-und-material",
    label: "Messen und Material",
    short: "Material",
  },
] as const;

export function HinweisPage({
  eyebrow,
  title,
  intro,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  /** Stand des Textes, z. B. „16. Dezember 2026“. */
  updated: string;
  children: ReactNode;
}) {
  return (
    <div className="ui ui-legal ui-hinweise">
      <header className="ui-legal__head">
        <Link
          href="/"
          className="ui-btn ui-btn--ghost ui-btn--sm"
          aria-label="Zurück zur Lernraum-Startseite"
        >
          <Icon name="back" size={16} /> Lernraum
        </Link>
        <nav aria-label="Hinweise zum Lernraum" className="ui-row">
          {HINWEIS_PAGES.map((page) => (
            <Link key={page.href} href={page.href}>
              {page.short}
            </Link>
          ))}
        </nav>
      </header>
      <main className="ui-legal__main">
        <p className="ui-eyebrow">{eyebrow}</p>
        <h1 className="ui-h-page">{title}</h1>
        <p className="ui-legal__intro">{intro}</p>
        <div className="ui-legal__sections">{children}</div>
        <p className="ui-tiny ui-muted">Stand: {updated}</p>
      </main>
    </div>
  );
}
