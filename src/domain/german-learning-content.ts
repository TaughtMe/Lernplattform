export type SpellingStrategy =
  "Silbieren" | "Verlängern" | "Ableiten" | "Merken" | "Merkwort";

export type LearningWordCollection = {
  id: string;
  /**
   * Kleiner Kernbestand statt Wortbank (Entscheidung 68): etwa 30 bis 60
   * ausgewählte Wörter statt mindestens 100 (Entscheidung 30).
   */
  core?: true;
  title: string;
  detail: string;
  strategy: SpellingStrategy;
  words: readonly string[];
};

function wordList(source: string): readonly string[] {
  return source.trim().split(/\s+/u);
}

/**
 * I31-6, Vorlage O4 (Entscheidung 97): unterste Stufe „lautgetreu und Silbe“.
 * Zwei- und dreisilbige Wörter, die man so schreibt, wie man sie in Silben
 * spricht: kein ie, kein Doppelkonsonant, kein ck oder tz, kein d/g/b am
 * Ende, kein ä/äu, kein Dehnungs-h, kein ss oder ß, kein sp/st am Anfang.
 */
const basics = wordList(`
  Tomate Salami Rakete Lama Kamel Planet Melone Kanu Paprika
  Tulpe Elefant Domino Gurke Monat Kanal Garten Winter Fenster Tante
  Muskel Lampe Ampel Gabel Nudel Wolke Kerze Karte Farbe Wunder Kugel
  Regen Tafel Wagen Name Note Mantel Kabel Hupe Kante Ufer
`);

const doubleConsonants = wordList(`
  Affe offen hoffen Löffel Stoff Koffer Kaffee schaffen treffen Griff
  Schiff Pfiff Klasse Kasse Tasse Wasser lassen essen wissen müssen
  besser Fluss Nuss Schloss Schlüssel Kissen Riss nass blass fassen
  passen messen vergessen Adresse Interesse Biss Kuss Sessel Schüssel
  Sonne Tonne Wanne Rinne Spinne gewinnen beginnen rennen brennen können
  kennen nennen trennen dünn Mann Kanne Pfanne Spannung Erinnerung
  Mutter Futter Butter Wetter Ritter Gitter Mitte bitte Kette retten
  wetten Schritt Blatt satt glatt nett Schlitten Schatten Gewitter
  kommen Sommer Zimmer Hammer sammeln Himmel immer schwimmen Lamm
  Trommel Nummer Kamm schlimm dumm Klammer Puppe Suppe Treppe Mappe
  Gruppe knapp Lippen stoppen Teppich Roller Keller Teller Brille
`);

const ckAndTz = wordList(`
  Jacke Ecke Decke Schnecke Strecke Brücke Rücken Zucker Wecker Zecke
  Acker packen backen hacken knacken stecken wecken decken lecken schmecken
  drücken pflücken schicken blicken klicken stricken erschrecken entdecken
  verstecken Glück Stück Blick Trick Fleck Stock Block Rock Sack Rucksack
  Frühstück zurück verrückt trocken locker Glocke Flocke Locke Mücke Lücke
  Krücke Hecke Becken Nacken Picknick Schmuck Druck Fleckchen Päckchen
  Rückblick Eindruck Katze Tatze Glatze Mütze Pfütze Spitze Hitze Witze
  Sitze Plätze Schatz Satz Platz Netz Gesetz Kätzchen Übersetzung plötzlich
  nützlich schmutzig witzig kratzig sitzen setzen putzen nutzen schützen
  stützen schwitzen spritzen blitzen ritzen kratzen platzen schätzen
  ersetzen letzter jetzt trotzdem Besitz Schnitzel Blitzlicht Putzlappen
  Matratze Sitzplatz
`);

