import type { Metadata } from "next";
import { HinweisPage } from "../hinweise-page";

export const metadata: Metadata = { title: "Messen und Material" };

/**
 * F30-9 (mit W-4, L21-13, MA-15 und I31-15 als Abschnitt): eine
 * Verweisseite statt Nachbau. Anbieterangaben vor jeder Freigabe prüfen.
 */
export default function MessenUndMaterialPage() {
  return (
    <HinweisPage
      eyebrow="Für Lehrkräfte"
      title="Messen und Material"
      intro="Der Lernraum ist zum Üben da. Für Messung und Fördermaterial gibt es gute, kostenlose Angebote. Hier steht, was wofür passt."
      updated="16. Dezember 2026"
    >
      <section>
        <h2>Lernverlauf messen: Levumi</h2>
        <p>
          Levumi ist eine kostenlose Plattform für Lernverlaufsdiagnostik aus
          einem universitären Forschungsverbund. Kurze Tests gibt es für Lesen,
          Rechtschreibung und Mathematik, für einzelne Kinder und ganze Klassen.{" "}
          <a href="https://www.levumi.de">www.levumi.de</a>
        </p>
        <p>
          So passt es zusammen: Mit Levumi messen, im Lernraum gezielt üben,
          nach vier bis sechs Wochen wieder mit Levumi messen. Der Lernraum
          speichert keine Testergebnisse.
        </p>
      </section>

      <section>
        <h2>Mathematik fördern: PIKAS und „Mathe sicher können“</h2>
        <ul>
          <li>
            <a href="https://pikas.dzlm.de">PIKAS</a>: Unterrichts- und
            Fördermaterial für die Grundschule, vom Deutschen Zentrum für
            Lehrkräftebildung Mathematik (DZLM).
          </li>
          <li>
            <a href="https://mathe-sicher-koennen.dzlm.de">
              Mathe sicher können
            </a>
            : Standortbestimmungen und Fördermaterial für Basiskompetenzen ab
            Klasse 5, ebenfalls vom DZLM.
          </li>
        </ul>
      </section>

      <section>
        <h2>Lesen üben: Lautleseverfahren</h2>
        <p>
          Lautlese-Tandems verbessern die Leseflüssigkeit mit wenig Aufwand.
          Anleitungen und Vorlagen bietet das Portal{" "}
          <a href="https://www.lesen.bayern.de">lesen.bayern.de</a> des ISB.
        </p>
      </section>

      <section>
        <h2>Förderung mit dem Lernraum</h2>
        <p>
          Der Lernraum hilft beim täglichen Üben: kurze Runden, eigene Fehler
          kommen wieder, Vorlesen und Strategie-Tipps. Er ist nicht gedacht als
          Ersatz für sonderpädagogische Förderung oder Diagnostik. Bei Verdacht
          auf LRS, Rechenschwäche oder anderen Förderbedarf ist die
          Sonderpädagogik bzw. der Mobile Sonderpädagogische Dienst die richtige
          Stelle.
        </p>
      </section>
    </HinweisPage>
  );
}
