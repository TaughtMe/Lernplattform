# Umsetzungsplan: Vision – Etappe 3

Stand: 18.12.2026 · Quelle: Roadmap `obsidian-export/Lernplattform/25 - Vision/Roadmap.md`, Etappe 3
„Das LRS-Training – die Extras“; Bausteine aus `docs/vision/20-rechtschreibung-handschrift.md`,
`30-foerderkreislauf.md` und `31-inklusion.md`, Urteile aus `docs/vision/40-red-team.md`.
Etappe 2: `docs/umsetzungsplan-vision-etappe-2.md`.

## 0. Arbeitsweise

Wie Etappe 1 und 2: `AGENTS.md`, `CLAUDE.md` (Abschnitt „Mehrere Agenten“), eine Statustafel,
gesammelter Prüflauf nach mehreren Bausteinen. Freigaben und Rücknahmen entscheidet der Entwickler.

Die meiste Arbeit dieser Etappe ist Inhaltsprüfung (Kernwörter, Sätze, Texte). Die Roadmap zieht die
Anteile ohne neue Inhalte vor: R20-5, F30-3 und F30-7. Sie stehen zuerst.

## 1. Statustafel

Stände: `offen` · `in Arbeit (<Agent>)` · `umgesetzt` · `Rückfrage` · `entfällt`.

| Baustein        | Was                                                                                                  | Inhaltsprüfung   | Stand                  | Wie / Commit                                                                                                                                                                                                                                                                                                                                                                              |
| --------------- | ---------------------------------------------------------------------------------------------------- | ---------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F30-3           | Nachweisstufe im Lernereignis; Abschreiben zählt nicht mehr für „sicher“                             | nein             | umgesetzt              | siehe 2.1                                                                                                                                                                                                                                                                                                                                                                                 |
| F30-7 (gekürzt) | Zählung in Wörtern mit Herleitung; „mündlich gewusst“ (Entscheidung 64); „gefestigt“ später          | nein             | umgesetzt              | siehe 2.2                                                                                                                                                                                                                                                                                                                                                                                 |
| R20-5           | Strategie am Fehlerort                                                                               | ja (15 Sätze)    | umgesetzt              | siehe 2.3; 15 Sätze geprüft 16.12. (Entwickler)                                                                                                                                                                                                                                                                                                                                           |
| R20-2           | Kernwort mit Stelle, Strategie, Beweis- und Kontrastwort; Prüfansicht                                | nein             | umgesetzt              | siehe 2.4                                                                                                                                                                                                                                                                                                                                                                                 |
| R20-3           | Kernbestand: zuerst 120, später 300 Kernwörter                                                       | **ja, etwa 5 h** | umgesetzt              | 10 Pakete, 300 Wörter: `de-kern-auslaut` (geprüft 16.12., Entwickler); `de-kern-langes-i`, `de-kern-doppelkonsonant` (beide geprüft 18.12., Entwickler); `de-kern-ck` (geprüft 19.12., Entwickler); `de-kern-tz`, `de-kern-s-laut`, `de-kern-dehnungs-h`, `de-kern-umlaut`, `de-kern-ig-lich` (geprüft 21.12., Entwickler); `de-kern-doppelvokal` (geprüft 22.12., Entwickler), siehe 2.4 |
| I31-6           | Wortbox „lautgetreu und Silbe“ als unterste Stufe                                                    | ja               | umgesetzt              | Wortbox `basics` (40 Wörter), unterste Stufe des Startpunkts, Entscheidung 97; Wörter geprüft 18.12. (Entwickler)                                                                                                                                                                                                                                                                         |
| R20-6, R20-7    | Kontrastrunde; erst Beweiswort, dann Wort                                                            | in R20-3         | umgesetzt              | `/frei/german/kernwoerter`, frei und mit Lernstand (E 102), siehe 2.5                                                                                                                                                                                                                                                                                                                     |
| Satzformate     | Satz- und Lückensatzformate (Antwort vom 10.11.)                                                     | ja               | umgesetzt              | Entscheiden im Satz, Lückensatz, Hören und schreiben (`/frei/german/saetze`, E 91, frei seit E 104)                                                                                                                                                                                                                                                                                       |
| R20-11, R20-12  | Großschreibung und das/dass im Satz                                                                  | ja               | umgesetzt              | das/dass und Großschreibung, frei seit E 104 (Komma, Stufe F, später); eigener Plan `docs/umsetzungsplan-grossschreibung-das-dass.md`                                                                                                                                                                                                                                                     |
| R20-13          | Textbox-Texte prüfen                                                                                 | ja, etwa 2 h     | teils umgesetzt        | 38 von 50 Texten am 26.12. geprüft; 12 zu kindliche zurückgestellt (`docs/inhalte/textbox.md`)                                                                                                                                                                                                                                                                                            |
| R20-10          | Lücken der Stufen 2 und 3 an der schwierigen Stelle, Wort vorher ansehen; Stufe 4 ohne Längenstriche | nein             | umgesetzt              | Lücken und Ansehen (E 99), Stufe 4 mit freiem Eingabefeld (E 109)                                                                                                                                                                                                                                                                                                                         |
| R20-8, F30-4    | Übung aus dem eigenen Fehlermuster; nur nach Probe an 100 echten Falschschreibungen                  | –                | offen (nur nach Probe) |                                                                                                                                                                                                                                                                                                                                                                                           |

