---
tags:
  - lernplattform
  - entscheidungsprotokoll
  - entscheidungsindex
  - audit
status: index
stand: 2026-11-14
audit: "[[21 - Qualitätsgrundlage und Freigabe/Lernraum – Gesamtaudit – 2026-10-19|Gesamtaudit 2026-10-19]]"
---

# Entscheidungsindex

Übersicht über alle Entscheidungen aus dem [[Anwendung|Entscheidungsprotokoll]]
mit ihrer heutigen Gültigkeit und ihrem Umsetzungsstand. Angelegt im
[[21 - Qualitätsgrundlage und Freigabe/Lernraum – Gesamtaudit – 2026-10-19|Gesamtaudit vom 19./20.10.2026]].

> **Wichtig:** Maßgeblich bleibt das Entscheidungsprotokoll selbst. Dieser Index
> verändert keine Entscheidung. Alle Empfehlungen in der Spalte bzw. im Abschnitt
> „Audit“ sind **Vorschläge zur Prüfung**, keine beschlossenen Aufgaben.

## Statuslegende

- **Gültigkeit:** gültig · teilweise ersetzt · ersetzt · überholt · offen
- **Umsetzung:** Implementiert (im Code vorhanden und im Audit geprüft) ·
  Teilweise · Geplant · Ungeklärt · historisch abgeschlossen
- Wo das Audit eine Entscheidung nicht einzeln abgenommen hat, stützt sich
  „Implementiert“ auf den vorhandenen Code und die bestandenen Tests
  (1 683 Unit-Tests, 346 Chromium-E2E-Tests am 20.10.2026), nicht auf eine
  fachliche Einzelabnahme.

## Alle Entscheidungen im Überblick

