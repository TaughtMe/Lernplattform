# Mitgelieferte Inhalte

Dieser Ordner enthält die Inhaltspakete, die der Lernraum mitliefert (F30-1, R23-1). Inhalte stehen unter
**CC BY-SA 4.0**, der Code unter EUPL-1.2 (Entscheidung 72). Die Lizenzdateien selbst kommen mit dem
Lizenzbaustein; bis dahin trägt jedes Paket die Lizenz in seinem Kopf.

## Format

Ein Paket ist eine JSON-Datei in `pakete/`. Das Schema steht in `src/domain/content-package.ts`.

| Feld       | Bedeutung                                                       |
| ---------- | --------------------------------------------------------------- |
| `format`   | immer `1`                                                       |
| `id`       | Kennung des Pakets, nur `a–z`, `0–9`, `-`; ändert sich nie      |
| `revision` | steigt bei jeder inhaltlichen Änderung um 1                     |
| `title`    | Titel in Kinderworten                                           |
| `kind`     | `word-pairs` (Wortpaare) oder `core-words` (Kernwörter)         |
| `subskill` | Teilkompetenz: Thema (Vokabeln) oder Phänomen (Rechtschreibung) |
| `stage`    | Platz im Lernpfad ohne Jahrgang, z. B. „Grundlagen“             |
| `source`   | immer `core`                                                    |
| `license`  | immer `CC BY-SA 4.0`                                            |
| `review`   | `null` oder `{ "at": "JJJJ-MM-TT", "by": "Name" }`              |

Wortpaare haben `promptLocale`, `answerLocale` und `entries` mit `id`, `prompt`, `answer`, freiwillig
`promptAlternatives`, `answerAlternatives`, `partOfSpeech` (`noun`, `verb`, `adjective`, `adverb`,
`phrase`, `other`), `forms`, `sentence` und `gap` (das fehlende Wort im Satz). Kernwörter haben `locale` und
`entries` mit `id` und `word`.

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

## Prüfliste

<!-- pruefliste:start -->

Noch keine Pakete.

<!-- pruefliste:end -->
