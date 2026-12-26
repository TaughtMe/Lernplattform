import type {
  CompetenceEntry,
  CompetenceLevel,
} from "../../../src/domain/competence-profile";
import type { ClassModule } from "../../../src/domain/class-workspace";
import {
  levelStep,
  levelTitle,
  type LevelProgress,
  type PracticeLevel,
} from "../../../src/domain/practice-level";

/**
 * Kindertexte zum Kompetenzprofil. Das Profil liefert nur Codes und Zahlen; die
 * Sätze entstehen hier, kurz und ohne Fachwörter.
 */

export const COMPETENCE_LEVEL_LABELS: Readonly<
  Record<CompetenceLevel, string>
> = {
  neu: "neu",
  "im-aufbau": "im Aufbau",
  "muendlich-gewusst": "mündlich gewusst",
  sicher: "sicher",
};

const GROUPS: ReadonlyArray<{ module: ClassModule; title: string }> = [
  { module: "german", title: "Rechtschreibung" },
  { module: "mathematics", title: "Kopfrechnen" },
  { module: "vocabulary", title: "Vokabeln" },
  { module: "typing", title: "Tastenwelt" },
];

export type ProfileRow = {
  id: string;
  label: string;
  level: CompetenceLevel;
  levelLabel: string;
  explanation: string;
  practiceHref: string;
};

export type ProfileGroup = { id: string; title: string; rows: ProfileRow[] };

const MATH_MISSING: Readonly<Record<string, string>> = {
  box: "Ein Fehler wartet noch auf eine Wiederholung.",
  days: "Übe auch an einem anderen Tag.",
  breadth: "Übe noch mehr verschiedene Aufgaben.",
  feature: "Übe auch Aufgaben über den Zehner.",
};

/**
 * Vokabelstapel: Aufdecken zählt als Üben, „sicher“ braucht Schreiben
 * (Entscheidung 64). Das Schreiben steht deshalb extra da.
 */
function writingSentence(entry: CompetenceEntry): string {
  if (!entry.writing) return "";
  if (entry.writing.practiced === 0) {
    return " Schreiben hast du hier noch nicht geübt.";
  }
  if (entry.writing.practiced < entry.objects) {
    return ` Geschrieben hast du ${entry.writing.practiced} von ${entry.objects} Karten.`;
  }
  return "";
}

/** „14 Wörter sicher“: zählt, was das Kind kann (F30-7, Entscheidung 83). */
function safeCount(entry: CompetenceEntry): string {
  const card = entry.kind === "vokabelstapel";
  if (entry.safe === 0) {
    return card ? "Noch keine Karte sicher." : "Noch kein Wort sicher.";
  }
  const noun = card
    ? entry.safe === 1
      ? "Karte"
      : "Karten"
    : entry.safe === 1
      ? "Wort"
      : "Wörter";
  return `${entry.safe} ${noun} sicher.`;
}

/** Die Herleitung in einem Satz: wann ein Wort oder eine Karte „sicher“ heißt. */
function derivation(entry: CompetenceEntry): string {
  return entry.kind === "vokabelstapel"
    ? "Eine Karte ist sicher, wenn du sie an zwei Tagen ohne Hilfe richtig geschrieben hast."
    : "Ein Wort ist sicher, wenn du es in der Wiederholung an zwei Tagen ohne Hilfe richtig geschrieben hast.";
}

/** Zuerst die Zahl, dann die Herleitung (F30-7); bei Vokabeln das Schreiben. */
export function competenceExplanation(entry: CompetenceEntry): string {
  const reason = entry.reason;
  switch (reason.code) {
    case "no-answers":
      return "Hier hast du noch nichts geübt.";
    case "no-recall-box":
      return "Du übst hier. Mehr messen wir hier noch nicht.";
    case "oral-known": {
      const known = entry.safe + (entry.oralKnown ?? 0);
      return `${known} ${known === 1 ? "Karte" : "Karten"} mündlich gewusst. Für „sicher“ schreibe die Wörter auch.${writingSentence(entry)}`;
    }
    case "safe":
    case "building": {
      if (entry.kind === "rechenart") {
        if (reason.code === "safe") {
          return "Das sitzt. Du hast es an mehreren Tagen ohne Hilfe richtig gemacht.";
        }
        return reason.missing
          .map((missing) => MATH_MISSING[missing])
          .filter(Boolean)
          .join(" ");
      }
      return `${safeCount(entry)} ${derivation(entry)}${writingSentence(entry)}`;
    }
  }
}

/** Gruppen in fester Reihenfolge; leere Gruppen entfallen. */
export function profileGroups(
  entries: readonly CompetenceEntry[],
): ProfileGroup[] {
  return GROUPS.flatMap(({ module, title }) => {
    const rows = entries
      .filter((entry) => entry.module === module)
      .map((entry): ProfileRow => ({
        id: entry.id,
        label: entry.label,
        level: entry.level,
        levelLabel: COMPETENCE_LEVEL_LABELS[entry.level],
        explanation: competenceExplanation(entry),
        practiceHref: entry.route,
      }));
    return rows.length > 0 ? [{ id: module, title, rows }] : [];
  });
}

export type ProfileStep = {
  id: PracticeLevel["id"];
  subject: string;
  /** Name des Schritts, z. B. „ck oder k“. */
  title: string;
  /** „Schritt 4 von 9“. */
  position: string;
  /** Ergebnis der letzten Übungen in diesem Schritt. */
  result: string;
};

/**
 * Gemerkter Schritt je Bereich (Entscheidung 106) für „Meinen Stand zeigen“.
 * Das Ergebnis kommt aus denselben Übungen, die auch über das Aufrücken
 * entscheiden; ohne Startpunkt fehlt der Bereich.
 */
export function profileSteps(
  states: readonly (
    { level: PracticeLevel; progress: LevelProgress } | undefined
  )[],
): ProfileStep[] {
  return states.flatMap((state) => {
    const step = state && levelStep(state.level);
    if (!step) return [];
    const { level, progress } = state;
    const spelling = level.id === "spelling";
    return [
      {
        id: level.id,
        subject: spelling ? "Rechtschreibung" : "Kopfrechnen",
        title: levelTitle(level.id, level.levelId),
        position: `Schritt ${step.step} von ${step.total}`,
        result:
          progress.counted === 0
            ? "Noch kein neues Ergebnis"
            : `Zuletzt ${progress.clean} von ${progress.counted} ${spelling ? "Wörtern" : "Aufgaben"} auf Anhieb richtig`,
      },
    ];
  });
}