## 2. Umsetzung

### 2.1 F30-3: Nachweisstufe

- Neues optionales Feld `evidence` im Lernereignis (`src/domain/learning-bundle.ts`): `copy` (N0),
  `recognition` (N1), `aided` (N2), `self-check` (N3), `recall` (N4), `spaced-recall` (N5), wie
  Bericht 30, 4.2.
- Lernwörter tragen die Stufe (`learningWordEvidence`): Stufe 1 ist Abschreiben, Stufe 2 und 3
  Lücken. Ab Stufe 4 schreibt das Kind ohne Vorlage. Das ist dieselbe Grenze, ab der die Box steigt.
  Abruf in der fälligen Wiederholung an einem fälligen Wort ist N5.
- `competence-profile.ts`: Trägt ein Ereignis eine Stufe, zählt als Tag nur N5. Ereignisse ohne Stufe
  (ältere Lernwörter, LernBox, Mathe, Live-Raum) folgen der bisherigen Regel.
- Speicherformat: Das Feld ist optional, keine Dexie-Migration. Eine ältere App-Version legt neue
  Ereignisse beim tolerant lesenden Laden in die Quarantäne (Regel S-1), wie bei Box 6.
- Grenze: Ältere Lernwort-Ereignisse aus Stufe 1 zählen weiter, weil die Stufe nicht gespeichert war.

### 2.2 F30-7 (gekürzt, Red Team): Zählung in Wörtern, „mündlich gewusst“

- „Mein Stand“ zeigt zuerst die Zahl („14 Wörter sicher.“), darunter die Herleitung in einem Satz.
  Der Abstand zum Ziel („von 100 … brauchst du 80“) entfällt.
- Entscheidung 64: „Gewusst“ nach dem Aufdecken macht keine Karte mehr „sicher“. Ein Stapel, der die
  Bedingungen nur mündlich erfüllt, heißt „mündlich gewusst“ (neue Stufe `muendlich-gewusst`, Grund
  `oral-known`). Im Training zählt er wie „neu“.
- „Gefestigt“ und „neu seit Montag“ folgen später (Red Team: „gefestigt“ später; M24-11 gestrichen).

### 2.3 R20-5: Strategie am Fehlerort

- `src/domain/spelling-strategy-hint.ts`: Ein Hinweis erscheint nur, wenn sich Eingabe und Wort an
  genau einer Stelle durch eine typische Verwechslung unterscheiden: Auslaut d/t, g/k, b/p
  (Verlängern), ä/e und äu/eu (Ableiten), ie/i, Doppelkonsonant, ck, tz, ss (Silbieren), ß und
  Dehnungs-h (Merken), Groß- und Kleinschreibung (Probe mit Artikel), vertauschte Nachbarbuchstaben
  (Mitsprechen). Sonst kein Hinweis. Kein Lernstand nötig, wirkt auf jedem Gerät.
