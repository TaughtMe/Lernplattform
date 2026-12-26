---
tags:
  - lernplattform
  - entscheidungsprotokoll
  - qr-synchronisation
  - klassenranking
  - gamification
status: beschlossen
stand: 2026-11-14
umsetzungsstand: Implementiert
audit: "[[Lernraum – Gesamtaudit – 2026-10-19]]"
---

# Entscheidungsprotokoll

> **Umsetzungsstand laut Gesamtaudit vom 19./20.10.2026: Implementiert.** Gültigkeit und Umsetzungsstand jeder Entscheidung stehen im neuen [[Entscheidungsindex]]. **Entscheidung 53** (Geräte-Abgleich der Lehrkraft) ist am 14.11.2026 aus `docs/cloud-sync.md` nachgetragen. Die Einträge 60 bis 76 stammen aus den Antworten des Entwicklers vom 10. bis 12.11.2026 (`docs/vision/01-planung.md`, Abschnitt 4) und den vorbereiteten Entwürfen in [[../25 - Vision/Offene Entscheidungen|Offene Entscheidungen]]. Details: [[../21 - Qualitätsgrundlage und Freigabe/Lernraum – Gesamtaudit – 2026-10-19|Gesamtaudit 2026-10-19]].


## Klassenmodus, Ranking und QR-Synchronisation – 12. August 2026

Dieses Protokoll hält die gemeinsam beschlossenen Architekturentscheidungen fest. Die fachlichen Details stehen weiterhin in den verlinkten Kapiteln; hier wird dokumentiert, **was** übernommen wird und **warum**.

## 1. Gemeinsame App und Rollen

**Beschlossen:** Lehrer und Schüler verwenden dieselbe Anwendung. Die Rolle entsteht nicht durch unterschiedliche App-Versionen, sondern durch getrennte lokale Arbeitsbereiche und Berechtigungen.

- Ein Schülergerät kann einen privaten Lernbereich und eine oder mehrere Klassenmitgliedschaften anzeigen.
- Ein Klassen-QR schaltet nur die von der Lehrkraft freigegebenen Schülerfunktionen, Inhalte und Übungen frei.
- Das Verlassen eines Klassenmodus erteilt niemals Lehrerrechte.
- Der Lehrerbereich benötigt eine eigene Authentifizierung, beispielsweise Lehrerlogin, Passkey oder lokale Lehrer-PIN. Diese Annahme wird durch Entscheidung 43 für die lokale Einzelplatzphase ersetzt.
- Schülergeräte zeigen den Lehrerbereich nicht als frei zugänglichen Moduswechsel an. Diese Annahme wird durch Entscheidung 43 für die lokale Einzelplatzphase ersetzt.
- Persönliche Schülerdaten, Klasseninhalte und Lehrerdaten werden lokal getrennt gespeichert.

Siehe [[../01 - Plattform und Navigation/Anwendung|Plattform und Navigation]] und [[../13 - Datenschutz und Rollen/Anwendung|Datenschutz und Rollen]].

## 2. Local-first und drei getrennte Datenflüsse

**Beschlossen:** Die vollständige persönliche Lernhistorie bleibt grundsätzlich auf dem Schülergerät.

Es werden drei voneinander getrennte Datenflüsse verwendet:

1. **Persönlicher Lernstand:** lokal auf dem Schülergerät; enthält Vokabeln, Antworten, Fehler, Boxstände, Fälligkeiten und Lernhistorie.
2. **Optionale persönliche Sicherung:** freiwillige Sicherung für Gerätewechsel und geräteübergreifende Nutzung in ein lokales Verzeichnis, zu Google Drive oder Microsoft OneDrive sowie in ein frei konfigurierbares WebDAV-Ziel wie Nextcloud oder ownCloud; zusätzliche Dateiverschlüsselung bleibt optional und die Lehrkraft erhält keinen Zugriff. Die Plattform stellt nur die Schnittstelle bereit. Der Nutzer beziehungsweise die zuständige Schule verantwortet Anbieterwahl, Kontoschutz, Aufbewahrung und das bewusste Teilen sensibler Daten; die Plattform verantwortet weiterhin die sichere, transparente und auf minimale Berechtigungen begrenzte technische Anbindung.
3. **Klassenbeitrag:** bewusst erzeugter, stark reduzierter QR-Leistungsbrief für Ranking und Abgabeprotokoll.

Eine permanente Schüler-Lehrer-Synchronisation über Supabase oder ein anderes Backend ist für Version 1 nicht vorgesehen. Das Lehrergerät speichert keine vollständige Kopie der Schüler-Lernstände.

Siehe [[../12 - Inhaltsübertragung und Synchronisation/Anwendung|Inhaltsübertragung und Synchronisation]] und [[../14 - Lokale Daten, Export und Cloud-Backup/Anwendung|Lokale Daten, Export und Cloud-Backup]].

## 3. Individuelle Klasseneinschreibung

**Beschlossen:** Die Lehrkraft legt ihre Klasse lokal an und erzeugt für jeden Schüler einen individuellen Einschreibungs-QR-Code.

- Jeder Schüler erhält vor der ersten Kopplung eine feste pseudonyme Mitgliedschafts-ID.
- Die Lehrkraft kann dieser ID ausschließlich lokal einen Klarnamen oder Alias zuordnen.
- Der QR-Code enthält keine Hardwarekennung und verwendet kein Geräte-Fingerprinting.
- Wiederholtes Scannen desselben Einschreibungs-QR-Codes erzeugt kein neues Schülerprofil.
- Beim ersten gültigen Leistungsbrief wird die Mitgliedschaft an den Schlüssel des Schülergeräts gebunden.
- Ein Ersatz- oder Zweitgerät erfordert eine ausdrückliche Bestätigung durch die Lehrkraft.
- Ein Gerätewechsel kann später über eine persönliche Sicherung oder einen geregelten Übertragungsprozess erfolgen.

Damit werden doppelte Schülerprofile vermieden, ohne Geräte dauerhaft technisch identifizieren zu müssen.

## 4. QR-Leistungsbrief

**Beschlossen:** Rankingbeiträge werden als kleiner, verschlüsselter und signierter QR-Leistungsbrief übertragen.

Der QR-Leistungsbrief enthält nur die für den festgelegten Zweck erforderlichen Werte:

- Formatversion
- Klassen- und Mitgliedschafts-ID
- Turnus- oder Aufgabenpaket-ID
- Berichtszeitraum
- fortlaufende Standnummer
- Paket-ID beziehungsweise Paket-Hash
- aggregierte Rankingwerte, etwa Lernrunden, Tagesziele, Verbesserungs- und Wochenpunkte
- digitale Signatur

Nicht standardmäßig übertragen werden vollständige Antworten, einzelne Tippfehler, private Inhalte oder die gesamte Lernhistorie.

Für Rankingbeiträge wird ein vollständiger kleiner Zwischenstand statt eines bestätigungspflichtigen Deltas verwendet. Das Lehrergerät übernimmt nur eine höhere Standnummer. Derselbe QR-Code darf deshalb gefahrlos erneut gezeigt werden.

## 5. Air-Gap ohne Rückkanal

**Beschlossen:** Die QR-Übertragung funktioniert ohne Netzwerkverbindung zwischen Schüler- und Lehrergerät.

- Das Schülergerät kann technisch nicht erkennen, ob der Code gelesen wurde.
- Der QR-Code bleibt ruhig sichtbar, bis der Schüler ihn selbst schließt.
- Das Schülergerät zeigt keine fingierte Erfolgsanimation und keinen falschen Haken.
- Die Scanbestätigung erscheint ausschließlich auf dem Lehrergerät.
- Ein zusätzlicher Bestätigungs-QR vom Lehrer- zum Schülergerät wird wegen des langsamen Gerätewechsels nicht verwendet.

## 6. Fortlaufender Scanmodus und Klassenbriefkasten

**Beschlossen:** Die Lehrkraft scannt Codes in einem fortlaufenden Modus ohne einzelnen Bestätigungsdialog.

Nach jedem Scan zeigt das Lehrergerät:

- kurzen Ton oder Vibration
- grünen Rahmen bei gültiger Übernahme
- lokalen Namen oder Alias
- neuen, doppelten, veralteten, ungültigen oder klassenfremden Status

Für jeden Turnus oder jedes Aufgabenpaket führt das Lehrergerät ein lokales Abgabeprotokoll:

```text
Klassenbriefkasten · 18 von 26 abgegeben

✓ Anna      abgegeben
✓ Ben       abgegeben
○ Clara     ausstehend
○ David     ausstehend
```

Minimal gespeichert werden Mitgliedschaft, Turnus, höchste Standnummer, Paketnachweis, Eingangszeitpunkt und Status. Die Lehrkraft kann fehlende Abgaben filtern, einen Turnus abschließen und das Protokoll nach einer festgelegten Frist löschen.

Siehe [[../04 - Lehrer-Cockpit/Anwendung|Lehrer-Cockpit]] und [[../11 - QR-Auswertung und Visualisierung/Anwendung|QR-Auswertung und Visualisierung]].

## 7. Klassenranking

**Beschlossen:** Das Ranking wird lokal auf dem Lehrergerät berechnet und gespeichert. Schüler liefern nur die freigegebenen aggregierten Beiträge.

Das Ranking soll Fleiß und Entwicklung fördern, insbesondere:

- regelmäßige sinnvolle Lernrunden
- erreichte Tagesziele
- persönliche Verbesserungen
- früher falsche Inhalte später richtig lösen
- gemeinsame Klassen- und Hausziele

Geschwindigkeit, reine absolute Leistung und unbegrenztes Punktesammeln werden nicht bevorzugt. Vorgesehen sind Tageslimits, Wochenzeiträume, Aliasnamen und vorzugsweise Teamwerte oder positive Entwicklungen statt einer öffentlichen Rangliste vom stärksten bis zum schwächsten Schüler.

Lokal erzeugte Werte bleiben technisch manipulierbar. Das Ranking dient deshalb der Motivation und ist kein belastbarer Nachweis für benotete Leistungen.

Siehe [[../10 - Häuser, Punkte und Motivation/Anwendung|Häuser, Punkte und Motivation]].

## 8. QR-Formate

**Beschlossen:**

- Ein einzelner statischer QR-Code ist der Standard für Rankingbeiträge und kleine Zwischenstände.
- Größere Lernhistorien können später über animierte QR-Codes übertragen werden.
- Ein 2×2-Mehrfachcode kann später als experimenteller Schnellmodus geprüft werden.
- 4×4-Mehrfachcodes gehören nicht zum ersten produktiven Umfang.
- Ein eigener Partikelcode nach dem Vorbild der Apple-Watch-Kopplung wird nicht entwickelt.
- Eine äußere Animation darf den QR-Code optisch begleiten, darf aber keinen erfolgreichen Scan vortäuschen oder die Lesbarkeit beeinträchtigen.

## 9. Datenschutzentscheidungen

**Beschlossen:** Datenschutz wird durch Datenminimierung und technische Trennung umgesetzt, nicht durch den Versuch, Personenbezug zu umgehen.

- Pseudonyme Mitgliedschaften bleiben personenbezogen, sobald die Lehrkraft sie lokal zuordnen kann.
- Klarnamen und Zuordnungstabellen bleiben ausschließlich auf dem geschützten Lehrergerät.
- Keine Hardwarekennung und kein Browser-Fingerprinting.
- Keine automatische Cloudübertragung von Klassenbeiträgen in Version 1.
- Löschfristen, Export und manuelles Löschen werden vorgesehen.
- Vor einem Schuleinsatz müssen Zweck, Rechtsgrundlage, Informationspflichten und organisatorische Zuständigkeiten geprüft werden.

## 10. Bewusst nicht übernommen

- permanente Echtzeit-Synchronisation aller Schüleraktivitäten mit einem Backend
- vollständige Lernhistorie auf dem Lehrergerät
- allgemeiner Klassen-QR als Erzeuger beliebig vieler unkontrollierter Schülerprofile
- automatisch zugänglicher Lehrerbereich auf gemeinsam genutzten, ungeschützten Geräteprofilen
- verpflichtender Rückbestätigungs-QR nach jeder Abgabe
- eigener Partikel-, Farb- oder 3D-Code für Version 1
- öffentliche vollständige Rangliste aller Schüler nach absoluter Leistung

## 11. Noch offen

- optionale lokale Sperre oder Kontotrennung bei späterer Mehrbenutzer- beziehungsweise Gemeinschaftsgerätenutzung
- konkrete Löschfristen für Klassenlisten, Ranking und Abgabeprotokolle
- verbindliche Zusammensetzung und Begrenzung der Rankingpunkte
- Verfahren für freiwillige Nichtteilnahme ohne Nachteil
- genauer Ablauf beim Ersatz- oder Zweitgerät
- Datenformat und Fragmentierung animierter QR-Codes
- schulrechtliche und organisatorische Freigabe vor produktivem Einsatz
- Markenfiguren (`public/figuren/`, `src/domain/figures.ts`): vom Entwickler am 12.11.2026 ausdrücklich zurückgestellt. Er klärt selbst, was die Freigabe der Zeichnungen durch Coco Material (CC0) bedeutet; bis dahin bleiben die Figuren unverändert. Offen ist, ob CC0 neben der Zeichnung auch Marken- und Figurenrechte der Rechteinhaber abdeckt (Hinweis von Claude, `docs/vision/01-planung.md`, Abschnitt 4). Nicht entschieden.

Die daraus abgeleiteten Umsetzungsschritte stehen in [[../18 - Aufgabenübersicht/Anwendung|Aufgabenübersicht]].

## 12. Geräteübergreifende Entwicklung – 12. August 2026

**Beschlossen:** Lernraum wird von Beginn an mobile-first für Smartphones, Tablets, Chromebooks, Notebooks und Desktopgeräte entwickelt. Eine nachträgliche separate Mobilversion ist nicht vorgesehen.

- Gemeinsame responsive Komponenten werden im Plattformkern gepflegt.
- Jede neue Funktion muss Touch, Maus, Tastatur, Hoch- und Querformat berücksichtigen.
- Smartphones werden ab 320 CSS-Pixel Breite unterstützt.
- Touch-Ziele, Safe Areas und Bildschirmtastatur dürfen keine zentralen Aktionen verdecken.
- Die Abnahme umfasst iOS Safari, Android Chrome sowie die verbreiteten Desktop-Browser.
- Laufdiktat und LernBox verwenden dieselben Navigations-, Layout- und Geräteprinzipien.

Die konkrete Testmatrix steht zusätzlich in `docs/device-support.md` des Projektrepositories.

## 13. Qualitätskontrolle als Entwicklungsbestandteil – 12. August 2026

**Beschlossen:** Qualitätssicherung wird nicht erst vor der Veröffentlichung ergänzt. Jede Funktion erhält fachliche, technische, gerätebezogene, barrierebezogene, sicherheitsbezogene und datenschutzbezogene Abnahmekriterien.

- Ein erfolgreicher Build allein reicht nicht für eine Freigabe.
- Datenverlust, Migration, Offlinebetrieb, Wiederherstellung und fehlerhafte Eingaben gehören zu den regulären Testfällen.
- Größere Meilensteine erhalten einen kurzen Qualitätsbericht und eine ausdrückliche Freigabestufe.
- Pilotbetrieb erfolgt begrenzt, mit Sicherungsmöglichkeit, Rückfallplan und dokumentierten Einschränkungen.
- Automatisierte Prüfungen werden durch reale Geräte-, Browser- und Nutzertests ergänzt.
- Pädagogische Regeln werden anhand konkreter Beispiele und nicht nur anhand technischer Funktion geprüft.

Die vollständige Definition of Done und Prüfstrategie steht unter [[../21 - Qualitätsgrundlage und Freigabe/Anwendung|Qualitätsgrundlage und Freigabe]].

## 14. Technischer Qualitäts- und Bibliotheksstandard – 12. August 2026

**Beschlossen:** Nutzerfreundlichkeit, pädagogische Regeln, Barrierefreiheit, Datenintegrität und Gerätekompatibilität werden durch verbindliche Coding-Regeln und automatische Quality Gates abgesichert.

- Fachlogik bleibt framework-unabhängiges, streng typisiertes TypeScript.
- Zod validiert alle Daten an Systemgrenzen; Dexie kapselt später den lokalen IndexedDB-Speicher.
- Vitest, Testing Library und fast-check prüfen Beispiele, reale Interaktionen und generierte Grenzfälle.
- Playwright testet Chromium, Firefox, WebKit sowie Mobil- und Tabletprofile.
- axe-core ergänzt Browserprüfungen um automatische WCAG-A/AA-Kontrollen.
- ESLint verhindert unzulässige Abhängigkeiten des fachlichen Kerns auf React oder Next.
- GitHub Actions führt den vollständigen Qualitätscheck automatisch aus.
- React Aria Components wird nur für komplexe Widgets eingesetzt; natives HTML bleibt der Standard.
- Neue Bibliotheken benötigen einen konkreten Qualitätsnutzen und eine Architekturbegründung.

Bekannte, nicht sofort behebbare Abhängigkeitsrisiken werden mit Reichweite, Gegenmaßnahme und Neubewertung dokumentiert.

## 15. Erster vertikaler Lernweg – 12. August 2026

**Beschlossen und umgesetzt:** Neue Lernfunktionen werden zunächst als kleine vollständige Abläufe gebaut. Der erste Durchstich öffnet ein versioniertes Beispiel-Lernpaket, lässt eine Vokabel beantworten, speichert ein unveränderliches Lernereignis lokal in IndexedDB und zeigt daraus den Lernstand an.

- Die Fachlogik für Antwortprüfung und Fortschritt bleibt unabhängig von React und Dexie.
- Die Oberfläche greift nur über ein typisiertes Repository auf den lokalen Speicher zu.
- Richtige und falsche Versuche werden gespeichert; ein Fehler verschwindet nicht als scheinbar leerer Lernstand.
- Der Lernstand bleibt nach einem Neuladen auf demselben Gerät erhalten.
- Der Ablauf dient als Integrationsmuster für LernBox und Laufdiktat, ohne deren wechselnde Oberflächen vorwegzunehmen.
- Browser-, Mobil-, Mindestbreiten- und Barrierefreiheitstests gehören zur Abnahme dieses Durchstichs.

## 16. Schülereinstieg, freies Üben und Klassenarbeitsraum – 12. August 2026

**Beschlossen:** Nach einem sauberen Schülereinstieg werden Klassen und freies Üben getrennt angeboten. Freies Üben enthält alle verfügbaren Grundfunktionen zur freien Auswahl und bleibt persönlich. Eine Klasse kann technisch alle Module aufnehmen; die erstellende Lehrkraft entscheidet jedoch pro Klasse, welche Module sichtbar und nutzbar sind.

Innerhalb der Klasse bündelt **Heute üben** fällige Inhalte sowie durch Fehler oder die Lehrkraft aktivierte Wiederholungen. **Aufgaben** zeigt sämtliche veröffentlichten Arbeitsaufträge. Lernereignisse aus beiden Klassenbereichen können einen ausdrücklichen rankingfähigen Klassenkontext tragen. Persönliche LernBox und freies Üben werden nicht automatisch geteilt.

## 17. Reduzierte Hauptseite und getrennte Einstiege – 12. August 2026

**Beschlossen:** Die Hauptseite enthält zentral nur **Mein Lernraum**, **Freies Üben** und darunter den Code-Beitritt. Öffentliche Beispielgruppen sowie direkte Einstiege zu Duell und Haus werden entfernt. Mein Lernraum listet ausschließlich alle Klassen und bietet erneut den Code-Beitritt. Für die Aufbauphase bleiben Deutsch, Mathematik, Vokabeln und Tipptraining aktiv; die spätere Lehrer-Konfiguration schränkt sie pro Klasse ein.

## 18. Lokale Lehrer-Konfiguration vor Veröffentlichung – 12. August 2026

**Beschlossen:** Modulfreigaben werden zunächst im getrennten lokalen Lehrerbereich bearbeitet und dort gespeichert. Eine Schülervorschau zeigt die beabsichtigte Sichtbarkeit, verändert aber noch nicht direkt den Schülerbereich. Erst eine bewusste spätere Veröffentlichung erzeugt ein versioniertes Klassenpaket für Schülergeräte. So bleibt die technische Trennung zwischen Lehrer- und Schülerdaten erhalten.

## 19. Übungsplattform statt allgemeiner Aufgabenplanung – 12. August 2026

**Beschlossen:** Der Kern des Lernraums ist selbstständiges Üben und Wiederholen. Die Lehrkraft erstellt im Normalfall keine freien Aufgabenpakete, sondern aktiviert pro Klasse die benötigten Übungsbereiche und sieht datensparsam, was bearbeitet wurde. **Heute üben** entsteht aus Fälligkeiten, Fehlern und passenden Wiederholungsregeln. Nur fachlich definierte Angebote wie Schreibtrainings in Deutsch können später als strukturierte Trainingspakete gezielt freigeschaltet werden. Ein allgemeiner Aufgabenplaner gehört nicht zum Plattformkern.

## 20. Leitner-Fälligkeiten werden aus Ereignissen abgeleitet – 12. August 2026

**Beschlossen:** Boxstand und nächste Wiederholung werden aus der unveränderlichen lokalen Lernhistorie berechnet und nicht als konkurrierender Zustand doppelt gespeichert. Bedeutung und Schreiben bleiben getrennt. Fehler werden sofort wiederholbar, eine spätere richtige Lösung schließt den Fehler ohne direkten Aufstieg, Hilfen verhindern den Aufstieg und pro Runde ist höchstens ein Aufstieg möglich. Die erste Intervallstaffel 1 / 3 / 7 / 14 / 30 Tage ist eine zentrale, vorläufige Ausgangsbasis und muss pädagogisch erprobt werden.

## 21. Sichtbare Lernbox und plattformweites Theme – 12. August 2026

**Beschlossen:** Lernraum übernimmt das erprobte visuelle Fünf-Boxen-Muster und die Theme-Grundstruktur aus LernBoxV2. Die fachlichen Regeln des Lernraums bleiben dabei maßgeblich. Bedeutung und Schreiben werden als zwei getrennte Fächerreihen sichtbar, statt den Boxstand nur als Textwert zu nennen. Hell, Dunkel und System werden als semantische, lokal gespeicherte Plattformgrundlage umgesetzt und gehören ab jetzt zur Abnahme jeder neuen Oberfläche.

