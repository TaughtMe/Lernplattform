# Umsetzungsplan: Großschreibung und das/dass im Satz (Etappe 3)

Stand: 09.12.2026 · Bausteine R20-11 (Satzdiktat) und R20-12 (Paket Sekundarstufe, erster Teil) ·
Quellen: Roadmap `obsidian-export/Lernplattform/25 - Vision/Roadmap.md` (Etappe 3, Gruppe „Wortarten,
Sätze, Texte“), `docs/vision/20-rechtschreibung-handschrift.md` (Stufe E, 4.2, 4.6, Tabelle R20),
`docs/vision/31-inklusion.md` (Zeile „20 Rechtschreibung“), `docs/vision/40-red-team.md` (H, R20-11/12),
Offene Entscheidungen Nr. 8. Antworten des Entwicklers: Entscheidung 91 (9.12.2026, alle Empfehlungen aus Abschnitt 12 angenommen).

## 0. Arbeitsweise

Wie Etappe 1 und 2: `AGENTS.md`, `CLAUDE.md` (Abschnitt „Mehrere Agenten“), eine Statustafel
(Abschnitt 11), gesammelter Prüflauf nach mehreren Bausteinen. Freigaben und Rücknahmen entscheidet
der Entwickler. Bausteine mit `Rückfrage` beginnen erst nach seiner Antwort (Abschnitt 12).

## 1. Ziel und Abgrenzung

**Ziel.** Kinder der Mittelschule üben die zwei häufigsten Satzfehler mit fester Probe:

1. **Großschreibung:** Satzanfang, Nomen, Nomen an Endungen, Nominalisierung mit Begleiter
   („beim Laufen“, „etwas Neues“).
2. **das/dass:** Ersatzprobe „dieses, jenes, welches“.

Geübt wird immer im ganzen Satz. Lernraum sagt bei einem Fehler, **welche Probe** hilft, nicht nur
„falsch“.

**Nicht in diesem Plan:**

- Zeitangaben (heute Abend, abends), Getrennt- und Zusammenschreibung, Komma (Stufe F). Sie folgen
  dem gleichen Format, sobald es sich bewährt hat.
- Übung aus dem eigenen Fehlermuster (R20-8, F30-4): nur nach Probe (Offene Entscheidungen Nr. 10).
- Sätze, die zur Laufzeit erzeugt werden (Entscheidung 61, „Nicht wieder einbauen“).
- Kurzbericht an die Lehrkraft: erst nach dem Gespräch mit Schulleitung und Datenschutz (S1).

## 2. Abgleich mit dem Entscheidungsprotokoll

| Entscheidung         | Was sie verlangt                                                                         | Folge für diesen Plan                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 61                   | Satzdiktat und Lückensatz erlaubt, frühestens im zweiten Jahr; nur feste, geprüfte Sätze | Alle Sätze liegen als geprüfte Pakete vor. Bau erst nach Freigabe des Zeitpunkts (G-1) |
| 55 (Rest)            | Wortspeicher-Regeln; Stufe 6 nur mit deutscher Stimme                                    | Satzdiktat nur mit lokaler deutscher Stimme, sonst Hinweis statt Stille                |
| 58                   | Vorlesen nur in der Aufgabe                                                              | Vorlese-Knopf nur in der Runde, nicht auf dem Startblatt                               |
| 72, Nachtrag 2 Nr. 4 | Inhalte in eigenen Dateien; Ungeprüftes wird nicht ausgeliefert                          | Pakete in `content/pakete/`, `review: null` bis zur Prüfung                            |
| 79                   | Schreiberleichterung pausiert                                                            | Keine Toleranz für Groß- und Kleinschreibung; die Stelle ist ja das Lernziel           |
| 86                   | Keine Vorauswahl nach Jahrgang, kein Start ohne Einstellungsschritt                      | Das Kind wählt Paket und Format selbst; nichts ist vorgewählt                          |
| W-1 bis W-8          | Neue Formate sind freies Üben; richtige Antworten heben keine Box                        | Satzformate ändern keine Wortbox und keine LernBox-Karte (Abschnitt 7)                 |

Keine Rücknahme nötig. Eine Rücknahme entstünde nur, wenn der Entwickler bei G-4 die Kopplung an die
Kernwörter (R20-3) aufhebt; dann folgt ein Eintrag im Entscheidungsprotokoll.

## 3. Was schon da ist

