/**
 * Rundgang beim ersten Betreten der Schüler- bzw. Lehreransicht (Onboarding).
 * Rein: Inhalte und Auswahl der Schritte; ob ein Bereich freigegeben ist und
 * ob der Rundgang schon gesehen wurde, kommt von außen.
 *
 * Grundlage ist das Onboarding-Konzept vom 05.11. (Entwurf „Willkommen im
 * Lernraum“), abgeglichen mit den heutigen Beschriftungen der App.
 */
import type { ReleaseAreaId } from "./release";

export type OnboardingRole = "schueler" | "lehrkraft";

/** Kennungen der Sinnbilder; die Oberfläche ordnet ihnen ein Icon zu. */
export type OnboardingSymbol =
  | "hand"
  | "profile"
  | "learn"
  | "pencil"
  | "room"
  | "speaker"
  | "badge"
  | "content"
  | "upload"
  | "cards"
  | "shield"
  | "check";

export interface OnboardingStep {
  id: string;
  symbol: OnboardingSymbol;
  title: string;
  /** Kurze Absätze; bei Kindern einfache, kurze Sätze. */
  text: readonly string[];
  /** Sichtbar, wenn einer dieser Bereiche freigegeben ist; leer heißt immer. */
  areas?: readonly ReleaseAreaId[];
  /**
   * Rundgang-Version, mit der der Schritt dazukam (Vorgabe 1). Wer eine
   * ältere Version gesehen hat, sieht beim nächsten Besuch nur die neuen.
   */
  since?: number;
  /** Der Schritt fragt nach einer Entscheidung (Knöpfe statt nur Text). */
  choice?: "lernraum-stimme";
}

/** Freigabestand der Bereiche, wie ihn `useRelease()` liefert. */
export type AreaVisibility = Partial<Record<ReleaseAreaId, boolean>>;

/**
 * Version des Rundgangs. Wird sie erhöht, sehen alle den Rundgang einmal neu
 * (z. B. nach einer großen Umgestaltung).
 */
export const ONBOARDING_VERSION = 2;

/** Rundgang-Version, mit der die Frage nach der Lernraum-Stimme kam. */
const VOICE_CHOICE_SINCE = 2;

/** Übungsbereiche unter „Üben“, in der Reihenfolge der Übersicht. */
const PRACTICE_AREAS: ReadonlyArray<{
  area: ReleaseAreaId;
  name: string;
  hint: string;
}> = [
  { area: "lernbox", name: "LernBox", hint: "Vokabeln mit Karten" },
  { area: "wortspeicher", name: "Wortspeicher", hint: "Lernwörter schreiben" },
  { area: "mathe", name: "Kopfrechnen", hint: "Schnell im Kopf rechnen" },
  { area: "tastenwelt", name: "Tastenwelt", hint: "Zehn-Finger-Tippen" },
  { area: "textbox", name: "Textbox", hint: "Texte abschreiben" },
  { area: "laufdiktat-frei", name: "Laufdiktat", hint: "Allein üben" },
];

/** Freigegebene Übungen mit kurzer Erklärung (für das Bild im Rundgang). */
export function onboardingPracticeAreas(
  visibility: AreaVisibility,
): Array<{ name: string; hint: string }> {
  return PRACTICE_AREAS.filter((entry) => visibility[entry.area]).map(
    ({ name, hint }) => ({ name, hint }),
  );
}

const STUDENT_STEPS: readonly OnboardingStep[] = [
  {
    id: "willkommen",
    symbol: "hand",
    title: "Willkommen im Lernraum!",
    text: [
      "Hier übst du Wörter, Vokabeln, Rechnen und mehr.",
      "Wir zeigen dir kurz, wie alles geht.",
    ],
  },
  {
    id: "tier",
    symbol: "profile",
    title: "Das ist dein Tintenwesen",
    text: [
      "Es wächst, wenn du übst. Unter „Profil“ gibst du ihm einen Namen und gestaltest es.",
      "Alles bleibt auf deinem Gerät.",
    ],
  },
  {
    id: "lernen",
    symbol: "learn",
    title: "Schau, was heute dran ist",
    text: [
      "Unter „Lernen“ siehst du, was heute dran ist. Der große Knopf führt dich hin.",
      "Hast du alles geschafft? Dann ist der Rest ein Extra.",
    ],
    areas: ["lernen"],
  },
  {
    id: "ueben",
    symbol: "pencil",
    title: "Such dir etwas aus",
    text: [
      "Unter „Üben“ findest du alle Übungen.",
      "Eine Runde dauert nur ein paar Minuten.",
    ],
    areas: PRACTICE_AREAS.map((entry) => entry.area),
  },
  {
    id: "raum",
    symbol: "room",
    title: "Mit der Klasse üben",
    text: [
      "Zeigt deine Lehrkraft einen Code an der Tafel? Dann tipp auf „Raum“.",
      "Gib den Code ein oder scanne den QR-Code.",
    ],
    areas: ["raum"],
  },
  {
    id: "vorlesen",
    symbol: "speaker",
    title: "Lass dir vorlesen",
    text: [
      "Siehst du den Knopf „Vorlesen“? Tipp darauf, dann hörst du den Text.",
      "Diesen Rundgang findest du immer wieder unter „Profil“.",
    ],
  },
  {
    id: "stimme",
    symbol: "speaker",
    title: "Eine schönere Stimme",
    text: [
      "Der Lernraum kann dir mit einer KI-Stimme vorlesen. Sie klingt besser.",
      "Die KI läuft nur auf deinem Gerät. Sie wird einmal geladen (etwa 80 MB).",
    ],
    areas: ["sprachmodell"],
    since: VOICE_CHOICE_SINCE,
    choice: "lernraum-stimme",
  },
];

