import type { Metadata } from "next";
import Link from "next/link";
import { HinweisPage } from "../hinweise-page";

export const metadata: Metadata = { title: "Kurzanleitung für Lehrkräfte" };

/** L25-14: eine Seite für die erste Kollegin, ohne Hilfe des Entwicklers. */
export default function KurzanleitungPage() {
  return (
    <HinweisPage
      eyebrow="Für Lehrkräfte"
      title="Lernraum in fünf Minuten"
      intro="Sie brauchen kein Konto und keine Installation. Ein Gerät mit Browser für Sie, Tablets oder Rechner für die Kinder."
      updated="16. Dezember 2026"
    >
      <section>
        <h2>1. Laufdiktat live, ohne Vorbereitung</h2>
        <ol>
          <li>
            Öffnen Sie auf der Startseite oben rechts den{" "}
            <Link href="/lehrer">Lehrerbereich</Link>.
          </li>
          <li>
            Wählen Sie auf „Start“ Text, Vokabeln oder Rechnen. Rechenaufgaben
            erzeugt der Lernraum auf Knopfdruck.
          </li>
          <li>
            Starten Sie den Raum. Zeigen Sie Raumcode und QR-Code an der Tafel.
          </li>
          <li>
            Die Kinder tippen auf ihrem Gerät auf „Raum“, scannen den QR-Code
            oder geben den Code ein und treten mit einem Tiernamen bei.
          </li>
          <li>
            Im Live-Bild sehen Sie, wer dabei ist und wie weit jedes Kind ist.
          </li>
        </ol>
      </section>

      <section>
        <h2>2. Tafel oder eigenes Gerät</h2>
        <p>
          Beim ersten Öffnen fragt der Lehrerbereich, ob er auf Ihrem eigenen
          Gerät oder auf der Tafel läuft. Auf der Tafel bleiben Klassen und
          Kinderlisten gesperrt. Auf Ihrem eigenen Gerät legen Sie unter
          „Einstellungen“ eine PIN fest; sie schützt dann die Bereiche mit
          Klassen und Namen.
        </p>
      </section>

      <section>
        <h2>3. Klasse anlegen (wenn Sie länger üben)</h2>
        <p>
          Unter „Klassen“ legen Sie eine Klasse an und fügen eine Namensliste
          ein, ein Name pro Zeile, höchstens 40. Verwenden Sie Kürzel oder
          ausgedachte Namen, keine echten Namen. Die Kinder treten per QR-Code
          bei.
        </p>
        <p>
          Teilen sich mehrere Kinder ein Tablet, erzeugen Sie in der Klasse
          einen Gast-QR (90 Minuten gültig). Mit „Gastmodus beenden“, spätestens
          nach 12 Stunden, löscht das Tablet den Gaststand wieder.
        </p>
      </section>

      <section>
        <h2>4. Üben zwischen den Stunden</h2>
        <p>
          Unter „Freigabe an Schüler“ geben Sie Vokabelpakete, Lernwörter und
          Übungskarten per QR-Code auf die Geräte der Kinder. Jedes Kind übt
          dann täglich eine kurze Portion: eigene Fehler, Wiederholungen und
          Neues. Kopfrechnen braucht kein Material.
        </p>
        <p>
          Wie weit ein Kind ist, zeigt es Ihnen auf seinem Gerät: „Mein Stand“,
          dann „Meinen Stand zeigen“. Dort stehen der Schritt in Rechtschreibung
          und Kopfrechnen und das Ergebnis der letzten Übungen.
        </p>
      </section>

      <section>
        <h2>5. Wo die Daten liegen</h2>
        <p>
          Lernstände bleiben auf dem Gerät des Kindes. Ihre eigenen Daten
          sichern Sie unter „Einstellungen“ als Datei. Einzelheiten stehen in
          der <Link href="/datenschutz">Datenschutzerklärung</Link>.
        </p>
      </section>
    </HinweisPage>
  );
}