- Fuge („Fahrad“) bekommt keinen Doppelkonsonant-Hinweis (Bericht 20, Weg 2).
- Anzeige: Wortspeicher-Rückmeldung unter dem Buchstabenvergleich, „Tipp: Verlängern.“ und ein
  Satz. Bei gleich klingenden Wörtern bleibt der Homophon-Hinweis.
- **Inhaltsprüfung:** am 16.12.2026 vom Entwickler freigegeben. Die 15 Sätze stehen gesammelt in `SPELLING_STRATEGY_TEXTS`. Bis R20-2
  ist die Deutung eine Vermutung aus dem Buchstabenvergleich; mit ausgezeichneten Kernwörtern ersetzt
  R20-4 sie.

### 2.4 R20-2: Kernwort-Modell und Prüftabelle; erstes Paket für R20-3

- `src/domain/core-word.ts`: Ein Kernwort hat Wort, Wortart, Artikel (nur Nomen), Niveau, Rolle
  (Ziel- oder Kontrastwort), freiwillig Silben, einen Beispielsatz mit dem Wort und ein bis vier
  Stellen mit Position, Buchstaben, Phänomen, Strategie, Beweiswort (Pflicht bei Verlängern und
  Ableiten) und erwarteter Verwechslung. Zielwörter verweisen auf ein Kontrastwort im Paket.
- Das Schema prüft, dass die Buchstaben an der Position stehen, Stellen sich nicht überlappen, der
  Satz das Wort enthält und Kontrastverweise stimmen.
- Red-Team-Kürzung: keine Prüfansicht in der App. `coreWordReviewMarkdown()` erzeugt je Paket eine
  Prüftabelle in `content/pruefung/<paket>.md`; ein Test hält sie aktuell. Regelmuster
  (`suggestCoreWordSpots`) schlagen Stellen vor; die letzte Spalte nennt Abweichungen.
- Speicherformat: Es gab noch kein Kernwortpaket und keinen Lernstand dazu; keine Migration.
- R20-3 begonnen: `content/pakete/de-kern-auslaut.json`, 20 Zielwörter mit d, g oder b am Ende und
  10 Kontrastwörter mit t oder k, am 16.12.2026 vom Entwickler geprüft. Noch keine Oberfläche zeigt
  Kernwörter. Weitere Phänomene folgen (Bericht 20, 4.2).
- Zweites Paket `content/pakete/de-kern-langes-i.json` (Stufe B): 20 Zielwörter mit ie und 10
  Kontrastwörter mit langem i ohne e (Kino, Tiger, wir). Kontrastwörter tragen das Phänomen
  `i-ohne-e`; die Kontrastrunde nimmt es als Gegenstelle (`CONTRAST_PHENOMENA` in
  `core-word-practice.ts`). Einsilber haben ein Beweiswort zum Silbieren (Tier → Tiere), Mehrsilber
  zeigen die Silben („Silbieren: Bie-ne.“). Formate ohne Aufgabe im Paket bietet die Seite nicht an.
  Am 18.12.2026 vom Entwickler geprüft.
- Drittes Paket `content/pakete/de-kern-doppelkonsonant.json` (Stufe B): 20 Zielwörter mit
  Doppelkonsonant (Sonne, Ball, schwimmen) und 10 Kontrastwörter mit langem Vokal und einfachem
  Konsonanten (Name, Schule, Ofen). Am 18.12.2026 vom Entwickler geprüft.
- Viertes Paket `content/pakete/de-kern-ck.json` (Stufe B): 20 Zielwörter mit ck (Jacke, Brücke,
  lecker) und 10 Kontrastwörter mit k nach langem Vokal, Zwielaut oder Konsonant (Haken, Pauke,
  Onkel, Schrank). Am 19.12.2026 vom Entwickler geprüft.
