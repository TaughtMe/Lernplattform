# Add-ons für die Tintenwesen bauen

Ein Add-on ist eine kleine SVG-Zeichnung im Code. Der Kern (`creature-art.ts`)
setzt sie an die richtige Stelle, in jeder Größe, für alle drei Wesen und alle
Entwicklungsstufen. Du zeichnest nur einmal, in den Maßen deines Platzes.

## Ablauf

1. Nur die Datei des Platzes ändern: `src/domain/companion/addons/<platz>.ts`.
   Vorhandene `id` bleiben, denn sie stehen in gespeicherten Wesen.
2. Ansehen: `/entwicklung/ui`, Abschnitt „Tintenwesen“, zeigt jedes Add-on an
   einem Wesen in kleiner und großer Stufe.
3. Prüfen: `npx vitest run src/domain/companion`.

## Aufbau

```ts
{
  id: "kopf-krone",        // Platz, Bindestrich, Name; klein, ohne Umlaute
  name: "Krone",           // höchstens 24 Zeichen, wie Schüler es nennen würden
  style: "cool",           // cool | suess | grusel
  source: "truhe",         // start | truhe | meister | legende
  grows: true,             // optional: drei Größen, siehe unten
  draw: ({ glow, ink, plane, plate, size, eyes }) => ({
    behind: `<path …/>`,   // optional: hinter dem Wesen
    front: `<path …/>`,    // optional: vor dem Wesen
  }),
}
```

- `glow` Leuchtfarbe des Wesens, `ink` Tinte (Umriss), `plane` hellere Tinte,
  `plate` Metall. Dazu frei: Weiß `#fff`, Gold `#ffcf33`, und wo ein Ding eine
  eigene Farbe braucht, wenige kräftige Töne.
- `source`: je Platz ein bis zwei `start`, die meisten `truhe`, dazu ein `meister`
  und ein `legende` als besonderes Stück.
- `grows`: Teile, die mitwachsen (Flügel, Hörner, Schweife, Haustiere, gern auch
  Waffen und Auren). `size` ist 1 winzig, 2 mittel, 3 riesig. Die Größen sind
  **eigene Zeichnungen** mit mehr Einzelheiten, nicht nur skaliert. Schon Größe 1
  muss am Koloss zu erkennen sein. Ohne `grows` ist `size` immer 2.

## Plätze und Maße

`x` nach rechts, `y` nach unten, Ursprung 0/0 am Ansatzpunkt. „Rechts“ heißt
rechts im Bild. Die Maße gelten vor der Skalierung durch den Kern.