- **Vergleich:** `src/domain/text-compare.ts` erkennt Groß- und Kleinschreibung als eigene Fehlerart
  (`gross-klein`). Die Textbox zeigt sie schon als „Groß- und Kleinschreibung“ (`textbox-text.ts`).
- **Eingabe ohne Autokorrektur:** `STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES`
  (`src/domain/running-dictation-input.ts`) schaltet Autokorrektur und automatische Großschreibung ab.
- **Inhaltsformat:** `src/domain/content-package.ts` kennt Wortpaare (mit freiwilligem Satz und Lücke)
  und ein schmales `core-words`. Satzpakete fehlen.
- **das/dass** steht nur in Textbox-Texten; die Homophon-Liste (`homophones.ts`) hat es nicht.
- **Sprachausgabe:** gemeinsame Funktion `speak()` mit lokaler Stimme bzw. Lernraum-Stimme.
- **Nicht da:** Kernwörter mit Beispielsätzen (R20-2, R20-3). Der Bauplan dafür liegt nur auf dem
  nicht gemergten Branch `claude/bauplaene` (`docs/umsetzungsplan-kernwoerter.md`).

## 4. Fachlicher Zuschnitt

| Teilkompetenz | Inhalt                                                            | Probe, die Lernraum nennt                                                       |
| ------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| GS-1          | Satzanfang und Eigennamen                                         | „Am Satzanfang schreibst du groß.“                                              |
| GS-2          | Nomen mit Begleiter                                               | Artikelprobe: „Kannst du der, die oder das davorsetzen?“                        |
| GS-3          | Nomen an Endungen (-ung, -heit, -keit, -nis, -schaft, -tum)       | „Wörter auf -ung, -heit, -keit … sind Nomen.“                                   |
| GS-4          | Nominalisierung: Verben und Adjektive mit Begleiter               | Begleiterprobe: „Gehört ein Begleiter zu diesem Wort?“ (E 101)                  |
| GS-5          | Gegenbeispiel: Verb, Adjektiv, Adverb ohne Begleiter bleibt klein | „Sagt es, was jemand tut, wie etwas ist oder wann, ohne Begleiter? Dann klein.“ |
| GS-6          | Gegenbeispiel: Adjektiv zwischen Begleiter und Nomen bleibt klein | „Der Begleiter gehört zum Nomen dahinter.“                                      |
| DD-1          | das als Artikel oder Pronomen                                     | Ersatzprobe: „Passt dieses, jenes oder welches? Dann das.“                      |
| DD-2          | dass als Bindewort                                                | „Passt keines davon? Dann dass.“                                                |

Fachquelle: KMK-Bildungsstandards Sekundarstufe I und LehrplanPLUS Mittelschule, beide nur sinngemäß
(Wortlaut ungeprüft, wie in Bericht 20). Die Probentexte prüft der Entwickler mit den Sätzen.

## 5. Formate

Drei Formate, vom Erkennen zum freien Schreiben. Alle in einem neuen Abschnitt **„Sätze“** im
Wortspeicher (`/frei/german`), sofern G-2 nicht anders entschieden wird.

| Format | Name im Kind-Text                          | Ablauf                                                                                                                | Gewertet wird                                                               |
| ------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| S1     | „Entscheide im Satz“                       | Satz mit einer markierten Stelle; zwei Knöpfe („das“ / „dass“ bzw. „groß“ / „klein“, das Wort jeweils ausgeschrieben) | die Wahl                                                                    |
| S2     | „Lückensatz“                               | Satz sichtbar, ein Wort fehlt (bei Großschreibung als Hinweis in Großbuchstaben); das Kind tippt es                   | das Wort, mit Groß- und Kleinschreibung                                     |
| S3     | „Hören und schreiben“ (Satzdiktat, R20-11) | Satz wird vorgelesen, das Kind schreibt den ganzen Satz; satzweise wiederhören                                        | alle Wörter mit `alignWords` und `scoreWords`; `gross-klein` eigens gezählt |

**Regeln für alle drei:**

- Runde mit 10 Sätzen aus einem Paket; Fehler kommen am Ende der Runde noch einmal (wie R23-4).
- Rückmeldung nach jedem Satz: richtig oder die Probe aus Abschnitt 4, dazu der richtige Satz.
  Die Probe nennt nie die Ursache und kein Etikett wie „LRS“.
