# Mitgelieferte Inhalte

Dieser Ordner enthält die Inhaltspakete, die der Lernraum mitliefert (F30-1, R23-1). Inhalte stehen unter
**CC BY-SA 4.0** ([LICENSE](LICENSE)), der Code unter EUPL-1.2 (Entscheidung 72). Jedes Paket nennt die
Lizenz zusätzlich in seinem Kopf. Überblick: [LIZENZEN.md](../LIZENZEN.md).

## Format

Ein Paket ist eine JSON-Datei in `pakete/`. Das Schema steht in `src/domain/content-package.ts`.

| Feld       | Bedeutung                                                                |
| ---------- | ------------------------------------------------------------------------ |
| `format`   | immer `1`                                                                |
| `id`       | Kennung des Pakets, nur `a–z`, `0–9`, `-`; ändert sich nie               |
| `revision` | steigt bei jeder inhaltlichen Änderung um 1                              |
| `title`    | Titel in Kinderworten                                                    |
| `kind`     | `word-pairs` (Wortpaare), `core-words` (Kernwörter), `sentences` (Sätze) |
| `subskill` | Teilkompetenz: Thema (Vokabeln) oder Phänomen (Rechtschreibung)          |
| `stage`    | Platz im Lernpfad ohne Jahrgang, z. B. „Grundlagen“                      |
| `source`   | immer `core`                                                             |
| `license`  | immer `CC BY-SA 4.0`                                                     |
| `review`   | `null` oder `{ "at": "JJJJ-MM-TT", "by": "Name" }`                       |

Wortpaare haben `promptLocale`, `answerLocale` und `entries` mit `id`, `prompt`, `answer`, freiwillig
`promptAlternatives`, `answerAlternatives`, `partOfSpeech` (`noun`, `verb`, `adjective`, `adverb`,
`phrase`, `other`), `forms`, `sentence` und `gap` (das fehlende Wort im Satz). Kernwörter haben `locale` und
`entries` mit `id` und `word`. Sätze haben `locale` und `entries` mit `id`, `text` (höchstens 12 Wörter) und
`focus`: ein bis drei Stellen mit `index` (Wortnummer ab 0) und `skill` (`GS-1` bis `GS-4`, `DD-1`, `DD-2`;
siehe `docs/umsetzungsplan-grossschreibung-das-dass.md`, Abschnitt 4 und 6).

Die `id` eines Eintrags bleibt über alle Revisionen gleich, denn an ihr hängt später der Lernstand. Ein
Eintrag wird nicht umbenannt, sondern entfernt und neu angelegt.

## Prüfregel

Ungeprüftes wird nicht ausgeliefert. Ein Paket mit `"review": null` liegt im Repository, erscheint aber nicht
in der App. Nach der Prüfung trägt der Prüfer Datum und Namen ein. Jede neue Revision braucht eine neue
Prüfung.

## Neues Paket

1. Datei in `pakete/` anlegen.
2. Sie in `src/domain/core-content.ts` importieren und in `SOURCES` eintragen.
3. Die Prüfliste unten erneuern: Ausgabe von `contentReviewMarkdown()` zwischen die Marker setzen und
   `npx prettier --write content/README.md` ausführen. Ein Test vergleicht beides.

## Herkunft

Englisch „Grundlagen“ (R23-2): Auswahl der Wörter nach eigenem Urteil für die Lebenswelt der Jahrgänge 5
bis 7 (Grundschulniveau), britisches Englisch. Beispielsätze selbst erstellt. Die NGSL wurde nicht verwendet,
solange ihre Lizenzversion nicht am Original geprüft ist.

Sätze „das oder dass“ (Entscheidung 91): selbst erstellt, Themen aus Schule und Freizeit von Jugendlichen,
je Satz nur ein „das“ oder „dass“. Sätze zur Großschreibung ebenso selbst erstellt; im Lückensatz steht das
fehlende Wort als Hinweis in Großbuchstaben, darum ohne ß an der Stelle.

## Prüfliste

<!-- pruefliste:start -->

| Paket                            | Revision | Titel                          | Art       | Teilkompetenz                        | Stufe         | Einträge | Geprüft                |
| -------------------------------- | -------- | ------------------------------ | --------- | ------------------------------------ | ------------- | -------- | ---------------------- |
| `de-satz-das-dass`               | 1        | das oder dass                  | Sätze     | das/dass                             | Sekundarstufe | 40       | 2026-12-09, Entwickler |
| `de-satz-gross-nomen`            | 1        | Nomen schreibt man groß        | Sätze     | Großschreibung: Satzanfang und Nomen | Sekundarstufe | 40       | 2026-12-16, Entwickler |
| `de-satz-gross-nominalisierung`  | 1        | Verben und Adjektive als Nomen | Sätze     | Großschreibung: Nominalisierung      | Sekundarstufe | 30       | 2026-12-16, Entwickler |
| `en-grundlagen-essen`            | 1        | Essen und Trinken              | Wortpaare | Essen und Trinken                    | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-familie-freunde`  | 1        | Familie und Freunde            | Wortpaare | Familie und Freunde                  | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-freizeit`         | 1        | Freizeit                       | Wortpaare | Freizeit                             | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-kleidung-farben`  | 1        | Kleidung und Farben            | Wortpaare | Kleidung und Farben                  | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-koerper-gefuehle` | 1        | Körper und Gefühle             | Wortpaare | Körper und Gefühle                   | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-mein-tag`         | 1        | Mein Tag                       | Wortpaare | Mein Tag                             | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-schule`           | 1        | Schule                         | Wortpaare | Schule                               | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-tiere`            | 1        | Tiere                          | Wortpaare | Tiere                                | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-zahlen-zeit`      | 1        | Zahlen und Zeit                | Wortpaare | Zahlen und Zeit                      | Grundlagen    | 25       | 2026-12-09, Entwickler |
| `en-grundlagen-zuhause`          | 1        | Zuhause                        | Wortpaare | Zuhause                              | Grundlagen    | 25       | 2026-12-09, Entwickler |

<!-- pruefliste:end -->
