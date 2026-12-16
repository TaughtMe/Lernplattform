"use client";

import Link from "next/link";
import { HINWEIS_PAGES } from "../hinweise/hinweise-page";
import { useRelease } from "../release/release-context";
import { manageStyles as m } from "../views/lehrer/manage-parts";
import { SettingsGroup } from "../views/lehrer/settings-screen";

/** Einstellungen: Links auf Kurzanleitung, Schulleitungsseite und Verweisseite. */
export function TeacherGuideLinks() {
  const visible = useRelease()["hinweise"];
  if (!visible) return null;
  return (
    <SettingsGroup
      title="Zum Weitergeben"
      hint="Je eine Seite für Kolleginnen und Kollegen, die Schulleitung und die Suche nach Mess- und Fördermaterial."
    >
      <div className={m.card}>
        <ul className="ui-stack">
          {HINWEIS_PAGES.map((page) => (
            <li key={page.href}>
              <Link href={page.href}>{page.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </SettingsGroup>
  );
}