const finalDevoicing = wordList(`
  Hund Wald Bild Kind Wind Mund Rand Sand Band Land Hand Wand Freund Pfad
  Abend Jugend Tugend Gegend Zustand Abstand Grund Herd Pferd Bad Rad Lied
  Kleid Geld Feld Schild Held wild mild rund gesund Weg Tag Zug Berg Teig
  Zweig Steg Bund Sieg Flug Schlag Vertrag Betrag Auftrag Vorschlag Ausflug
  Eintrag Hemd Mond Brand Gold Rind Strand Schuld Lob Trab Zeug Krug Pflug
  Montag Sonntag Zwerg König Korb Anzug Staub Urlaub Laub Kalb halb gelb
  grob lieb Betrieb Trieb Sieb Umzug Stab Stand taub Mondlicht Laubwald
  Brotkorb Sandburg Wegesrand Waldrand Sandstrand Handstand Burg Hundekorb
  Kinderlied Geldbetrag Bergpfad Flugzeug Lieblingslied Tagesausflug
  Waldweg Feldweg Schulweg Magd Leib Trug Ausweg Heimweg Gehweg Rückweg
`);

const umlautDerivation = wordList(`
  Häuser Bäume Räume Zäune Mäuse Läuse Bäuche Sträucher Kräuter Häute
  Bräute Träume Schäume Säume Käufer Läufer Bälle häufig gläubig äußerlich
  räumlich säubern träumen läuten häuslich bäuerlich käuflich Gärten älter
  kälter wärmer stärker länger härter näher Kälte schärfer kräftig mächtig
  ängstlich ärgerlich täglich jährlich gefährlich wählen zählen erzählen
  Wälder schälen nähren Säcke Bänke Väter Hände Bänder Wände Länder
  Ränder Kämme Lämmer Männer Blätter Räder Gläser Gräser Täler Dächer
  Fächer Nägel Zähne Gänse Kälber fällt hält trägt schläft fährt lädt gräbt
  bläst rät wäscht wächst läuft bäckt fängt hängt lässt hätte wäre käme
  gäbe nähme Äpfel Ärzte Bäcker Jäger Schränke Nächte Gäste Wärme Länge
  Wäsche Träger
`);

const longI = wordList(`
  Biene Brief Ziege Diele Dienstag Fieber Fliege Frieden Gier Gießkanne
  Knie Lied Liebe Miete Riese Schiene Spiegel Spiel Stiefel Tier Wiese Ziel
  Zwiebel sieben vier hier nie wieder diese Spielwiese dienen liegen siegen
  fliegen fließen frieren genießen gießen kriechen lieben liefern mieten
  riechen schieben schießen schließen spielen verlieren wiegen ziehen
  ziemlich schwierig friedlich riesig niedrig Briefpapier Friedenslied
  Briefkasten Briefmarke Liebesbrief Tiergarten Spielplatz Spielzeug
  Spiegelbild Wiesenblume niedlich Schiebetür Fliegengitter Bienenstock
  Bienenwabe Tierliebe Wiege Lieblingsfach Lieblingsessen Lieblingsbuch
  Lieblingsfarbe Kniekehle Mietwohnung Schiedsrichter Fliese Tierheim
  Tierarzt Tierfutter Zwiebelkuchen Riesenrad biegen Melodie Industrie
  Energie Kies Kiefer Kiemen Ziegel Riegel Stier Trieb Betrieb Antrieb
  Vertrieb schmierig neugierig begierig rieseln sprießen schief tief
  friedvoll Spieltrieb
`);

const silentH = wordList(`
  Bahn Zahn Hahn Kahn Lehm Zahl Wahl Stahl Strahl Mahl Jahr Gefahr fahren
  erfahren bewahren bezahlen wählen zählen erzählen fehlen empfehlen nehmen
  dehnen lehnen sehnen Rahm befehlen kehren lehren wehren Mehl lahm Pfahl
  Fehler Lehrer Verkehr Sehne Ehre Kehle Bohne Sohn Lohn Mohn Rohr Ohr Kohl
  wohl wohnen bohren Mähne Hühner Ohren Wohnung Belohnung Gewohnheit ohne
  hohl Höhlung Bahnhof Uhr Bohrer Fahrer Uhrzeit Ohrring Huhn Ruhm Stuhl
  kühl fühlen führen rühren berühren Bühne Mühle Höhle Föhn Sohle Kohle
  Rahmen Sahne Fahne zehn Nahrung Wahrheit Zahnrad Zahnarzt Zahncreme
  Zahnbürste Wahlfach Fahrbahn Fahrrad Fahrkarte Fahrzeug Jahrgang
  Jahreszeit Mehrzahl Lehrerin Lehrbuch Wohnort Fehlersuche Wohnhaus
  Wohnzimmer Ohrwurm Bohrmaschine ehrlich Stuhllehne Fahrstuhl Wohnraum
`);

