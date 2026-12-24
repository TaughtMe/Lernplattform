/**
 * Freigaberegister (Entscheidung 47): Jeder Lernbereich hat eine Stufe.
 *
 * - `frei`: für alle sichtbar
 * - `vorschau`: nur sichtbar, wenn auf dem Gerät die Vorschau eingeschaltet ist
 * - `aus`: nirgends sichtbar, Routen leiten um
 *
 * Das Register steuert Sichtbarkeit und Navigation. Es ist keine
 * Zugriffskontrolle: Lokale Daten bleiben auf dem Gerät, und Raum- sowie
 * Lehrkrafttoken schützen die Supabase-Funktionen unabhängig davon.
 */
import * as z from "zod";

export const releaseStageSchema = z.enum(["aus", "vorschau", "frei"]);
export type ReleaseStage = z.infer<typeof releaseStageSchema>;

type AreaDefinition = {
  label: string;
  /** Routen-Präfixe; "/" steht nur für die Startseite selbst. */
  routes: readonly string[];
  stage: ReleaseStage;
};

/**
 * Standardstufen für den Schulbetrieb: Alle Lernbereiche und der
 * Lehrerbereich sind frei (Entscheidung 48: Schüler erreichen ihren
 * Lernraum über das Bild auf der Startseite). Motivation und Duell sind aus.
 * Abweichungen werden per LERNRAUM_FREIGABE gesetzt, z. B.
 * `lernbox=frei,motivation=vorschau`.
 */