| Nr. | Thema                                               | Gültigkeit                                         | Umsetzung                  | Audit-Hinweis (Befund-ID im Auditbericht)                                    |
| --- | --------------------------------------------------- | -------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------- |
| 1   | Gemeinsame App und Rollen | gültig; Authentifizierung durch 43 ersetzt | Implementiert | „Lehrer-Login“ steht nicht mehr auf der Startseite (Stand 14.11.2026; vorher B-009) |
| 2   | Local-first, drei getrennte Datenflüsse             | gültig                                             | Teilweise                  | Ranking-Klassenbeitrag fehlt; Speicherlöschung iPadOS unbehandelt (B-002)     |
| 3   | Individuelle Klasseneinschreibung                   | gültig                                             | Teilweise                  | Gerätebindung und Ersatzgerät-Freigabe nicht umgesetzt; LRS im QR (B-008)     |
| 4   | QR-Leistungsbrief (verschlüsselt, signiert)         | gültig                                             | Teilweise                  | nur Aufgaben-Abgabenachweis und Haus-Brief (aus); fälschbar (B-018)           |
| 5   | Air-Gap ohne Rückkanal                              | gültig                                             | Implementiert              | –                                                                            |
| 6   | Fortlaufender Scanmodus, Klassenbriefkasten         | gültig                                             | Teilweise                  | Ton/Vibration/Rahmen, Filter, Löschfrist offen (Vault 18)                    |
| 7   | Klassenranking lokal                                | gültig                                             | Geplant                    | Häuser gebaut, ausgeschaltet                                                 |
| 8   | QR-Formate                                          | gültig                                             | Teilweise                  | nur statische Codes                                                          |
| 9   | Datenschutzentscheidungen                           | gültig                                             | Teilweise                  | Löschfristen, Rechtsrahmen offen (B-011)                                     |
| 10  | Bewusst nicht übernommen                            | gültig                                             | –                          | –                                                                            |
| 11  | Noch offen (Liste)                                  | offen                                              | –                          | weiterhin offen                                                              |
| 12  | Mobile-first, geräteübergreifend                    | gültig                                             | Teilweise                  | keine Tests auf echten iPads/WebKit lokal (Audit-Grenze)                     |
| 13  | Qualitätskontrolle als Entwicklungsbestandteil      | gültig                                             | Teilweise                  | reale Geräte- und Nutzertests ausstehend                                     |
| 14  | Technischer Qualitäts- und Bibliotheksstandard      | gültig                                             | Teilweise                  | Abdeckung misst `app/` nicht (A-005)                                          |
| 15  | Erster vertikaler Lernweg                           | historisch abgeschlossen                           | Implementiert              | –                                                                            |
| 16  | Schülereinstieg, freies Üben, Klassenarbeitsraum    | teilweise ersetzt durch 40                         | –                          | –                                                                            |
| 17  | Reduzierte Hauptseite                               | ersetzt durch 40, 46, 48                           | –                          | –                                                                            |
| 18  | Lokale Lehrer-Konfiguration (Modulfreigaben)        | überholt durch 41                                  | –                          | –                                                                            |
| 19  | Übungsplattform statt Aufgabenplanung               | teilweise ersetzt durch 44                         | –                          | –                                                                            |
| 20  | Leitner-Fälligkeiten aus Ereignissen                | gültig (präzisiert durch 24, 57)                   | Teilweise                  | Zustände nur teilweise aus Ereignissen ableitbar (A-003); Lernwörter abweichend (A-004) |
| 21  | Sichtbare Lernbox und Theme                         | teilweise überholt (Farben durch 47)               | Teilweise                  | getrennte Fächerreihen Bedeutung/Schreiben fehlen im Kartenmodell (D-010)     |
| 22  | Dunkelmodus warmes Anthrazit                        | überholt durch 47                                  | –                          | –                                                                            |
| 23  | LernBox-Sitzung statt Ein-Karten-Demo | gültig (präzisiert durch 24, 26, 57, 64) | Teilweise | Selbsteinschätzung hebt seit 0.9.4 höchstens bis Box 3 (Ergänzung zu 57; vorher D-010) |
| 24  | Integrieren statt nachbauen                         | gültig (präzisiert durch 26)                       | Teilweise                  | mehrere parallele Wiederholungslogiken (A-004)                               |
| 25  | LernBoxV2 als isoliertes Quellmodul                 | ersetzt durch 26                                   | –                          | –                                                                            |
| 26  | LernBox und Laufdiktat als native Bestandteile      | gültig                                             | Implementiert              | –                                                                            |
| 27  | Laufdiktat als persönlicher Vertikalschnitt         | historisch abgeschlossen                           | Implementiert              | Textrunden allein erzeugen kein Lernsignal (D-011)                           |
| 28  | Fachfunktionen vor Rollen- und Plattformbetrieb     | historisch abgeschlossen                           | –                          | –                                                                            |
| 29  | Tastaturfluss und direkte Lernworteingabe           | gültig; Längenstriche zurückgenommen durch 109     | Implementiert              | –                                                                            |
| 30  | Große Wortbanken, kleine Runden, Merkwörter | gültig (ergänzt durch 68) | Implementiert | Zuordnungsfehler (D-006; Bericht 20, F1, F2, F4, F5) am 14.11.2026 korrigiert; F3 offen |
| 31  | Adaptiver Lernkreislauf als Produktkern             | gültig                                             | Teilweise                  | kein geschlossener Kreislauf, keine Diagnostik (D-003, D-011)                |
| 32  | Direkter Fachzugang, separater Laufdiktat-Raum      | gültig (Navigation durch 48 neu)                   | Implementiert              | –                                                                            |
| 33  | QR-Scanner an allen Code-Einstiegen                 | gültig                                             | Implementiert              | –                                                                            |
| 34  | Nativer Laufdiktat-Raumbeitritt                     | gültig                                             | Implementiert              | –                                                                            |
| 35  | Autorisierte Live-Sitzung                           | gültig                                             | Teilweise                  | Weckruf ohne Inhalte korrekt; Realtime-Kanäle selbst unautorisiert (B-003)    |
| 36  | Nativer Lehrkraft-Raum                              | gültig                                             | Implementiert              | Lösungen für jeden mit Code lesbar (B-004)                                   |
| 37  | Dashboard, Stationen, Battle | gültig (Battle-Standard durch 66 geändert) | Implementiert | Battle nach Tempo, Tempo-Punkte (D-012) |
| 38  | Kopfrechnen als gemeinsamer Mathematikkern | gültig (erweitert durch 69) | Implementiert | Aufgabenverteilung und Familien zu grob (D-009) |
| 39  | Ramagotchi erst nach stabilem Lernkern              | gültig                                             | Geplant                    | –                                                                            |
| 40  | Ein persönlicher Lernraum                           | gültig                                             | Teilweise                  | „Alles fällige“ in Fachblöcken, „Meine Inhalte“ nicht wie beschrieben         |
| 41  | Freie Grundfunktionen, konkrete Lehrkraftinhalte | gültig (Lizenz durch 72) | Teilweise | Freigabe an Schüler für Vokabeln und Lernwortlisten (60) |
| 42  | Supabase als verschlüsselter 24-h-Übergaberaum      | gültig                                             | Implementiert              | Geheimnisse serverseitig erzeugt, kein Rate-Limit beim Anlegen (B-006, B-017) |
| 43  | Lokaler Lehrerbereich ohne Login                    | gültig                                             | Implementiert              | auf geteilten Geräten/Tafeln ungeschützt (B-009)                             |
| 44  | Lehrerarbeitsplatz und strukturierte Aufgaben | gültig | Implementiert (`frei` seit 59) | – |
| 45  | Aufgabenrückweg mit signiertem Abgabenachweis | gültig; Auslöser „erledigt“ durch 62 ersetzt | Implementiert | Schlüssel steht im gedruckten QR (B-018) |
| 46  | Stufenweiser Produkteeinstieg                       | überholt durch 47/48                               | –                          | –                                                                            |
| 47  | Design „Lernraum UI“, Freigaberegister, Motivation aus | gültig (Standardstufe durch 48 geändert)        | Implementiert              | –                                                                            |
| 48  | Oberfläche vom Design aus („Lernraum UI“ v2)        | gültig                                             | Implementiert              | –                                                                            |
| 49  | Vokabelübernahme aus dem Laufdiktat nach Ergebnis   | gültig                                             | Implementiert              | –                                                                            |
| 50  | Schreiberleichterung über Klassenstempel            | pausiert, Wirkung zurückgenommen durch 79          | Implementiert              | LRS-Status am QR erkennbar (B-008); Toleranz bedeutungsblind (D-016)          |
| 51  | Lehrerbereich: Ablage aller Inhaltsarten            | gültig                                             | Implementiert              | –                                                                            |
| 52  | Raumcode 90 min, Raum schließt nach 120 min         | gültig                                             | Implementiert              | –                                                                            |
| 53  | Geräte-Abgleich der Lehrkraft | gültig; am 14.11.2026 ins Protokoll nachgetragen | Implementiert | Umfang im Verhältnis zum Nutzen (A-008); Downgrade (B-014); ruht (Vision, Frage 7) |
| 54  | Textbox | gültig; „fachlich geprüft“ berichtigt, Texte ungeprüft (76) | Implementiert | Hauptwert misst Textbehalten (D-005) |
| 55  | Wortspeicher | gültig; Lückensatz durch 61, s-Regel durch 75 geändert | Teilweise | Wiederholungsregeln widersprechen Vault 06 (A-004, D-001) |
| 56  | Textbox-Heft-Layout                                 | gültig                                             | Implementiert              | –                                                                            |
| 57  | Tagesportion 20 und Wiederholungsregeln             | gültig                                             | Implementiert              | Stückzahl statt Zeitbudget, Lernwörter ohne Fälligkeitsschutz (D-011, A-004) |
| 58  | Vorlesen nur in der Aufgabe | gültig; nimmt D5-3 für Start- und Einstellungsblätter zurück; ergänzt durch 71 | Implementiert | Knopf am 11.11.2026 in keiner Aufgabe eingebaut (Bericht 40, Abschnitt 10, Nr. 4) |
| 59  | Freigaben in der Beta, Google Drive aus             | gültig                                             | Implementiert              | Diagnostik pädagogisch nicht abgestimmt (D2)                                 |
| 60  | Lernwortlisten statt Wortauftrag per Link-QR | gültig; Ausnahme durch 63 | Implementiert | nachgetragen am 14.11.2026 (Welle 3, D4) |
| 61  | Satzformate erlaubt | gültig; nimmt Teil von 55 zurück; Zeitpunkt durch 91 geändert | Geplant (frühestens zweites Jahr) | – |
| 62  | „Erledigt“ aus gezählten Runden | gültig; nimmt Teil von 45 zurück | Geplant | – |
| 63  | Auftrags-QR mit Kennungen | gültig; nimmt 60 für mitgelieferte Übungen zurück | Geplant | – |
| 64  | Vokabelstapel mündlich nicht „sicher“ | gültig; nimmt Welle 3, D2-3 zurück | Geplant | – |
| 65  | Fehler an der Tafel erst ab sechs | gültig; nimmt Welle 3, D5-5 zurück | Geplant | – |
| 66  | Battle: Störangriffe aus, Ladung über Genauigkeit | gültig bis auf „Störangriffe aus“ (durch 78 zurückgenommen); ändert Standard aus 37 | Geplant | – |
| 67  | Lesen: Verständnis vor Lautlesen | gültig; nimmt Antwort vom 10.11. zurück | Geplant (nach den drei Etappen) | – |
| 68  | Rechtschreib-Kernbestand von etwa 30 Wörtern | gültig; ergänzt 30 | Geplant | – |
| 69  | Mathe: Grundrechnen bis Klasse 9 | gültig; erweitert 38; „später“ für Prozent durch 113 beendet | Geplant | – |
| 70  | Klassentempo ohne Rangliste | gültig | Geplant (nach Erprobung) | Ob gebaut wird, ist offen (Offene Entscheidungen, Nr. 11) |
| 71  | Vorlesen in Aufgaben, nur Gerätestimmen | gültig; ergänzt 58; Lernraum-Stimme vorrangig durch 82 | Geplant | – |
| 72  | Lizenz EUPL-1.2 und CC BY-SA 4.0 | gültig | Geplant (Etappe 1) | Name/Logo und Markenfiguren offen |
| 73  | „Mein Stand“ statt „Kompetenzprofil“ | gültig | Geplant | – |
| 74  | Zuschnitt: 65 Bausteine, drei Etappen | gültig | – | – |
| 75  | s-Schreibung in zwei Schritten | gültig; nimmt Regeltext „summen“ zurück | Implementiert | – |
| 76  | Textbox sichtbar, intern „ungeprüft“ | gültig; berichtigt 54; nimmt Antwort vom 10.11. (Nr. 4) zurück | Implementiert | Alle 50 Texte ungeprüft |
| 77  | LernBox-Lernformen sofort frei, keine Sterne | gültig | Implementiert | Sterne erst mit Zähler |
| 78  | Battle: Störangriffe wieder standardmäßig an | gültig; nimmt 66 teilweise zurück | Implementiert | – |
| 79  | Schreiberleichterung (LRS-Toleranz) pausiert | gültig; nimmt 50 zurück (Wirkung und Schalter) | Implementiert | Daten und Mechanik bleiben erhalten |
| 80  | Vorlesen mit Sprachmodell im Browser (Vorschau)     | gültig; nimmt „keine Sprachmodelle im Browser“ aus dem Vorlese-Plan zurück | Teilweise | Modelldateien fehlen noch; Lizenzklärung offen                               |
| 81  | KittenTTS 2 Nano fest in Lernraum, Stimmenwahl    | gültig; nimmt eSpeak 1.51 aus 80 zurück             | Teilweise                  | Englisch ohne BART-G2P; Freigabe für alle offen                              |
| 82  | Lernraum-Stimme für alle, je Gerät abschaltbar    | gültig; nimmt „nur Vorschau“ aus 80/81 zurück; ergänzt 71 und Entscheidung 5 vom 15.11.     | Implementiert              | Erstes Vorlesen evtl. mit Gerätestimme                                       |
| 83  | Wortspeicher: Anzeigen zählen nach oben | gültig; nimmt Karten-Text aus Plan v2 (05.11.) zurück | Implementiert | Fortschrittsbalken bleibt |
| 84  | LernBox: mischbare Fragearten statt „Test“ | gültig; nimmt „Test“ aus 77 und LF-5 zurück | Implementiert | Gemischte Runden ohne „Weitermachen“ |
| 85  | `lehrer-geraet` frei | gültig | Implementiert | – |
| 86  | Schnellstart im Lehrerbereich aus | gültig; nimmt L25-10 und M24-6 (Startseite) zurück | Implementiert | Wortboxen als Live-Quelle später neu überdenken |
| 87  | Inhalte zuerst: Startseite bleibt, ein Editor, Reiter „Für die Kinder“ | gültig | Implementiert | Aufgaben erst mit L25-5 |
| 88  | Auftrag mit Übung: Rundenziel statt Material und Erledigt-Knopf | gültig; setzt 62 und 63 um | Implementiert | – |
| 89  | Markenfiguren entfernt, Impressum freigegeben | gültig; erledigt den Prüfauftrag vom 12./15.11. | Implementiert | Anschrift im Impressum weiter auf Anfrage |
| 90  | Königin entfernt, Bildherkunft genannt, Schnellstart für das Kind, Englisch-Grundlagen frei | gültig; ergänzt 86 für das Kindgerät; E2-1 bis E2-3 | Implementiert | L25-1/L25-2 in 94; E2-4 in 92 |
| 91  | Satzformate das/dass und Großschreibung als Vorschau | gültig; nimmt Zeitpunkt aus 61 zurück; Vorschau durch 104 beendet | Implementiert | – |
| 92  | Mathe „sicher“ erst mit Aufgaben über den Zehner | gültig; entscheidet E2-4 (MA-5) | Implementiert | Bisher sichere Familien können zurückfallen |
| 93  | Deutsch mit KittenTTS 2 Mini, Knacklaut vor Vokalen | zurückgenommen durch 98 | Implementiert | Erstes Laden Deutsch etwa 70 MB; langsamer als Nano |
| 94  | Startpunkt mit einer Regel und Üben mit Uhr | gültig; setzt 90 (E2-1, E2-2) um; nimmt die Folge aus Welle 3, D2-1 zurück | Implementiert | Mathe-Aufgaben des Startpunkts sind Entwurf zur Prüfung |
| 95  | Lernraum-Stimme erst nach Zustimmung im Rundgang, dann überall geladen | gültig; nimmt „Vorgabe an, Laden beim ersten Vorlesen“ aus 82 zurück | Implementiert | Ohne Zustimmung und ohne Gerätestimme nur Hinweis |
| 96  | Kein Knacklaut, Anfangsgeräusch abschneiden, mit Zustimmung nie die Gerätestimme | gültig; nimmt Knacklaut aus 93 und „Gerätestimme beim ersten Vorlesen“ aus 95 zurück | Implementiert | Erstes Vorlesen ohne fertigen Download wartet |
| 97  | Grundlagen-Wortbox „lautgetreu und Silbe“ als unterste Stufe | gültig; beantwortet O4; ergänzt 68 | Implementiert | Keine Anlautbilder, kein Lehrgang |
| 98  | Deutsch mit Piper Thorsten statt KittenTTS 2 Mini, „!“ an Einzelwörtern | gültig; nimmt 93 zurück, Anfangsschnitt aus 96 nur noch Englisch | Implementiert | Eine deutsche Stimme; etwa 80 MB |
| 99  | Stufe 2 und 3: Wort erst ansehen, Lücke an der schwierigen Stelle; Startpunkt ohne Großschreibung; „Merken“ bei Käfer, Säge … | gültig | Implementiert | Stufe 4 siehe 109 |
| 100 | Kernwörter: Tipp nennt bei ck, tz und Doppelkonsonant den Vokal davor | gültig; Durchsicht 21.12., Punkt 4 | Implementiert | Nicht bei s/ss/ß, nicht im Wortspeicher |
| 101 | Satzübungen mit Gegenbeispielen (klein richtig, „das“ nach Komma), Begleiterprobe neu | gültig; Durchsicht 21.12., Punkte 5 und 6; nimmt die Begleiterprobe aus 91 zurück | Implementiert | Freigabe siehe 104 |
| 102 | Kernwörter sind die Mitte der Rechtschreibung: eigene Wortboxen, Startpunkt, „Mein Stand“, Speichern; `kernwoerter` frei | gültig; ändert 94 und 97 (Stufen des Startpunkts) | Implementiert | Große Wortboxen bleiben zum Weiterüben |
| 103 | „5 richtig in Folge“ und „2 Fehler weniger als letztes Mal“ beim Üben allein (M24-5) | gültig; im Rahmen von 39 | Implementiert | LernBox, Textbox und Sätze offen; Häuser und Abzeichen bleiben aus |
| 104 | Satzübungen (`saetze`) für alle frei | gültig; nimmt die Vorschau aus 91 zurück | Implementiert | Satzrunden werden nicht gespeichert |
| 105 | Kernwörter: nur hören, dann schreiben; ohne Ton Lücke mit Auswahl | gültig | Implementiert | Ohne Ton weiter Auswahl aus zwei |
| 106 | Startpunkt wird je Bereich gemerkt und steigt beim Üben mit (9 von 10, zwei Probeaufgaben) | gültig; nimmt den einmaligen Vorschlag aus 94 zurück | Implementiert | Zahlen sind Vorschlag; Lehrersicht siehe 111 |
| 107 | Tintenwesen statt Tierbilder und Figuren, Level aus den Lernereignissen | gültig; nimmt die Tierbilder aus 47 und die Figuren aus 89 zurück | Implementiert | Dungeon, Münzen und Schlappwerden fehlen; Zahlen nicht erprobt |
| 109 | Merkstufe 4 ohne Längenstriche (Rest von R20-10) | gültig; nimmt die Längenstriche aus 29 zurück | Implementiert | Stufe 4 wird schwerer; keine abschaltbare Längenhilfe |
| 110 | Kopfrechnen: Rechenregeln, Komma mal und geteilt, negative Zahlen als Schritte über den Kommazahlen | gültig; Einstieg im Kopfrechnen abweichend von 94 | Implementiert | erweitert 106; Brüche und Prozent fehlen weiter |
| 111 | Gemerkter Schritt mit Ergebnis der letzten Übungen in „Meinen Stand zeigen“, ohne Übertragung | gültig; L25-7 zeigte bisher keine Zahlen | Implementiert | Keine Klassenübersicht; QR-Kurzbericht erst nach S1 |
| 112 | Komma-Übungen mit zwei Satzpaketen als Vorschau (`kommas`) | gültig; ergänzt 91 und 104 | Implementiert | Wörtliche Rede und eingeschobene Nebensätze offen |
| 113 | Prozent im Kopf als letzter Schritt des Kopfrechnens (nur Prozentwert) | gültig; nimmt „später“ aus 69 für Prozent zurück | Implementiert | Brüche bleiben draußen; Prozentsatz und Grundwert fehlen |