const TEACHER_STEPS: readonly OnboardingStep[] = [
  {
    id: "willkommen",
    symbol: "hand",
    title: "Willkommen im Lehrerbereich",
    text: [
      "Hier bereiten Sie Laufdiktate vor, begleiten Räume live und geben Material an die Kinder.",
      "Der Überblick dauert etwa zwei Minuten.",
    ],
  },
  {
    id: "klassen",
    symbol: "badge",
    title: "Klassen anlegen",
    text: [
      "Unter „Klassen“ legen Sie Ihre Klassen mit ihren Fächern an. Die Kinder treten per QR-Code bei.",
      "Eine PIN schützt den Lehrerbereich auf diesem Gerät.",
    ],
  },
  {
    id: "vorbereiten",
    symbol: "content",
    title: "Laufdiktat vorbereiten",
    text: [
      "Auf „Start“ wählen Sie Text, Vokabeln oder Rechnen. Matheaufgaben erzeugt der Lernraum auf Knopfdruck.",
      "Vorbereitetes wartet auf der Startseite, Durchgeführtes wandert ins Archiv.",
    ],
  },
  {
    id: "raum",
    symbol: "room",
    title: "Raum öffnen und live begleiten",
    text: [
      "Beim Start entsteht ein Raumcode mit QR-Code. Zeigen Sie ihn an der Tafel; die Kinder treten mit einem Tiernamen bei.",
      "Im Live-Bild sehen Sie, wer dabei ist und wie weit jedes Kind ist.",
    ],
    areas: ["lehrer-live"],
  },
  {
    id: "freigabe",
    symbol: "upload",
    title: "Material an die Kinder geben",
    text: [
      "Unter „Freigabe an Schüler“ legen Sie Vokabelpakete und Lernwortlisten an oder importieren sie.",
      "Ein QR-Code bringt sie auf die Geräte der Kinder. Kopfrechnen braucht kein Material.",
    ],
  },
  {
    id: "lernbox",
    symbol: "cards",
    title: "So üben die Kinder selbstständig",
    text: [
      "Jedes Kind bekommt täglich eine Portion von 20 Aufgaben: eigene Fehler, Wiederholungen und Neues.",
      "Karten wandern durch fünf Boxen (1, 3, 7, 14 und 30 Tage). Bleibt eine Karte über 14 Tage nach ihrer Fälligkeit liegen, rutscht sie eine Box zurück.",
    ],
    areas: ["lernbox", "wortspeicher"],
  },
  {
    id: "stimme",
    symbol: "speaker",
    title: "Bessere Vorlesestimme",
    text: [
      "Zum Vorlesen nutzt der Lernraum eine KI-Stimme (KittenTTS), die vollständig auf diesem Gerät läuft. Texte verlassen das Gerät dabei nicht.",
      "Dafür lädt der Lernraum einmalig etwa 80 MB. Ohne Zustimmung liest die Stimme des Geräts. Ändern können Sie das unter „Einstellungen“ → „Vorlesen“.",
    ],
    areas: ["sprachmodell"],
    since: VOICE_CHOICE_SINCE,
    choice: "lernraum-stimme",
  },
  {
    id: "daten",
    symbol: "shield",
    title: "Daten bleiben auf dem Gerät",
    text: [
      "Lernstände liegen beim Kind, nicht in einer Cloud. Ihre Daten sichern Sie unter „Einstellungen“ als Datei oder gleichen sie verschlüsselt ab.",
      "Diesen Rundgang finden Sie dort jederzeit wieder.",
    ],
  },
];

function isShown(step: OnboardingStep, visibility: AreaVisibility) {
  if (!step.areas || step.areas.length === 0) return true;
  return step.areas.some((area) => visibility[area] === true);
}

/**
 * Schritte des Rundgangs; Schritte zu nicht freigegebenen Bereichen fallen
 * weg. Mit `seenVersion` (zuletzt gesehene Rundgang-Version) kommen nur die
 * Schritte, die seitdem dazukamen.
 */
export function onboardingSteps(
  role: OnboardingRole,
  visibility: AreaVisibility,
  seenVersion = 0,
): OnboardingStep[] {
  const steps = role === "schueler" ? STUDENT_STEPS : TEACHER_STEPS;
  return steps
    .filter((step) => isShown(step, visibility))
    .filter((step) => (step.since ?? 1) > seenVersion)
    .map((step) => {
      if (step.id !== "ueben") return step;
      const names = PRACTICE_AREAS.filter((e) => visibility[e.area]).map(
        (e) => e.name,
      );
      return {
        ...step,
        text: [
          `Unter „Üben“ findest du: ${listNames(names)}.`,
          ...step.text.slice(1),
        ],
      };
    });
}

/** „A, B und C“. */
export function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} und ${names.at(-1)}`;
}

/** Text zum Vorlesen eines Schritts: Überschrift und Absätze. */
export function onboardingSpeech(step: OnboardingStep): string {
  return [step.title, ...step.text].join(" ");
}

/** Zuletzt gesehene Rundgang-Version; nichts oder Kaputtes ergibt 0. */
export function onboardingSeenVersion(stored: string | null): number {
  if (stored === null) return 0;
  const version = Number.parseInt(stored, 10);
  return Number.isFinite(version) && version > 0 ? version : 0;
}

/** Gilt der gemerkte Wert als „Rundgang gesehen“? Kaputtes zählt als ungesehen. */
export function isOnboardingSeen(stored: string | null): boolean {
  return onboardingSeenVersion(stored) >= ONBOARDING_VERSION;
}