## 22. Dunkelmodus als warmes Anthrazit – 12. August 2026

**Beschlossen:** Der Dunkelmodus behält dieselbe zurückhaltende Flächenhierarchie wie der Lightmode. Hintergrund und neutrale Karten liegen farblich eng beieinander; große braune oder stark eingefärbte Flächen entfallen. Lernraum und freies Üben behalten ihre Unterscheidung durch äußerst subtile Rot- beziehungsweise Türkistönung. Header, Tags, Konturen, Schatten sowie Coral und Teal folgen den in der Designgrundlage dokumentierten Darkmode-Tokens.

## 23. LernBox-Sitzung statt Ein-Karten-Demo – 12. August 2026

**Beschlossen:** Die Vokabelansicht übernimmt aus LernBoxV2 die Sitzungsstruktur mit fälliger Kartenauswahl, Restanzeige, zwei Abfragerichtungen, Schreibmodus, Aufdecken mit Selbstbewertung und Abschluss. Es wird kein zweiter Karten- oder Boxstand aus LernBoxV2 übernommen. Jede Bewertung erzeugt ein gemeinsames Lernraum-Ereignis; daraus werden Bedeutung, Schreiben und Fälligkeit weiterhin abgeleitet. Aufdecken gilt als schwächerer Nachweis, bewertet kein Schreiben und führt wegen der sichtbaren Lösung nicht zum regulären Boxaufstieg.

## 24. LernBoxV2 und Laufdiktat werden integriert, nicht nachgebaut – 12. August 2026

**Beschlossen:** LernBoxV2 und Laufdiktat sind vollständig funktionsfähige Quellanwendungen. Ihre Fachlogik, Bedienabläufe, Komponenten und Tests werden in den Lernraum übernommen. Der Lernraum erfindet vorhandene Funktionen nicht neu, sondern ergänzt ausschließlich die gemeinsame Plattformhülle, Klassenfreigaben, Identitätszuordnung und Ergebnisübergabe.

Der zuvor beschriebene Ansatz, nur Oberflächenmuster oder einzelne Sitzungsstrukturen zu übernehmen, ist damit überholt. Dies betrifft insbesondere die Entscheidungen 20, 21 und 23, soweit dort eigenständige Lernraum-Regeln an die Stelle des vorhandenen LernBox-Verhaltens gesetzt wurden. Abweichungen vom jeweiligen Quellmodul müssen künftig ausdrücklich begründet und getestet werden. Als abgeglichene Ausgangsstände gelten LernBoxV2 `64051b6` und Laufdiktat `6c2ade4`.

## 25. LernBoxV2 als isoliert gebautes Quellmodul – 12. August 2026

**Beschlossen:** Die vollständige LernBoxV2-Quelle liegt im Lernraum unter `integrations/lernbox` und wird bei Entwicklung und Produktion automatisch mitgebaut. Sie läuft unter einem eigenen Pfad und behält dadurch ihre Dexie-Datenbank, internen Routen, PWA-Funktionen und vollständigen Bedienabläufe. Der Lernraum stellt außen den persönlichen Einstieg, Rücknavigation und die gemeinsame Theme-Präferenz bereit.

Diese erste Integration verändert keine fachlichen LernBox-Regeln. Die noch ausstehende Verbindung zu Klassenfreigaben und gemeinsamen Ergebnissen erfolgt über Adapter an den Modulgrenzen. Ein Browsertest erstellt und öffnet eine persönliche Lernbox in der eingebetteten Originalanwendung; die Einbettung gehört außerdem zur gemeinsamen Barrierefreiheits- und Gerätematrix.

## 26. LernBox und Laufdiktat als native Bestandteile – 13. August 2026

**Beschlossen:** Die Quellrepositories dienen als geprüfte Code- und Fachreferenz. Geeignete Fachlogik, Lernabläufe und Tests werden gezielt in die gemeinsame Lernraum-Architektur übernommen. Die Anwendungen werden nicht als getrennte PWAs, iframes oder vollständige App-Hüllen eingebettet.

- LernBox und Laufdiktat verwenden die globale Lernraum-Navigation, das gemeinsame responsive Theme und gemeinsame Datenbereiche.
- Eigene Router, PWA-Manifeste, Service Worker und allgemeine Theme- oder App-Einstellungen der Quellanwendungen werden nicht übernommen.
- Die ursprünglichen Leitner-Regeln der LernBox bleiben als framework-unabhängige Fachlogik erhalten und werden durch Tests gegen unbeabsichtigte Abweichungen geschützt.
- Fehler aus dem Laufdiktat werden über einen versionierten, dublettenfreien Adapter in die persönliche LernBox übergeben und dort sofort fällig.
- Upstream-Änderungen werden weiterhin commitgenau geprüft, aber nur als passende Änderungen in den gemeinsamen Lernraum portiert.

Diese Entscheidung ersetzt Entscheidung 25 vollständig und präzisiert Entscheidung 24. „Integrieren“ bedeutet die gezielte Wiederverwendung vorhandenen Codes innerhalb einer Anwendung, nicht den Betrieb einer PWA innerhalb der Lernraum-PWA.

## 27. Laufdiktat beginnt als persönlicher nativer Vertikalschnitt – 13. August 2026

**Beschlossen und umgesetzt:** Die Laufdiktat-Integration beginnt mit einem vollständigen persönlichen Lernweg im Deutschbereich. Dieser Schritt portiert die bereits geprüften reinen Fachfunktionen aus Laufdiktat `6c2ade4` und verbindet sie direkt mit der gemeinsamen LernBox, bevor Realtime und Lehrersteuerung folgen.

- Text- und Vokabelrunden verwenden den Ablauf Ansehen, Verdecken, Schreiben, Rückmeldung und Abschluss.
- Klassisches Laufdiktat und freies Üben mit deterministischen, stufenweisen Tipps bleiben unterscheidbar.
- Vokabeln unterstützen Alternativantworten und beide festen sowie die gemischte Abfragerichtung.
- Die Auswahl **alle / nur fehlerhafte / keine übernehmen** wirkt über `LearningBundleV1` auf die gemeinsame persönliche LernBox.
- Textfehler werden noch nicht vorschnell als normale Vokabeln gespeichert; dafür folgt der im Vault geplante Lernobjekttyp Lernwort.
- Live-Raum, Lehrer-Dashboard, Stationen und Battle bleiben nachfolgende Integrationsschritte und erhalten keine zweite App-Hülle.

## 28. Fachfunktionen vor Rollen- und Plattformbetrieb – 13. August 2026

**Beschlossen:** Die nächste Aufbauphase macht zunächst mehr der im Vault beschriebenen fachlichen Lernwege als zusammenhängende, lokal überprüfbare Funktionsprototypen sichtbar. Schülerkonten, Lehrerrollen, Klassenveröffentlichung, Ranking und Synchronisation werden in dieser Phase nicht vorgezogen.

- Der freie Übungsbereich dient als Werkstatt, in der Ablauf und Lernlogik mit eigenen Inhalten ausprobiert werden können.
- Ein Funktionsprototyp muss seinen fachlichen Ablauf vollständig zeigen und automatisiert geprüft sein, darf aber eine spätere dauerhafte Speicherung ausdrücklich ausklammern.
- Der erste neue Prototyp bildet die fünfstufige Lernwort-Merkstrecke einschließlich Blockgrößen, Hilferegel und Aufstiegs-/Rückstufungsempfehlung ab.
- Merkstufe und Leitner-Fälligkeit werden erst mit dem gemeinsamen Lernwort-Datenmodell dauerhaft gespeichert und bleiben fachlich getrennte Werte.
- Die Plattformoberfläche wird schrittweise über echte Lernwege zusammengeführt; reine Platzhalter werden nicht als fertige Module behandelt.

## 29. Tastaturfluss und direkte Lernworteingabe – 13. August 2026

**Beschlossen:** Schreibübungen werden auf einen ununterbrochenen Eingabefluss optimiert. Tastaturbedienung ist kein nachträglicher Zusatz, sondern Teil des fachlichen Ablaufs.

- Eine erwartete Texteingabe erhält automatisch den Fokus; Lernende müssen nicht mit Tab zwischen jedem Wort navigieren.
- Enter bestätigt Antworten. Muss eine Vorlage zuerst bewusst verdeckt werden, führt Enter von der Merkanzeige zur fokussierten Eingabe.
- Richtige Antworten zeigen nur eine kurze positive Bestätigung und wechseln automatisch zur nächsten sinnvollen Ansicht.
- Fehler bleiben sichtbar und benötigen einen bewussten erneuten verdeckten Abruf; Enter startet diesen ohne Mausweg.
- In Merkstufe 4 wird unmittelbar auf den Längenstrichen geschrieben. Die Striche sind funktionaler Eingaberaum und keine davon getrennte Dekoration. (Zurückgenommen mit Entscheidung 109.)
- Der Deutschbereich erhält schrittweise feste Lernwortsammlungen mit Rechtschreibphänomen und den Strategien Silbieren, Verlängern, Ableiten und Merken.

## 30. Große Wortbanken, kleine Lernrunden und echte Merkwörter – 13. August 2026

**Beschlossen:** Eine feste Rechtschreibsammlung enthält mindestens 100 eindeutige Wörter, wird aber nicht automatisch als eine 100-Wörter-Runde abgefragt. Standardmäßig wählt die Merkstrecke 10 über die Wortbank verteilte Wörter; 5, 20 oder alle Wörter bleiben bewusst auswählbar.

**Merkwörter & Fremdwörter** sind ein eigener fachlicher Bereich. Wenn keine verlässliche Strategie wie Silbieren, Verlängern oder Ableiten greift, kennzeichnet Lernraum das Wort ausdrücklich als Merkwort. Das Wortbild wird dann über die Merkstrecke gesichert, ohne eine nicht tragfähige Regel zu behaupten.

## 31. Adaptiver Lernkreislauf als Produktkern – 13. August 2026

**Beschlossen:** Lernraum wird nicht nach einzelnen Apps oder Fächern strukturiert. Laufdiktat, LernBox, Deutsch, Kopfrechnen und Tastschreiben liefern beziehungsweise verarbeiten fachlich typisierte Lernsignale innerhalb eines gemeinsamen lokalen Förderkreislaufs.

- Die Klassenoberfläche verwendet verbindlich **Heute üben**, **Frei üben** und **Mein Fortschritt**.
- Vokabelfehler aktivieren LernBox-Wiederholungen; Rechtschreibfehler aktivieren Lernwörter; Rechenfehler aktivieren neue Aufgaben derselben Kopfrechenfamilie; Tippunsicherheiten aktivieren passende Tastensequenzen.
- Freies Üben ist eine vollwertige Lernleistung und wird positiv anerkannt.
- Klassisch mitgeteilte Übungsaufträge werden im passenden freien Bereich geöffnet und nicht automatisch auf Schülergeräte verteilt.
- Persönliches Lob würdigt jede sinnvolle Aktivität. Klassenpunkte sind davon getrennt, aggregiert und gedeckelt.
- Vollständige Lernsignale bleiben lokal; ein späterer QR-Klassenbeitrag enthält nur ausdrücklich freigegebene Zusammenfassungen.

Die verbindliche Beschreibung steht unter [[../22 - Adaptiver Lernkreislauf/Anwendung|Adaptiver Lernkreislauf]].

## 32. Direkter Fachzugang und separater Laufdiktat-Raum – 13. August 2026

**Beschlossen:** Lernraum verteilt vorerst keine festen Hausaufgaben auf Schülergeräte. Die Lehrkraft teilt einen Übungsbereich klassisch mit, der Schüler öffnet ihn unter **Frei üben**, und die Bearbeitung wird lokal berücksichtigt.

- Deutsch öffnet direkt die Lernwörter, Vokabeln direkt die LernBox und Mathematik direkt das Kopfrechnen aus der Laufdiktat-Fachlogik.
- Das klassische Laufdiktat ist keine Deutsch-Kachel. Raumcode oder QR-Code führen aus Klasse und freiem Bereich in Lobby und Spiel.
- Freie Übungsbereiche erhalten feste Orientierungssymbole. Klassen zeigen nur ein Symbol, wenn die Lehrkraft selbst eines hinterlegt hat.

## 33. QR-Scanner an allen Code-Einstiegen – 13. August 2026

**Beschlossen:** Raum- und Klassenbeitritt bieten überall dieselben zwei Wege: Code eintippen oder QR-Code mit der Kamera scannen. Die Kameraaktion erscheint auf Startseite, in **Meine Klassen**, im Klassenraum und unter **Freies Üben**. Lernraum extrahiert ausschließlich den erwarteten Code und öffnet keine beliebige Adresse aus einem gescannten QR-Code.

## 34. Nativer Laufdiktat-Raumbeitritt – 13. August 2026

**Beschlossen:** Der Laufdiktat-Raum wird als Lernraum-Ablauf integriert und nicht als zweite PWA eingebettet. Der Einstieg übernimmt den vierstelligen Raumcode oder QR-Code, fragt den Namen ab und führt mit der bestehenden sicheren Raumfunktion in eine native Wartelobby. Teilnehmeridentität und Presence folgen dabei der Fachlogik aus Laufdiktat `6c2ade4`; Layout, Theme und Navigation kommen ausschließlich aus Lernraum.

Live-Räume sind die begrenzte Ausnahme vom sonstigen Lokal-first-Lernen: Während einer gemeinsamen Unterrichtsrunde benötigt die Lobby eine flüchtige Realtime-Verbindung. Persönliche Lernhistorie, LernBox und freie Übungen werden dadurch nicht zentral synchronisiert. Im Browser wird ausschließlich ein öffentlicher Publishable Key verwendet; ohne konfigurierte Live-Verbindung wird kein erfolgreicher Beitritt vorgetäuscht.

## 35. Autorisierte Live-Sitzung im nativen Lernraum – 13. August 2026

**Beschlossen:** Das öffentliche Realtime-Ereignis `session-start` ist ausschließlich ein Wecksignal. Es enthält weder Aufgaben noch Lösungen. Das Schülergerät liest Status, Sitzungs-ID und Konfiguration anschließend mit seinem gerätegebundenen Teilnehmertoken über `get_room_state_secure` und validiert die Daten vor der Anzeige.

Text, Vokabeln und Kopfrechenaufgaben laufen danach in einer nativen Lernraum-Oberfläche. Antwortprüfung, stabile individuelle Reihenfolge, Fortschrittsrückgabe, Wiederaufnahme nach Verbindungsabbruch und der verbindungsunabhängige Teilnehmer-Heartbeat werden aus Laufdiktat `6c2ade4` übernommen. Stationsmodus, Battle und die Lehrkraftoberfläche bleiben eigene folgende Integrationsschritte.

## 36. Nativer Lehrkraft-Raum mit sicherer Freigabe – 13. August 2026

**Beschlossen und umgesetzt:** Der Lehrerbereich erstellt Unterrichtsrunden nativ aus Text, Vokabeln oder Kopfrechenaufgaben. Die Lehrkraft kann Inhalte prüfen, Übungsmodus oder Lernstandscheck wählen, eine Lobby öffnen und die verbundenen Geräte vor dem Start sehen. QR-Code und vierstelliger Code führen ausschließlich zum Lernraum-Raumbeitritt.

- Die Parser für Text und Vokabeln verwenden die bereits portierte Laufdiktat-Fachlogik; der Kopfrechenimport übernimmt das sichere Rechenprinzip ohne `eval` und akzeptiert die schulüblichen Operatoren.
- Der geheime Raumzugang der Lehrkraft wird nicht im QR-Code, in einer URL oder dauerhaft im Browser gespeichert.
- Aufgaben und Lösungen werden vor dem Start über `update_session_secure` hinterlegt. `session-start` bleibt ein inhaltsfreies Wecksignal.
- Die Teilnehmeranzeige kombiniert Realtime Presence mit dem autorisierten Teilnehmer-Heartbeat. Presence dient nur dem kurzlebigen Verbindungszustand und nicht als dauerhafte Lernhistorie.
- Ohne `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` bleibt der lokale Lernraum nutzbar, zeigt aber ehrlich an, dass keine Live-Lobby geöffnet werden kann.
- Stationsmodus und Battle bleiben getrennte nächste Integrationsschritte, damit ihre abweichenden Raum- und Spiellogiken nicht stillschweigend vereinfacht werden.

## 37. Vollständiges Laufdiktat-Dashboard als Lernraum-Bestandteil – 13. August 2026

**Beschlossen und umgesetzt:** Das Lehrerdashboard, der klassische Stationsmodus und Battle werden aus Laufdiktat `6c2ade4` als native Lernraum-Funktionen übernommen. Es entsteht keine zweite PWA und keine parallele Einstellungsverwaltung.

- Der Lehrer-Wizard umfasst Inhalt, Einstellungen, Lobby und Live-Auswertung.
- Text, Vokabeln und Kopfrechnen unterstützen Dateiimport beziehungsweise Aufgabenerzeugung.
- Freies Üben, Lernstandscheck, Battle und Stations-Laufdiktat behalten ihre unterschiedlichen Fachregeln.
- Stationen verwenden Schülernummern und wiederaufnehmbaren, monotonen Fortschritt; Battle verwendet kurzlebige Realtime-Angriffe ohne dauerhafte Kampfdaten.
- Aufgaben und Lösungen werden nie über öffentliche Broadcasts übertragen. Schüler- und Lehrkrafttoken bleiben getrennt.
- Der globale Hell-/Dunkelmodus, mobile Darstellung und gemeinsame Lernraum-Navigation gelten auch für diese Oberflächen.
- Die zentrale Live-Auswertung bleibt sitzungsbezogen. Persönliche langfristige Förderung entsteht erst über den ausdrücklich vorgesehenen lokalen Ergebnisadapter.

## 38. Laufdiktat-Kopfrechnen als gemeinsamer Mathematikkern – 13. August 2026

**Beschlossen und umgesetzt:** Der freie Mathematikbereich und der Kopfrechengenerator im Lehrer-Laufdiktat verwenden dieselbe portierte Fachlogik aus Laufdiktat `6c2ade4`.

- Alle vier Grundrechenarten halten Operanden und Ergebnis im gewählten Zahlenraum.
- Negative Ergebnisse, Nullregeln, Einmaleinsreihen und Lückenpositionen sind explizite Einstellungen.
- Eigene Aufgaben dürfen Dezimalzahlen, Klammern, Potenzen, Brüche und Wurzeln enthalten und werden durch einen sicheren Parser ohne `eval` berechnet.
- Fehler werden als Grundrechenfamilie mit Zahlenraum gespeichert. Eine anschließende Förderübung erzeugt neue passende Rechnungen statt bloßer Fehlerkopien.
- Der Mathebereich bleibt auf basale Kopfrechenkompetenzen ausgerichtet. Geometrie oder prüfungsspezifische Stoffpakete gehören nicht zu diesem Kern.

## 39. Ramagotchi erst nach einem stabilen Lernkern – 25. August 2026

**Beschlossen:** Lernraum erhält perspektivisch eine nachhaltige, Habitica-inspirierte Motivationsschicht mit einem persönlichen **Ramagotchi-Lernbegleiter**. Die Umsetzung beginnt erst, wenn die zentralen Lernwege, lokale Datensicherheit, Rollen, Datenschutz, Barrierefreiheit und der Betrieb zuverlässig funktionieren.

- Das Ramagotchi wächst ausschließlich durch sinnvolle, typisierte Lernsignale und persönliche Entwicklung.
- Fehler, Abwesenheit und Lernpausen verursachen keine Krankheit, Traurigkeit, Lebenspunktverluste oder den Verlust erspielter Entwicklung.
- Ziele und Serien werden verzeihend gestaltet; der Wiedereinstieg nach Pausen wird positiv unterstützt.
- Belohnungen bleiben überwiegend kosmetisch. Lerninhalte und Hilfen werden nicht hinter Spielstufen oder Bezahlung gesperrt.
- Klassen- und Hausquests sind kooperativ, freiwillig und verwenden nur aggregierte, gedeckelte Beiträge.
- Die Gamification bleibt abschaltbar und wird vor breiter Einführung mit Schülern auf Motivation, Druckempfinden und unerwünschtes Punktesammeln erprobt.

Die verbindliche Konzeption steht unter [[../23 - Ramagotchi und nachhaltige Gamification/Anwendung|Ramagotchi und nachhaltige Gamification]].

## 40. Ein persönlicher Lernraum statt getrennter Lernwelten – 25. August 2026

**Beschlossen:** Klasse und freies Üben erzeugen keine getrennten Lernbestände. Der Schüler verwendet einen gemeinsamen persönlichen Lernraum mit einem Lernstand pro fachlich identischem Lernobjekt.

- Fächer können manuell angelegt oder durch Lehrkraftinhalte ergänzt werden.
- Vor einer Runde kann **Alles fällige**, ein einzelnes Fach oder ein bestimmter Stapel gewählt werden.
- Fachübergreifende Runden wechseln in überschaubaren Fachblöcken statt nach jeder Karte.
- Freies Üben ist eine Aktion innerhalb eines Fachs und keine zweite LernBox.
- Eigene, aus dem Unterricht übernommene und adaptive Inhalte tragen getrennte Quellen, greifen aber auf denselben persönlichen Lernstand zu.
- Vokabeln werden nicht allein anhand des sichtbaren Textes zusammengeführt; Sprachpaar, Grundform, Bedeutung und Abfragerichtung werden berücksichtigt.

Diese Entscheidung ersetzt die harte Trennung aus Entscheidung 17 und die klassenbezogene Modulstruktur aus Entscheidungen 16, 18 und 19, soweit diese eigene Lernwelten oder gesperrte Grundfunktionen voraussetzen.

## 41. Freie Grundfunktionen und konkrete Lehrkraftinhalte – 25. August 2026

**Beschlossen:** Die Grundfunktionen von Lernraum sind grundsätzlich frei zugänglich. Die Lehrkraft aktiviert nicht ganze Fächer oder Module, sondern stellt konkrete fachliche Inhalte wie Vokabelstapel oder Lernwortlisten bereit.