## Grundsatzentscheidungen mit Audit-Erkenntnissen

Die folgenden Einträge fassen die tragenden Entscheidungen zusammen. Der Punkt
„Vorschlag zur Prüfung“ gibt die Empfehlung des Audits wieder. Er ist **nicht
beschlossen**. Wo das Red Team eine weitergehende Alternative vorschlägt, ist
sie gesondert gekennzeichnet.

### G1 – Local-first ohne Konten; ein Gerät ist ein Kind (Entscheidungen 2, 9, 42, 43)

- **Bisherige Entscheidung:** Persönliche Lernstände bleiben auf dem Gerät,
  keine Schülerkonten, kein Lernraum-Server für Lerndaten. Eine Datenbank je
  Browser; der Browser-Speicher ist die einzige Kopie.
- **Ursprüngliche Begründung:** Datenminimierung, Datenschutz durch
  Technikgestaltung, kein Betriebsaufwand für Konten.
- **Umsetzungsstand:** Implementiert.
- **Vorteile:** keine zentrale Kinderdatenbank, keine Telemetrie, geringe
  Angriffsfläche.
- **Nachteile:** Datenverlust bei Speicherlöschung (iPadOS/Safari), keine
  Trennung mehrerer Kinder auf geteilten Geräten, Lehrerdaten auf
  Kindergeräten, die Lehrkraft sieht kaum Lernstände. Laut Red Team folgen
  sechs der sieben P1-Problemgruppen aus dieser einen Entscheidung.