const sSsSz = wordList(`
  Straße Fuß Gruß Spaß Maß Maße groß heiß weiß draußen außen außer außerdem
  beißen reißen schmeißen schließen genießen gießen fließen schießen
  sprießen Soße Größe Füße Grüße Fleiß Strauß Kloß Floß Gefäß Fußball
  Fußboden Fußgänger Straßenbahn Süßigkeit süß bloß Spieß heißen Spaßvogel
  Großmutter Großvater Weißbrot Fußweg Grußkarte Schließfach Fußabdruck
  Straßenschild Wasser Fluss Nuss Kuss Schloss Schluss muss Biss Riss Pass
  Fass Kasse Klasse Tasse Messer essen lassen passen nass blass fassen
  Schüssel Schlüssel küssen müssen wissen Genuss Gewissen Abschluss
  Entschluss Kissen fressen Rasse Masse Gasse hässlich Gewässer Fässer
  Nüsse Küsse Flüsse Schlösser Pässe Klassenzimmer Passwort Flussufer Hase
  Nase Rose Hose Vase Käse Gänse Mäuse Häuser Haus Maus Laus Eis Eisen Reis
  Reise reisen lesen Besen Fliese Brause Pause Ferse Gans Gras Glas Preis
  Kreis Hals Wiese Riese Dose Blase Gemüse Insel Esel Düse Lose
`);

const memoryAndLoanWords = wordList(`
  Baby Ballett Balkon Banane Büro Café Cent Chance Chaos Charakter
  Chef Chemie Chip Chor Clown Computer Cousin Dame Detail Detektiv
  Direktor Diskussion Doktor E-Mail Energie Englisch Etage Familie Fan
  Fantasie Februar Ferien Firma Foto Garage Genie Gitarre Hobby Hotel
  Idee Information Internet Interview Jeans Joghurt Kabine Kalender Kamera
  Käfer Käfig Känguru Karate Karton Kino Kiwi Klima Konzert Kristall Labor Laptop
  Mädchen Märchen Maschine Material Mathematik Medizin Melodie Million Minute Museum Musik
  Niveau Notiz November Orange Orchester Paket Papier Park Party Pizza
  Polizei Pony Portemonnaie Praktikum Problem Programm Projekt Pullover
  Quiz Radio Restaurant Rhythmus Roboter Saison Säge Salat Sandwich Service
  Skizze Sofa Spaghetti Sport Station Taxi Team Technik Telefon Theater
  Training Universität Video Vitamin Vulkan gähnen spät zäh Zirkus Zoo
`);

