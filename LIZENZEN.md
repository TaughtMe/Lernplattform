# Lizenzen

Der Lernraum soll frei bleiben: Jede und jeder darf ihn nutzen, ändern und weiterbetreiben, solange
Änderungen wieder frei weitergegeben werden (Entscheidung 72, R12-12). Das ist keine Rechtsberatung.

| Was                                                                | Lizenz                                   | Datei                                    |
| ------------------------------------------------------------------ | ---------------------------------------- | ---------------------------------------- |
| Quellcode (alles, was unten nicht anders genannt ist)              | EUPL-1.2                                 | [LICENSE](LICENSE)                       |
| Mitgelieferte Inhalte in `content/` (Wortpaare, Kernwörter, Sätze) | CC BY-SA 4.0                             | [content/LICENSE](content/LICENSE)       |
| Tier- und Figurenbilder in `public/animals/` und `public/figuren/` | Coco Material, nach Angabe der Seite CC0 | `QUELLE.md` im jeweiligen Ordner         |
| Phonemizer in `public/speech/phonemizer/` (enthält eSpeak NG)      | GPL-3.0                                  | `LIZENZ-GPL-3.0.txt`, `HINWEISE.md` dort |
| Sprachmodell Englisch in `public/speech/kitten2/`                  | Apache-2.0                               | `MODELLKARTE.md` dort                    |
| Sprachmodell Deutsch in `public/speech/piper/de/` (Thorsten)       | MIT, Aufnahmen CC0                       | `MODELLKARTE.md` dort                    |
| Abhängigkeiten aus npm                                             | jeweils eigene Lizenz                    | `package-lock.json`, `node_modules/`     |

## Ausgenommen: Name und Logo

Name und Logo „Lernraum“ stehen unter keiner dieser Lizenzen. Dazu gehören die Dateien in
`public/brand/`, `public/favicon.*`, `public/icon-*.png` und `public/og.png`. Wer den Lernraum
weiterbetreibt, gibt seiner Fassung einen eigenen Namen und ein eigenes Logo.

## Namensnennung

- Code: „Lernraum, © 2026 Toby Bryson und Mitwirkende, EUPL-1.2“.
- Inhalte: „Lernraum-Inhalte, © 2026 Toby Bryson und Mitwirkende, CC BY-SA 4.0“, mit Verweis auf dieses
  Repository.

## Noch im Code liegende Inhalte

Einige Wortboxen, Texte und Erklärungen stehen noch als TypeScript-Konstanten in `src/`. Sie gelten als
Code unter EUPL-1.2, bis sie nach `content/` umziehen (F30-1). Code und Inhalte liegen in getrennten
Dateien und behalten ihre Lizenz; der Anhang der EUPL-1.2 nennt als verträgliche Lizenz für Nicht-Software
nur CC BY-SA 3.0, nicht 4.0.