- **Alternativen:** Installationspflicht und Persistenzanforderung; mehrere
  lokale Profile je Gerät (hilft nur bei festen Geräten); verschlüsselte,
  schulseitig verwahrte Sicherung; aggregierte Lernstandsbriefe.
  **Alternative des Red Teams:** Der Lernstand reist verschlüsselt mit dem
  Kind (Lernkarte mit QR, Chiffrat auf dem Server, kein Klartext beim
  Anbieter); Aufwand L, Auftragsverarbeiter nötig.
- **Neue Erkenntnisse des Audits:** B-001, B-002, B-009, B-010, E-001, E-003,
  G-010; Spannungsfeld Datenschutz ↔ Diagnosebedarf (Abschnitt M.5).
- **Vorschlag zur Prüfung:** zuerst die Geräteausstattung erheben. Bei fester
  Zuordnung beibehalten und um Speicherschutz und verlässliche Sicherung
  ergänzen; bei Koffer-iPads als Normalfall die Alternative des Red Teams
  prüfen, sobald der Einsatzrahmen geklärt ist.

### G2 – Lernstände aus unveränderlichen Ereignissen (Entscheidungen 20, 24, 57)

- **Bisherige Entscheidung:** Boxstand und Fälligkeit werden aus Ereignissen
  abgeleitet; es gibt keinen zweiten Lernstand.
