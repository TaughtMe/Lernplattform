import type { Metadata } from "next";
import Link from "next/link";
import { HinweisPage } from "../hinweise-page";

export const metadata: Metadata = { title: "Lernraum für die Schulleitung" };

/**
 * L25-14: eine Seite für Schulleitungen. Bewusst ohne Aussagen wie
 * „DSGVO-konform“ oder „schulfreigegeben“ (RL-13); Rechtliches steht in
 * Datenschutzerklärung und Impressum.
 */
export default function SchulleitungPage() {
  return (
    <HinweisPage
      eyebrow="Für die Schulleitung"
      title="Was der Lernraum ist und was nicht"
      intro="Eine Seite zum Weitergeben: was Kinder damit tun, wer ihn betreibt, wo Daten liegen und was die Schule entscheidet."
      updated="16. Dezember 2026"
    >
      <section>
        <h2>Was Kinder damit tun</h2>
        <p>
          Der Lernraum ist eine Web-App zum Üben: Lernwörter und
          Rechtschreibung, Vokabeln, Kopfrechnen, Abschreiben und
          Zehn-Finger-Tippen. Er läuft im Browser, ohne Installation und ohne
          Konten für Kinder. Er ist kostenlos und zeigt keine Werbung.
        </p>
      </section>

      <section>
        <h2>Wer ihn betreibt</h2>
        <p>
          Eine Lehrkraft betreibt den Lernraum privat, nicht im Auftrag einer
          Schule oder eines Schulträgers. Er ist in einer Beta-Phase und wird in
          einzelnen Klassen erprobt. Eine Behörde hat ihn nicht geprüft.
          Kontakt: siehe <Link href="/impressum">Impressum</Link>.
        </p>
      </section>

      <section>
        <h2>Wo Daten liegen</h2>
        <ul>
          <li>
            Lernstände bleiben im Browser des Geräts, auf dem das Kind übt.
          </li>
          <li>
            Im Live-Raum laufen während der Stunde der gewählte Tiername und die
            Antworten über einen Server in der EU. Der Raum wird 24 Stunden nach
            seinem Ende gelöscht.
          </li>
          <li>
            Im Raum geben Kinder keine Namen ein; sie wählen einen Tiernamen.
            Ihr Tintenwesen und dessen Name bleiben auf dem Gerät.
          </li>
        </ul>
        <p>
          Einzelheiten, auch zur Auftragsverarbeitung, stehen in der{" "}
          <Link href="/datenschutz">Datenschutzerklärung</Link>.
        </p>
      </section>

      <section>
        <h2>Was die Schule entscheidet</h2>
        <p>
          Ob der Lernraum im Unterricht eingesetzt wird, entscheidet die Schule.
          Sinnvoll vorher: die oder den Datenschutzbeauftragten informieren, die
          Eltern kurz unterrichten und in Klassenlisten Kürzel statt echter
          Namen verwenden.
        </p>
      </section>

      <section>
        <h2>Was der Lernraum nicht ist</h2>
        <p>
          Er gibt keine Noten, misst keinen Förderbedarf und ersetzt keine
          Diagnostik. „Sicher“ heißt im Lernraum nur: an mehreren Tagen ohne
          Hilfe richtig. Für Messung und Fördermaterial verweisen wir auf{" "}
          <Link href="/hinweise/messen-und-material">Messen und Material</Link>.
        </p>
      </section>
    </HinweisPage>
  );
}