/** Große Wortbanken je Phänomen (Entscheidung 30), zum Weiterüben. */
const WORD_BANKS: readonly LearningWordCollection[] = [
  {
    id: "double-consonants",
    title: "Doppelkonsonanten",
    detail: "Kurzen Vokal hören und das Wort in Silben sprechen.",
    strategy: "Silbieren",
    words: doubleConsonants,
  },
  {
    id: "ck-tz",
    title: "ck und tz",
    detail: "Die Wortmitte beim deutlichen Silbieren untersuchen.",
    strategy: "Silbieren",
    words: ckAndTz,
  },
  {
    id: "final-devoicing",
    title: "Auslautverhärtung",
    detail: "Das Wort verlängern, damit der Endlaut hörbar wird.",
    strategy: "Verlängern",
    words: finalDevoicing,
  },
  {
    id: "umlaut",
    title: "ä/e und äu/eu",
    detail: "Ein verwandtes Wort suchen und die Schreibung ableiten.",
    strategy: "Ableiten",
    words: umlautDerivation,
  },
  {
    id: "long-i",
    title: "Langes i",
    detail:
      "Sprich das Wort in Silben. Klingt das i lang (Bie-ne, Wie-se), schreibst du meistens ie. Kurze Wörter verlängerst du zuerst (Tier – Tie-re). Ausnahmen wie Kino, Tiger oder wir sind Merkwörter.",
    strategy: "Silbieren",
    words: longI,
  },
  {
    id: "silent-h",
    title: "Dehnungs-h",
    detail:
      "Nach langem Vokal steht oft ein h vor l, m, n oder r, das man nicht hört (Zahn, Uhr). Das h zwischen zwei Vokalen (se-hen, Schu-he) ist ein anderes h und gehört nicht hierher.",
    strategy: "Merken",
    words: silentH,
  },
  {
    id: "s-ss-sz",
    title: "s, ss und ß",
    detail:
      "Schritt 1: Ist der Vokal vor dem s-Laut kurz, schreibst du meist ss (Wasser, Nuss – Nüsse). Ausnahmen wie bis, das, was und Bus merkst du dir. Steht vor dem s-Laut ein l, m, n oder r, schreibst du s (Hals, Insel, Ferse). Schritt 2: Ist der Vokal lang oder steht ein Zwielaut davor, kann ß oder s kommen (Fuß, Gras, Haus). Das musst du dir merken. Hilfe gibt die Wortfamilie: Fuß – Füße, Gras – Gräser.",
    strategy: "Verlängern",
    words: sSsSz,
  },
  {
    id: "memory-words",
    title: "Merkwörter & Fremdwörter",
    detail:
      "Für diese Wörter greift keine verlässliche deutsche Rechtschreibstrategie. Ihr Wortbild wird bewusst eingeprägt.",
    strategy: "Merkwort",
    words: memoryAndLoanWords,
  },
];

function bankDetail(id: string) {
  return WORD_BANKS.find((bank) => bank.id === id)!.detail;
}

/**
 * Kernwörter als Wortboxen (Entscheidung 102): die geprüften Kernwortpakete
 * aus `content/pakete/de-kern-*.json`, je 20 Ziel- und 10 Kontrastwörter. Die
 * Wörter stehen hier noch einmal, damit nicht jede Seite die ganzen Pakete
 * lädt; `core-word-boxes.test.ts` hält beide Listen gleich.
 */