- **Ursprüngliche Begründung:** Nachvollziehbarkeit, Reproduzierbarkeit,
  Zusammenführbarkeit.
- **Umsetzungsstand:** Teilweise. Nur Mathe ist eine echte Projektion; die
  übrigen Module führen veränderliche Zustände, das Nachspielen läuft nur in
  Tests.
- **Vorteile (im Konzept):** Regeländerungen ließen sich rückwirkend anwenden;
  Geräte ließen sich verlustfrei zusammenführen.
- **Nachteile (in der Umsetzung):** Kosten der Ereignisse fallen an, ihr
  Nutzen nicht; nach einem Abgleich widersprechen sich Kartenstand und
  Ereignisse (A-003); vier getrennte Wiederholungsregeln (A-004).
- **Alternativen:** Variante a – Ereignisse vollständig machen (Aufwand L);
  Variante b – Ereignisse ehrlich als Protokoll führen, feldweise
  zusammenführen, Stufe und Hilfe im Ereignis speichern.
- **Neue Erkenntnisse des Audits:** A-001, A-003, A-004, D-001, D-010, F-001.
- **Vorschlag zur Prüfung:** Variante b und ein gemeinsamer Wiederholungskern
  mit der Regeltabelle aus Vault 06 als Test; vorher tolerantes Lesen der
  Ereignisse.