- Der gemeinsame Lehrkraftinhalt bildet den fachlichen Ausgangspunkt.
- Nach der lokalen Übernahme erzeugt Lernraum aus Fehlern, Hilfen und Fälligkeiten den individuellen Übungsweg jedes Schülers.
- Ein Lehrkraftpaket ergänzt den persönlichen Lernraum, ohne private Inhalte oder Lernstände an die Lehrkraft zurückzugeben.
- Aktualisierungen verwenden stabile IDs und Versionen; sie erzeugen keine zweite Liste und setzen keinen Lernstand zurück.
- Entfernte Lehrkraftinhalte werden nicht ungefragt aus dem persönlichen Lernbestand gelöscht.

Die bereits umgesetzte lokale Modulfreigabe bleibt ein historischer Prototyp und wird nicht als endgültiges Produktmodell weitergeführt.

## 42. Supabase als verschlüsselter 24-Stunden-Übergaberaum – 25. August 2026

**Beschlossen:** Supabase wird für die normale Inhaltsverteilung ausschließlich als kurzlebiger technischer Übergaberaum genutzt.

- Die langfristige Lehrkraftbibliothek liegt lokal, in einer Exportdatei oder optional in einer von der Lehrkraft frei gewählten Cloud.
- Vor der Freigabe erzeugt das Lehrergerät ein versioniertes und clientseitig verschlüsseltes `LearningBundle`.
- QR-Code oder ausreichend starker manueller Code ermöglichen den einmaligen Abruf ohne Schülerkonto.
- Raum und aktives Paket sind höchstens 24 Stunden abrufbar; nach Ablauf werden Zugriffe verweigert und die Daten automatisch gelöscht.
- Im Transferraum entstehen keine Schülerliste, dauerhafte Klassenmitgliedschaft, Abrufhistorie oder persönliche Lernstände.
- Realtime ist für wöchentliche Inhaltsübertragung nicht erforderlich. Falls es verwendet wird, sendet es nur ein inhaltsfreies Wecksignal; das Paket wird danach autorisiert abgerufen.
- Supabase-Backups, Protokolle, konkrete EU-Region, Auftragsverarbeitung, RLS und Löschkonzept werden vor Schuleinsatz geprüft. Eine kurze Verbindung gilt nicht automatisch als DSGVO-Nachweis.

Diese Inhaltsübertragung bleibt von Laufdiktat-Liveräumen, persönlichem Cloud-Backup, Klasseneinschreibung und QR-Klassenbeiträgen getrennt. Die vollständige Beschreibung steht unter [[../12 - Inhaltsübertragung und Synchronisation/Anwendung|Inhaltsübertragung und temporäre Synchronisation]].

## 43. Lokaler Lehrerbereich ohne eigenen Login – 28. August 2026

**Beschlossen:** Solange Lernraum lokal von einer Hauptlehrkraft auf ihrem eigenen geschützten Gerät beziehungsweise Browserprofil genutzt wird, ist der Lehrerbereich ohne zusätzliches Lernraum-Konto und ohne Login erreichbar.

- Die Navigation heißt **Lehrerbereich** statt **Lehrer-Login**.
- Lehrkraftdaten, Klassen und Inhaltsbibliotheken bleiben lokal; für diese Phase werden keine Anmeldedaten angelegt oder gespeichert.
- Das entsperrte Gerät beziehungsweise Browserprofil ist die Zugriffsschranke. Wer darauf zugreifen kann, kann lokale Lehrkraftdaten sehen, verändern, exportieren oder löschen.
- Die Oberfläche weist deshalb auf ein geschütztes, nicht gemeinsam mit Schülern verwendetes Geräteprofil hin.
- Geheime Lehrkrafttoken für laufende Unterrichtsräume bleiben davon getrennt, flüchtig und werden weder in URL noch QR-Code veröffentlicht.
- Ein Lehrerlogin beziehungsweise eine echte Kontotrennung bleibt als späteres To-do erhalten und wird neu bewertet, sobald Schüler dasselbe Geräteprofil verwenden oder mehrere Lehrkräfte getrennte Arbeitsstände benötigen.
- Vor einer Umsetzung werden Authentifizierungsanbieter, Kontowiederherstellung, Datenschutz, Betriebsaufwand und laufende Kosten geklärt. Eine eigene Login-Infrastruktur wird nicht aufgebaut, solange ihr Mehrwert diese dauerhafte Verantwortung und die Kosten nicht rechtfertigt.

Diese Entscheidung ersetzt die Authentifizierungsannahme aus Entscheidung 1 für die aktuelle lokale Einzelplatzphase. Sie hebt weder Datenschutzpflichten für lokal gespeicherte Namen noch die Autorisierung aktiver Unterrichtsräume auf.

## 44. Vollständiger lokaler Lehrerarbeitsplatz und strukturierte Aufgaben – 28. August 2026

**Beschlossen und umgesetzt:** Der Lehrerbereich bündelt Profil, Klassen, Schüler, Material, Aufgaben, QR-Werkzeuge und Datenübersicht in einem lokalen Arbeitsbereich. IndexedDB ist in dieser Einzelplatzphase die verbindliche Datenbank; Lehrerdaten benötigen keinen zentralen Plattformdienst.

- Ein persönliches Lehrkraftprofil, mehrere Klassen, Schüler beziehungsweise Aliasse, Materialien und Aufgaben werden getrennt typisiert und gemeinsam versioniert gespeichert.
- Klassen und Schüler können angelegt und gelöscht werden. Beim Löschen einer Klasse werden lokale Mitglieder entfernt und ihre Zuteilungen aus Aufgaben bereinigt.
- Die Lehrkraft erstellt strukturierte Arbeitsaufträge mit Fach, Anleitung, optionalem Material und Fälligkeit und teilt sie einer oder mehreren Klassen zu.
- Ein statischer Aufgaben-QR enthält den validierten Auftrag und technische Klassen-IDs, aber keine Schülernamen oder persönlichen Lernstände.
- Der Lehrerbereich erzeugt und liest Aufgaben-QR-Codes. Kamera und manuelle Eingabe verwenden denselben validierten Datenvertrag.
- Die gesamte lokale Lehrerdatenbank lässt sich als versionierte JSON-Datei exportieren und geprüft wieder importieren.
- Die Übernahme der Aufgabe auf Schülergeräten, individuelle Schülerzuteilungen sowie QR-Leistungsbriefe und Abgabeprotokolle bleiben eigene nächste Schritte.

Diese Entscheidung ersetzt Entscheidung 19 insoweit, wie sie einen allgemeinen Aufgabenplaner vollständig ausgeschlossen hat. Aufgaben bleiben fachlich strukturiert und dienen nicht als zentrale Überwachung vollständiger persönlicher Lernhistorien.

## 45. Lokaler Aufgabenrückweg mit signiertem Abgabenachweis – 28. August 2026

**Beschlossen und umgesetzt:** Strukturierte Aufgaben werden ohne Schülerkonto per statischem QR an passende lokale Klasseneinschreibungen verteilt. Eine Zuteilung kann ganze Klassen oder ausgewählte Mitgliedschaften adressieren.

- Das Schülergerät übernimmt nur Aufgaben, deren Klassen- und optionale Mitgliedschafts-ID zu einer lokalen Einschreibung passen, und speichert sie dublettenfrei unter **Meine Aufgaben**.
- Nach dem bewussten Markieren als erledigt erzeugt es einen kleinen Abgabenachweis mit Aufgaben-, Klassen- und Mitgliedschafts-ID, Abschlusszeit, Ergebnis und fortlaufender Standnummer.
- Der Nachweis wird mit dem zufälligen Einschreibungstoken per HMAC-SHA-256 signiert. Er enthält weder Klarnamen noch Antworten oder eine vollständige Lernhistorie.
- Das Lehrergerät prüft lokale Mitgliedschaft, Zuteilung und Signatur. Je Aufgabe und Mitgliedschaft wird nur der höchste Stand gespeichert; gleiche oder ältere Codes sind idempotent.
- Das lokale Protokoll und sein Export gehören zur Lehrerdatenbank. Es zeigt abgegebene und ausstehende Schüler.
- Dieser Aufgaben-Abgabenachweis ist bewusst nicht mit dem späteren verschlüsselten Ranking-Leistungsbrief gleichzusetzen. Aggregierte Lernwerte, Löschfristen, Filter, Scanfeedback und animierte QR-Codes bleiben separat offen.

## 46. Stufenweiser Produkteeinstieg statt vorgezogenem Schülerdashboard – 11. September 2026

**Beschlossen:** Der sichtbare Schülereinstieg wächst mit den tatsächlich freigegebenen Funktionen und nimmt das vollständige Dashboard nicht vorweg.

1. Solange Laufdiktat der einzige freigegebene Schülerbereich ist, zeigt die Startseite ausschließlich den direkten Raumbeitritt per Code oder QR-Code. Nach der Übernahme eines gültigen Codes folgt nur noch die Wahl des Tiernamens; derselbe Code wird nicht erneut bestätigt.
2. Mit der produktiv integrierten LernBox wird die Startseite zu einer einfachen Auswahl der verfügbaren Lernbereiche. Weitere Bereiche erscheinen erst bei ihrer Freigabe.
3. Das persönliche Schülerdashboard wird erst zum Haupteinstieg, wenn Laufdiktat, LernBox und weitere Lernwege fachlich verbunden sind und daraus echte gemeinsame Empfehlungen, Aufgaben oder Fortschrittsanzeigen entstehen.

Die Auswahl der Lernbereiche bleibt später als **Alle Lernbereiche** im Dashboard erhalten. Direkte QR- und Raumlinks umgehen die Auswahl weiterhin und öffnen unmittelbar den passenden Beitrittsablauf. Alle Stufen verwenden dieselbe Lernraum-App, stabile Routen und gemeinsame Gestaltungsgrundlage; es entstehen keine getrennten Mini-Apps.

