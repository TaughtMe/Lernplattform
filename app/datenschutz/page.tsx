import type { Metadata } from "next";
import { LegalPage } from "../components/legal-page";

export const metadata: Metadata = { title: "Datenschutzerklärung" };

const CONTACT_EMAIL = "toby.bryson@sksbg.de";

export default function DatenschutzPage() {
  return (
    <LegalPage
      eyebrow="Datenschutz"
      title="Datenschutzerklärung"
      intro="Der Lernraum ist local-first aufgebaut: Persönliche Lernstände bleiben grundsätzlich auf dem verwendeten Gerät."
    >
      <section>
        <h2>1. Verantwortlicher</h2>
        <p>
          Toby Bryson, <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </p>
        <p>
          Der Lernraum wird von einer Privatperson betrieben (siehe Impressum).
          Er ist kostenlos, zeigt keine Werbung und braucht kein Konto.
        </p>
        <p>
          Setzt eine Lehrkraft den Lernraum mit ihrer Klasse ein, ist für diesen
          Einsatz ihre Schule verantwortlich. Für Live-Räume und die Übergabe
          von Paketen handelt der Betreiber dann im Auftrag der Schule; einen
          Vertrag zur Auftragsverarbeitung stellt er auf Anfrage bereit. Die
          Klassenliste mit Namen bleibt auf dem Gerät der Lehrkraft; ob dort
          echte Namen stehen dürfen, entscheidet ihre Schule. Bitte gib keine
          Klarnamen und keine Angaben zu Förderbedarf ein, wenn das nicht
          geklärt ist.
        </p>
      </section>

      <section>
        <h2>2. Zwecke und Rechtsgrundlagen</h2>
        <p>
          Verbindungsdaten werden verarbeitet, um die Anwendung auszuliefern und
          vor Missbrauch zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Live-Räume
          und Paketübergaben dienen dem Üben im Unterricht; Rechtsgrundlage ist
          bei Schulen die Erfüllung ihres Bildungsauftrags (Art. 6 Abs. 1 lit. e
          DSGVO in Verbindung mit dem jeweiligen Schulgesetz) oder eine
          Einwilligung, wenn die Schule sie einholt (Art. 6 Abs. 1 lit. a
          DSGVO).
        </p>
      </section>

      <section>
        <h2>3. Lokale Lern- und Einstellungsdaten</h2>
        <p>
          Lernkarten, Übungsfortschritte und Einstellungen werden im Browser des
          Geräts gespeichert, unter anderem in IndexedDB, Local Storage und
          Session Storage. Sie werden nicht allein durch diese lokale
          Speicherung an den Betreiber übertragen. Beim Löschen der Browserdaten
          können diese Inhalte verloren gehen.
        </p>
        <p>
          Der Service Worker speichert für Offline-Nutzung technisch notwendige
          Seiten und Programmdateien im Browser-Cache. Er enthält keine
          personenbezogene Auswertung und kann über die Browserdaten entfernt
          werden.
        </p>
      </section>

      <section>
        <h2>4. Live-Räume</h2>
        <p>
          Beim Beitritt zu einem Live-Raum verarbeitet der Lernraum einen
          Raumcode, einen Anzeigenamen beziehungsweise eine Stationskennung,
          einen zufälligen Teilnehmertoken sowie pseudonyme Fortschrittsdaten
          einschließlich falsch geschriebener Wörter. Raumzustand und
          Nachrichten werden über Supabase übertragen. Die Zugangsdaten für die
          laufende Sitzung werden zusätzlich im Sitzungsspeicher des Browsers
          gehalten.
        </p>
        <p>
          Bei Mathe-Aufgaben überträgt das Gerät zusätzlich die erste falsche
          Antwort je Aufgabe (höchstens 32 Zeichen) an die Lehrkraft. Sie leitet
          daraus für den CSV-Export auf ihrem Gerät eine Vermutung zur Fehlerart
          ab; die Oberfläche zeigt sie nicht an. Wie die Fehlerzahlen ist die
          Antwort pseudonym und gehört nur zum Raum: Ein Raum schließt
          spätestens 120 Minuten nach dem Öffnen, bei Inaktivität nach drei
          Stunden. Der Server löscht ihn mit allen Fortschrittsdaten, wenn sein
          Ende 24 Stunden zurückliegt. Bei Text und Vokabeln werden keine
          Antworten übertragen.
        </p>
        <p>
          Als Anzeigename dient ein Tier aus einer festen Liste mit Nummer;
          andere Eingaben verwirft der Server. Echte Namen und Angaben zu
          Förderbedarf oder Lese-Rechtschreib-Schwierigkeiten werden nicht an
          den Server übertragen. Zum Schutz vor zu vielen Anfragen speichert der
          Server die IP-Adresse nur als Prüfwert (Hash) und löscht ihn nach
          einem Tag.
        </p>
      </section>

      <section>
        <h2>5. Übergabe von Vokabelpaketen über Supabase</h2>
        <p>
          Lehrkräfte können Vokabelpakete per QR-Code oder Übergabecode auf die
          Geräte von Schülerinnen und Schülern geben. Dazu wird das Paket
          (Vokabelkarten mit Begriffen, Übersetzungen und Sprachangaben) im
          Browser der Lehrkraft verschlüsselt und als verschlüsselter Datensatz
          bei Supabase abgelegt. Der Server speichert das verschlüsselte Paket
          und die Zugangsschlüssel nur als Prüfwerte (Hashes). Der Schlüssel zum
          Entschlüsseln steckt im QR-Code beziehungsweise im Übergabecode, den
          die Lehrkraft weitergibt. Das Paket wird für höchstens 24 Stunden
          vorgehalten und danach gelöscht. Wer den QR-Code oder den Code kennt,
          kann das Paket in dieser Zeit abrufen; deshalb sollten sie nur an die
          vorgesehene Gruppe weitergegeben werden.
        </p>
      </section>

      <section>
        <h2>6. Sprachausgabe</h2>
        <p>
          Das Vorlesen läuft auf dem Gerät: mit der Lernraum-Stimme (ein
          Sprachmodell, das im Browser rechnet) oder mit Stimmen, die auf dem
          Gerät installiert sind. Der vorzulesende Text verlässt das Gerät dabei
          nicht. Online-Stimmen von Browser- oder Geräteherstellern nutzt der
          Lernraum nicht.
        </p>
      </section>

      <section>
        <h2>7. Hosting und technisch notwendige Verbindungsdaten</h2>
        <p>
          Die Anwendung wird über Cloudflare bereitgestellt; Live-Funktionen
          nutzen Supabase. Beim Aufruf verarbeiten diese Anbieter technisch
          notwendige Verbindungsdaten wie IP-Adresse, Zeitpunkt, angeforderte
          Ressource und Browserinformationen, um die Anwendung auszuliefern und
          abzusichern.
        </p>
        <p>
          Die Datenbank von Supabase steht in der EU (Irland). Supabase Inc. und
          Cloudflare Inc. haben ihren Sitz in den USA. Mit beiden besteht ein
          Vertrag zur Auftragsverarbeitung (Data Processing Addendum) als Teil
          ihrer Nutzungsbedingungen; Übermittlungen in die USA sind über
          Standardvertragsklauseln der EU-Kommission und das EU-US Data Privacy
          Framework abgesichert.
        </p>
      </section>

      <section>
        <h2>8. Kamera</h2>
        <p>
          Der QR-Scanner greift erst nach ausdrücklicher Freigabe auf die
          Gerätekamera zu. Die Bilder werden lokal im Browser ausgewertet und
          nicht als Bilddateien gespeichert oder übertragen.
        </p>
      </section>

      <section>
        <h2>9. Cookies und Reichweitenmessung</h2>
        <p>
          Der Lernraum setzt keine Werbe- oder Tracking-Cookies ein und nutzt
          kein eigenes Analysewerkzeug. Technisch notwendige Speicherungen für
          Darstellung, Offline-Funktion, Geräte-Abgleich und Lernfortschritt
          bleiben davon unberührt.
        </p>
      </section>

      <section>
        <h2>10. Optionaler Geräte-Abgleich für Lehrkräfte</h2>
        <p>
          Lehrkräfte können ihre Daten (Material, Aufgaben, Klassen und
          wahlweise Schülerliste, Ergebnisse und Schlüssel) zwischen ihren
          eigenen Geräten abgleichen. Die Daten liegen dabei in einem
          Cloud-Speicher, den die Lehrkraft selbst wählt (WebDAV oder Microsoft
          OneDrive; Google Drive ist derzeit abgeschaltet) und der keinen
          Zugriff durch den Lernraum-Betreiber ermöglicht. Die Lehrkraft
          entscheidet über Anbieter und Umfang und ist für die Übertragung
          verantwortlich; wir empfehlen, die Datei mit einem Passwort zu
          verschlüsseln, sobald Daten von Kindern enthalten sind. Ohne
          Einrichtung findet kein Abgleich statt.
        </p>
      </section>

      <section>
        <h2>11. Rechte betroffener Personen</h2>
        <p>
          Betroffene Personen können im Rahmen der gesetzlichen Voraussetzungen
          Auskunft, Berichtigung, Löschung, Einschränkung oder Widerspruch
          verlangen und sich bei einer Datenschutzaufsichtsbehörde beschweren.
          Anfragen können an{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> gerichtet
          werden.
        </p>
      </section>
    </LegalPage>
  );
}
