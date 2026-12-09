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
   * Was der Lichtkegel hervorhebt: CSS-Selektoren, der erste sichtbare Treffer
   * gilt. Fehlt er (z. B. eingeklappte Leiste), steht die Karte allein da.
   */
  spotlight?: readonly string[];
}

const STUDENT_NAV = 'nav[aria-label="Hauptnavigation"]';

/** Freigabestand der Bereiche, wie ihn `useRelease()` liefert. */
export type AreaVisibility = Partial<Record<ReleaseAreaId, boolean>>;

/**
 * Version des Rundgangs. Wird sie erhöht, sehen alle den Rundgang einmal neu
 * (z. B. nach einer großen Umgestaltung).
 */
export const ONBOARDING_VERSION = 1;

/** Übungsbereiche unter „Üben“, in der Reihenfolge der Übersicht. */
const PRACTICE_AREAS: ReadonlyArray<{ area: ReleaseAreaId; name: string }> = [
  { area: "lernbox", name: "LernBox" },
  { area: "wortspeicher", name: "Wortspeicher" },
  { area: "mathe", name: "Kopfrechnen" },
  { area: "tastenwelt", name: "Tastenwelt" },
  { area: "textbox", name: "Textbox" },
  { area: "laufdiktat-frei", name: "Laufdiktat" },
];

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
    title: "Das ist dein Tier",
    text: [
      "Dein Tier gehört zu dir. Unter „Profil“ kannst du ein anderes aussuchen.",
      "Alles bleibt auf deinem Gerät.",
    ],
    spotlight: ['a[aria-label="Profileinstellungen"]'],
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
    spotlight: [`${STUDENT_NAV} a[href="/lernen"]`],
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
    spotlight: [`${STUDENT_NAV} a[href="/ueben"]`],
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
    spotlight: [`${STUDENT_NAV} a[href="/raum"]`],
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
    spotlight: [
      'a[aria-label="Klassenübersicht"]',
      'button[aria-label="Klassen"]',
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
    spotlight: ['section[aria-labelledby="start-title"]'],
  },
  {
    id: "raum",
    symbol: "room",
    title: "Raum öffnen und live begleiten",
    text: [
      "Beim Start entsteht ein Raumcode mit QR-Code. Zeigen Sie ihn an der Tafel; die Kinder treten mit ihrem Tier bei.",
      "Im Live-Bild sehen Sie, wer dabei ist und wie weit jedes Kind ist.",
    ],
    areas: ["lehrer-live"],
    spotlight: ['section[aria-label="Laufdiktate"]'],
  },
  {
    id: "freigabe",
    symbol: "upload",
    title: "Material an die Kinder geben",
    text: [
      "Unter „Freigabe an Schüler“ legen Sie Vokabelpakete und Lernwortlisten an oder importieren sie.",
      "Ein QR-Code bringt sie auf die Geräte der Kinder. Kopfrechnen braucht kein Material.",
    ],
    spotlight: ['a[href="/lehrer/material"]'],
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
    id: "daten",
    symbol: "shield",
    title: "Daten bleiben auf dem Gerät",
    text: [
      "Lernstände liegen beim Kind, nicht in einer Cloud. Ihre Daten sichern Sie unter „Einstellungen“ als Datei oder gleichen sie verschlüsselt ab.",
      "Diesen Rundgang finden Sie dort jederzeit wieder.",
    ],
    spotlight: ['a[href="/lehrer/einstellungen"]'],
  },
];

function isShown(step: OnboardingStep, visibility: AreaVisibility) {
  if (!step.areas || step.areas.length === 0) return true;
  return step.areas.some((area) => visibility[area] === true);
}

/** Schritte des Rundgangs; Schritte zu nicht freigegebenen Bereichen fallen weg. */
export function onboardingSteps(
  role: OnboardingRole,
  visibility: AreaVisibility,
): OnboardingStep[] {
  const steps = role === "schueler" ? STUDENT_STEPS : TEACHER_STEPS;
  return steps
    .filter((step) => isShown(step, visibility))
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

/** Gilt der gemerkte Wert als „Rundgang gesehen“? Kaputtes zählt als ungesehen. */
export function isOnboardingSeen(stored: string | null): boolean {
  if (stored === null) return false;
  const version = Number.parseInt(stored, 10);
  return Number.isFinite(version) && version >= ONBOARDING_VERSION;
}
