import type { Metadata } from "next";
import { LegalPage } from "../components/legal-page";

export const metadata: Metadata = { title: "Impressum" };

const CONTACT_EMAIL = "toby.bryson@sksbg.de";

/** Ladungsfähige Anschrift (c/o), Zeilen nach dem Namen. */
const IMPRINT_ADDRESS = [
  "c/o [Vorname] Bryson",
  "[Straße Hausnummer]",
  "[PLZ Ort]",
];

export default function ImpressumPage() {
  return (
    <LegalPage
      eyebrow="Rechtliches"
      title="Impressum"
      intro="Angaben zum verantwortlichen Anbieter des Lernraums."
    >
      <aside className="ui-legal__beta" aria-labelledby="impressum-beta-title">
        <h2 id="impressum-beta-title">Kostenloses Bildungsprojekt</h2>
        <p>
          Der Lernraum wird von einer Privatperson entwickelt und betrieben,
          nicht von einer Schule, einem Schulträger oder einem Unternehmen. Er
          ist kostenlos und zeigt keine Werbung.
        </p>
        <p>
          Der Lernraum ist nicht von einer Schulbehörde geprüft oder
          freigegeben. Schulen setzen ihn in eigener Verantwortung ein; einen
          Vertrag zur Auftragsverarbeitung für Live-Räume und Übergaben gibt es
          auf Anfrage (siehe Datenschutzerklärung). Bitte gib keine echten Namen
          von Schülerinnen und Schülern und keine Angaben zu Förderbedarf oder
          LRS ein, solange deine Schule das nicht geklärt hat.
        </p>
      </aside>

      <section>
        <h2>Angaben gemäß § 5 DDG und § 18 MStV</h2>
        <p>
          Toby Bryson
          <br />
          {IMPRINT_ADDRESS.map((line) => (
            <span key={line}>
              {line}
              <br />
            </span>
          ))}
        </p>
        <p>
          <strong>Kontakt:</strong>{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <p>
          <strong>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV:</strong>{" "}
          Toby Bryson, Anschrift wie oben
        </p>
      </section>

      <section>
        <h2>Urheberrecht</h2>
        <p>
          © 2026 Toby Bryson. Der Lernraum soll frei bleiben: Geplant ist, den
          Quellcode unter der EUPL-1.2 und die eigens erstellten Inhalte unter
          CC BY-SA 4.0 zu veröffentlichen. Name und Logo „Lernraum“ sind davon
          ausgenommen. Bis die Lizenzdateien veröffentlicht sind, gilt das
          Urheberrecht.
        </p>
        <p>
          Eingesetzte Open-Source-Software unterliegt den Lizenzbedingungen der
          jeweiligen Projekte. Bilder und Figuren Dritter unterliegen den
          Rechten ihrer Inhaber.
        </p>
      </section>

      <section>
        <h2>Bilder</h2>
        <p>
          Die Tierbilder und Figuren sind Zeichnungen von{" "}
          <a href="https://cocomaterial.com">Coco Material</a>. Sie sind nach
          Angabe der Seite frei nutzbar (CC0).
        </p>
        <p>
          <a href="/animals/QUELLE.md">Herkunft der Tierbilder</a>
          {" · "}
          <a href="/figuren/QUELLE.md">Herkunft der Figuren</a>
        </p>
      </section>

      <section>
        <h2>Software für das Vorlesen</h2>
        <p>
          Der Lernraum liest Texte mit einem Sprachmodell (KittenTTS 2 Nano,
          Apache-2.0) auf dem Gerät vor. Die Lautschrift erzeugt eSpeak NG unter
          der GNU General Public License, Version 3. Der Text verlässt dabei das
          Gerät nicht. In den Einstellungen lässt sich die Lernraum-Stimme je
          Gerät ausschalten; dann lesen nur Stimmen, die auf dem Gerät laufen.
        </p>
        <p>
          <a href="/speech/phonemizer/HINWEISE.md">Herkunft und Lizenzen</a>
          {" · "}
          <a href="/speech/phonemizer/LIZENZ-GPL-3.0.txt">GPL-3.0</a>
          {" · "}
          <a href="/speech/phonemizer/quellen/espeak-ng_1.52.0+dfsg.orig.tar.gz">
            Quellen von eSpeak NG
          </a>
          {" · "}
          <a href="/speech/phonemizer/quellen/build.sh">Build-Skript</a>
        </p>
      </section>

      <section>
        <h2>Hinweis zum Angebot</h2>
        <p>
          Der Lernraum ist ein Bildungsprojekt in Entwicklung. Trotz
          sorgfältiger Prüfung kann keine Gewähr für Vollständigkeit,
          Richtigkeit und dauerhafte Verfügbarkeit übernommen werden.
        </p>
      </section>
    </LegalPage>
  );
}