### G3 – „Adaptiver Lernkreislauf“ als Produktkern (Entscheidung 31)

- **Bisherige Entscheidung:** Lernsignale aller Module aktivieren den fachlich
  passenden nächsten Schritt in einem gemeinsamen lokalen Förderkreislauf.
- **Ursprüngliche Begründung:** keine getrennten Lernwelten; Fehler aus dem
  Unterricht sollen persönlich wiederholt werden.
- **Umsetzungsstand:** Teilweise; regelbasierte Wiederholung ohne Diagnostik.
  Stufe, Wortbox und Zahlenraum wählt das Kind; die Wortauswahl im Wortspeicher
  ist zufällig.
- **Vorteile:** klare pädagogische Leitidee; Übernahme aus dem Laufdiktat
  funktioniert.
- **Nachteile:** „adaptiv“ und „diagnosegestützt“ versprechen mehr, als der
  Code leistet; Fortschrittsanzeigen messen teils Abschreiben oder Zufall.
- **Alternativen:** gelenkte Autonomie (Startpunkt per Auftrags-QR, Aufstieg
  nach transparentem Beherrschungskriterium, Anzeigen trennen „geübt“ und
  „gekonnt“); Lernverlaufsdiagnostik mit bestehenden, validierten Werkzeugen.
- **Neue Erkenntnisse des Audits:** D-003, D-004, D-011, E-002.
- **Vorschlag zur Prüfung:** Selbstbeschreibung auf „wiederholungsgestützt“
  korrigieren, zuerst Datenvalidität herstellen, dann einen ehrlichen
  Beherrschungsstand zeigen; keinen Eingangstest bauen.