Der verbindliche Übergangsrahmen steht unter [[../17 - Entwicklungsplan/Anwendung#Rahmenplan für den sichtbaren Produkteeinstieg|Entwicklungsplan]].

## 47. Design „Lernraum UI“, Freigaberegister und abschaltbare Motivation – 29. September 2026

**Beschlossen:** Das Design-Canvas „Lernraum UI“ (Turns 1–7, abgelegt unter `docs/design/` im Repository) ist die verbindliche Gestaltungsgrundlage. Fachlogik, Datenverträge und Tests des bestehenden Lernraums bleiben maßgeblich; nur die Oberfläche wird ersetzt. Der Umsetzungsplan steht in `docs/umsetzungsplan-lernraum-ui.md`.

- **Farben:** Anthrazit, Bernstein und warmes Papier ersetzen Korall und Teal. Navigationsflächen sind dunkel; Hell- und Dunkelmodus bleiben semantische Tokens. Diese Entscheidung ersetzt die Farbrollen aus [[../20 - Designgrundlage/Anwendung|Designgrundlage]] und Entscheidung 22.
- **Freigaberegister:** Jeder Lernbereich hat eine Freigabestufe `aus`, `vorschau` oder `frei`. Schüler sehen nur freigegebene Bereiche; es entstehen keine leeren oder deaktivierten Kacheln. Die Lehrkraft kann auf ihrem Gerät eine Vorschau einschalten. Das Register ersetzt das bisherige Alles-oder-nichts-Pilot-Gate und setzt den gestuften Einstieg aus Entscheidung 46 technisch um.
- **Motivation:** Serie, Abzeichen und Häuser werden wie im Design gebaut, liegen aber hinter einem Schalter und sind im Schulbetrieb zunächst ausgeschaltet. Entscheidung 39 bleibt gültig: Einschalten erst nach stabilem Lernkern und Erprobung.
- **Tierprofil:** Ohne eigene Wahl wird beim ersten Start ein zufälliges Tier gespeichert und im Profil änderbar angeboten.
- **Raumcode:** bleibt vierstellig numerisch, weil der Supabase-Vertrag es so festlegt; das alphanumerische Beispiel im Design wird nicht übernommen.
- **Inhalte:** Kann der bestehende Code eine im Design gezeigte Funktion bereits, wird sie übernommen. Andernfalls wird der Screen mit gekennzeichneten Beispielinhalten gefüllt und das fachliche Wissen unter `docs/inhalte/` für die spätere Anbindung dokumentiert.

## 48. Oberfläche vom Design aus bauen („Lernraum UI“ v2) – 29. September 2026

**Beschlossen:** Die Umsetzung von Entscheidung 47 wechselt die Richtung. Statt bestehende Seiten ins Design umzubauen, wird jeder Screen der Vorlage zuerst als reine Ansicht nachgebaut und danach Schritt für Schritt an den vorhandenen Kern angebunden. Anlass: Der Umbau der alten Seiten hatte das Design nur angenähert, weil die alte Seitenstruktur das Ergebnis weiter bestimmte. Plan: `docs/umsetzungsplan-lernraum-ui-v2.md`, Branch `claude/lernraum-ui-v2`.

- **Identisch heißt messbar:** Jeder Zustand eines Screens wird automatisch mit einem Referenzbild aus der Vorlage verglichen (`npm run test:design`). Zulässig sind nur Abweichungen durch Kantenglättung und die dokumentierten bewussten Abweichungen.
- **Kern bleibt:** Lernlogik, Speicherung, Datensicherung, Freigaberegister, Supabase-Verträge und Tests werden übernommen, nicht neu geschrieben.
- **Abnahme je Screen:** Die Projektverantwortliche Lehrkraft gibt jede Ansicht im Katalog frei, bevor sie angebunden wird.
- **Schriften lokal:** Work Sans und Fredoka werden aus dem eigenen Paket ausgeliefert statt von Google Fonts. Das dient dem Datenschutz und dem Offlinebetrieb.
- **Freigaben:** Lernbereiche (Mein Lernraum, LernBox, Wortspeicher, Tastenwelt, Laufdiktat allein) und der Lehrerbereich stehen auf `frei`. Schüler erreichen ihren Lernraum über das Tier auf der Startseite; die Tierwahl liegt im Profil. Motivation und Duell bleiben `aus`. Das ersetzt die Standardstufe `vorschau` aus Entscheidung 47.
- **Funktionen ohne Entwurf:** Was die Vorlage nicht zeigt, wird beim Anbinden vorerst ausgeblendet und später mit eigenem Entwurf ergänzt; die Logik bleibt im Kern erhalten.
- **Browser-Standards der Vorlage:** Schaltflächen zeigen wie in der Vorlage die Systemschrift des Geräts (Token `--font-control`). Die Entscheidung lässt sich mit einer Zeile auf Work Sans umstellen.
- **Schülernavigation:** Der Schülerbereich hat eine schmale Seitenleiste (Desktop) bzw. eine Tab-Leiste unten (mobil) mit nur drei Einträgen: Lernen, Üben, Raum. Duell und Haus erscheinen erst, wenn sie freigegeben sind; das Zahnrad führt zu den Profileinstellungen. Die frühere Reiterzeile mit Unterbereichen entfällt.
- **Üben:** Der Eintrag „Üben“ führt zu einer Übersicht mit einer großen Kachel je Übungsbereich (LernBox, Wortspeicher, Tastenwelt, Kopfrechnen, Laufdiktat allein), jeweils mit eigenem Symbol und eigener Farbe.
- **Hell/Dunkel:** Der Schalter sitzt mobil oben rechts; auf dem Desktop steht er im Kopf der jeweiligen Seite, damit er nicht mit dem Wochenbericht kollidiert.
- **Tastenwelt mit Fehler-Stopp:** Eine falsche Taste wird gezählt, der Cursor bleibt aber stehen, bis die richtige Taste kommt (Design 6a/6b).

## 49. Vokabelübernahme aus dem Laufdiktat: Platzierung nach Ergebnis – 2. Oktober 2026

**Beschlossen:** Alle Kinder erhalten die Vokabeln der Lehrkraft in ihrer LernBox. Wo sie dort starten, hängt vom Ergebnis in der Unterrichtsrunde ab. Die Runde dient als ehrliche Kontrolle: Wer ein Wort sicher kann, startet höher; wer sich schwergetan hat, übt es bald wieder. Reines Aufdecken in der LernBox hätte diese Kontrolle nicht.

**Begriffe** (nur Vokabeln in einer Live-Runde ohne Stationsmodus):

- **Fehlversuch:** abgeschickte, falsche Antwort.
- **Hilfe:** Die Abschreibvorlage (Lösung sichtbar) wurde tatsächlich angezeigt. Aufdecken, erneutes Aufdecken, Vorlesen und die Buchstabenhilfe sind keine Hilfe. Die Buchstabenhilfe erscheint im Modus „Üben“ schon nach dem ersten Fehlversuch; würde sie zählen, setzte ein einzelner Tippfehler ein Wort auf Box 1. Das wurde nach Rückmeldung der Lehrkraft am 2. Oktober 2026 als zu streng verworfen.
- **Sicher gewusst:** richtig, 0 Fehlversuche, keine Hilfe.

**Ergebnis pro Wort und Platzierung** (gilt für die abgefragte Richtung, `reverse` bleibt unberührt beziehungsweise startet in Box 1):

| Ergebnis | Bedingung | Neue Vokabel | Vokabel schon in der LernBox |
|---|---|---|---|
| `known` | sicher gewusst | Box 2, morgen fällig | unverändert |
| `practice` | 1–2 Fehlversuche, keine Hilfe | Box 1, sofort fällig | Box bleibt, sofort fällig |
| `reset` | Hilfe genutzt oder ab 3 Fehlversuchen | Box 1, sofort fällig | Box 1, sofort fällig |
| `unseen` | nicht erreicht (vorzeitiges Ende) | Box 1, sofort fällig | unverändert |

**Optionen der Lehrkraft** (Werte unverändert `all`, `errors`, `none`): „Alle Vokabeln übernehmen“ (jede Vokabel, platziert nach Tabelle), „Nur Übungsbedarf übernehmen“ (`practice`, `reset`, `unseen`; Standard), „Nichts übernehmen“. Der Stationsmodus übernimmt nie, weil sich dort mehrere Kinder ein Gerät teilen. Der Stapel heißt jetzt „Übungsbedarf aus Unterrichtsrunde“; der frühere Titel „Fehler aus Unterrichtsrunde“ wird weiter gefunden, damit kein zweiter Stapel entsteht.

**Vorzeitiges Ende:** Beendet die Lehrkraft die Runde, bevor das Kind fertig ist, wird genauso übernommen; nicht erreichte Wörter gelten als `unseen`. Die Übernahme wirkt pro Runde und Gerät nur einmal. Das aktuelle Wort zählt als nicht erreicht, solange es weder Fehlversuch noch Hilfe hat.

**Datenschutz:** Hilfen pro Wort und Platzierungen bleiben auf dem Gerät (`sessionStorage`) und gehen nicht an den Server. `wordErrors` geht wie bisher mit dem Fortschritt an den Raum. Keine Datenbankänderung.

**Bekannte Grenzen:** Schließt ein Kind die Seite vor dem Ende, wird nichts übernommen (Sitzungsspeicher). Liegt eine Vokabel in der LernBox in umgekehrter Richtung vor, erkennt der Fingerprint sie nicht als Dublette (bestehendes Verhalten).

## 50. Schreiberleichterung über Klassenstempel ohne Lehrerlogin – 2. Oktober 2026

**Beschlossen:** Kinder mit Lese-Rechtschreib-Schwäche (LRS) erhalten in Live-Runden ihrer Klasse eine Schreiberleichterung. Nur die Lehrkraft vergibt sie, und sie wirkt nur in Runden, die die Lehrkraft für genau diese Klasse startet. Es gibt keinen Schalter im Schülerprofil.

**Regeln** (nur Vokabeln, `kind === "vocabulary"`):

1. **Fast richtig zählt als richtig.** Ein Buchstabe falsch, fehlend, zusätzlich oder zwei benachbarte vertauscht (Damerau-Levenshtein-Abstand ≤ 1) zu einer akzeptierten Lösung wird angenommen. Das Kind sieht „Richtig! So schreibt man es: …“. Normalisierung und Groß-/Kleinschreibung (`caseSensitive`) wie bisher. Ist die Lösung höchstens 3 Zeichen lang, gilt keine Toleranz.
2. **Platzierung:** Ein so angenommenes Wort gilt als `practice` (Box bleibt beziehungsweise Box 1, sofort fällig), nie als `known`.
3. **`reset` erst ab 5 Fehlversuchen** statt ab 3.
4. **Die Abschreibvorlage zählt nicht als Hilfe.** Sie erscheint im Standard schon nach 3 Fehlversuchen und höbe sonst die Grenze von 5 aus. Mit Schreiberleichterung entscheidet allein die Zahl der Fehlversuche.
5. **Strenger Tippmodus:** Er sperrt nur Einfügen, Ziehen, Autokorrektur und mehrbuchstabige Einfügungen, nicht einzelne falsche Tasten. Beides kollidiert deshalb nicht: Die Toleranz gilt auch im strengen Tippmodus.

Die Lehrkraft sieht ein tolerant angenommenes Wort in der Live-Übersicht als richtig. Es wird keine LRS-Information an Server, Raum oder andere Geräte übertragen; Toleranz und Platzierung entstehen lokal.

**Mechanik Klassenstempel** (kein Login, keine Fälschungsfreiheit an sich; Ziel: Eine selbst ausgestellte Freigabe wirkt im Raum der echten Lehrkraft nicht):

- Jede Klasse erhält beim Anlegen ein eigenes Schlüsselpaar (ECDSA P-256, WebCrypto, privater Schlüssel als JWK nur im Lehrer-Datenbereich). Bestehende Klassen erhalten es beim ersten Bedarf (Öffnen der Klasse, Haken setzen, Klassenwahl beim Raumstart); eine asynchrone Migration in Dexie ist nicht zuverlässig möglich, weil die Upgrade-Transaktion bei WebCrypto schließt.
- **Stempelabdruck** = SHA-256 über den öffentlichen Schlüssel (SPKI), base64url.
- **Freigabe** = signiertes Objekt `{ v: 1, classId, membershipId, writingRelief: true, issuedAt }`. Sie steht mit öffentlichem Schlüssel und Signatur im Einschreibe-QR (zehntes Element des kompakten Tupels; alte Codes mit 8 oder 9 Elementen bleiben gültig). Im QR trägt die Freigabe nur `issuedAt`; Klasse und Mitgliedschaft stehen schon im Tupel und werden beim Lesen eingesetzt. Die Signatur wird einmal beim Setzen des Hakens erzeugt und am Kind gespeichert.
- **Raumstart:** Die Lehrkraft wählt optional eine Klasse (zuletzt gewählte wird in den Lehrer-Einstellungen gemerkt). Der Raum trägt dann `config.classSeal = <Stempelabdruck>`. Weder Klassen-ID noch Name noch Schlüssel kommen in den Raum.
- **Schülergerät:** Die Erleichterung ist aktiv, wenn eine gespeicherte Mitgliedschaft existiert, deren Freigabe (1) mit dem mitgelieferten öffentlichen Schlüssel gültig signiert ist, (2) zu Mitgliedschaft und Klasse passt und (3) deren Schlüsselabdruck gleich `session.classSeal` ist. Ohne Stempel im Raum gelten immer die Standardregeln.
- **Zurücknehmen:** Erneutes Scannen derselben Mitgliedschaft ersetzt die gespeicherte. Ein QR ohne Freigabe nimmt die Erleichterung also zurück; das Kind muss dafür neu scannen.
- **Sicherung:** Klassenschlüssel und Freigaben gehören zum Gesamt-Export/-Import des Lehrerbereichs; ältere Exportdateien bleiben importierbar. Geht der Schlüssel verloren, stellt die Lehrkraft den LRS-Kindern neue QR-Codes aus.

**Begründung:** Datensparsamkeit (keine LRS-Information online, kein Personenbezug im Raum), kein Verifikationsprozess für Lehrkräfte, kein Login.

**Bewusst akzeptierte Restrisiken:**

1. Ein Kind kann sich in einer selbst gehosteten Runde mit selbst angelegter Klasse Erleichterung geben. Ohne verifizierte Lehrkräfte lässt sich das nicht verhindern, und es verschafft keinen Vorteil gegenüber anderen.
2. Der Schlüssel liegt nur auf dem Lehrergerät beziehungsweise in dessen Sicherung.

**Bekannte Grenze:** Der QR-Code mit Freigabe ist länger (ca. Version 19 statt 13). Er wird im Einzelfall größer angezeigt; im Klassen-QR-Bogen bleibt die Größe unverändert und ist im Probedurchlauf zu prüfen.

## 51. Lehrerbereich: Ablage aller Inhaltsarten nach Klassen und ein Startweg – 3. Oktober 2026

**Beschlossen:** `/lehrer` zeigt „Inhalte“ der gewählten Klasse (Entwurf 3c/3d). Die Ablage nimmt Text, Mathe und Vokabeln auf, jeder Inhalt kann zu mehreren Klassen gehören oder unter „Nicht zugeordnet“ stehen. Räume entstehen weiter nur im Laufdiktat (5c/5d); „Öffnen“ in der Ablage startet ein Overlay mit den vier echten Modi.

- **Ablage:** `kind` (fehlt = Vokabeln), `classIds`, `lastUsedAt` und `textSplit` sind optionale Felder des bestehenden Pakets. Keine neue Dexie-Version. Archivierte Klassen zählen nicht; ihre Inhalte stehen unter „Nicht zugeordnet“. Die Freigabe an Schüler bietet nur Vokabeln an.
- **Aktive Klasse:** Adresse (`?klasse=` oder `ohne`) vor zuletzt genutzter Klasse (`lastLiveClassId`) vor erster Klasse. Sie ist zugleich die Klasse des nächsten Raums.
- **Schreiberleichterung:** Wer „Nicht zugeordnet“ wählt, löscht die gemerkte Klasse; der nächste Raum startet ohne Klasse und damit ohne Schreiberleichterung. Das Startfenster nennt deshalb immer „Raum für Klasse …“ bzw. „Raum ohne Klasse (keine Schreiberleichterung)“.
- **Startweg:** „Jetzt starten“ schreibt eine einmalige Absicht (nur IDs und Modus) in den Sitzungsspeicher; der Live-Raum löscht sie, bevor er den Raum erstellt. Ein offener Raum hat Vorrang.
- **Ablegen:** Titelfeld und „Ablegen“ im Schritt „Inhalt“; beim Öffnen der Lobby wird automatisch abgelegt, die Revision steigt nur bei geänderter Quelle oder geändertem Titel.
- **Rahmen:** Leiste mit Klassen, „Nicht zugeordnet“, Bereichen und der Gruppe „Verwalten“; kein „Auswertung“, bis es einen Entwurf gibt. Profil statt Login (Entscheidung 43).

**Bekannte Grenze:** Eine Bibliotheksdatei mit den neuen Feldern liest eine ältere App-Version nicht mehr ein (`strict`).

## 52. Raumcode gilt 90 Minuten, Raum schließt nach 120 Minuten – 3. Oktober 2026

**Beschlossen:** Neue Beitritte mit Raumcode oder QR sind 90 Minuten nach dem Öffnen des Raums möglich. Geräte, die schon im Raum sind, kommen mit ihrem Teilnehmertoken weiter zurück. 120 Minuten nach dem Öffnen schließt der Raum automatisch wie beim Beenden durch die Lehrkraft (Migration `20261003120000_room_time_limits.sql`, Aufräum-Job alle 5 Minuten).

- Die Lehrkraft sieht „Code gilt bis HH:MM“, ab Minute 110 den Hinweis zum CSV-Sichern und nach dem Schließen „Raum geschlossen“ mit weiter nutzbarem Export. Die Uhrzeiten sind lokal berechnet; maßgeblich ist der Server.
- Schülergeräte prüfen alle 30 Sekunden, ob der Server den Raum geschlossen hat, und übernehmen die Runde dann wie beim Beenden in die LernBox (Entscheidung 49).
- Abweichung vom Original-Laufdiktat; in `docs/laufdiktat-parity.md` vermerkt.

## 53. Geräte-Abgleich der Lehrkraft über den eigenen Cloudspeicher – 5. Oktober 2026

> Nachgetragen am 14.11.2026. Bis dahin stand die Entscheidung nur in `docs/cloud-sync.md` (Abschnitt „Geräte-Abgleich der Lehrkraft“) und in `docs/umsetzungsplan-geraete-sync.md` (Stand 05.10.2026, Phase 0). Das Datum ist das des Umsetzungsplans.

**Beschlossen:** Eine Lehrkraft kann ihre Daten automatisch zwischen ihren eigenen Geräten abgleichen, über einen Cloudspeicher, den sie selbst wählt (WebDAV, OneDrive; Google Drive seit Entscheidung 59 aus). Es gibt keinen Lernraum-Server dafür.

- **Optional:** Ohne Einrichtung ändert sich nichts. Bereich `geraete-sync` seit dem 7. Oktober 2026 auf `frei`.
- **Abgrenzung zu Entscheidung 1:** Der Abgleich läuft zwischen den Geräten **einer** Lehrkraft über **ihren** Speicher. Er ist keine „permanente Echtzeit-Synchronisation aller Schüleraktivitäten mit einem Backend“ (Nicht-Ziel).
- **Die Lehrkraft entscheidet** über Anbieter, Umfang und Verschlüsselung und bestätigt vor dem Start, dass sie für die Übertragung verantwortlich ist.
- **Umfang:** Material, Aufgaben, Klassen und Einstellungen an; Schülerliste und Ergebnisse aus; Schlüssel (Klassenstempel, Einschreibe-Schlüssel) aus und nur mit Passwort.
- **Verschlüsselung** per Passwort optional, bei Daten von Kindern dringend empfohlen (PBKDF2-SHA-256 → AES-GCM-256).
- **Technik:** Zusammenführen statt Überschreiben, Grabsteine für Löschungen (90 Tage), hybride logische Uhr, Schreiben mit Vorbedingung; Dateiformat `lernraum-lehrkraft-v2.json`. Einzelheiten in `docs/cloud-sync.md`.

**Begründung:** Anwendungsfall laut `docs/cloud-sync.md`: Vorbereitung zu Hause auf Gerät A, Unterricht an der digitalen Tafel auf Gerät B; Änderungen erscheinen ohne Knopfdruck auf dem anderen Gerät.

**Bekannte Grenzen:** WebDAV ist für die Tafel am robustesten; Zugriffstoken von OneDrive laufen ab. Ein Gerät, das länger als 90 Tage aus war, kann Gelöschtes zurückbringen. Nicht Teil des Abgleichs: Schülergeräte, mehrere Lehrkräfte, Fernsteuerung eines Live-Raums. Audit: A-008, B-009, B-011, B-014 (siehe [[Entscheidungsindex]], G7). Der Bereich ruht nach der Antwort auf Frage 7 der Vision (`docs/vision/10-ist-stand.md`).

## 54. Textbox: Rechtschreibtraining mit Texten – 8. Oktober 2026

**Beschlossen:** Die Textbox ist ein eigener Übungsbereich (`/frei/german/textbox`) für Rechtschreibtraining mit zusammenhängenden Texten. Die fachlichen Festlegungen sind mit der projektverantwortlichen Lehrkraft abgestimmt und stehen verbindlich in `docs/umsetzungsplan-textbox.md` (Abschnitt 1). Die Nummer 53 bleibt dem geräteübergreifenden Abgleich der Lehrerdaten vorbehalten (`docs/cloud-sync.md`; seit 14.11.2026 oben eingetragen).

- **Ablauf:** Vier Durchgänge am selben Text, je Merken → Schreiben → Kontrolle. Ausblendung 20/40/70/100 %, geschachtelt; in Durchgang 1 sind die Zielwörter markiert. Durchgang 1–3 schreibt direkt in die Lücken, Durchgang 4 in ein leeres Feld. Merkzeit 60/90/120 s je Schwierigkeit.
- **Bewertung:** Durchgang 4 ist der Hauptwert. Zeit ändert den Lernstand nicht. Satzzeichen sind Hinweise ohne Wertung. Zusätzliche Wörter werden abgezogen, nie unter 0 %. „Fast richtig“ (ein Buchstabe Abstand) zählt als Fehler.
- **Bestwert:** Die Übersicht zeigt immer den Bestwert, nie das letzte Ergebnis; alle Kennzahlen werden aus den abgeschlossenen Einheiten abgeleitet. Laufende Einheiten werden nach jedem Durchgang gespeichert und können fortgesetzt oder verworfen werden.
- **Texte:** 50 Texte (Welle 1 und 2), von einem KI-Agenten entworfen ~~und von der Lehrkraft fachlich geprüft~~. **Berichtigt am 14.11.2026:** Die Texte sind **nicht** fachlich geprüft (`docs/inhalte/textbox.md`, „Stand“; Bericht 40, Abschnitt 10, Nr. 5). Sie tragen den internen Vermerk „ungeprüft“ (Entscheidung 76). Zielwörter machen 10–25 % aus und müssen echte Beispiele für den Schwerpunkt sein.
- **Wortspeicher:** Keine zweite Trainingsanwendung. Zwei Zugänge: frei über „Üben“ und nach einer Wortspeicher-Übung (vorbereitete Texte, Variante A). Wörter reisen als Adressparameter, Zod-geprüft, höchstens 50. KI-Texte (Variante B) sind nicht Teil dieser Version.
- **Daten:** Rein lokal, Dexie-Tabelle `textboxSessions` (Version 5), Teil der persönlichen Sicherung. Eigene Ereignisquelle `textbox` für Serie und Tagesaktivität. Keine Supabase-Migration, kein Server.
- **Laufzettel:** Dokumentation, kein gesicherter Prüfungsnachweis; das Namensfeld wird nicht gespeichert.
- **Freigabe:** Bereich `textbox` zunächst auf `vorschau`. Die Lehrkraft stellt ihn nach dem Probedurchlauf auf `frei`.

**Bekannte Grenzen:** Auch das Gedächtnis wird trainiert; die Wirksamkeit der Methode für LRS ist nicht belegt. Ältere App-Versionen kennen `textbox` und `textboxSessions` nicht.

## 55. Wortspeicher: Wortboxen, Stufe 6 und Übernahme aus dem Laufdiktat – 9. Oktober 2026

**Beschlossen:** Der Wortspeicher wird überarbeitet und mit der Textbox verbunden. Die fachlichen Festlegungen stehen verbindlich in `docs/umsetzungsplan-wortspeicher.md` (Abschnitt 2); die Umsetzung läuft auf dem Branch `claude/wortspeicher-umbau`, die Lehrkraft übernimmt nach dem Probedurchlauf.

- **Wortboxen:** feste (kopierbar), eigene (lokal, bearbeitbar, höchstens 500 Wörter, 50 Wortboxen) und „Aus dem Unterricht“. Neue feste Wortbox „s, ss und ß“.
- **Merkstufen:** weiter von Hand gewählt, neu Stufe 6 „Hören und schreiben“ (nur das gesprochene Wort, Stimme vor dem ersten Wort vollständig vorbereitet, „Anhören“ ist keine Hilfe, Bedeutungshilfe bei gleich klingenden Wörtern). Das Lückensatz-Design 4e wird nicht umgesetzt.
- **Bewertung:** Prozentwert je Runde = Wörter auf Anhieb richtig ÷ Wörter der Runde; Stufe 5 je Wort; Buchstabenvergleich nach Fehlern. Leitner-Regeln unverändert.
- **Bestwert, Verlauf, Fortschritt, Laufzettel** wie in der Textbox; alles aus den gespeicherten Runden abgeleitet (Dexie Version 6: `wordBoxes`, `wordRounds`; Teil der persönlichen Sicherung und des Schüler-Cloud-Abgleichs).
- **Laufdiktat:** Beim Text-Laufdiktat wählt die Lehrkraft „Aus“, „Falsch geschriebene Wörter“ (Standard) oder „Alle Wörter“ (`wordStoreTransfer`). Die Übernahme geschieht nur auf dem Schülergerät, einmal pro Runde und Gerät, nie im Stationsmodus.
- **Textbox-Brücke:** Textvorschlag als Karte nach der Runde; `?woerter=` öffnet ein Blatt mit „Jetzt üben“ und „In eine Wortbox speichern“.
- **Daten:** rein lokal, keine Supabase-Migration, kein Server. Bereich `wortspeicher` bleibt `frei`.

**Bekannte Grenzen:** Runden aus großen Wortboxen nehmen jedes Mal andere Wörter; Prozentwerte sind nur ungefähr vergleichbar. Ältere App-Versionen kennen Stufe 6 und die neuen Sicherungsfelder nicht. Ohne deutsche Stimme gibt es keine Stufe 6. Die Fehlerwort-Erkennung im Laufdiktat ist ein Wortvergleich.

## 56. Textbox: Heft-Layout, Vollbild auf Wunsch, Durchgang wiederholen – 12. Oktober 2026

**Beschlossen:** Auswahl und Eingabe der Textbox folgen Turn 9 der Design-Vorlage (9b–9f). Die Festlegungen stehen in `docs/umsetzungsplan-textbox-layout.md`, Abschnitt 1; die Umsetzung lief auf dem Branch `claude/lernraum-ui-v2`.

- **Auswahl:** Kartenraster mit Bestwertbalken, Filter für Stufe (genau eine), Stand und Schwerpunkt, „Weitermachen“ nur am Desktop. „Gemeistert“ ab Bestwert 90 %.
- **Eingabe:** Heft mit Linien als Standard, ruhiger Vollbildmodus per Knopf (Wahl pro Gerät im Browser). Mobil immer Heft ohne Navigation, mit Aktionsleiste unten.
- **Durchgang wiederholen:** neue Funktion in der Kontrolle; das letzte Ergebnis wird durch den neuen Versuch ersetzt, die Lücken bleiben gleich. Fachlogik, Speicherung, Backup und Wortspeicher-Brücke sonst unverändert.
- **Kontrolle ohne Symbole und Legende;** Abschluss mit Bestwert bleibt bewusst bestehen.

**Bekannte Grenzen:** Das Zusammenspiel der klebenden Aktionsleiste mit der Bildschirmtastatur ist auf echten Geräten (iPhone, Android, Hoch- und Querformat) noch zu prüfen. Das Tier im Filterstreifen wird zufällig gewählt und im Designvergleich ausgeblendet.

## 57. Tagesportion 20 und Wiederholungsregeln – 19. Oktober 2026

**Beschlossen:** Kinder sehen auf `/lernen` eine feste, erreichbare **Tagesportion von 20 Aufgaben** statt des gesamten Rückstands (zuvor standen dort oft über 200 „fällige“ Aufgaben). Die Lernlogik erzeugt zugleich deutlich weniger Rückstand. Die Festlegungen stehen in `docs/umsetzungsplan-tagesportion.md`; die Umsetzung lief auf dem Branch `claude/lernraum-ui-v2`.

- **Portion 20:** Die Portion wird deterministisch gewählt, ohne Zufall. Zuerst kommen **höchstens 6 Fehler** (der jüngste zuerst), dann Wiederholungen (am längsten überfällig zuerst) und **höchstens 4 neue Aufgaben**. Bleibt Platz, füllen übrige Fehler und Wiederholungen auf, und **ohne Rückstand** dürfen weitere neue Aufgaben bis insgesamt **10** folgen. Die **Module wechseln sich ab** (Vokabeln, Deutsch, Mathe), damit nicht eines die Portion füllt. Die Größe 20 ist eine Konstante und später pro Klasse einstellbar.
- **Ein fester Plan pro Tag:** Der Plan des lokalen Tages entsteht genau einmal und bleibt stehen; was im Laufe des Tages neu fällig wird, kommt erst morgen. **Freies Üben zählt nicht** zur Portion, ein Element ist erledigt, sobald nach dem Erzeugen des Plans ein Ereignis dazu vorliegt. Der **Rückstand wird nie als Zahl gezeigt**; die Startseite sagt „X von 20 Aufgaben heute“ und „heute dran“. Die Module starten die Portion über `?heute=1` und sagen „Dein Teil für heute ist geschafft. Du kannst frei weiterüben.“, wenn nichts mehr offen ist.
- **Mathe:** Nur **Fehler werden wiederholt**; ein sauberes erstes Ergebnis erzeugt keinen Wiederholungsposten. Stufen **1/3/7/14 Tage**, danach gilt der Posten als gefestigt. Eine saubere Antwort vor der Fälligkeit oder in derselben Runde steigt nicht auf. Gezählt wird nach **Aufgabenfamilien** (Rechenart, Lücke, Einmaleinsreihe oder Zahlenraum), nicht nach einzelnen Aufgaben.
- **LernBox:** Abstände **1/3/7/14/30 Tage** (`LEITNER_INTERVAL_DAYS`, keine eigene Tabelle). **Kein Aufstieg vor der Fälligkeit:** Eine richtige Antwort vor dem Termin ist nur Üben. Eine **sofortige Verbesserung in Box 1** innerhalb von 8 Stunden nach dem letzten Abruf schließt den Fehler ohne Aufstieg, die Karte kommt morgen wieder. **Neue Karten und nie geübte Richtungen sind nicht fällig**; sie kommen über das Kontingent der Portion oder durch freies Üben. Bestehende Kartenstände werden nicht migriert. Ergänzung 26.10.2026 (Version 0.9.4): Der Abrufzeitpunkt wird je Richtung geführt; der Erholungsfall gilt in jeder Box, wenn eine Richtung weniger als 8 Stunden nach ihrem letzten Abruf richtig beantwortet wird, auch nach einer Platzierung aus dem Live-Raum. Selbsteinschätzung hebt höchstens bis Box 3.
- **Daten:** Der Plan liegt in der Dexie-Tabelle `dailyPlans` (Version 7), ist Zod-geprüft, wird nach 7 Tagen gelöscht und gehört **nicht** zur persönlichen Sicherung.

**Begründung:** Ein erreichbares Tagesziel motiviert, eine Zahl über 200 entmutigt. Verteiltes Üben mit wachsenden Abständen festigt besser als Aufschieben und späteres Abarbeiten. Der Rückstand bleibt im Lernstand erhalten, wird aber nicht als Zahl gezeigt und schiebt sich nicht in den Vordergrund. Wer die Portion geschafft hat, darf frei weiterüben, ohne dass das Ziel mitwächst.

**Bekannte Grenzen:** Ein Plan wird beim ersten Öffnen einer Lernseite am Tag erzeugt; Karten, die danach angelegt oder importiert werden, kommen erst am nächsten Tag in die Portion. Klassenaufgaben und Wortschatz-Ereignisse ohne LernBox-Karte führen über ihre eigene Übungsroute, nicht über das Modul. Wortspeicher-Boxen, Textbox und Tastschreiben sind nicht Teil der Portion.

## 58. Vorlesen nur in der Aufgabe – 31. Oktober 2026

**Beschlossen:** Der Knopf „Vorlesen“ (`app/ui/read-aloud-button.tsx`, nur lokale Stimmen, Befund B-012) steht dort, wo das Kind den Text für die Aufgabe braucht. Die Lernen-Startseite und die Start- und Einstellungsblätter vor einer Runde (LernBox, Wortspeicher, Kopfrechnen, Laufdiktat allein) haben ihn nicht.

**Zurückgenommen:** In D5-3 (C-007, `docs/umsetzungsplan-audit-welle-3.md`) bekamen am 28. Oktober 2026 „die Anleitungen der Hauptabläufe“ einen Vorlese-Knopf, auch die Begrüßung auf der Startseite und die Startblätter. Am 30. Oktober entfiel er auf der Startseite, am 31. Oktober auf den Start- und Einstellungsblättern. Die Komponente bleibt erhalten.

**Begründung:** Vorlesen hilft beim Lösen einer Aufgabe, nicht bei Begrüßung und Einstellungen. Auf diesen Blättern wäre der Knopf ein weiteres Bedienelement ohne Lernnutzen.

**Nicht wieder einbauen:** Der Knopf kommt nicht zurück auf Startseite, Start- oder Einstellungsblätter, auch wenn eine Anleitung dort lang wirkt. Eine neue Stelle in einer Aufgabe ist erlaubt.

**Bekannte Grenzen:** Kinder, die noch nicht lesen können, brauchen für den Einstieg in eine Runde weiter Hilfe von Erwachsenen. Ohne lokale deutsche Stimme fehlt der Knopf überall.

## 59. Freigaben in der Beta und Google Drive aus – 5. November 2026

**Beschlossen:** Die Projektverantwortliche Lehrkraft gibt vier Bereiche frei, die bisher nur mit Vorschau sichtbar waren: **Gastmodus** (`gastmodus`, Gast-QR und `/gast`), **Aufgaben der Lehrkraft** (`lehrer-aufgaben`, `/lehrer/aufgaben`), **Startpunkt, Tagestraining und Kompetenzprofil** (`diagnostik`) und **Spiegelschrift** (`spiegelschrift`). Alle stehen im Freigaberegister `src/domain/release.ts` auf `frei`. **Google Drive** im Cloud-Abgleich ist abgeschaltet (`GOOGLE_DRIVE_ENABLED = false` in `src/integrations/cloud-sync/providers.ts`); OneDrive und WebDAV bleiben.

**Begründung:** Die Plattform läuft als Beta. Die Bereiche sind gebaut und getestet; ihr Nutzen zeigt sich erst im Unterricht. Google Drive funktioniert im Abgleich noch nicht und soll nicht als Wahl erscheinen.

**Bekannte Grenzen:** Die pädagogische Abstimmung der Diagnostik (Stufenfolgen des Startpunkts, Regel „sicher“, Welle 3, D2) steht noch aus und wird in der Beta beobachtet. Für den Gastmodus bleibt das Restrisiko SR-004 akzeptiert. Mit `LERNRAUM_FREIGABE` lässt sich jeder Bereich wieder auf `vorschau` stellen.

## 60. Lernwortlisten statt Wortauftrag per Link-QR – 30. Oktober 2026

> Nachgetragen am 14.11.2026 aus `docs/umsetzungsplan-audit-welle-3.md`, Abschnitt D4 (Stand 27.10.2026, umgesetzt am 30.10.2026).

**Beschlossen:** Lernwortlisten der Lehrkraft (Titel und höchstens 200 Wörter) gehen über die vorhandene verschlüsselte Inhaltsübertragung (Code oder QR, 24 Stunden), wie die Vokabelpakete. Das Kind übernimmt sie nach Bestätigung als eigene Wortbox (D4-1 bis D4-5).

**Zurückgenommen:** der Wortauftrag per URL-QR mit den Wörtern im Link (Seite `/lehrer/material/wortauftrag`, Parameter `auftrag=`, `buildWordOrderLink`), entfernt am 30.10.2026. `?woerter=` (Textbox zum Wortspeicher) und `parseWordsParam` bleiben.

**Begründung:** Entscheidung des Entwicklers laut Welle 3, D4: Der Wortauftrag per URL-QR „irritiert neben der Supabase-Übertragung nur“.

**Nicht wieder einbauen:** eigene Wörter der Lehrkraft im Link oder im QR-Code. Ausnahme seit Entscheidung 63: Kennungen mitgelieferter Übungen.

## 61. Satzformate sind erlaubt – 10. November 2026

**Beschlossen:** Satzdiktat und Lückensatz dürfen im Wortspeicher und in der LernBox kommen. Gebaut werden sie frühestens im zweiten Jahr. Quelle: Antwort des Entwicklers nach Phase 2, Nr. 3 (`docs/vision/01-planung.md`); Entwurf A1.

**Zurückgenommen:** Entscheidung 55, „Das Lückensatz-Design 4e wird nicht umgesetzt“.

**Begründung:** Ohne Satz gibt es keine Großschreibung, kein das/dass, kein Komma (Entwurf A1, Bericht 20).

**Nicht wieder einbauen:** Sätze, die zur Laufzeit erzeugt werden. Nur feste, geprüfte Sätze.

## 62. „Erledigt“ ergibt sich aus gezählten Runden – 10. November 2026

**Beschlossen:** Ein Auftrag nennt Übung und Ziel („3 Runden“). Die Abgabe zählt erledigte Runden. Quelle: Antwort nach Phase 2, Nr. 10; Entwurf A2.

**Zurückgenommen:** Entscheidung 45, „Nach dem bewussten Markieren als erledigt“ als einziger Auslöser.

**Begründung:** Selbstauskunft sagt der Lehrkraft nichts; ein Auftrag, der nur auf die Fachseite führt, ist langsamer als ein Arbeitsblatt (Entwurf A2, Bericht 25, F3).

**Nicht wieder einbauen:** einen Erledigt-Knopf ohne Bezug zur Übung. Weiterhin keine Antworten und keine Fehlerwörter im Nachweis.

## 63. Auftrags-QR mit Kennungen mitgelieferter Übungen – 10. November 2026

**Beschlossen:** Ein QR-Code darf Kennungen mitgelieferter Übungen tragen (Wortbox, Stufe, Rechenvorgabe), keine eigenen Wörter. Quelle: Antwort nach Phase 2, Nr. 8; Entwurf A3.

**Zurückgenommen:** die Rücknahme des Auftrags per QR aus Welle 3, D4 (Entscheidung 60), soweit sie mitgelieferte Übungen betrifft.

**Begründung:** Gedruckte Übungskarten lassen sich jedes Jahr wieder nutzen und brauchen kein Lehrergerät (Entwurf A3, Bericht 25, F2).

**Nicht wieder einbauen:** eigene Wörter der Lehrkraft im Link. Dafür bleiben die Lernwortlisten (Entscheidung 60).

## 64. Vokabelstapel werden mündlich nicht „sicher“ – 11. November 2026

**Beschlossen:** Selbsteinschätzung zählt als Üben und hebt bis Box 3. Ein so geübter Stapel heißt „mündlich gewusst“. Quelle: Bericht 40, E30-2, vom Entwickler am 11.11.2026 mit den übrigen Empfehlungen angenommen (Nachtrag nach Phase 4, Nr. 5); Entwurf A4.

**Zurückgenommen:** die Festlegung vom 27.10.2026 (Welle 3, D2-3), nach der ein Stapel mündlich „sicher“ werden kann.

**Begründung:** Kinder überschätzen „Hab ich gewusst“. In der Rechtschreibung gilt die strengere Regel schon (Entwurf A4).

**Nicht wieder einbauen:** „sicher“ aus Selbsteinschätzung, in keinem Fach.

## 65. Fehler an der Tafel erst ab sechs Teilnehmenden – 11. November 2026

**Beschlossen:** „Häufigste Fehler“ und Fehlerzahlen erscheinen in der Projektion erst ab sechs Kindern. Die Ansicht „Braucht Hilfe“ wird nie projiziert. Quelle: Bericht 40, O5, angenommen am 11.11.2026 (Nachtrag nach Phase 4, Nr. 5); Entwurf A5.

**Zurückgenommen:** die Projektion mit Fehlerzahlen ohne Mindestgröße (Welle 3, D5-5, 27.10.2026).

**Begründung:** In einer Förderstunde mit vier Kindern ist sonst erkennbar, wessen Fehler es ist (Entwurf A5).

**Nicht wieder einbauen:** Fehleranzeigen an der Tafel für Kleingruppen.

## 66. Battle: Störangriffe standardmäßig aus, Ladung über Genauigkeit – 10. November 2026

**Beschlossen:** Tinte und Flimmern sind aus, bis die Lehrkraft sie einschaltet. Angriffe laden über richtige Antworten in Folge, nicht über Tempo. Quelle: Antwort nach Phase 2, Nr. 7; Entwurf A7.

**Zurückgenommen:** der Standard „an“ für Störangriffe (Entscheidung 37 übernahm Battle aus dem Original; `src/integrations/laufdiktat/teacher-session.ts`).

**Begründung:** Im Entwurf nicht angegeben. Das Audit nennt als Befund, dass Tempo-Punkte und Tempo-Wettbewerb Vault 10 und 23 widersprechen („Genauigkeit vor Geschwindigkeit“, D-012).

**Nicht wieder einbauen:** Störungen als Voreinstellung; Ladung, die Schnelligkeit belohnt.

## 67. Lesen: Verständnis vor Lautlesen – 11. November 2026

**Beschlossen:** Lesen kommt nach den drei Etappen, mit Schwerpunkt Leseverständnis. Quelle: Antwort nach Phase 4, Nr. 3; Entwurf A8.

**Zurückgenommen:** die Antwort vom 10.11.2026 (nach Phase 2, Nr. 5), zuerst Tandem-Begleiter, Chorlesen und Wort-Blitz zu bauen.

**Begründung:** Lesetandem und Chorlesen sind im Unterricht schwer umzusetzen (Entwickler, 11.11.2026).

**Nicht wieder einbauen:** Lautlese-Formate als erster Schritt. Als Zusatz bleiben sie möglich.

**Bekannte Grenzen:** Für schwache Leser ist begleitetes Lautlesen besser belegt als Aufgaben am Gerät (Bericht 21).

## 68. Rechtschreib-Wortbox mit Kernbestand – 10. November 2026

**Beschlossen:** Eine Rechtschreib-Wortbox darf mit etwa 30 sehr gut ausgezeichneten Kernwörtern starten. Die großen Boxen bleiben als Wortbank. Quelle: Antwort nach Phase 2, Nr. 2; Entwurf B1. Ergänzt Entscheidung 30 (mindestens 100 Wörter je fester Sammlung); die bestehenden Boxen behalten ihre Größe.

**Begründung:** im Protokoll nicht dokumentiert; die Herleitung steht in Bericht 20 (`docs/vision/20-rechtschreibung-handschrift.md`, Abschnitt 4.2).

## 69. Mathe: Grundrechnen bis Klasse 9 – 10. November 2026

**Beschlossen:** Grundrechnen bis Klasse 9: Stellenwert, Zehnereinmaleins, Kommazahlen, Größen; Brüche und Prozent im Kopf später. Ohne Geometrie und Prüfungsstoff. Quelle: Antwort nach Phase 2, Nr. 1; Entwurf B2. Erweitert Entscheidung 38.

**Begründung:** im Protokoll nicht dokumentiert; die Herleitung steht in Bericht 22 (MD-1).

## 70. Klassentempo ohne Rangliste – 10. November 2026

**Beschlossen:** „Schnelle Antwort: kein eigener Bonus“ meint das einzelne Kind. Die Klasse darf gemeinsam gegen die Uhr und den eigenen Klassenrekord spielen, ohne Rangliste und ohne Bonus für einzelne Kinder. Gebaut wird erst nach der Erprobung. Quelle: Antwort nach Phase 2, Nr. 6; Entwurf B3. Präzisiert Vault 23; berührt 7, 10, 39.

**Begründung:** im Protokoll nicht dokumentiert; die Herleitung steht in Bericht 24 (E-1).

**Bekannte Grenzen:** Auch gemeinsames Tempo kann Druck machen (Bericht 31). Ob „Klasse gegen die Uhr“ kommt, ist offen ([[../25 - Vision/Offene Entscheidungen|Offene Entscheidungen]], Nr. 11).

## 71. Vorlesen in Aufgaben, nur Stimmen des Geräts – 11. November 2026

**Beschlossen:** Der Knopf „Vorlesen“ wird in Aufgaben eingebaut. „Nur lokale Stimmen“ gilt für jede Sprachausgabe, nach einer Prüfung an drei Gerätearten und mit sichtbarem Hinweis. Quelle: Bericht 40, Abschnitt 13, Nr. 7, angenommen am 11.11.2026 (Nachtrag nach Phase 4, Nr. 5); Entwurf B4. Ergänzt Entscheidung 58.

**Begründung:** Entscheidung 58 sagt „nur lokale Stimmen“; der Code hielt das an vier Stellen nicht ein, und der Knopf war nirgends eingebunden (Bericht 40, Abschnitt 10, Nr. 3 und 4).

## 72. Lizenz: Code EUPL-1.2, Inhalte CC BY-SA 4.0 – 11. November 2026

**Beschlossen:** Code unter EUPL-1.2, Inhalte unter CC BY-SA 4.0 in eigenen Dateien. Die Lizenz wird wirklich eingebaut und gehört in die erste Etappe. Vorher: Markenfiguren klären, Bildrechte und Vorgänger-Repositorys prüfen. Quelle: Antwort nach Phase 2, Nr. 11 und nach Phase 4, Nr. 4; Entwurf B5. Berührt 41.

**Begründung:** im Protokoll nicht dokumentiert; die Herleitung steht in Bericht 40, Abschnitt 12.

**Offen:** Ob Name und Logo „Lernraum“ ausgenommen werden (Entwurf B5 schlägt es vor), wer Ersatzfiguren erstellt und ob eine Juristin gefragt wird ([[../25 - Vision/Offene Entscheidungen|Offene Entscheidungen]], Nr. 3). Die Markenfiguren sind am 12.11.2026 zurückgestellt (Abschnitt 11, „Noch offen“).

## 73. „Mein Stand“ statt „Kompetenzprofil“ – 11. November 2026

**Beschlossen:** Kinder lesen „Mein Stand“ statt „Kompetenzprofil“; Wortliste aus [[../25 - Vision/Förderkreislauf|Förderkreislauf]]. Die interne Kennung `diagnostik` bleibt. Quelle: Bericht 40, E30-7, angenommen am 11.11.2026; Entwurf B6. Berührt 31, 59.

**Begründung:** Die Umbenennung der internen Kennung kostet nur (Bericht 40, E30-7). Für die neue Bezeichnung: im Protokoll nicht dokumentiert; Herleitung in Bericht 30.

## 74. Zuschnitt für zwölf Monate – 11. November 2026

**Beschlossen:** Rund 65 Bausteine in drei Etappen; eigene Schule und zwei bis drei Pilotschulen statt „Schulamtsbezirk“; eine Inhaltslinie zur Zeit. Quelle: Bericht 40, Abschnitt 13, Nr. 1, 2 und 4, angenommen am 11.11.2026; Entwurf B7. Berührt 39; Audit I.6.

**Begründung:** im Protokoll nicht dokumentiert; die Kapazitätsrechnung steht in Bericht 40, Abschnitte 4 und 8.

## 75. s-Schreibung in zwei Schritten statt „summen“ – 12. November 2026

**Beschlossen:** Die Wortbox „s, ss und ß“ erklärt die s-Schreibung in zwei Schritten. Erstens: Nach kurzem Vokal schreibt man ss (Wasser). Zweitens: Nach langem Vokal sind ß und s Merkstellen; Hilfe gibt die Wortfamilie (Fuß – Füße, Gras – Gräser). Quelle: Entscheidungen zur Umsetzung der Sofortliste, Nr. 1 (`docs/vision/01-planung.md`). Umgesetzt in `src/domain/german-learning-content.ts`; das Kinder-Glossar (`src/domain/child-glossary.ts`) verbietet „stimmhaft“ und die Probe „Summt das s?“ in Schülertexten.

**Zurückgenommen:** der Regeltext „Verlängere das Wort und hör genau: Summt das s (Haus, Häuser; Hase), schreibst du s …“ (Version 0.9.3, Wortbox aus Entscheidung 55).

**Begründung:** In süddeutscher Aussprache gibt es kein stimmhaftes s; für bayerische Kinder ist die Probe unbrauchbar (Bericht 20, F6 und Frage 7.5).

**Nicht wieder einbauen:** eine Hörprobe für die s-Schreibung, die ein stimmhaftes („summendes“) s voraussetzt.

## 76. Textbox: Texte bleiben sichtbar, intern „ungeprüft“ – 12. November 2026

**Beschlossen:** Die bekannten Fehler der Textbox werden korrigiert (u. a. vier Texte mit falschen Zielwörtern). Die Texte bleiben sichtbar und tragen intern den Vermerk „ungeprüft“; der Entwickler prüft nach und nach. Quelle: Entscheidungen zur Umsetzung der Sofortliste, Nr. 2. Umgesetzt als Feld `review` je Text in `src/domain/textbox-library.ts` (`textboxReview(id)`); es erscheint nicht in der Oberfläche. Korrigiert sind TXT-002, 011, 024, 034, 046 und 048 (`docs/inhalte/textbox.md`).

**Berichtigt:** Entscheidung 54 nannte die Texte „von der Lehrkraft fachlich geprüft“. Das stimmte nicht (`docs/inhalte/textbox.md`, „Stand“).

**Zurückgenommen:** die Antwort vom 10.11.2026 (nach Phase 2, Nr. 4) und Entwurf A6, nach denen 15 Texte geprüft und die übrigen bis zur Prüfung ausgeblendet werden.

**Begründung:** nicht dokumentiert. Belegt ist nur, dass der Entwickler die Texte nach und nach selbst prüft.

**Nicht wieder einbauen:** den Vermerk „ungeprüft“ in der Oberfläche, und das Ausblenden ungeprüfter Texte, solange der Entwickler es nicht neu entscheidet.

**Bekannte Grenzen:** Alle 50 Texte sind weiter ungeprüft. Ton und Themen sind oft Grundschule (Bericht 20, F11).

## 77. LernBox-Lernformen sofort frei, keine Sterne – 15. November 2026

**Beschlossen:** „Zuordnen“ und „Test“ in der LernBox sind sofort allgemein freigegeben (`lernbox-lernformen` auf `frei`), ohne zwei Wochen Vorschau (V-8). Die Rückmeldung im Test kommt erst am Ende, wie umgesetzt (V-3). Es gibt vorerst keine Sterne (V-9), weil es noch keinen Zähler zum Auswerten gibt; die Option ist nur als Kommentar in `src/domain/release.ts` vorbereitet, nichts ist gebaut. Quelle: Entscheidungen des Entwicklers nach dem Testen, Nr. 1 bis 3 (`docs/vision/01-planung.md`, 15.11.2026). Plan: `docs/umsetzungsplan-lernbox-lernformen.md`.

**Begründung:** Der Entwickler hat die Lernformen getestet und braucht keine Erprobungszeit in der Vorschau. Für Sterne fehlt der Zähler.

## 78. Battle: Störangriffe wieder standardmäßig an – 15. November 2026

**Beschlossen:** Tinte und Flimmern sind in den Live-Einstellungen der Lehrkraft wieder vorausgewählt (Lehrerwahl, Raumschema, Vorbereitung). Weiterhin gilt: Ladung nur über Richtig-Serien beim ersten Versuch, Meldungen ohne Absender, und ohne aktivierte Störangriffe keine Ladeleiste. Quelle: Entscheidungen des Entwicklers nach dem Testen, Nr. 4 (`docs/vision/01-planung.md`, 15.11.2026). Berührt 66.

**Zurückgenommen:** teilweise die Festlegung vom 10.11.2026 (Nachtrag nach Phase 2, Nr. 7; Entscheidung 66), nach der Tinte und Flimmern standardmäßig aus sind. Unverändert bleiben dort die Ladung über Richtig-Serien und die Meldungen ohne Absender.

**Begründung:** Der Entwickler hat es getestet: Mit Störangriffen macht Battle mehr Spaß.

**Nicht wieder einbauen:** Störangriffe nicht wieder standardmäßig ausschalten, ohne den Entwickler zu fragen.

## 79. Schreiberleichterung (LRS-Toleranz) pausiert – 15. November 2026

**Beschlossen:** Die Schreiberleichterung wird deaktiviert und pausiert. Die Lehrkraft sieht keine Schalter mehr (Klassenliste „LRS“, Zähler, Hinweis bei der Klassenwahl im Raum). Im Live-Raum wird eine vorhandene Freigabe nicht mehr angewendet: Alle Kinder werden gleich streng bewertet, ohne Toleranz und mit den Standardregeln für die Platzierung. Umgesetzt über den Freigabebereich `schreiberleichterung` mit Stufe `aus` (`src/domain/release.ts`, README-Tabelle); er ist ohne Route, die Wirkung hängt in `app/raum/use-writing-relief.ts`. Gespeicherte Daten bleiben unverändert lesbar: Klassenstempel, Freigaben und QR-Codes mit dem Merkmal werden nur ignoriert, kein Datenformat ist geändert, nichts ist gelöscht. Wieder einschalten: Stufe im Register ändern oder `LERNRAUM_FREIGABE=schreiberleichterung=frei`. Quelle: Entscheidungen des Entwicklers nach dem Testen, Nr. 13 (`docs/vision/01-planung.md`, 15.11.2026). Berührt 50.

**Zurückgenommen:** Entscheidung 50 (Schreiberleichterung über Klassenstempel ohne Lehrerlogin, 2. Oktober 2026), soweit sie die Wirkung im Raum und die Schalter der Lehrkraft betrifft. Die Mechanik (Klassenstempel, Signatur, QR-Format) bleibt als ruhende Funktion erhalten.

**Begründung:** Lernraum ist ein Übungswerkzeug, und LRS verlangt Übung, keine Toleranz (Entwickler).

**Nicht wieder einbauen ohne Rückfrage:** die Schreiberleichterung nicht einschalten und keine Toleranz für einzelne Kinder in Runden anwenden, ohne den Entwickler zu fragen.

## 80. Vorlesen mit Sprachmodell im Browser (Vorschau) – 23. November 2026

**Beschlossen:** Auf Wunsch der projektverantwortlichen Lehrkraft wird „Weg 2“ gebaut: Das Sprachmodell KittenTTS 2 Nano liest auf dem Gerät vor, zunächst nur mit Vorschau (Freigabebereich `sprachmodell`, Plan `docs/umsetzungsplan-sprachmodell.md`). Gibt es ein Modell für die Sprache, spricht zuerst das Modell, danach nur eine Stimme, die auf dem Gerät läuft. Ohne Modell bleibt das Vorlesen wie bisher. Die Lautschrift kommt aus einem eigenen Build von eSpeak NG 1.51 (Ubuntu-Quellpaket, Emscripten 3.1.6, nur Deutsch und US-Englisch). Der Build ist reproduzierbar und liegt mit GPL-Text, Quellen und Prüfsummen unter `public/speech/phonemizer/`. Die Dateien landen in einem eigenen Cache (`sprachmodell-v1`), der App-Updates übersteht.

**Zurückgenommen:** `docs/umsetzungsplan-vorlesen.md`, Abschnitt 2: „Keine Cloud-Sprachausgabe, keine Sprachmodelle im Browser“. Der Teil „keine Cloud-Sprachausgabe“ gilt weiter.

**Begründung:** Wegen B-012 fallen in Edge und Chrome am Desktop die guten Netzwerkstimmen weg. Ohne lokale deutsche Stimme gibt es dann keinen Vorlese-Knopf und keine Stufe 6. Der Prototyp der Lehrkraft hat Deutsch und Englisch im Browser gezeigt, auch offline und auf iPad und Android.

**Nicht wieder einbauen:** Kein Phonemizer-Paket ohne festgelegte Quellen und ohne Lizenzdatei, wie `@diffusionstudio/piper-wasm` (nennt MIT, enthält GPL-3-Code, Quellen mit `git clone --depth 1`). Keine Netzwerkstimme als Rückfall, wenn das Modell ausfällt. Keine Sprachmodell-Dateien im App-Vorabcache oder in Caches mit dem Präfix `lernraum-`, denn die löscht der Service Worker bei jedem Update.

**Bekannte Grenzen:** Modell- und Stimmdateien fehlen im Repository noch (`src/speech/model/sources.json` ist leer), bis sie aus dem Prototyp übernommen sind. Bis dahin ändert die Vorschau nichts. Freigabe für alle erst nach Lizenzklärung, Hörtest mit echten Wortlisten, Offline-Test auf dem iPad und Messung auf dem ältesten Schulgerät (Plan, Abschnitt 7). Das erste Laden umfasst etwa 15 MB ONNX Runtime, 1,3 MB Phonemizer und das Modell.

## 81. KittenTTS 2 Nano fest in Lernraum, Stimmenwahl in den Einstellungen – 23. November 2026

**Beschlossen:** Auf Wunsch der projektverantwortlichen Lehrkraft gehört KittenTTS 2 Nano (int8, Deutsch und Englisch, Revision `0843ae6…` von `KittenML/kitten-tts-2-nano`, Apache-2.0) fest zu Lernraum. Die Dateien liegen im Repository unter `public/speech/kitten2/` und werden mit der App ausgeliefert; zur Laufzeit lädt Lernraum nichts von Hugging Face. In den Einstellungen (Schüler und Lehrkraft) gibt es „Vorlesen“: Stimme je Sprache wählen, Probe hören, Sprache installieren oder entfernen. Die Sprache folgt dem Inhalt (z. B. der Sprache einer LernBox). Als installierte App lädt Lernraum Deutsch nach dem Start im Hintergrund. Der Phonemizer wird aus eSpeak NG 1.52 gebaut. Die Textaufbereitung bildet `kittenml` 0.9.8 nach und stimmt bei 41 deutschen Referenzsätzen mit der Original-Pipeline überein (`scripts/phonemizer/parity.mjs`). Plan: `docs/umsetzungsplan-sprachmodell.md`, Abschnitt 10.

**Zurückgenommen:** Entscheidung 80, Punkt „Phonemizer aus eSpeak NG 1.51“. 1.51 kennt das kurze ü (`ʏ`) nicht, mit dem KittenTTS 2 trainiert wurde („Flüsse“ klang wie „Flüüse“).

**Begründung:** Bessere und auf allen Geräten gleiche Sprachausgabe, ohne dass Text das Gerät verlässt (B-012). Die Stimme ist eine Geschmacks- und Hörfrage und gehört deshalb in die Einstellungen; die Sprache ergibt sich aus der Übung.

**Nicht wieder einbauen:** Keine Modelldateien zur Laufzeit von Hugging Face oder einem anderen fremden Server. Kein eSpeak NG älter als 1.52 für KittenTTS 2. Kein automatisches Laden im normalen Browser-Tab (nur in der installierten App oder auf Knopfdruck).

**Bekannte Grenzen:** Englisch ohne misakis Hauptwörterbuch und ohne das BART-Modell des Originals: seltene Wörter können anders klingen. Erstes Laden etwa 34 MB (Deutsch), Englisch etwa 23 MB dazu. Das Repository wächst um etwa 45 MB. Weiter nur in der Vorschau, bis Hörtest, iPad-Offline-Test, Messung und Lizenzklärung erledigt sind.

## 82. Lernraum-Stimme für alle, je Gerät abschaltbar – 24. November 2026

**Beschlossen:** Die projektverantwortliche Lehrkraft gibt die Lernraum-Stimme (KittenTTS 2 Nano) für alle frei: Freigabebereich `sprachmodell` steht auf `frei`. Sie ist fester Bestandteil von Lernraum und lässt sich in den Einstellungen „Vorlesen“ je Gerät mit „Lernraum-Stimme verwenden“ ein- und ausschalten (Vorgabe: an). Ist eine Sprache noch nicht installiert, liest beim ersten Mal die Gerätestimme, während Lernraum die Sprache im Hintergrund installiert. Plan: `docs/umsetzungsplan-sprachmodell.md`, 10.6.

**Zurückgenommen:** Entscheidung 80 und 81, „nur in der Vorschau, Freigabe für alle erst nach Hörtest, iPad-Offline-Test, Messung und Lizenzklärung“. Diese Punkte bleiben als Aufgaben im Betrieb, sind aber keine Voraussetzung für die Freigabe mehr.

**Ergänzt:** Entscheidung 71 und die Festlegung vom 15.11.2026 (Vision, Nr. 5: „Es bleibt bei lokalen Gerätestimmen“). Die Lernraum-Stimme spricht zuerst. Von den Gerätestimmen zählen weiter nur solche, die auf dem Gerät laufen; ohne passende Stimme erscheint ein Hinweis statt Stille.

**Nummerierung:** Die Einträge 80 bis 82 standen zuerst als 60 bis 62 im Protokoll. Beim Zusammenführen mit den Einträgen 60 bis 79 aus den Sofort-Reparaturen (30.10. bis 15.11.2026) wurden sie am 24.11.2026 umnummeriert.

**Begründung:** Die Sprachausgabe soll für alle besser werden. Wer die Gerätestimme vorzieht oder Probleme hat, schaltet die Lernraum-Stimme auf seinem Gerät aus.

**Nicht wieder einbauen:** Keine Lernraum-Stimme ohne Schalter in den Einstellungen. Kein ungefragtes Vorladen nicht installierter Sprachen beim Öffnen einer Seite.

**Bekannte Grenzen:** Beim allerersten Vorlesen kann noch die Gerätestimme sprechen, danach die Lernraum-Stimme. Ohne Gerätestimme dauert das erste Vorlesen so lange wie die Installation (etwa 34 MB). Englisch weiter ohne BART-G2P. Notbremse: `LERNRAUM_FREIGABE=sprachmodell=aus`.

## 83. Wortspeicher: Anzeigen zählen nach oben – 24. November 2026

**Beschlossen:** Die Karten der Wortboxen zählen, was das Kind kann, statt den Rest zu zeigen (I31-4, Bericht 31; E30-1, Zählung in Wörtern). Statt „12 / 105 sicher“ steht „12 Wörter sicher“, statt „Stufe 3 · 25 % der Box (1 von 4 Wörtern)“ steht „Stufe 3 · 1 Wort geschafft“, und im Startblatt nennt die Stufe „N Wörter geschafft“ statt „% der Box“. Der Fortschrittsbalken bleibt. Plan: `docs/umsetzungsplan-vision-etappe-1.md`.

**Zurückgenommen:** `docs/umsetzungsplan-lernraum-ui-v2.md`, Wortspeicher-Karten vom 05.11.2026: „Stufe 3 · 25 % der Box (1 von 4 Wörtern)“.

**Begründung:** „3 / 105“ und Prozent der Box zeigen einem schwachen Kind vor allem, wie viel fehlt (Bericht 31, I31-4). Die Regel „Fehler setzt auf Box 1“ bleibt (O6); nur die Anzeige ändert sich.

**Nicht wieder einbauen:** Keine Gesamtzahl der Box und keine Prozentangabe „der Box“ in Schüleransichten des Wortspeichers.

## 84. LernBox: mischbare Fragearten statt „Test“ – 24. November 2026

**Beschlossen:** Im Start-Fenster eines Stapels wählt das Kind eine, zwei oder drei Fragearten: Schreiben, Mündlich und Auswahl. Die Runde wechselt Karte für Karte zwischen ihnen. Die Rückmeldung kommt nach jeder Karte. Jede Art behält ihre Box-Regel: Schreiben wie der Schreibmodus, Mündlich wie bisher (64), Auswahl ändert nichts (LF-1/LF-3). „Zuordnen“ bleibt eine eigene Lernform, jetzt in zwei Spalten. Quelle: Entscheidung des Entwicklers vom 15.11.2026 (Roadmap), Rückmeldung je Karte bestätigt am 24.11.2026. Plan: `docs/umsetzungsplan-lernbox-lernformen.md`.

**Zurückgenommen:** Entscheidung 77, Teil „Test“ als eigene Lernform mit Rückmeldung erst am Ende (V-3). Lernformen-Plan LF-5 („eine Schreibfrage zu einer nicht fälligen Karte ändert nichts“): In der Mischung gilt für Schreiben die Regel des Schreibmodus.

**Begründung:** Ein Stapel, mehrere Fragearten wie bei Quizlet; Rückmeldung je Karte wie in den übrigen Lernformen der LernBox.

**Nicht wieder einbauen:** Kein eigener „Test“ mit Auswertung erst am Ende neben den mischbaren Fragearten. Keine Box-Änderung durch Auswahlfragen.

## 85. Gerätetyp und Sperre im Lehrerbereich frei – 24. November 2026

**Beschlossen:** Der Freigabebereich `lehrer-geraet` (Wahl „Mein Gerät“ / „Tafel“, Sperre der Personenbereiche auf der Tafel, PIN-Sperre) steht auf `frei` (L25-9, Bericht 25, F6). Quelle: Entscheidung des Entwicklers vom 24.11.2026.

**Begründung:** Nachsitzen und Üben am Lehrertablet, ohne dass ein Kind die Namensliste erreicht.

## 86. Schnellstart im Lehrerbereich aus – 25. November 2026

**Beschlossen:** Der Abschnitt „Schnellstart“ auf der Lehrer-Startseite ist aus (Freigabebereich `schnellstart`, Stufe `aus`). Das betrifft „Kopfrechnen live“ nach Jahrgang (L25-10), die Vorgaben Einmaleins, Zehnerübergang und Plus/Minus bis 1000 sowie die Wortboxen als Live-Quelle (M24-6). Der Code bleibt erhalten. Quelle: Rückmeldung des Entwicklers nach dem Ausprobieren am 25.11.2026.

**Zurückgenommen:** Statustafel Etappe 1, L25-10 und M24-6 „umgesetzt“ (#62), soweit es den Einstieg auf der Startseite betrifft.

**Begründung:** Eine Vorauswahl nach Jahrgang und feste Vorgaben passen nicht; die Lehrkraft will den Inhalt selbst einstellen. Der Start sprang ohne Einstellungsschritt direkt zum QR-Code. Die Platzierung über den Reitern gefällt nicht.

**Nicht wieder einbauen:** Keinen Raumstart, der den Einstellungsschritt überspringt. Keine Vorauswahl nach Jahrgang oder Klassenstufe.

**Später überdenken:** Wortboxen als Quelle für ein Laufdiktat. Die Idee bleibt, Ort und Ablauf sind neu zu klären.

## 87. Inhalte zuerst (K8): Startseite bleibt, ein Editor, Reiter „Für die Kinder“ – 25. November 2026

**Beschlossen:** Entscheidungen des Entwicklers zu `docs/umsetzungsplan-inhalte-zuerst.md`, Abschnitt 4:

1. **E-K8-1, nein:** Die Startseite heißt weiter „Neues Laufdiktat“. K8-4 entfällt.
2. **E-K8-2, ja:** Für Vokabelpakete bleibt ein Editor, der Inhaltsschritt des Live-Raums. Die Freigabe-Seite zeigt nur noch Auswahl, QR-Code und Laufzeit (K8-5).
3. **E-K8-3, ja:** „Als Aufgabe stellen“ kommt erst mit L25-5 (Etappe 2).
4. **E-K8-4, ja:** Ein eigener Reiter „Für die Kinder“ auf der Startseite sammelt, was per QR-Code auf die Geräte geht: Vokabelpakete und Lernwortlisten (K8-3).

**Begründung:** Zwei Formulare für dasselbe Vokabelpaket verwirren (Audit C-010). Lernwortlisten starten keinen Raum und passen nicht in „Vorbereitet“ und „Archiv“.

## 88. Auftrag mit Übung: Rundenziel statt Material und Erledigt-Knopf – 30. November 2026

**Beschlossen:** Umsetzung von Entscheidung 62 und 63 in den Aufträgen (L25-5). Quelle: Antworten des Entwicklers vom 30.11.2026.

1. Die Lehrkraft wählt die Übung wie bei den Übungskarten: Wortbox und Stufe, Rechenart und Zahlenraum oder Mittelschul-Arten. Die Verknüpfung mit Material aus der Ablage entfällt im Auftragsformular; bestehende Verknüpfungen bleiben gespeichert.
2. Die Lehrkraft wählt 1 bis 10 Runden. Es gibt keine Vorauswahl.
3. Das Kind öffnet die Übung direkt. Der Auftrag zählt Runden seit der Ausgabe und gilt bei Erreichen des Ziels als erledigt; der Leistungs-QR entsteht wie bisher.
4. „Als erledigt markieren“ gibt es nur noch bei Aufträgen ohne Übung.

**Begründung:** Entscheidung 62 verlangt einen Bezug zur Übung; ein Knopf daneben würde das Zählen umgehen.

**Nicht wieder einbauen:** einen Erledigt-Knopf bei Aufträgen mit Übung. Keine voreingestellte Rundenzahl.

## 89. Markenfiguren entfernt, Impressum freigegeben – 3. Dezember 2026

**Beschlossen:** Antworten des Entwicklers vom 3.12.2026 („entfernen brand name Karaktere“, „Impressum fertig machen, richtige Adresse lassen wir aber noch auf Anfrage“).

1. Die geheimen Figuren enthalten nur noch gemeinfreie Gestalten und historische Personen. Entfernt sind 29 Zeichnungen mit Marken- oder Urheberrechten Dritter: Star Wars (C-3PO, R2-D2, Yoda), DC und Marvel (Batman, Catwoman, Superman, Wonder Woman, Black Widow, Hulk, Spider-Man), Harry Potter (Harry, Hermine, Ron), Stranger Things (Demogorgon, Eleven), Disney (Mirabel), Ghibli (Nausicaä, Ohm), Nintendo (Mario), Die Tribute von Panem (Katniss), Der Herr der Ringe (Frodo und Sam), Willy Wonka, Homer Simpson und Frankenstein in der Universal-Gestalt. Die Klärung der CC0-Frage entfällt damit.
2. Ein Profil mit einer entfernten Figur bleibt gültig: Das Kind behält Tier und Namen, das Bild fällt auf das Tier zurück. Freigeschaltete Figuren bleiben freigeschaltet.
3. Das Impressum gilt als fertig. Die vollständige Anschrift wird weiter auf Anfrage über die E-Mail-Adresse mitgeteilt.

**Begründung:** Vor jeder Lizenzdatei (Entscheidung 72) dürfen keine Dateien im Repository liegen, über die der Entwickler nicht verfügen darf.

**Nicht wieder einbauen:** Figuren aus Comics, Filmen, Serien, Spielen oder Büchern mit bestehenden Rechten Dritter, auch nicht als geheime Figuren.

## 90. Königin entfernt, Bildherkunft genannt, Schnellstart für das Kind, Englisch-Grundlagen frei – 9. Dezember 2026

**Beschlossen:** Antworten des Entwicklers vom 9.12.2026 auf die offenen Fragen aus Etappe 2 („Königin entfernen“, „Anfrage so lassen“, „Lizenz der Tierbilder laut cocomaterial offen … würde trotzdem auf sie verweisen“, „eher 10 min“, „ja“, „muss sich doch aus Übungen ergeben“, Freigabe der Wortpaare „ohne meinen Namen“).

1. Die geheime Figur „Königin Elisabeth“ ist entfernt. Eine reale Person der jüngeren Zeitgeschichte kann Persönlichkeitsrechte berühren. Profile mit dieser Figur bleiben gültig und fallen wie in Entscheidung 89 auf das Tier zurück.
2. Das Impressum bleibt bei „Anschrift auf Anfrage“ (bestätigt 89, Nr. 3).
3. Tierbilder und Figuren stammen von Coco Material und sind nach Angabe der Seite frei nutzbar (CC0). Der Lernraum nennt die Herkunft trotzdem: `public/animals/QUELLE.md`, `public/figuren/QUELLE.md` und ein Abschnitt „Bilder“ im Impressum (R12-12, Teil Bildrechte). Die Lizenzdateien für Code und Inhalte (Entscheidung 72) bleiben offen.
4. **E2-1:** „Üben mit Uhr“ für das Kind kommt, mit 10 statt 20 Minuten als Vorgabe (L25-1).
5. **E2-2:** Der Startpunkt stellt die Übung selbst ein (L25-2, MA-4, F30-6, I31-8). Entscheidung 86 gilt weiter für den Live-Raum der Lehrkraft.
6. **E2-3:** Keine Wahl durch die Lehrkraft nach Jahrgang am Kindgerät. Das Niveau ergibt sich aus den Übungen des Kindes. L25-3 entfällt in dieser Form.

7. **R23-2:** Die 250 englischen Wortpaare „Grundlagen“ sind freigegeben. Der Prüfvermerk lautet auf „Entwickler“, ohne Namen. `/frei/englisch` und der Live-Raum zeigen die 10 Themen.

**Offen:** E2-4 (MA-5, Regel „sicher“ für Mathe) ist erklärt, aber nicht entschieden.

**Begründung:** Bildrechte vor der Lizenzdatei klären (Entscheidung 72, 89). Kurze Übungszeiten passen zum Unterricht; ein Niveau aus Übungen vermeidet eine Vorauswahl nach Jahrgang (Entscheidung 86).

**Nicht wieder einbauen:** Zeichnungen realer Personen der jüngeren Zeitgeschichte als Figuren. Eine Themenliste nach Jahrgang am Kindgerät.

## 91. Satzformate für das/dass und Großschreibung jetzt als Vorschau – 9. Dezember 2026

**Beschlossen:** Antwort des Entwicklers vom 9.12.2026 („ja“) auf die Fragen G-1 bis G-5 in `docs/umsetzungsplan-grossschreibung-das-dass.md`, Abschnitt 12.

1. Die Satzformate (Entscheiden im Satz, Lückensatz, Hören und schreiben) werden jetzt gebaut, Freigabestufe `vorschau` (Bereich `saetze`).
2. Sie stehen im Wortspeicher, Abschnitt „Sätze“, nicht in der LernBox.
3. Satzrunden werden zunächst nicht gespeichert: kein Lernstand, keine Dexie-Version, keine Wirkung auf Wortboxen, LernBox oder Tagesportion.
4. Satzpakete sind eigene, geprüfte Inhaltspakete (`kind: "sentences"`) und warten nicht auf die Kernwörter (R20-2, R20-3).
5. Erstes Paket ist das/dass; die Großschreibung folgt im selben Format.

**Zurückgenommen:** Entscheidung 61, „Gebaut werden sie frühestens im zweiten Jahr“ (nur der Zeitpunkt; als `vorschau` jetzt). Außerdem die Abhängigkeit „R20-11 setzt R20-3 voraus“ aus Bericht 20, Tabelle R20.

**Begründung:** Großschreibung und das/dass sind der Kernstoff der Mittelschule (Offene Entscheidungen Nr. 8). Mit eigenen Satzpaketen hängt der Baustein nicht an 300 Kernwörtern und etwa 5 Stunden Prüfung.

**Nicht wieder einbauen:** Sätze, die zur Laufzeit erzeugt werden (gilt aus 61 weiter); ungeprüfte Satzpakete an der Oberfläche; Speicherung von Satzrunden ohne eigenen Plan mit Migrationstest.

## 92. Mathe „sicher“ erst mit Aufgaben über den Zehner – 9. Dezember 2026

**Beschlossen:** Antwort des Entwicklers vom 9.12.2026 auf E2-4 (MA-5, „Ok“ zum Vorschlag).

1. Bei Plus und Minus mit einem Zahlenraum über 10 heißt eine Familie erst „sicher“, wenn unter ihren sicheren Aufgaben mindestens 3 über den Zehner gehen (z. B. 47 + 8). Die übrigen Bedingungen bleiben: 5 verschiedene Aufgaben, zwei Tage, kein offener Fehler unter Box 3.
2. Fehlt nur das Merkmal, steht im Profil: „Übe auch Aufgaben über den Zehner.“
3. Mal, Geteilt, Plus und Minus bis 10, gemischte Ausdrücke und die Mittelschul-Arten bleiben ohne Merkmalsregel.

**Begründung:** „Sicher bei Plus bis 100“ soll heißen, dass das Kind auch über den Zehner rechnen kann. Bisher reichten fünf beliebige Aufgaben wie 23 + 4.

**Hinweis:** Die Regel wird beim Lesen aus den gespeicherten Übungen berechnet. Familien, die bisher „sicher“ waren, können deshalb wieder auf „im Aufbau“ fallen.

## 93. Deutsch mit KittenTTS 2 Mini, Knacklaut vor Vokalen – 16. Dezember 2026 (zurückgenommen durch 98)

**Beschlossen:** Auf Wunsch der projektverantwortlichen Lehrkraft (Hörvergleich am 16.12.2026: „Mini ist deutlich besser als Nano“, Wahl int4) liest Deutsch mit KittenTTS 2 Mini (int4, Revision `8e89ae2…` von `KittenML/kitten-tts-2-mini`, Apache-2.0). Standardstimme ist Jonas; zur Wahl stehen Jonas, Felix, Lena und Greta. Englisch bleibt bei KittenTTS 2 Nano. Die Modelldatei (47,5 MB) liegt in zwei Teilen im Repository, weil Cloudflare höchstens 25 MiB je Datei ausliefert; der Worker setzt sie zusammen. Vor jedes deutsche Wort, das mit einem Vokal beginnt, setzt die Textaufbereitung einen Knacklaut (`ʔ`), weil eSpeak NG ihn nicht liefert und das Modell den Vokal sonst leise und gerundet einblendet („Auto“ klang wie „Wauto“). Plan: `docs/umsetzungsplan-sprachmodell.md`, Abschnitt 11.

**Zurückgenommen:** Entscheidung 81, Punkt „KittenTTS 2 Nano für Deutsch“ (Stimmen Anna, Mia, Lukas, Paul).

**Begründung:** Die deutsche Nano-Stimme klang unsauber; im Hörvergleich war Mini deutlich besser. Mini nutzt dieselben Ein- und Ausgaben und dieselbe deutsche Lautschrift wie Nano.

**Nicht wieder einbauen:** Kein Nano für Deutsch ohne neuen Hörvergleich. Keine Modelldatei über 25 MiB unter `public/`. Kein Laden von Hugging Face zur Laufzeit (gilt weiter aus 81).

**Bekannte Grenzen:** Erstes Laden für Deutsch etwa 70 MB statt 34 MB. Mini rechnet etwa dreimal so lange wie Nano; das Vorab-Erzeugen (Plan 10.7) fängt das meist ab, auf schwachen Tablets kann das erste Vorlesen trotzdem spürbar warten. Eine gespeicherte Stimmenwahl (Anna, Mia, Lukas, Paul) fällt auf Jonas zurück.

## 94. Startpunkt mit einer Regel und Üben mit Uhr – 17. Dezember 2026

**Beschlossen:** Umsetzung von Entscheidung 90, E2-1 und E2-2 (Antwort des Entwicklers vom 16.12.2026: „continue“ auf das Angebot, L25-1 und L25-2 zu bauen).

1. **Eine Regel für beide Fächer (F30-6):** Erst eine leichte Aufwärmaufgabe (I31-8), die nicht zählt. Dann Start in der Mitte der Stufen. Zwei richtige Aufgaben: eine Stufe höher. Die erste Aufgabe einer Stufe falsch: eine Stufe tiefer, bis eine Stufe ganz gelingt; vorgeschlagen wird die Stufe darüber. Erst die zweite Aufgabe falsch: Vorschlag ist diese Stufe.
2. **Kopfrechnen (MA-4):** feste Aufgaben je Stufe statt Zufall, dazu drei Mittelschul-Stufen (Zehnereinmaleins, große Zahlen, Komma). Die Aufgaben sind ein Entwurf zur fachlichen Prüfung (`src/domain/start-point.ts`, `MATH_LEVELS`).
3. **Startpunkt stellt ein (L25-2):** „Los geht's“ öffnet Wortbox und Stufe bzw. Rechenart und Zahlenraum oder Mittelschul-Art schon eingestellt (`?von=startpunkt`). Das Kind startet die Runde selbst (Entscheidung 86).
4. **Üben mit Uhr (L25-1):** Link „Üben mit Uhr“ auf „Lernen“. Fach wählen, Startpunkt, dann eine Uhr mit 10 Minuten in der Übung. Die Uhr liegt nur im Tab (`sessionStorage`), unterbricht keine Runde und lässt sich beenden. Kein Wechsel in eine zweite Übung.
5. Das Ergebnis nennt zuerst, wie viele Aufgaben gelangen (I31-8).

**Zurückgenommen:** Die Folge des Startpunkts aus Welle 3, D2-1: Aufgaben in steigender Schwierigkeit ab der leichtesten Stufe, Ende nach zwei Fehlern auf einer Stufe, höchstens 12 Aufgaben, Rechenaufgaben aus dem Zufall.

**Begründung:** Jugendliche starten nicht bei 3 + 4 (MA-4); ein Einstieg in der Mitte braucht weniger Aufgaben. Kinder erleben den Einstieg nicht als Test (I31-8).

**Nicht wieder einbauen:** Startpunkt, der nur vorschlägt und die Übung nicht einstellt. Eine Uhr, die eine laufende Runde abbricht.

**Bekannte Grenzen:** Die Reihenfolge der Mathe-Stufen (Einmaleins vor Plus und Minus bis 1000) ist eine Setzung. Frühere Startpunkt-Antworten bleiben gewöhnliche Lernereignisse.

## 95. Lernraum-Stimme erst nach Zustimmung im Rundgang, dann überall geladen – 17. Dezember 2026

**Beschlossen:** Auf Wunsch der projektverantwortlichen Lehrkraft (17.12.2026: Beim ersten Besuch darauf hinweisen, dass für eine bessere Sprache lokale KI verwendet wird, und das im Rundgang bestätigen lassen) fragt der Rundgang nach der Lernraum-Stimme (KittenTTS), bei Kindern und Lehrkräften. Die Frage nennt, dass die KI nur auf dem Gerät läuft und einmal etwa 70 MB lädt.

1. „Ja“ speichert die Zustimmung je Gerät (`lernraum:vorlesen-modell` = `1`) und lädt Deutsch sofort im Hintergrund. Mit Zustimmung lädt der Lernraum Deutsch auch im Browser-Tab nach dem Start nach (nicht nur als installierte App), außer im Datensparmodus. So liest schon das erste Vorlesen mit der Lernraum-Stimme.
2. „Nein“ schaltet die Lernraum-Stimme auf dem Gerät aus (`0`); es liest die Gerätestimme.
3. Ohne Antwort (Rundgang übersprungen) lädt der Lernraum nichts. Ist Deutsch schon installiert, spricht die Lernraum-Stimme weiter; sonst liest die Gerätestimme.
4. Wer den Rundgang schon gesehen hat (Version 1), sieht beim nächsten Besuch nur diese Frage (Rundgang-Version 2, neue Schritte tragen `since`).
5. Schalter und „Installieren“ in den Einstellungen „Vorlesen“ bleiben; der Schalter gilt als Antwort.

**Zurückgenommen:** Aus Entscheidung 82 der Teil „Vorgabe: an; ist eine Sprache noch nicht installiert, installiert Lernraum sie beim ersten Vorlesen im Hintergrund“ ohne Nachfrage. Aus dem Plan 10.5 „Im Browser-Tab lädt eine Sprache beim ersten Vorlesen“.

**Begründung:** Rund 70 MB auf einem Schulgerät zu laden, braucht eine bewusste Zustimmung; dafür soll die bessere Stimme danach überall und von Anfang an sprechen.

**Nicht wieder einbauen:** Das Modell ohne Zustimmung laden.

**Bekannte Grenzen:** Ohne Zustimmung, ohne installiertes Modell und ohne lokale Gerätestimme bleibt das Vorlesen bei einem Hinweis statt Ton.

## 96. Kein Knacklaut mehr, Anfangsgeräusch abschneiden, mit Zustimmung nie die Gerätestimme – 18. Dezember 2026

**Beschlossen:** Auf Meldung der projektverantwortlichen Lehrkraft (18.12.2026: „hmpf“ vor jedem deutschen Wort, „Auto“ klingt schwer, beim ersten Drücken die Browserstimme, lange Wartezeit):

1. **Anfang abschneiden:** KittenTTS 2 Mini erzeugt im Start-Token vor jedem Text etwa 0,2 s Stille, ein kurzes Geräusch, Nachhall und eine leise Lücke, zusammen etwa 0,6 s vor dem Wort. Lernraum schneidet das erste Stück an der leisesten Stelle dieser Lücke (`leadingNoiseEnd`, nach Lautstärke in 10-ms-Fenstern). Gemessen in Node für Jonas, Felix, Lena und Greta.
2. **Kein Knacklaut:** Mit `ʔ` erzeugt Mini vor dem Vokal etwa 0,2 s Gemurmel („Auto“, „Abend“, „Eis“); ohne `ʔ` setzt der Vokal nach dem neuen Schnitt innerhalb von 10 bis 40 ms ein. `glottalOnsets` bleibt im Code, ist aber aus.
3. **Mit Zustimmung nie die Gerätestimme:** Ist Deutsch noch nicht installiert, lädt Lernraum und wartet auf das Modell, statt einmal mit der Gerätestimme zu lesen.
4. **Vorab erzeugen** jetzt auch bei Kernwörtern, Sätzen, Startpunkt und allen Vorlesen-Knöpfen.

**Zurückgenommen:** Aus Entscheidung 93 der Knacklaut vor Vokalen. Aus Entscheidung 95 und Plan 10.6: „Mit Gerätestimme gleich vorlesen und die Sprache im Hintergrund installieren“ (gilt nur noch ohne Zustimmung nicht, dort lädt nichts).

**Begründung:** Messung der Hüllkurven vorher/nachher; Hörproben in den Projektdateien (`aussprache/hmpf-vergleich/`).

**Nicht wieder einbauen:** Das erste Stück ungekürzt abspielen. Knacklaut vor Vokalen mit Mini ohne neuen Hörvergleich.

**Bekannte Grenzen:** Der Schnitt richtet sich nach der Lautstärke; die Länge des ersten Stücks schwankt darum leicht mit dem Rauschen des Modells. Mit Zustimmung, aber ohne fertigen Download wartet das erste Vorlesen, bis etwa 70 MB geladen sind.

## 97. Grundlagen-Wortbox „lautgetreu und Silbe“ als unterste Stufe – 18. Dezember 2026

**Beschlossen:** Vorlage O4 (`docs/vision/31-inklusion.md`) mit Ja beantwortet (Entwickler, 18.12.2026: „Grundlagen Wortbox ein go“). Neue feste Wortbox `basics` „Grundlagen: lautgetreu und Silbe“ mit 40 zwei- und dreisilbigen Wörtern ohne Phänomen einer höheren Stufe (kein ie, kein Doppelkonsonant, kein ck oder tz, kein d/g/b am Ende, kein ä/äu, kein Dehnungs-h, kein ss oder ß, kein sp/st am Anfang, kein v), Strategie Silbieren. Sie ist die unterste Stufe des Startpunkts Rechtschreibung (Prüfwörter Tomate, Elefant). Der Startpunkt beginnt weiter bei „ck und tz“ (Mitte von jetzt sieben Stufen, Entscheidung 94). Umgesetzt als I31-6. Ergänzt Entscheidung 68: Die Box ist ein Kernbestand (`core`) und darf unter 100 Wörtern bleiben.

**Begründung:** Ohne diese Stufe beginnt ein Kind mit großen Lücken bei „ie“ und damit mit Misserfolg (Bericht 31, P1).

**Bekannte Grenzen:** Keine Anlautbilder und keine Handschrift, kein Lehrgang (Bericht 20, Stufe A bleibt sonst offen). Wer im Startpunkt schon bei „Langes i“ an der ersten Aufgabe scheitert, landet jetzt in „Grundlagen“ statt in „Langes i“.

## 98. Deutsch mit Piper Thorsten statt KittenTTS 2 Mini, „!“ an Einzelwörtern – 19. Dezember 2026

**Beschlossen:** Nach dem Hörtest der projektverantwortlichen Lehrkraft (18./19.12.2026: Mini-Stimmen nicht freigabefähig, „Hund“ → „Hunte“, „Eis“ → „Eise“, „rot“ → „rote“, Jonas mit „Äh-“ vor Wörtern; im Vergleich „Thorsten ist mit Abstand das Beste“) liest Deutsch mit Piper Thorsten, Qualität mittel (`rhasspy/piper-voices`, Revision `f91ed70…`, Modell MIT, Aufnahmen CC0, 22,05 kHz, 63 MB in drei Teilen). Es gibt eine deutsche Stimme (Thorsten). Englisch bleibt bei KittenTTS 2 Nano.

1. **Eingabe wie Piper 1.5:** eSpeak-NG-Lautschrift ohne Verbindungszeichen, Satzzeichen bleiben, Unicode-NFD, Doppelvokale (`aɪ`, `aʊ`, `ɔɪ`) als ein Zeichen. Die Hörproben vom 19.12. nutzten noch die alte Zerlegung (`ç` am Stück, `a`+`ɪ` getrennt); die Konfiguration des Modells zeigt, dass es mit der neuen trainiert ist.
2. **„!“ an Einzelwörtern:** Ein einzeln vorgelesenes Wort ohne Satzzeichen am Ende bekommt ein „!“ (Hörvergleich 19.12.: „zwei ist besser, vor allem sch-Laute“). Knacklaut-Varianten für „Eis“ klangen schlechter.
3. **Klang original:** Keine Bassabsenkung (Wahl der Lehrkraft am 19.12. zwischen Original, −4 dB und −8 dB: „original“). Lautstärke auf Spitze 0,7 angehoben.
4. Für Piper kein Zuschnitt nach `leadingNoiseEnd`; der gilt nur für KittenTTS (Englisch).

**Zurückgenommen:** Entscheidung 93 (Deutsch mit KittenTTS 2 Mini, Stimmen Jonas, Felix, Lena, Greta). Aus Entscheidung 96 gilt der Anfangsschnitt nur noch für Englisch.

**Begründung:** Hörproben in den Projektdateien (`aussprache/stimmenvergleich/`, `aussprache/thorsten-app/`); Mini erzeugt Schwa nach Endkonsonanten auch in voller Genauigkeit, also im Modell selbst. Canora German und Thorsten emotional/lebhafter klangen schlechter, Pavoque ist nicht frei (CC BY-NC-SA).

**Nicht wieder einbauen:** KittenTTS 2 Mini oder Nano für Deutsch ohne neuen Hörtest der Lehrkraft. Knacklaut vor Vokalen mit Thorsten.

**Bekannte Grenzen:** Thorsten würfelt Lautdauern, die Länge schwankt leicht. Erstes Laden Deutsch etwa 80 MB. Eine weibliche Alternative (Kerstin, mittel, CC0) ist möglich, aber nicht eingebaut.

## 99. Wort erst ansehen, Lücke an der schwierigen Stelle, Startpunkt ohne Großschreibung – 22. Dezember 2026

**Beschlossen:** Drei Korrekturen aus der pädagogischen Durchsicht vom 21.12.2026, vom Entwickler beauftragt („Ja“, 22.12.2026):

1. **Merkstufen 2 und 3:** Das Kind sieht zuerst das ganze Wort, verdeckt es und ergänzt dann die Lücken. Nach einem Fehler sieht es das Wort wieder. Die Lücke sitzt an der schwierigen Stelle (ie, ck, tz, Doppelkonsonant, ß, ä/äu, Dehnungs-h, d/g/b am Wortende); ohne erkannte Stelle bleibt der feste Abstand. Das ist der Lücken-Teil von R20-10.
2. **Startpunkt Rechtschreibung:** Groß- und Kleinschreibung zählt nicht für den Vorschlag. Das Ergebnis weist darauf hin. Gespeichert wird die Antwort weiter streng wie im Wortspeicher. Ohne deutsche Stimme sieht das Kind das Wort zuerst.
3. **Strategie am Fehlerort:** Wörter mit ä oder äu ohne hilfreiches verwandtes Wort mit a (Käfer, Säge, Mädchen …) bekommen „Merken“ statt „Ableiten“ (`NO_DERIVATION`). Den neuen Satz hat der Entwickler am 22.12.2026 freigegeben.

**Zurückgenommen:** Das Lückenwort ohne vorher gezeigtes Wort. Der immer sichtbare letzte Buchstabe. Aus dem Startpunkt die Wertung „richtig nur mit Groß- und Kleinschreibung“. Das Red-Team-Urteil „Lücken an der Stelle erst mit Kernwörtern“ (R20-10): Eine nicht erkannte Stelle schadet nicht, dann gilt der feste Abstand.

**Begründung:** „H__d“ passt auf Hund, Hand, Herd, Held und Hemd; „Hand“ galt als Fehler. Bei der Auslautverhärtung stand gerade der schwierige Buchstabe da. Wer „sonne“ schreibt, beherrscht den Doppelkonsonanten.

**Nicht wieder einbauen:** Lückenwörter, die das Kind vorher weder gesehen noch gehört hat.

**Offen:** Stufe 4 zeigt weiter Längenstriche (Rest von R20-10). Erledigt mit Entscheidung 109.

## 100. Kernwörter: Tipp nennt bei ck, tz und Doppelkonsonant den Vokal davor – 22. Dezember 2026

**Beschlossen:** Auf Frage nach der pädagogischen Durchsicht (21.12.2026, Punkt 4) hat der Entwickler am 22.12.2026 „Ja, Grund nennen“ gewählt. In der Kontrastrunde und im Zweischritt der Kernwörter nennt der Tipp bei ck, tz und Doppelkonsonant den Grund: „Silbieren: Ja-cke. Kurzes a, darum ck.“, „Silbieren: Ha-ken. Langes a, darum k.“, „Nach au schreibst du k.“, „Nach n steht nie ck.“ Umgesetzt in `vowelLengthReason()` (`src/domain/core-word-practice.ts`); die Kernwortpakete bleiben unverändert.

**Begründung:** Ohne Grund sahen die Tipps bei Jacke und Haken gleich aus; erst kurzer oder langer Vokal erklärt die Schreibung.

**Bekannte Grenzen:** Gilt nur für die Kernwortübungen, nicht für die Strategie am Fehlerort im Wortspeicher (R20-5). Bei s, ss und ß nennt der Tipp den Vokal noch nicht.

## 101. Satzübungen mit Gegenbeispielen, Begleiterprobe neu – 22. Dezember 2026

**Beschlossen:** Nach der pädagogischen Durchsicht (21.12.2026, Punkte 5 und 6) hat der Entwickler am 22.12.2026 64 Ergänzungssätze und drei Hinweise freigegeben („ok“).

1. **Großschreibung:** Je 20 Sätze in „Nomen schreibt man groß“ und „Verben und Adjektive als Nomen“, in denen klein richtig ist (neue Teilkompetenzen GS-5 „kein Nomen“ und GS-6 „Adjektiv vor dem Nomen“).
2. **das/dass:** 24 Sätze, vor allem „das“ nach dem Komma und „Dass“ am Satzanfang.
3. **Begleiterprobe:** „Gehört ein Begleiter wie beim, zum, das, etwas oder nichts zu diesem Wort? Dann wird es großgeschrieben.“

**Zurückgenommen:** Die Begleiterprobe „Steht beim, zum, das, etwas, viel oder nichts davor?“ (Entscheidung 91).

**Begründung:** Bisher war groß in allen 70 Sätzen richtig, und „nach Komma dass, sonst das“ löste 34 von 40 Sätzen. Die alte Probe war bei „das neue Trikot“ falsch.

**Nicht wieder einbauen:** Großschreibungspakete ohne Sätze, in denen klein richtig ist.

**Offen:** Der Bereich `saetze` bleibt Vorschau (seit Entscheidung 104 frei).

## 102. Kernwörter sind die Mitte der Rechtschreibung – 22. Dezember 2026

**Beschlossen:** Auf die Frage „Sollen die Kernwörter ins Zentrum der Rechtschreibung rücken?“ hat der Entwickler am 22.12.2026 zugestimmt und die Umsetzung sofort beauftragt („kannst auch sofort einbauen“), nicht erst nach einem Klassentest.

1. **Wortboxen:** Jedes geprüfte Kernwortpaket ist eine Wortbox mit etwa 30 Wörtern (`kern-…`, `src/domain/german-learning-content.ts`) mit allen Merkstufen. Sie stehen nach den Grundlagen vorn; die großen Boxen folgen als „Große Wortboxen“.
2. **Startpunkt:** Die Stufen zeigen auf die Kernwörter: Grundlagen, ie, Doppelkonsonant, ck, tz, Auslaut, Umlaut, s-Laut. Er beginnt bei „ck oder k“. Der Startpunkt fragt keine Jahrgangsstufe ab.
3. **„Mein Stand“:** Die Kernwörter stehen für ihr Phänomen. Eine große Wortbox erscheint erst, wenn das Kind dort ein Wort geübt hat, das kein Kernwort ist.
4. **Speichern:** Kontrastrunde und Beweiswort zählen für den Lernstand des Wortes, als freies Üben (Regeln W-1 bis W-3): Die Box steigt nicht, ein geübtes Wort kommt in die Wiederholung, ein Fehler macht es am nächsten Tag fällig. Nachweisstufe `recognition`; „sicher“ entsteht nur in der Wiederholung. Ein Fehler im Beweiswort wird nicht auf das Wort gebucht.
5. **Freigabe:** Der Bereich `kernwoerter` steht auf `frei`.

**Zurückgenommen:** „Freies Üben, nichts wird gespeichert“ für die Kernwörter (Plan Etappe 3, 2.5). Die Vorschau für `kernwoerter`. Aus Entscheidung 94 und 97 die großen Wortboxen als Stufen des Startpunkts und die Stufe „ck und tz“ (jetzt zwei Stufen).

**Begründung:** Die Kernwörter tragen Stelle, Strategie, Beweis- und Kontrastwort, zählten aber nirgends. In einer großen Box mit über 100 Wörtern ist „sicher“ (80 Prozent) kaum erreichbar, bei 30 Wörtern schon. Der Lernstand hängt am Wort; schon geübte Wörter zählen deshalb ohne Migration weiter.

**Nicht wieder einbauen:** Kernwortübungen ohne Lernstand. Große Wortboxen als Grundlage von Startpunkt oder „sicher“.

**Bekannte Grenzen:** „Dieb“ steht im Paket „ie oder i“, aber nicht in der Wortbox (Befund E-005). „-ig oder -lich“, Dehnungs-h und Doppelvokal prüft der Startpunkt nicht. Im Gastmodus endet der Lernstand mit dem Gastmodus; die Wiederholung über mehrere Tage braucht ein festes Gerät. Lernwirkung im Unterricht noch nicht erprobt.

## 103. Richtig-Serie und Vergleich mit der letzten Runde beim Üben – 22. Dezember 2026

**Beschlossen:** Lernraum spricht die Schüler beim Üben noch zu wenig an (Rückmeldung des Entwicklers, 22.12.2026). Auf die Frage, womit das Üben spannender werden soll, hat er „Serie und Selbstvergleich“ gewählt, nicht Zufallsteams im Live-Raum und nicht Häuser und Abzeichen. Das ist M24-5 (Bericht 24) für das Üben allein, in Wortspeicher, Kernwörtern und Kopfrechnen:

1. **Serie:** Ab drei Aufgaben hintereinander auf Anhieb und ohne Hilfe richtig steht „3 richtig in Folge“ in der Runde. Nach einem Fehler verschwindet die Anzeige ohne Hinweis.
2. **Vergleich:** Am Ende steht „2 Fehler weniger als letztes Mal!“ oder „Wieder ohne Fehler, wie letztes Mal!“. Verglichen wird mit der letzten ganzen Runde derselben Übung mit gleich vielen Aufgaben. War die Runde nicht besser oder brauchte sie mehr Hilfe, steht dort nichts.

**Begründung:** Beides belohnt richtiges Arbeiten statt Tempo und vergleicht das Kind nur mit sich selbst. Entscheidung 39 (kein Verlust, keine Ranglisten) bleibt gültig; Häuser, Tagesserie und Abzeichen bleiben aus.

**Nicht wieder einbauen:** Meldungen über eine verlorene Serie oder eine schwächere Runde.

**Bekannte Grenzen:** Nichts Neues wird gespeichert; der Vergleich braucht ein festes Gerät. Er zählt Fehler, nicht die Schwierigkeit der zufällig gezogenen Wörter. Kein Vergleich im Zweischritt der Kernwörter, bei „Trainingswörter heute“, bei Fehlerwörtern und bei eigenen Rechenaufgaben. LernBox, Textbox und Sätze folgen bei Bedarf. Einen eigenen Schalter gibt es nicht.

## 104. Satzübungen für alle frei – 22. Dezember 2026

**Beschlossen:** Auf die Frage „Soll ich die Satzübungen für alle freigeben?“ hat der Entwickler am 22.12.2026 mit „ja“ geantwortet. Der Bereich `saetze` („das oder dass“ und Großschreibung, `/frei/german/saetze`) steht auf `frei`; der Knopf „Sätze üben“ im Wortspeicher ist für alle sichtbar.

**Zurückgenommen:** Die Vorschau aus Entscheidung 91 und die Folge von G-1 „frei erst nach Erprobung“.

**Begründung:** Alle Sätze und Hinweise sind geprüft, die Gegenbeispiele fehlen nicht mehr (Entscheidung 101).

**Bekannte Grenzen:** Satzrunden werden weiterhin nicht gespeichert (G-3). Komma (Stufe F) fehlt.

## 105. Kernwörter: nur hören, dann schreiben; ohne Ton die Lücke – 22. Dezember 2026

**Beschlossen:** „Entscheide im Wort“ ist sehr einfach, solange das Kind das Wort sieht (Rückmeldung des Entwicklers, 22.12.2026). Darum gibt es für jedes Kernwortpaket zuerst „Hören und schreiben“: Das Kind hört das Wort, sieht nichts davon und schreibt es ganz. Ohne Stimme auf dem Gerät bleibt die Lücke, und das Kind wählt aus, was hineingehört.

1. **Zählen:** Die Antwort zählt wie Merkstufe 6 (Hören und schreiben), als freies Üben. Die Box steigt nicht (Entscheidung 102).
2. **Rückmeldung:** Strategie und Beweiswort wie bisher. Stimmt nur die Großschreibung nicht oder liegt der Fehler neben der geübten Stelle, sagt der Hinweis das.
3. **Satz mit Lücke:** Unter „Anhören“ steht der geprüfte Beispielsatz des Wortes mit einer Lücke. Nur gehört sind „bunt“ und „Bund“ oder „Mann“ und „man“ gleich, und die Großschreibung ist nicht zu hören. Der Satz klärt beides und verrät keinen Buchstaben des Wortes.

**Begründung:** Bei zwei Knöpfen trifft Raten jedes zweite Mal. Schreiben aus dem Gehör verlangt die Regel und das ganze Wortbild.

**Verworfen:** Ohne Ton das Wort kurz zeigen, verdecken und schreiben lassen. Das gibt es im Wortspeicher (Stufe 4 und 5).

**Bekannte Grenzen:** Ohne Ton bleibt die Übung eine Auswahl aus zwei Möglichkeiten.

## 106. Der Startpunkt wird gemerkt und steigt beim Üben mit – 23. Dezember 2026

**Beschlossen:** Auf die Frage „Dass sich der Startpunkt die Stufe merkt und beim Üben mitsteigt, steht bisher nur im Konzept. Soll das als Nächstes in die Basis?“ hat der Entwickler am 23.12.2026 mit „Ja“ geantwortet. Die Zahlen und die Einzelregeln sind der Vorschlag aus dem Konzept; er hat sie nicht einzeln festgelegt.

1. **Je Bereich gemerkt:** Für Rechtschreibung und Kopfrechnen merkt sich das Gerät den Schritt in der Stufenfolge des Startpunkts (Entscheidungen 94 und 102). Maßstab ist der einzelne Schüler, nicht die Jahrgangsstufe.
2. **Aufrücken:** Sind neun der letzten zehn Aufgaben dieses Schritts (bei Wörtern: zehn verschiedene) auf Anhieb und ohne Hilfe richtig, bietet Lernraum nach der Runde und auf der Seite „Startpunkt“ zwei Probeaufgaben des nächsten Schritts an. Stimmen beide, rückt das Kind auf. Beim ersten Fehler endet die Probe, und zehn neue Aufgaben zählen.
3. **Was zählt:** Rechtschreibung ab Merkstufe 4 (aus dem Kopf oder nach dem Hören), egal ob im freien Üben oder in der Wiederholung. Abschreiben, Lückenwörter und Auswahl zählen nicht. Kopfrechnen in der Einstellung des Schritts oder schwerer; einzelne Einmaleins-Reihen oder nur eine von zwei Rechenarten zählen nicht.
4. **Nie zurück:** Die App stuft nicht zurück. Ein neuer Startpunkt hebt nur an; ein schwächeres Ergebnis stellt nur diese eine Übung ein.
5. **Weiter üben:** Die Seite „Startpunkt“ zeigt, wo das Kind steht, und öffnet die passende Übung eingestellt, auch über „Üben mit Uhr“. Das Kind startet weiter selbst (Entscheidung 86).

**Zurückgenommen:** Aus Entscheidung 94, dass der Startpunkt nur ein einmaliger Vorschlag ist und nichts davon gespeichert wird.

**Begründung:** Wer nach dem Startpunkt alles richtig machte, blieb trotzdem auf seinem Schritt, bis er selbst eine andere Übung wählte.

**Nicht wieder einbauen:** Rückstufung durch die App. Ein Aufstieg allein durch Abschreiben, Auswahl oder durch dasselbe Wort mehrmals.

**Speicher:** Neue Tabelle `practiceLevels` (Dexie-Version 9), höchstens zwei Einträge; vorhandene Daten ändern sich nicht. Sie steht in der Sicherung; beim Einspielen gilt der weitere Schritt. Ältere App-Versionen lehnen eine neue Sicherung ab, bis sie aktualisiert sind.

**Bekannte Grenzen:** Über „ss, ß oder s“ und den Kommazahlen gibt es keinen weiteren Schritt; neue Inhalte folgen nach und nach. Die Lehrkraft sieht den Schritt nicht und kann ihn nicht ändern. Im Gastmodus endet er mit dem Gastmodus. „Entscheide im Wort“ und „Erst Beweiswort, dann Wort“ zählen nicht, weil dort ein Teil des Wortes zu sehen ist. Die Zahlen sind im Unterricht noch nicht erprobt.

## 107. Tintenwesen statt Tierbilder und Figuren – 23. Dezember 2026

**Beschlossen:** Der Entwickler hat am 23.12.2026 beauftragt, das Tintenwesen als Figur in den Lernraum zu bauen; es ersetzt die Tierbilder. Sichtbare Entwicklungsstufen, Entwicklungspfade und Add-ons gehören dazu. Alle Figuren von Coco Material fallen weg. Die Leitlinie bleibt: Der pädagogische Mehrwert kommt zuerst.

1. **Wachsen durch Üben:** Sechs Werte (Blick, Gehirn, Ausdauer, Tempo, Sprache, dazu Logik aus Gehirn und Blick) sind für alle gleich. Sie folgen allein aus den vorhandenen Lernereignissen. Dieselbe Aufgabe zählt erst nach einer Wartezeit wieder (1, 3, 7, 14, 30 Tage). Zeit und Schnelligkeit zählen nicht (Entscheidung 66).
2. **Stufen:** 25 Level je Durchlauf, alle fünf ändert sich der Körper. Danach beginnt das Kind freiwillig von vorn: Basis, Meister (schwebt), Legende (glänzt, ohne Heiligenschein).
3. **Eigene Wahl:** drei Wesen (Glut, Sturm, Stein), Farbe, Augen, Name und Add-ons frei; ab Level 10 der Entwicklungspfad. Jedes Level bringt ein Add-on nach Wahl aus dreien, ohne Nieten und ohne Lose. Einige Add-ons wachsen mit den Übungstagen. Seit dem 24.12.2026 sind die Wesen als „Tintentiere“ gezeichnet: ein Fuchskobold (Glut), ein Mischwesen aus Rabe und Rochen (Sturm) und ein Felstier (Stein). So hat der Entwickler es unter mehreren Entwürfen gewählt. Add-ons sitzen auf seinen Wunsch an festen Punkten je Körper (`art/points.ts`).
4. **Räume bleiben anonym:** Der Name im Raum ist weiter ein Tiername („Fuchs 2“); das Bild dazu ist ein Leihwesen, das aus dem Namen folgt und zum Tier passt: Vierbeiner wie der Fuchs zeigen Glut, was fliegt oder schwimmt Sturm, Schweres und Gepanzertes Stein. Das eigene Wesen und sein Name werden nicht übertragen.

**Zurückgenommen:** Aus Entscheidung 47 die Tierbilder als Bild des Kindes; die freischaltbaren Figuren aus Entscheidung 89; aus Entscheidung 90 der Verweis auf Coco Material im Impressum. Aus Entscheidung 39 und Vault 23 das Warten mit der Figur.

**Begründung:** Die Schüler (Klasse 5 bis 9) sollen von sich aus dranbleiben. Das Wesen zeigt, was sie geübt haben, statt einen zweiten Punktestand zu führen. Es sind eigene Zeichnungen, die Lizenzfrage der Figuren entfällt.

**Nicht wieder einbauen:** Tier- und Figurenbilder von Coco Material. Einen eigenen Punktestand neben den Lernereignissen. Punkte für Minuten oder Schnelligkeit. Den Namen des Wesens in Räumen.

**Speicher:** Neuer Eintrag `lernraum:personal:wesen:v1` im `localStorage` nur für die eigene Wahl; keine Migration in Dexie oder Supabase. Das bisherige Profil bleibt unverändert lesbar, auch eine früher gewählte Figur bleibt darin stehen. Wer schon geübt hat, bringt seinen Stand mit. Der Gastmodus löscht den Eintrag mit.

**Bekannte Grenzen:** Dungeon, Münzen, Karten und das Schlappwerden sind nicht enthalten. Name, Aussehen und Add-ons stehen nicht in der Sicherungsdatei; Level und Werte kommen mit dem Lernverlauf zurück. Satzübungen zählen nicht, weil sie nichts speichern. Die Zahlen sind im Unterricht noch nicht erprobt.

## 108. Dungeon mit dem Tintenwesen als Vorschau – 24. Dezember 2026

**Beschlossen:** Der Entwickler hat am 23.12.2026 den Dungeon zum Hauptteil des Spiels gemacht und am 24.12.2026 beauftragt weiterzubauen. Der Dungeon steht unter `/lernen/wesen/dungeon` als Bereich `dungeon` auf `vorschau`.

1. **Ablauf:** Ein Lauf führt durch Türen, Räume mit Aufgaben und Kämpfe bis zum Wächter. Wer eine Karte spielt, löst ihre kleine Aufgabe: richtig heißt volle Wirkung, falsch halbe. Karten kosten Tinte und zeigen ihr Fach in der Farbe (Deutsch blau). Eine Niederlage nimmt nichts weg: Der Kampf lässt sich wiederholen, und die Gegner haben dann weniger Leben.
2. **Münzen:** Ein Lauf kostet eine Münze, der erste ist frei. Zehn geschaffte Aufgaben in Deutsch bringen eine Münze, höchstens zehn liegen bereit. Dieselbe Aufgabe zählt erst nach ihrer Wartezeit wieder. Aufgaben im Dungeon bringen keine Münzen.
3. **Inhalt:** Abgefragt werden nur Kernwort-Pakete, aus denen schon mindestens fünf Wörter geübt sind: zuerst Fälliges und Geübtes, danach neue Wörter derselben Pakete. Wer noch kein Paket geübt hat, bekommt Wörter aus vier leichten Paketen, in denen jeder Trick vorkommt. Bei „Trick finden“ mischen sie sich auch später darunter, wenn sonst immer derselbe Trick richtig wäre. Was im Lauf schon richtig war, kommt erst wieder, wenn nichts anderes übrig ist. Ein Wort mit Lücke steht immer auch im Satz, sonst wäre „Rad“ oder „Rat“ geraten. Antworten werden als freies Üben gespeichert: Ein Fehler macht das Wort wieder fällig, eine richtige Antwort hebt keine Box.
4. **Schwierigkeit:** Sie folgt Siegen und Niederlagen. Das Schreibtempo verkürzt nur Läufe für langsam Schreibende und wird nie belohnt (Entscheidung 66).
5. **Truhe:** eine je Tag, offene Wahl aus drei Fundstücken ohne Nieten. Das Fundstück trägt das Wesen sofort.

**Zurückgenommen:** Aus der Vision (Bericht 24) der Verzicht auf eine Spielwährung, begrenzt auf diese Münzen.

**Begründung:** Der Dungeon soll zum freiwilligen Wiederholen verlocken. Weil Münzen nur beim Üben entstehen, bleibt das Üben der Weg ins Spiel.

**Nicht wieder einbauen:** Münzen aus dem Dungeon, für Minuten oder für Schnelligkeit. Käufe, Lose und Nieten. Einen Aufgabenblock vor den Karten.

**Speicher:** Neuer Eintrag `lernraum:personal:dungeon:v1` im `localStorage` (laufender Lauf, ausgegebene Münzen, Funde, Schwierigkeit, Schreibzeiten der letzten zehn Aufgaben). Keine Migration in Dexie oder Supabase, keine Übertragung. Der Gastmodus löscht den Eintrag mit.

**Bekannte Grenzen:** Der Eintrag steht nicht in der Sicherungsdatei. Die Aufgabe „Trick finden“ wird nicht als Lernereignis gespeichert. Schlappwerden, Karten für Mathe und Vokabeln sowie Duelle fehlen. Zahlen und Lernwirkung sind im Unterricht noch nicht erprobt.

## 109. Merkstufe 4 ohne Längenstriche – 24. Dezember 2026

**Beschlossen:** Rest von R20-10 aus dem Plan der Etappe 3; gilt mit der Übernahme des Pull Requests durch den Entwickler. In Stufe 4 („Ansehen & verdecken“) sieht das Kind das Wort, verdeckt es und schreibt es in ein leeres Eingabefeld. Nichts zeigt die Wortlänge, und längere Eingaben werden nicht mehr abgeschnitten.

**Zurückgenommen:** Aus Entscheidung 29 das Schreiben auf den Längenstrichen.

**Begründung:** Bei Doppelkonsonant, ie, Dehnungs-h und ß unterscheidet sich der typische Fehler durch die Buchstabenzahl („Schif“, „Bine“, „Strasse“). Die Striche haben diese Frage beantwortet, und „Strasse“ wurde zu „Strass“ gekürzt (Befund D-002). Stufe 4 zählt als freier Abruf und hebt die Box; sie muss die Schreibung deshalb wirklich prüfen.

**Nicht wieder einbauen:** Längenstriche, Kästchen je Buchstabe oder eine Längenbegrenzung in Stufe 4.

**Bekannte Grenzen:** Stufe 4 wird dadurch schwerer; Bestwerte von früher sind nicht ganz vergleichbar. Als Hilfe bleibt „Wort zeigen“ (hemmt den Aufstieg), darunter liegt Stufe 3 mit Lücken. Die Längenstriche als abschaltbare Hilfe (Bericht 31) sind nicht gebaut.

## 110. Kopfrechnen: Schritte über den Kommazahlen – 26. Dezember 2026

**Beschlossen:** Auf die Frage, ob die Reihenfolge Rechenregeln, Komma mal und geteilt, negative Zahlen für seine 8. Klasse passt, hat der Entwickler am 26.12.2026 mit „passt“ geantwortet. Die drei Schritte folgen auf „Komma und Geld“ und sind auch als Aufgabenart im freien Üben und in Aufträgen wählbar:

1. **Rechenregeln:** 4 + 3 · 6, 7 · (12 − 4). Jede Aufgabe geht von links nach rechts gerechnet falsch aus; diesen Fehler erkennt der Tipp.
2. **Komma mal und geteilt:** 0,6 · 7, 0,3 · 0,4, 3 · 2,50 €, 4,8 : 6, mal und geteilt durch 10 und 100.
3. **Negative Zahlen:** −8 + 15, 6 − 14, 5 − (−3), −6 · 7. Die Taste „+/−“ setzt das Vorzeichen, weil die Zahlentastatur auf iPhone und iPad kein Minus hat.

Vorschlag aus der Umsetzung, nicht einzeln bestätigt: Der Startpunkt beginnt weiter bei den Geteilt-Aufgaben und nicht in der neuen Mitte (Abweichung von Entscheidung 94, nur Kopfrechnen). So machen schwache Kinder nicht mehr Fehler als bisher.

**Begründung:** Starke Achtklässler waren mit den Kommazahlen am Ende (Entscheidung 106). Der Umfang bleibt „Grundrechnen bis Klasse 9“, ohne Geometrie und Prüfungsstoff.

**Speicher:** Keine Migration. Aufgaben tragen neue Werte im Feld `kind`; eine ältere App-Version kann Sicherungen damit erst nach der Aktualisierung lesen.

**Bekannte Grenzen:** Brüche und Prozent fehlen weiter. Im Live-Raum gibt es die neuen Arten nicht.

## 111. Der Schritt steht in „Meinen Stand zeigen“ – 26. Dezember 2026

**Beschlossen:** Der Entwickler hat der Übernahme am 26.12.2026 zugestimmt, einschließlich der Ergebniszahlen und des Absatzes in der Kurzanleitung. Der gemerkte Schritt aus Entscheidung 106 steht in „Meinen Stand zeigen“ (L25-7). Der Schüler zeigt der Lehrkraft auf dem eigenen Gerät je Bereich den Schritt, seinen Platz in der Stufenfolge und das Ergebnis der letzten bis zu zehn Aufgaben. Anlass ist der Hinweis des Entwicklers vom 26.12.2026, den Stand eher anhand der Übungen zu beurteilen.

1. **Datenfluss:** Es wird nichts übertragen und nichts zusätzlich gespeichert. Server, Live-Raum und Lehrergerät erhalten den Schritt nicht.
2. **Ergebnis:** Es zählen dieselben Aufgaben wie für das Aufrücken (Entscheidung 106). Abschreiben, Lückenwörter und Auswahl zählen nicht.
3. **Ansicht:** Der Schritt steht nur in der Ansicht zum Zeigen, ohne Prozentzahl und ohne Fehlerwörter.

**Ändert:** L25-7 zeigte bisher keine Zahlen.

**Verworfen, solange die Klärung mit der Schulleitung (S1) offen ist:** ein Kurzbericht per QR an das Lehrergerät (L25-13) und der Schritt im Live-Raum. Beide übertragen Lernstände einzelner Schüler.

**Bekannte Grenzen:** Die Lehrkraft muss zum Gerät gehen; eine Klassenübersicht gibt es nicht. Ohne Startpunkt fehlt der Schritt.

## 112. Komma-Übungen als Vorschau – 26. Dezember 2026

**Beschlossen:** Der Entwickler hat 72 Sätze und 6 Hinweise zum Komma (Stufe F) am 26.12.2026 geprüft („passt“). Sie stehen auf der Seite „Sätze üben“, Bereich `kommas` auf `vorschau`.

1. **Pakete:** „Komma in Aufzählungen“ (mit und/oder, aber, sondern) und „Komma beim Nebensatz“, je 36 Sätze. An 32 der 72 Stellen ist kein Komma richtig.
2. **Formate:** „Entscheide im Satz“ (Komma oder kein Komma) und „Kommas setzen“ (das Wort antippen, nach dem ein Komma steht). Lückensatz und Diktat gibt es dafür nicht.
3. **Proben:** Und-Probe bei Aufzählungen, Verbprobe beim Nebensatz.

**Begründung:** Komma fehlte im Lernraum ganz (Entscheidung 104, „Bekannte Grenzen“). Die Gegenbeispiele folgen Entscheidung 101: Raten soll nicht reichen.

**Bekannte Grenzen:** Runden werden nicht gespeichert (G-3). Eingeschobene Nebensätze, wörtliche Rede, „denn“ und Infinitivgruppen fehlen. Im Unterricht noch nicht erprobt.

## 113. Prozent im Kopf als weiterer Schritt – 26. Dezember 2026

**Beschlossen:** Auf die Frage „Prozent im Kopf jetzt schon als weiteren Schritt aufnehmen?“ hat der Entwickler am 26.12.2026 „Ja, Prozent jetzt aufnehmen“ gewählt. „Prozent“ folgt als letzter Schritt auf „Negative Zahlen“ und ist auch als Aufgabenart im freien Üben und in Aufträgen wählbar.

Vorschlag aus der Umsetzung, nicht einzeln bestätigt: Gefragt ist nur der Prozentwert („25 % von 80“, „20 % von 60 €“) mit den Sätzen 1, 5, 10, 20, 25, 30, 50 und 75 %. Alle Ergebnisse sind ganze Zahlen. Der Lösungsweg geht über leichte Anteile (Hälfte, Viertel, Zehntel). Wer durch die Prozentzahl teilt (20 % von 60 = 3), bekommt den passenden Tipp.

**Zurückgenommen:** Aus Entscheidung 69 das „später“ für Prozent im Kopf und aus der Roadmap die Bedingung „erst bei belegtem Bedarf“, beides nur für Prozent. Brüche bleiben draußen.

**Begründung:** Prozent ist Kernstoff der Klassen 7 bis 9.

**Speicher:** Keine Migration. Aufgaben tragen den neuen Wert `percent` im Feld `kind`; eine ältere App-Version kann Sicherungen damit erst nach der Aktualisierung lesen.

**Bekannte Grenzen:** Prozentsatz, Grundwert und Rabattaufgaben fehlen. Im Live-Raum gibt es die Art nicht.