| Platz       | Ursprung                     | Maße und Hinweise                                                                                                                                                                                                                        |
| ----------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kopf`      | Scheitel                     | Kopf von x -24 bis 24. Nach oben höchstens -60. Rückt von selbst über das Gehirn.                                                                                                                                                        |
| `hoerner`   | Scheitel                     | Ansatz an den Kopfseiten bei x ±14 bis ±22, y 0 bis 20. Die Mitte (x ±20) frei lassen, dort sitzen Hut und Gehirn. Mit `both()` spiegeln.                                                                                                |
| `gesicht`   | zwischen den Augen           | `eyes` 2: Augen bei x ±15, Radius 11. `eyes` 1: ein Auge bei 0, 40 breit. **Beide Fälle zeichnen.** Mund bei y 16 bis 30.                                                                                                                |
| `hals`      | Halsansatz                   | x -24 bis 24. Darüber ist das Gesicht (y > -8 bleiben), Anhänger bis y 34. Auch Schals, Umhängearme.                                                                                                                                     |
| `brust`     | Brustmitte                   | Rumpf etwa x ±30 oben, ±22 unten, y -34 bis 30. T-Shirts, Westen, Rüstungen; Aufdruck mittig.                                                                                                                                            |
| `ruecken`   | Rückenmitte, Schulterhöhe    | Flügel mit `both()`: Ansatz bei x 12 bis 20, y 0. Der Rumpf verdeckt x ±45, Arme und Mähne der großen Stufen noch mehr: Flügel nach **oben und außen** ziehen. Größe 3 höchstens bis x 108, y -96. Umhang bis y 90, Schließe in `front`. |
| `schweif`   | Hüfte links                  | wächst nach links (x < 0) bis -80, nach oben bis -90. In `behind`.                                                                                                                                                                       |
| `rechts`    | rechte Hand                  | Griff bei 0/0, Klinge oder Stab nach oben bis y -100, x ±26.                                                                                                                                                                             |
| `links`     | linke Hand                   | wie `rechts`; Schilde mittig, ±28. Text wird nicht gespiegelt.                                                                                                                                                                           |
| `haende`    | rechte Hand                  | Handschuh, ±22. Der Kern spiegelt für links.                                                                                                                                                                                             |
| `fuesse`    | rechter Fuß am Boden         | Sohle bei y 5, x -16 bis 30, Schaft bis y -26. Der Kern spiegelt. Bei Sturm schweben sie.                                                                                                                                                |
| `haut`      | ganzes Bild                  | x -140 bis 140, y -285 bis 16, nur auf dem Körper sichtbar. Muster muss auch am Schlüpfling (x ±40, y -90 bis 0) wirken. Gesicht liegt darüber.                                                                                          |
| `aura`      | Boden Mitte                  | Wesen rund 200 breit und 200 hoch. Außen bleiben, nicht vor dem Gesicht.                                                                                                                                                                 |
| `stand`     | Boden Mitte                  | Fläche rund 140 breit, y -10 bis 16. Nicht höher: Das Wesen steht auf y 0.                                                                                                                                                               |
| `begleiter` | Boden, links neben dem Wesen | x -24 bis 24, y -56 bis 0. **Weißer Umriss (3)**, weil er vor dunklen Armen stehen kann.                                                                                                                                                 |

Das ganze Bild reicht von x -140 bis 140 und y -285 bis 18.

Die Wesen blicken schräg nach rechts, du zeichnest trotzdem von vorn. Der Kern
teilt `hoerner` und `gesicht` in der Mitte und setzt die hintere Hälfte schmaler,
bei Hörnern hinter den Kopf. Was genau auf x = 0 sitzt, wird dort geteilt: keine
Schrift über die Mitte. `eyes` ist seit den Tintentieren immer 2. Ein `schweif`
ersetzt Gluts eigenen, `hoerner` ersetzen Steins eigene, und `ruecken` ohne
`front` gilt als Flügel und ersetzt Sturms eigene. Beim Stein trägt der vordere
Arm den Aufdruck von `brust`.

Wo ein Teil sitzt, steht als feste Tabelle am Kopf von `art/glut.ts`, `sturm.ts`
und `stein.ts` (`Points`, Bedeutung in `art/points.ts`): je Körper ein Punkt mit
Ort, Größe und Winkel im Rahmen des Körperteils. Neue Orte nur dort eintragen,
nie im Zeichencode. `creatureSvg({ …, points: true })` zeigt die Punkte an.

Waffen hält Glut in der hinteren Hand, Sturm in der Flügelkralle, Stein in der
Faust; Schlüpflinge auf vier Beinen tragen sie quer im Maul. Schilde sitzen am
vorderen Arm, an der Kralle, an der Schulter oder an der Flanke.

## Stil

Zielgruppe ist Klasse 5 bis 9: cool, süß und gruselig frei gemischt, gern witzig
und schräg, nie kindlich. Flache, klare Formen wie auf einem Sticker: dunkler
Umriss `stroke="${ink}" stroke-width="3" stroke-linejoin="round"`, zwei bis drei
Flächen, wenig Kleinkram. Es muss auf dem Handy in 60 Pixel Breite noch zu
erkennen sein und auf gelbem wie auf dunklem Grund funktionieren.

Waffen nur aus Schulsachen (Linealschwert, Füllerlanze, Heftschild), kein Blut,
keine religiösen oder politischen Zeichen, keine Marken und keine Figuren aus
Filmen, Spielen oder Serien. Keine Totenköpfe mit Waffen, nichts Sexuelles, kein
Alkohol, kein Rauchen.

## Bewegung

Fertige Klassen, kein eigenes `<style>`:
`<g class="wippen" style="--t:3s;--d:-1s;--w:4deg;--o:50% 100%">…</g>`

| Klasse              | Wirkung                                         | `--w`                   |
| ------------------- | ----------------------------------------------- | ----------------------- |
| `schweben`          | hebt und senkt sich                             | Höhe, 6px               |
| `wippen`            | dreht hin und her                               | Winkel, 6deg            |
| `flattern`          | wird schmaler und breiter                       | Faktor, .82             |
| `pulsen`            | Deckkraft atmet                                 | kleinste Deckkraft, .35 |
| `funkeln`           | schrumpft und wächst                            | –                       |
| `drehen`            | dreht sich ganz                                 | –                       |
| `fliessen`          | Strichmuster wandert (`stroke-dasharray` nötig) | Versatz, -40            |
| `blinzeln`          | klappt kurz zu                                  | –                       |
| `fallen`, `steigen` | wandert und verblasst                           | Weg, 40px               |

`--t` Dauer, `--d` negativer Versatz (damit nicht alles im Takt läuft), `--o`
Drehpunkt im eigenen Rahmen. Jedes Teil bewegt sich ein wenig, höchstens zwei
Stellen gleichzeitig; ruhig, kein Blitzen (nichts schneller als 0,7 s). Ein
Element mit Klasse darf kein eigenes `transform`-Attribut haben: außen ein
`<g transform>`, innen das `<g class>`. Das Teil muss auch im Stillstand gut
aussehen, denn „Bewegung reduzieren“ hält alles an.

## Regeln, die der Test prüft

Gültiges SVG, nur bekannte Bewegungen, keine Verweise, Bilder oder Skripte, eigene
`id`-Attribute beginnen mit der Kennung des Add-ons, jede Zeichnung unter 9000
Zeichen, `grows`-Teile haben drei verschiedene Zeichnungen.