### G4 – Lehrerbereich ohne Login (Entscheidung 43)

- **Bisherige Entscheidung:** Das entsperrte Gerät ist die Schutzgrenze; die
  Navigation heißt „Lehrerbereich“.
- **Ursprüngliche Begründung:** keine scheinbar sichere Prototyp-PIN, kein
  Betriebsaufwand; Neubewertung, „sobald Schüler dasselbe Geräteprofil
  verwenden“.
- **Umsetzungsstand:** Teilweise. Die Startseite verlinkte „Lehrer-Login“
  (Abweichung von der Entscheidung); am 14.11.2026 steht der Begriff nicht
  mehr in der Oberfläche. Tafelmodus und lokale Sperre sind mit Welle 3, D3,
  gebaut.
- **Vorteile:** keine Konten, keine Kosten.
- **Nachteile:** Die in der Entscheidung genannte Bedingung für eine
  Neubewertung ist eingetreten: Das Pilotszenario „Tafel in der Schule“
  (`docs/cloud-sync.md`) ist ein Gerät, das Kinder bedienen. Die Ergebnis-CSV
  wird dort automatisch gespeichert (F-002).
- **Alternativen:** Tafelmodus „nur Material“; lokale Sperre mit PIN oder
  Passkey; Verschlüsselung der Lehrerdaten.
- **Neue Erkenntnisse des Audits:** B-009, F-002.
- **Vorschlag zur Prüfung:** Startseite auf „Lehrerbereich“ ändern; zuerst
  Tafelmodus „nur Material“ auf geteilten Geräten, danach lokale Sperre.

### G5 – Framework und Hosting (vinext, Cloudflare Worker, RSC)

- **Bisherige Entscheidung:** Next-kompatibles vinext als bewusst gewählte
  junge Abhängigkeit (Vault 17).
- **Ursprüngliche Begründung:** Next-Kompatibilität, Hosting auf Cloudflare.
- **Umsetzungsstand:** Implementiert.
- **Vorteile:** moderne Werkzeugkette; RSC-Versionsschutz durch das Framework.
- **Nachteile:** Für eine überwiegend clientseitige Local-first-PWA erzeugt
  dynamisches Server-Rendering Abhängigkeiten ohne fachlichen Nutzen; der
  Produktionsserver ist lokal nicht startbar; die Browser-Tests prüfen nicht
  das ausgelieferte Artefakt (A-006, A-007).
- **Alternativen:** statischer Build, hosterunabhängig.
- **Neue Erkenntnisse des Audits:** A-006, A-007, A-017.
- **Vorschlag zur Prüfung:** Ausstiegspfad mit Auslösekriterien festlegen, den
  Wechsel aber vertagen, bis Lernkern und Datenhaltung korrigiert sind; jetzt
  nur Vorlagenreste und Server-APIs im Root-Layout bereinigen.

### G6 – Laufdiktat-Battle und Tempo-Wertung (Entscheidung 37)

- **Bisherige Entscheidung:** Battle und Stationen aus dem Original übernehmen.
- **Ursprüngliche Begründung:** vollständiger, erprobter Funktionsumfang des
  Laufdiktats ohne zweite App.
- **Umsetzungsstand:** Implementiert.
- **Vorteile:** abwechslungsreiche Unterrichtsformen.
- **Nachteile:** Tempo-Punkte und Tempo-Wettbewerb widersprechen Vault 10 und
  23 („Genauigkeit vor Geschwindigkeit“) (D-012); Realtime-Kanäle ohne
  Autorisierung erlauben Nachrichten mit frei gewähltem Absender (B-003).
- **Alternativen:** Battle nach Genauigkeit oder als Teamwertung.
- **Neue Erkenntnisse des Audits:** B-003, D-012.
- **Vorschlag zur Prüfung:** Tempo-Punkte abschaltbar und standardmäßig aus,
  Projektionsmodus ohne Fehlerzahlen, Absendertext nicht anzeigen.

### G7 – Geräte-Abgleich der Lehrkraft (Entscheidung 53)

