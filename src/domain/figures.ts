/**
 * Geheime Figuren (Coco Material, CC0 – siehe public/figuren/QUELLE.md).
 * Nur gemeinfreie Gestalten und historische Personen; Figuren mit Marken-
 * oder Urheberrechten Dritter sind entfernt (Entscheidung 89).
 * Sie sind nur Bilder für das eigene Profil; Name und Raum-Identität
 * bleiben beim Tier. Freigeschaltet werden sie über eine Tipp-Folge im
 * Tier-Raster (Koala, Tiefseefisch, Löwin – je zweimal, in dieser Reihenfolge).
 * Das ist ein Versteck, keine Sicherheitsgrenze: die SVGs sind öffentlich.
 */
export const SECRET_FIGURES: ReadonlyArray<{ id: string; name: string }> = [
  { id: "perlenohrring", name: "Mädchen mit dem Perlenohrring" },
  { id: "cervantes", name: "Cervantes" },
  { id: "don-quijote", name: "Don Quijote" },
  { id: "hamlet", name: "Hamlet" },
  { id: "kapitaen-hook", name: "Kapitän Hook" },
  { id: "caesar", name: "Julius Caesar" },
  { id: "napoleon", name: "Napoleon" },
  { id: "othello", name: "Othello" },
  { id: "oetzi", name: "Ötzi" },
  { id: "pharao-1", name: "Pharao" },
  { id: "pharao-2", name: "Pharao" },
  { id: "sancho-panza", name: "Sancho Panza" },
  { id: "sherlock-1", name: "Sherlock Holmes" },
  { id: "sherlock-2", name: "Sherlock Holmes" },
  { id: "heinrich-viii", name: "Heinrich VIII." },
  { id: "dracula-1", name: "Dracula" },
  { id: "dracula-2", name: "Dracula" },
  { id: "gladiator-1", name: "Gladiator" },
  { id: "gladiator-2", name: "Gladiator" },
  { id: "guy-fawkes", name: "Guy Fawkes" },
  { id: "peter-pan", name: "Peter Pan" },
  { id: "koenigin", name: "Königin Elisabeth" },
  { id: "robinson", name: "Robinson Crusoe" },
  { id: "weihnachtsmann", name: "Weihnachtsmann" },
  { id: "shakespeare", name: "Shakespeare" },
];

/**
 * Schüler-Figuren (schwarz-weiße Zeichnungen, eigene Auswahl): im Profil
 * immer sichtbar, ohne Tipp-Folge. Name und Raum bleiben wie bei den
 * geheimen Figuren beim Tier.
 */
export const STUDENT_FIGURES: ReadonlyArray<{ id: string; name: string }> = [
  { id: "schueler-locken", name: "Schülerin mit Locken" },
  { id: "schueler-pony", name: "Schüler mit Pony" },
  { id: "schueler-kurzhaar", name: "Schüler mit kurzen Haaren" },
  { id: "schuelerin-lang", name: "Schülerin mit langen Haaren" },
];

export const FIGURES: ReadonlyArray<{ id: string; name: string }> = [
  ...STUDENT_FIGURES,
  ...SECRET_FIGURES,
];

export const FIGURE_IDS = FIGURES.map((figure) => figure.id) as [
  string,
  ...string[],
];

export const UNLOCK_SEQUENCE: readonly string[] = [
  "Koala",
  "Koala",
  "Tiefseefisch",
  "Tiefseefisch",
  "Löwin",
  "Löwin",
];

/**
 * Schaltet den Fortschritt der Tipp-Folge weiter. Ein falsches Tier setzt
 * zurück; ist es das erste Tier der Folge, zählt es als neuer Anfang.
 */
export function advanceUnlock(progress: number, tapped: string): number {
  if (UNLOCK_SEQUENCE[progress] === tapped) return progress + 1;
  return UNLOCK_SEQUENCE[0] === tapped ? 1 : 0;
}

export function isUnlockComplete(progress: number): boolean {
  return progress >= UNLOCK_SEQUENCE.length;
}

export function figureName(id: string | null | undefined): string | null {
  return FIGURES.find((figure) => figure.id === id)?.name ?? null;
}