- Satzlänge: S3 nur Sätze bis **sechs Wörter** (Bericht 31: Arbeitsgedächtnis und Tipplast).
  S1 und S2 bis zwölf Wörter.
- Eingaben mit `STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES`, sonst macht das iPad den Satzanfang
  selbst groß und verfälscht das Ergebnis.
- S3 nur mit lokaler deutscher Stimme; ohne Stimme erscheint ein Hinweis, S1 und S2 bleiben.
- Kein Tempo, keine Uhr, keine Punkte. Am Ende: „8 von 10 Sätzen richtig“.

## 6. Datenformat

Neue Paketart `sentences` in `src/domain/content-package.ts`, gleicher Kopf wie die übrigen Pakete:

```ts
const sentenceEntrySchema = z
  .object({
    id: slugSchema,
    /** Der Satz, genau wie er geschrieben werden soll. */
    text: z.string().trim().min(1).max(160),
    /** Die geübten Stellen; mindestens eine. */
    focus: z
      .array(
        z
          .object({
            /** Wortnummer im Satz, ab 0, nach `tokenizeText`. */
            index: z.number().int().min(0),
            skill: z.enum(["GS-1", "GS-2", "GS-3", "GS-4", "DD-1", "DD-2"]),
          })
          .strict(),
      )
      .min(1)
      .max(3),
  })
  .strict();
```

Prüfungen über das Schema hinaus (Unit-Tests, wie bei R23-1):

- Jede `index`-Stelle existiert im Satz.
- DD-1 steht nur auf „das“/„Das“, DD-2 nur auf „dass“/„Dass“.
- GS-5 und GS-6 nur auf kleingeschriebenen Wörtern (Ergänzung 22.12.2026, siehe Abschnitt 8).
- GS-2 bis GS-4 nur auf Wörtern mit großem Anfangsbuchstaben; kein Fokus auf dem ersten Wort, außer GS-1
  (sonst prüft die Stelle den Satzanfang statt des Nomens).
- S3-Eignung ergibt sich aus der Wortzahl (≤ 6), kein eigenes Feld.
- Keine doppelten Sätze im Paket; `review: null` wird nicht ausgeliefert.

## 7. Lernstand und Speicherung

**Schritt 1 (Empfehlung, G-3): nichts speichern.** Satzrunden sind freies Üben. Das Ergebnis steht am
Ende der Runde und verschwindet danach. Keine Dexie-Version, keine Sicherung, kein Cloud-Abgleich,
keine Wirkung auf Wortboxen, LernBox, Tagesportion oder „Mein Stand“. Damit berührt Schritt 1 keine
Schülerdaten.

**Schritt 2 (später, eigener Plan):** Runden speichern wie `wordRounds`, Bestwert je Paket und eine
Zeile in „Mein Stand“. Das braucht eine Dexie-Version mit Migrationstest und gilt als Änderung mit
Wirkung auf Schülerdaten (`AGENTS.md`).

## 8. Inhalt und Prüfaufwand

| Paket                           | Teilkompetenzen | Sätze | davon ≤ 6 Wörter |
| ------------------------------- | --------------- | ----- | ---------------- |
| `de-satz-das-dass`              | DD-1, DD-2      | 40    | 20               |
| `de-satz-gross-nomen`           | GS-1 bis GS-3   | 40    | 20               |
| `de-satz-gross-nominalisierung` | GS-4            | 30    | 15               |

Ergänzung vom 22.12.2026 nach der pädagogischen Durchsicht (Revision 2, geprüft 22.12., Entwickler; E 101): je 20 Sätze in den beiden
Großschreibungspaketen, in denen klein richtig ist (vorher war groß immer richtig), und 24 Sätze zu das/dass
(„das“ nach dem Komma, „Dass“ am Satzanfang; vorher löste das Komma 34 von 40 Sätzen).

Zusammen 110 Sätze mit Themen für Jugendliche (Schule, Freizeit, Handy, Sport, Arbeit), ohne
Markenfiguren und ohne echte Namen. Entwurf durch Claude, `review: null`.
**Prüfaufwand für den Entwickler: etwa 2 bis 3 Stunden** (gut 1 Minute je Satz). Bei den ersten 20
Sätzen die Zeit stoppen (wie Etappe 2).

## 9. Barrierefreiheit und Design