const CORE_WORD_BOXES: readonly LearningWordCollection[] = [
  {
    id: "kern-langes-i",
    core: true,
    title: "ie oder i",
    detail: bankDetail("long-i"),
    strategy: "Silbieren",
    // Ohne „Dieb“: in den Wortboxen ausgeschlossen (Befund E-005).
    words: wordList(`
  Biene Brief Tier Ziel Spiel Wiese Fieber Spiegel Liebe Riese Stiefel
  spielen fliegen liegen schieben frieren schief tief niedrig Kino Tiger
  Musik Medizin Maschine Liter Benzin Fabrik Termin wir
`),
  },
  {
    id: "kern-doppelkonsonant",
    core: true,
    title: "Doppelkonsonant oder nicht",
    detail: bankDetail("double-consonants"),
    strategy: "Silbieren",
    words: wordList(`
  Sonne Mutter Himmel Teller Wetter Treppe Gruppe Zimmer Brille Koffer
  Sommer kommen rennen schwimmen Ball Mann Blatt dünn hell Schiff Name
  Schule Ofen Hafen Leben Boden Tüte Krone malen holen
`),
  },
  {
    id: "kern-ck",
    core: true,
    title: "ck oder k",
    detail: bankDetail("ck-tz"),
    strategy: "Silbieren",
    words: wordList(`
  Jacke Decke Ecke Glocke Brücke Socke Zucker Rücken Schnecke Wecker Lücke
  Hecke packen schmecken drücken lecker dick Blick Stück Rock Haken Pauke
  Schaukel Onkel Funke Kekse Marke Balkon Bank Schrank
`),
  },
  {
    id: "kern-tz",
    core: true,
    title: "tz oder z",
    detail: bankDetail("ck-tz"),
    strategy: "Silbieren",
    words: wordList(`
  Katze Mütze Pfütze Spitze Hitze Matratze sitzen schwitzen putzen setzen
  kratzen schützen Platz Satz Netz Witz Blitz Schatz Spatz Klotz Kerze
  Weizen Brezel tanzen Pilz Holz Salz Kreuz Schmerz Herz
`),
  },
  {
    id: "kern-auslaut",
    core: true,
    title: "d oder t, g oder k, b oder p am Ende",
    detail: bankDetail("final-devoicing"),
    strategy: "Verlängern",
    words: wordList(`
  Hund Wald Kind Bild Freund Hand Mund Pferd Rad Lied Tag Zug Berg Weg
  Flug Sieg Korb Staub gelb gesund bunt Hut Welt Brot Zelt Werk stark Volk
  Rat Wort
`),
  },
  {
    id: "kern-umlaut",
    core: true,
    title: "ä oder e, äu oder eu",
    detail: bankDetail("umlaut"),
    strategy: "Ableiten",
    words: wordList(`
  Hände Schränke Gläser Länder Wände Kälte Gäste Säfte länger Stärke Jäger
  älter Häuser Bäume Mäuse Träume läuft Räume Zäune Läufer Herbst Mensch
  Becher Nebel Schwester Leute heute Feuer Beutel teuer
`),
  },
  {
    id: "kern-s-laut",
    core: true,
    title: "ss, ß oder s",
    detail: bankDetail("s-ss-sz"),
    strategy: "Silbieren",
    words: wordList(`
  Wasser Tasse Klasse Schlüssel Kissen essen wissen besser Fluss Schloss
  Fuß Gruß groß Straße Soße heißen draußen süß Spaß weiß Gras Haus Glas
  Maus Preis Hose Reise Nase Rasen lesen
`),
  },
  {
    id: "kern-ig-lich",
    core: true,
    title: "-ig oder -lich",
    detail:
      "Verlängere das Wort: lustig – lustige, freundlich – freundliche. Dann hörst du, ob am Ende g oder ch steht.",
    strategy: "Verlängern",
    words: wordList(`
  lustig wichtig richtig fertig ruhig langweilig eilig mutig durstig
  günstig traurig hungrig windig eisig giftig ewig vorsichtig farbig
  saftig heftig endlich deutlich natürlich persönlich wirklich peinlich
  freundlich heimlich sportlich glücklich
`),
  },
  {
    id: "kern-dehnungs-h",
    core: true,
    title: "mit h oder ohne h",
    detail: bankDetail("silent-h"),
    strategy: "Merken",
    words: wordList(`
  Zahn Uhr Bahn Stuhl Sohn Zahl Ohr Jahr Lehrer Fehler Bohne Kohle Bühne
  Sahne Huhn fahren wohnen fühlen kühl mehr Tal Plan Ton Tür Tor Wal Spur
  Blume Schere Schal
`),
  },
  {
    id: "kern-doppelvokal",
    core: true,
    title: "aa, ee, oo",
    detail:
      "Nur wenige Wörter schreibst du mit aa, ee oder oo. Merke dir ihr Wortbild.",
    strategy: "Merken",
    words: wordList(`
  Haar Paar Saal Waage Aal Meer Tee See Schnee Klee Beet Beere Fee Idee
  Speer leer Boot Zoo Moos Moor Hase Rabe Schaf Kran Besen Kamel Regen
  Rose Dose Hof
`),
  },
];

/**
 * Reihenfolge im Wortspeicher: Grundlagen, Kernwörter, dann die großen
 * Wortbanken (Entscheidung 102).
 */
export const LEARNING_WORD_COLLECTIONS: readonly LearningWordCollection[] = [
  {
    id: "basics",
    core: true,
    title: "Grundlagen: lautgetreu und Silbe",
    detail:
      "Sprich das Wort langsam in Silben und schreib jede Silbe so, wie du sie hörst: To-ma-te.",
    strategy: "Silbieren",
    words: basics,
  },
  ...CORE_WORD_BOXES,
  ...WORD_BANKS,
];

export function getLearningWordCollection(id: string) {
  return LEARNING_WORD_COLLECTIONS.find((collection) => collection.id === id);
}