- **Bisherige Entscheidung:** automatischer Abgleich zwischen den Geräten einer
  Lehrkraft über ihren eigenen Cloudspeicher.
- **Ursprüngliche Begründung:** Arbeit zu Hause und in der Schule mit demselben
  Stand (`docs/cloud-sync.md`).
- **Umsetzungsstand:** Implementiert, Bereich `frei`.
- **Vorteile:** kein eigener Server, Daten im Speicher der Lehrkraft.
- **Nachteile:** größer als alle Schüler-Lerncontainer zusammen (A-008);
  Abgleich auf unverschlüsselt möglich (B-014); bringt Lehrerdaten auf den
  Tafelrechner (B-009); Schülerliste und LRS-Haken können in private Clouds
  gelangen (B-011, rechtlich zu prüfen).
- **Alternativen:** verschlüsselte Datei-Übergabe statt Daueranbindung.
- **Neue Erkenntnisse des Audits:** A-008, B-009, B-011, B-014.
- **Vorschlag zur Prüfung:** Funktionsstopp bis zur Stabilisierung des
  Lernkerns; verschlüsselt erzwingen, sobald Personendaten enthalten sind.

### G8 – Leitner-Bewertung: zeichengenauer Vergleich und Rückstufung auf Box 1 (Vault 06, Entscheidung 57)

- **Bisherige Entscheidung:** Abstände 1/3/7/14/30 Tage; ein Fehler setzt auf
  Box 1; geprüft wird zeichengenau ohne Fehlerart.
- **Ursprüngliche Begründung:** einfache, nachvollziehbare Regeln; Fehler
  sollen schnell wiederholt werden.
- **Umsetzungsstand:** Teilweise (Lernwörter weichen ab, A-004).
- **Vorteile:** leicht erklärbar, bewährtes Grundmuster.
- **Nachteile:** Scheinfehler aus der Eingabeprüfung kosten den ganzen
  Lernstand eines Wortes (G-001, G-002, G-003, G-008, G-012); die Abstände
  setzen tägliche Nutzung voraus und verschieben sich um einen Tag (G-006).
- **Alternativen (Red Team):** Box − 1 bei Einzelfehlern außerhalb der
  kritischen Stelle; Fälligkeit in Übungseinheiten statt Kalendertagen.
- **Neue Erkenntnisse des Audits:** A-004, D-001, F-001, G-001, G-006.
- **Vorschlag zur Prüfung:** Eingaben vor der Prüfung normalisieren und im
  Ereignis zwischen Abruf, Hilfe und Abschreiben unterscheiden. Box − 1 und
  Übungseinheiten sind eine Option, die nach einer Beobachtungsphase geprüft
  werden kann; sie ist keine Empfehlung.

### G9 – Breite vor Tiefe (Entscheidungen 41, 47, 48, 53–56)

- **Bisherige Entscheidung:** acht freigegebene Lernbereiche und mehrere
  Randfunktionen (Geräte-Abgleich, Spiegelschrift, Aufgaben, Häuser in
  Wartestellung) bei einer Einzelperson als Entwickler.
- **Ursprüngliche Begründung:** vollständige Plattform für den eigenen
  Unterricht.
- **Umsetzungsstand:** Implementiert.
- **Vorteile:** großer Funktionsumfang; viel Erfahrung mit den Modulen.
- **Nachteile:** Die Kernversprechen Rechtschreibung und Mathematik haben die
  schwersten Korrektheitsmängel; jede neue Funktion vermehrt die Regelkopien
  (A-008, A-017).
- **Alternativen:** Funktionsstopp außerhalb des Kerns (Wortspeicher,
  Kopfrechnen, LernBox, Live-Laufdiktat); Randfunktionen einfrieren statt
  löschen.
- **Neue Erkenntnisse des Audits:** A-004, A-008, A-017, D-001, G-001, G-008.
- **Vorschlag zur Prüfung:** Funktionsstopp für Randfunktionen, bis Lernkern
  und Datensicherheit korrigiert sind.

## Pflegehinweis

Neue Entscheidungen werden weiterhin im Entscheidungsprotokoll eingetragen und
hier mit einer Zeile ergänzt. Eine zurückgenommene oder umgedrehte Festlegung
bekommt ebenfalls einen Eintrag: mit „Zurückgenommen“ (was vorher galt, wann
und warum es endete) und „Nicht wieder einbauen“, damit eine spätere Sitzung
sie nicht erneut umsetzt. Entscheidung 53 steht seit dem 14.11.2026 im
Entscheidungsprotokoll.

## Offene Punkte (nicht entschieden)

- **Markenfiguren:** erledigt; alle Tier- und Figurenbilder sind entfernt
  (Entscheidung 107).
- Weitere offene Fragen: [[../25 - Vision/Offene Entscheidungen|Offene Entscheidungen]].