export const RELEASE_AREAS = {
  start: { label: "Start", routes: ["/"], stage: "frei" },
  recht: {
    label: "Impressum und Datenschutz",
    routes: ["/impressum", "/datenschutz"],
    stage: "frei",
  },
  hinweise: {
    label: "Kurzanleitung, Schulleitung, Messen und Material",
    // F30-9 und L25-14: Seiten zum Weitergeben. Texte am 16.12.2026
    // freigegeben (Prüfvermerk „Entwickler“).
    routes: ["/hinweise"],
    stage: "frei",
  },
  raum: { label: "Laufdiktat-Raum", routes: ["/raum"], stage: "frei" },
  "lehrer-live": {
    label: "Laufdiktat Lehrkraft",
    routes: ["/lehrer/live"],
    stage: "frei",
  },
  mathe: {
    label: "Kopfrechnen",
    routes: ["/frei/mathematics"],
    stage: "frei",
  },
  lernen: {
    label: "Mein Lernraum",
    routes: [
      "/lernen",
      "/ueben",
      "/frei",
      "/klasse",
      "/lernen/klasse",
      "/lernen/aufgaben",
      "/lernen/fortschritt",
      "/lernen/einstellungen",
      "/lernen/wesen",
      "/lernen/material",
      "/lernen/faecher",
    ],
    stage: "frei",
  },
  dungeon: {
    label: "Dungeon mit dem Tintenwesen",
    // Entscheidung 108: Kartenspiel mit Kernwörtern. Erst Vorschau, bis der
    // Entwickler es mit Schülern ausprobiert hat.
    routes: ["/lernen/wesen/dungeon"],
    stage: "vorschau",
  },
  lernbox: {
    label: "LernBox",
    routes: ["/lernbox", "/frei/vocabulary", "/frei/englisch"],
    stage: "frei",
  },
  wortspeicher: {
    label: "Wortspeicher",
    routes: ["/frei/german"],
    stage: "frei",
  },
  textbox: {
    label: "Textbox",
    routes: ["/frei/german/textbox"],
    // Von der Lehrkraft am 08.10.2026 freigegeben (Entscheidung 54).
    stage: "frei",
  },
  "laufdiktat-frei": {
    label: "Laufdiktat allein üben",
    routes: ["/frei/german/laufdiktat"],
    stage: "frei",
  },
  tastenwelt: {
    label: "Tastenwelt",
    routes: ["/frei/typing"],
    stage: "frei",
  },
  lehrer: {
    label: "Lehrerbereich",
    routes: ["/lehrer"],
    stage: "frei",
  },
  "lehrer-aufgaben": {
    label: "Aufgaben der Lehrkraft",
    routes: ["/lehrer/aufgaben"],
    // Seit 05.11.2026 frei (Entscheidung 59).
    stage: "frei",
  },
  "geraete-sync": {
    label: "Geräte abgleichen (Lehrkraft)",
    // Kein eigener Pfad: schaltet Einrichtung und Cloud-Symbol im Lehrerbereich.
    routes: [],
    // Entscheidung 53: frei seit dem Pilot der projektverantwortlichen
    // Lehrkraft (7. Oktober 2026); mit LERNRAUM_FREIGABE=geraete-sync=vorschau
    // erscheint wieder der Handabgleich.
    stage: "frei",
  },
  schnellstart: {
    label: "Schnellstart im Lehrerbereich",
    // Kein eigener Pfad: der Abschnitt „Schnellstart“ auf /lehrer (L25-10,
    // M24-6: Kopfrechnen nach Jahrgang, Vorgaben, Wortboxen als Live-Quelle).
    // Seit 25.11.2026 aus (Entscheidung 86): Vorauswahl nach Jahrgang ist
    // nicht gewünscht, der Start springt ohne Einstellungen in die Lobby, die
    // Platzierung passt nicht. Der Code bleibt; Wortboxen als Live-Quelle
    // werden später neu überdacht.
    routes: [],
    stage: "aus",
  },
  "lehrer-geraet": {
    label: "Gerätetyp und Sperre im Lehrerbereich",
    // Kein eigener Pfad: schaltet die Wahl „Mein Gerät“ / „Tafel“ beim ersten
    // Öffnen des Lehrerbereichs, die Sperre der Personenbereiche auf der Tafel
    // und die PIN-Sperre in den Lehrer-Einstellungen (Befund B-009). Seit
    // 24.11.2026 für alle frei (L25-9, Entscheidung 85).
    routes: [],
    stage: "frei",
  },
  spiegelschrift: {
    label: "Spiegelschrift im Lesetext",
    // Kein eigener Pfad: schaltet Schalter in den Einstellungen und die
    // Anzeige im Einprägen der Textbox. Seit 05.11.2026 frei (Entscheidung 59).
    routes: [],
    stage: "frei",
  },
  "lernbox-lernformen": {
    label: "LernBox: Zuordnen und Test",
    // Kein eigener Pfad: schaltet die beiden Lernformen im Start-Fenster
    // eines Stapels (docs/umsetzungsplan-lernbox-lernformen.md). Seit
    // 15.11.2026 sofort frei (V-8). Sterne gibt es vorerst nicht (V-9): Sobald
    // es einen Zähler zum Auswerten gibt, wäre das die Stelle für eine Option.
    routes: [],
    stage: "frei",
  },
  schreiberleichterung: {
    label: "Schreiberleichterung (LRS-Toleranz)",
    // Kein eigener Pfad: schaltet die Schalter der Lehrkraft (Klassenliste,
    // Klassenwahl im Raum) und die Wirkung im Live-Raum. Pausiert seit
    // 15.11.2026 (Entscheidung 79): Lernraum ist ein Übungswerkzeug, und LRS
    // verlangt Übung. Gespeicherte Freigaben, Klassenstempel und QR-Codes
    // bleiben unverändert lesbar und werden nur ignoriert. Wieder einschalten:
    // Stufe ändern oder LERNRAUM_FREIGABE=schreiberleichterung=frei.
    routes: [],
    stage: "aus",
  },
  diagnostik: {
    label: "Startpunkt, Tagestraining und Mein Stand",
    // Welle 3, D2. Seit 05.11.2026 frei (Entscheidung 59), obwohl die
    // pädagogische Abstimmung (Stufenfolgen des Startpunkts, Regel „sicher“)
    // noch aussteht; Beobachtung in der Beta.
    routes: ["/lernen/startpunkt", "/lernen/training", "/lernen/profil"],
    stage: "frei",
  },
  sprachmodell: {
    label: "Vorlesen mit dem Sprachmodell im Browser",
    // Kein eigener Pfad: schaltet die Lernraum-Stimme (KittenTTS 2 Nano) für
    // das Vorlesen und Stufe 6 (docs/umsetzungsplan-sprachmodell.md). Seit
    // 24.11.2026 für alle frei (Entscheidung 82); je Gerät in den
    // Einstellungen „Vorlesen“ abschaltbar. Mit LERNRAUM_FREIGABE=
    // sprachmodell=aus lesen überall wieder nur die Stimmen des Geräts.
    routes: [],
    stage: "frei",
  },
  saetze: {
    label: "Sätze: das oder dass, Großschreibung",
    // Entscheidung 91: Satzformate im Wortspeicher. Seit 22.12.2026 für alle
    // frei (Entscheidung 104). Freies Üben, nichts wird gespeichert
    // (docs/umsetzungsplan-grossschreibung-das-dass.md).
    routes: ["/frei/german/saetze"],
    stage: "frei",
  },
  kommas: {
    label: "Sätze: Komma",
    // Stufe F der Rechtschreibung: Kommapakete auf der Seite „Sätze üben“.
    // Ohne eigene Route; die Seite blendet die Pakete ohne Freigabe aus.
    routes: [],
    stage: "vorschau",
  },
  kernwoerter: {
    label: "Kernwörter: Kontrastrunde und Beweiswort",
    // R20-6/R20-7 (docs/umsetzungsplan-vision-etappe-3.md, 2.5). Frei seit
    // Entscheidung 102: Kernwörter sind die Mitte der Rechtschreibung, die
    // Antworten zählen für den Lernstand.
    routes: ["/frei/german/kernwoerter"],
    stage: "frei",
  },
  gastmodus: {
    label: "Gastmodus (geteilte Geräte)",
    // Schaltet die Einstiegsseite /gast und den Knopf „Gast-QR“ der Lehrkraft.
    // Das Band „Gastmodus“ erscheint, solange ein Gastmodus auf dem Gerät läuft.
    // Seit 05.11.2026 für alle frei (Restrisiko SR-004 bleibt akzeptiert).
    routes: ["/gast"],
    stage: "frei",
  },
  motivation: {
    label: "Häuser, Serie und Abzeichen",
    routes: ["/haus", "/lehrer/haeuser"],
    // Entscheidung 47/39: gebaut, im Schulbetrieb zunächst aus.
    stage: "aus",
  },
  duell: { label: "Duell", routes: ["/duell"], stage: "aus" },
  "demo-klasse": {
    label: "Demo-Klasse 7b",
    // Feste Demo-Klasse aus der Anfangszeit, Testgelände der Browser-Tests.
    // Echte Klassen laufen über /klasse/[classId].
    routes: ["/klasse/7b"],
    stage: "vorschau",
  },
  demo: { label: "Alte Demo-Seiten", routes: ["/demo"], stage: "aus" },
} as const satisfies Record<string, AreaDefinition>;