- S1-Knöpfe mindestens 44 × 44 px, Wort ausgeschrieben; die Wahl wird nicht nur über Farbe gezeigt.
- Markierte Stelle in S1: Unterstreichung und Rahmen, für Screenreader „markiertes Wort: …“.
- Rückmeldung als `role="status"`; bei wiederholtem Fehler neu angesagt (wie LernBox-Lernformen).
- Verratsschutz: Die Lücke in S2 hat feste Breite. Bei Großschreibung steht das Wort als Hinweis in
  Großbuchstaben darunter (sonst wäre es nicht zu erraten), deshalb kein ß an der Stelle; weder Platzhalter noch Vorlesen zeigen groß oder
  klein. Bei S3 liest der Vorlese-Knopf nur den Satz vor, nicht die Probe.
- Gestaltung nach `docs/design/README.md`; neue Ansichten bekommen einen Eintrag in `design-quality`.

## 10. Betroffene Dateien (voraussichtlich)

- `src/domain/content-package.ts` (+ Test): Paketart `sentences`
- `src/domain/sentence-round.ts` (neu, + Test): Runde, Wertung, Wiederholung am Ende, Probentext
- `content/pakete/de-satz-*.json` (neu), `content/README.md` (Prüfliste), `src/domain/core-content.ts`
- `app/views/wortspeicher/` neue Ansichten `sentence-*.tsx` und Startblatt-Abschnitt „Sätze“
- `src/domain/release.ts`: neuer Bereich `saetze`, Stufe `vorschau` (nur Hauptsitzung)
- `e2e/saetze.spec.ts` (neu)

## 11. Statustafel

Stände: `offen` · `in Arbeit (<Agent>)` · `umgesetzt` · `Rückfrage` · `entfällt`.

| Baustein | Was                                                                           | Inhaltsprüfung | Stand     | Wie / Commit                                                                                                                                                 |
| -------- | ----------------------------------------------------------------------------- | -------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GD-0     | Antworten des Entwicklers auf G-1 bis G-5                                     | –              | umgesetzt | Entscheidung 91                                                                                                                                              |
| GD-1     | Paketart `sentences` mit Prüfungen (Abschnitt 6)                              | nein           | umgesetzt | `content-package.ts`: Paketart `sentences`, Stellenprüfung je Teilkompetenz, höchstens 12 Wörter, keine doppelten Sätze                                      |
| GD-2     | Drei Satzpakete als Entwurf (Abschnitt 8)                                     | **ja, 2–3 h**  | umgesetzt | `de-satz-das-dass` (40, geprüft 9.12.); `de-satz-gross-nomen` (40: GS-1 10, GS-2 15, GS-3 15) und `de-satz-gross-nominalisierung` (30, GS-4), geprüft 16.12. |
| GD-3     | Satzrunde in der Domäne: S1, S2, S3, Wertung, Probentexte                     | nein           | umgesetzt | `src/domain/sentence-practice.ts`: Formate, Auswahl, Lücke, Wortprüfung, Satzdiktat ohne Satzzeichen, Probentexte                                            |
| GD-4     | Ansichten im Wortspeicher, Abschnitt „Sätze“, Freigabe `vorschau`             | nein           | umgesetzt | `/frei/german/saetze` (`app/frei/german/saetze/`), Link „Sätze üben“ im Wortspeicher; Bereich `saetze` seit 22.12.2026 auf `frei` (Entscheidung 104)         |
| GD-5     | Satzdiktat S3 mit Stimme, satzweise wiederhören, Hinweis ohne Stimme (R20-11) | nein           | umgesetzt | Vorbereiten im Klick, Satz bei jedem neuen Satz und über „Anhören“; ohne Stimme Hinweis statt Knopf                                                          |
| GD-6     | Browser-, Barrierefreiheits- und Designtests                                  | nein           | umgesetzt | Unit `sentence-practice.test.ts`, `sentences-app.test.tsx`; Browser `e2e/saetze.spec.ts` (Leerzustand, axe, kein Überlauf)                                   |
| GD-7     | Runden speichern, „Mein Stand“ (Abschnitt 7, Schritt 2)                       | nein           | später    | G-3: erst nach Erprobung, eigener Plan                                                                                                                       |

Reihenfolge: GD-1 → GD-2 und GD-3 parallel (getrennte Dateien) → GD-4 → GD-5 → GD-6.
GD-2 kann der Entwickler prüfen, während GD-3 bis GD-5 entstehen; ausgeliefert wird erst nach der Prüfung.

## 12. Fragen an den Entwickler