- Pakete 5 bis 9 (je 20 Ziel- und 10 Kontrastwörter, am 21.12.2026 vom Entwickler geprüft): `de-kern-tz` (tz/z),
  `de-kern-s-laut` (ss und ß gegen stimmhaftes s; ss trägt hier das Phänomen s-Laut, das Regelmuster
  meldet Doppelkonsonant), `de-kern-dehnungs-h` (Stelle ist Vokal mit h, z. B. „ah“, damit die
  Kontrastrunde zwei sichtbare Wahlen hat; Kontrast: langer Vokal ohne h vor l, m, n, r),
  `de-kern-umlaut` (ä/äu mit Ableitungswort; Kontrast e/eu als Merkstelle) und `de-kern-ig-lich`
  (Wortbaustein -ig mit Verlängern gegen -lich). Ein Test prüft, dass jedes Paket eine Kontrastrunde
  mit zehn Wörtern ergibt. Damit stehen neun Phänomene mit 270 Wörtern.
- Zehntes Paket `content/pakete/de-kern-doppelvokal.json` (Stufe D, am 22.12.2026 vom Entwickler geprüft): 20 Zielwörter mit aa,
  ee, oo (Haar, Meer, Boot) und 10 Kontrastwörter mit langem Vokal ohne Verdopplung (Hase, Besen,
  Rose). Doppelvokal statt Fuge, weil aa/ee/oo eine kleine, abgeschlossene Merkwortgruppe ist, die
  Schülerinnen und Schüler sonst nirgends üben; die Fuge betrifft Zusammensetzungen und gehört eher
  zur Wortbildung. Damit stehen zehn Phänomene mit 300 Wörtern. Seit Entscheidung 100 nennt der Tipp bei ck, tz und Doppelkonsonant den Vokal
  davor („Ja-cke. Kurzes a, darum ck.“).
- Noch keine Übung nutzt die Kernwörter; R20-4 (Fehlerdeutung), R20-6 und R20-7 bauen darauf auf.

### 2.5 R20-6 und R20-7: Kontrastrunde, erst Beweiswort, dann Wort

- `src/domain/core-word-practice.ts`, Seite `/frei/german/kernwoerter` (Freigabebereich `kernwoerter`,
  Stufe `frei` seit Entscheidung 102), Knopf „Kernwörter üben“ im Wortspeicher. Nur geprüfte Kernwortpakete.
- Geübt wird die Stelle des Hauptphänomens eines Pakets (beim Paket Auslaut: d/t, g/k, b/p am Ende;
  bei „Lied“ also das d, nicht das ie).
- „Entscheide im Wort“ (R20-6): Wort mit Lücke an der Stelle, zwei Knöpfe (richtige Schreibung und
  erwartete Verwechslung, alphabetisch). Eine Runde hat zehn Wörter, davon drei Kontrastwörter
  (Bericht 20, 7.2: etwa ein Drittel). Nach jeder Antwort: Strategie und Beweiswort („Verlängern:
  Hunde. Darum schreibst du d.“). Falsch Beantwortetes kommt am Ende der Runde noch einmal.
- „Erst Beweiswort, dann Wort“ (R20-7, Red-Team-Kürzung ohne Zerlegen und Bauen): Die Stimme liest
  das Beweiswort vor, das Kind schreibt es; dann liest sie das Wort vor, das Beweiswort bleibt
  sichtbar. Ohne Stimme auf dem Gerät wird das Format nicht angeboten.
- Seit Entscheidung 102 zählen die Antworten für den Lernstand des Wortes (freies Üben, Nachweisstufe
  `recognition`), und jedes Paket ist zugleich eine Wortbox `kern-…`. Startpunkt und „Mein Stand“
  bauen auf diesen Boxen auf.
- „Hören und schreiben“ (Entscheidung 105): Die Stimme liest das Wort vor, das Kind sieht nichts
  davon außer dem Beispielsatz mit Lücke und schreibt es ganz. Zählt wie Merkstufe 6. Ohne Stimme bleibt nur „Entscheide im Wort“.
- Offen: Satzdiktat je Phänomen aus den Beispielsätzen (R20-11 für Kernwörter).