export type ReleaseAreaId = keyof typeof RELEASE_AREAS;
export type ReleaseStages = Record<ReleaseAreaId, ReleaseStage>;
export type ReleaseVisibility = Record<ReleaseAreaId, boolean>;

const AREA_IDS = Object.keys(RELEASE_AREAS) as ReleaseAreaId[];

export const PREVIEW_COOKIE = "lernraum-vorschau";

function isAreaId(value: string): value is ReleaseAreaId {
  return value in RELEASE_AREAS;
}

/** Liest `bereich=stufe,…`; unbekannte oder fehlerhafte Einträge werden gemeldet. */
export function parseReleaseConfig(raw: string | undefined) {
  const overrides: Partial<ReleaseStages> = {};
  const rejected: string[] = [];
  for (const entry of (raw ?? "").split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const [area = "", stage = ""] = trimmed.split("=").map((s) => s.trim());
    const parsed = releaseStageSchema.safeParse(stage);
    if (isAreaId(area) && parsed.success) overrides[area] = parsed.data;
    else rejected.push(trimmed);
  }
  return { overrides, rejected };
}

export function resolveStages(raw: string | undefined): ReleaseStages {
  const { overrides } = parseReleaseConfig(raw);
  return Object.fromEntries(
    AREA_IDS.map((id) => [id, overrides[id] ?? RELEASE_AREAS[id].stage]),
  ) as ReleaseStages;
}

export function isStageVisible(stage: ReleaseStage, preview: boolean) {
  return stage === "frei" || (stage === "vorschau" && preview);
}

export function resolveVisibility(
  stages: ReleaseStages,
  preview: boolean,
): ReleaseVisibility {
  return Object.fromEntries(
    AREA_IDS.map((id) => [id, isStageVisible(stages[id], preview)]),
  ) as ReleaseVisibility;
}

function normalize(pathname: string) {
  return pathname.replace(/\/+$/, "") || "/";
}

/** Bereich mit dem längsten passenden Präfix, sonst null. */
export function areaForPath(pathname: string): ReleaseAreaId | null {
  const path = normalize(pathname);
  let best: { id: ReleaseAreaId; length: number } | null = null;
  for (const id of AREA_IDS) {
    for (const route of RELEASE_AREAS[id].routes) {
      const matches =
        route === "/"
          ? path === "/"
          : path === route || path.startsWith(`${route}/`);
      if (matches && (!best || route.length > best.length)) {
        best = { id, length: route.length };
      }
    }
  }
  return best?.id ?? null;
}

/** Ziel für nicht sichtbare Routen: Lehrkraft zum Live-Raum, sonst Start. */
export function fallbackRoute(pathname: string) {
  return normalize(pathname).startsWith("/lehrer") ? "/lehrer/live" : "/";
}

export function isPathVisible(pathname: string, visibility: ReleaseVisibility) {
  const area = areaForPath(pathname);
  return area === null || visibility[area];
}

/**
 * Markdown-Tabelle der Standardstufen, Quelle für README und Test.
 * Spalten sind wie bei Prettier auf die längste Zelle aufgefüllt.
 */
export function releaseStagesMarkdown(): string {
  const header = ["Bereich", "Bezeichnung", "Routen", "Standard"];
  const rows = AREA_IDS.map((id) => {
    const area: AreaDefinition = RELEASE_AREAS[id];
    return [
      `\`${id}\``,
      area.label,
      area.routes.length ? area.routes.map((r) => `\`${r}\``).join(", ") : "–",
      `\`${area.stage}\``,
    ];
  });
  const widths = header.map((title, column) =>
    Math.max(title.length, ...rows.map((row) => row[column]!.length)),
  );
  const line = (cells: string[]) =>
    `| ${cells.map((cell, column) => cell.padEnd(widths[column]!)).join(" | ")} |`;
  const separator = `| ${widths.map((width) => "-".repeat(width)).join(" | ")} |`;
  return [line(header), separator, ...rows.map(line)].join("\n");
}