Beantwortet am 9.12.2026: alle fünf wie empfohlen (Entscheidung 91). Freigegeben am 22.12.2026, vor einer Erprobung im
Unterricht (Entscheidung 104); G-3 gilt weiter, gespeichert wird nichts.

| Nr. | Frage                                                                           | Empfehlung                                                                                                          | Folge der Empfehlung                                                                 |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| G-1 | Darf der Bau jetzt beginnen? Entscheidung 61 sagt „frühestens im zweiten Jahr“. | Ja, als `vorschau`. Offene Entscheidung Nr. 8 nennt Großschreibung und das/dass als erstes Ziel des zweiten Jahres. | Planung und Inhalt liegen bereit; frei erst nach Erprobung                           |
| G-2 | Wo stehen die Satzformate: Wortspeicher oder LernBox?                           | Wortspeicher, Abschnitt „Sätze“. Dort liegen Deutsch, Stimme und Hören-und-Schreiben schon.                         | LernBox bleibt bei Karten; Satzkarten dort später möglich                            |
| G-3 | Werden Satzrunden gespeichert?                                                  | Erst nicht (Abschnitt 7). Speichern als eigener Schritt nach der Erprobung.                                         | Keine Dexie-Migration, keine Schülerdaten berührt                                    |
| G-4 | Warten die Sätze auf die Kernwörter (Bericht 20: R20-11 setzt R20-3 voraus)?    | Nein. Eigene Satzpakete; später können Kernwörter auf sie verweisen.                                                | Kein Warten auf 300 Kernwörter (etwa 5 h Prüfung); Eintrag im Entscheidungsprotokoll |
| G-5 | Womit anfangen?                                                                 | Mit das/dass: kleinstes Paket, eine klare Probe, zeigt, ob das Format trägt.                                        | Großschreibung folgt im selben Format                                                |

## 13. Fallstricke

- **Automatische Großschreibung** auf iPad und Android verfälscht jede Wertung, wenn die strengen
  Eingabeattribute fehlen. Browser-Test mit `autocapitalize`-Prüfung.
- **Satzanfang verrät die Stelle:** Ein Nomen als erstes Wort prüft nichts. Deshalb die Regel in
  Abschnitt 6 und ein Test dafür.
- **„Das“ am Satzanfang** ist für DD-1/DD-2 erlaubt, darf aber in S1 nicht die Wahl „groß/klein“ auslösen.
- **Satzzeichen:** `text-compare.ts` zählt Satzzeichen getrennt; für die Wertung zählen nur Wörter. Fehlende
  Satzzeichen erscheinen im Vergleich, senken aber „richtig“ nicht (sonst übt S3 das Komma, Stufe F).
- **Keine zweite Wahrheit:** Die Probentexte stehen an einer Stelle (`sentence-round.ts`), nicht
  verteilt in Ansichten.

## 14. Ergänzung vom 24.12.2026: Komma (Stufe F, Vorschau)

Zwei Satzpakete auf derselben Seite, Bereich `kommas` auf `vorschau`. Die Sätze sind Entwurf (`review: null`) und
erscheinen erst nach der Prüfung durch den Entwickler, auch in der Vorschau. Gespeichert wird nichts.

| Teilkompetenz | Inhalt                             | Komma | Sätze |
| ------------- | ---------------------------------- | ----- | ----- |
| KO-1          | Aufzählung                         | ja    | 12    |
| KO-2          | vor „und“ und „oder“ (Aufzählung)  | nein  | 8     |
| KO-3          | vor „aber“ und „sondern“           | ja    | 8     |
| KO-6          | keine Aufzählung                   | nein  | 8     |
| KO-4          | Haupt- und Nebensatz               | ja    | 20    |
| KO-5          | nur ein gebeugtes Verb, kein Komma | nein  | 16    |

- **Formate:** „Entscheide im Satz“ (Komma oder kein Komma an der markierten Stelle) und „Kommas setzen“ (jedes Wort
  antippen, nach dem ein Komma steht). Lückensatz und Diktat entfallen: Es fehlt kein Wort, und das Diktat wertet
  keine Satzzeichen.
- **Stelle:** `focus.index` nennt das Wort nach der Kommastelle. Jedes Komma im Satz braucht eine Stelle.
- **Offen:** eingeschobene Nebensätze (zwei Kommas), wörtliche Rede, „denn“, Infinitivgruppen.
