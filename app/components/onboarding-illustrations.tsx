import type { ReactNode } from "react";
import { ANIMALS } from "../../src/domain/learner-profile";
import type { OnboardingRole } from "../../src/domain/onboarding";
import { AnimalImage } from "../ui/animal";
import { Icon } from "../ui/icons";

/**
 * Bilder zum Rundgang nach dem Entwurf „Onboarding Lernplattform“ (05.11.):
 * kleine, vereinfachte Nachbauten der echten Ansichten. Reine Schmuckbilder,
 * deshalb für Screenreader verborgen; der Text daneben sagt alles Nötige.
 */
export function TourIllustration({
  audience,
  stepId,
  animal,
  practice,
}: {
  audience: OnboardingRole;
  stepId: string;
  /** Eigenes Tier (bzw. Figur) des Kindes. */
  animal: string | null;
  /** Freigegebene Übungen unter „Üben“. */
  practice: ReadonlyArray<{ name: string; hint: string }>;
}) {
  const key = `${audience}:${stepId}`;
  return (
    <div className="ui-tour-ill" aria-hidden="true">
      {ILLUSTRATIONS[key]?.({ animal, practice }) ?? null}
    </div>
  );
}

type Props = {
  animal: string | null;
  practice: ReadonlyArray<{ name: string; hint: string }>;
};

const TINTS = ["gold", "plain", "green", "rose", "sand", "gold"] as const;

/** Sechs Tiere, das eigene in der Mitte oben hervorgehoben. */
function AnimalGrid({ animal }: Props) {
  const own = animal ?? "Koala";
  const others = ANIMALS.map((entry) => entry.name)
    .filter((name) => name !== own)
    .slice(0, 5);
  const shown = [others[0], own, ...others.slice(1)];
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__animals">
      {shown.map((name, index) => (
        <div
          key={`${name}-${index}`}
          className="ui-tour-ill__animal"
          data-tint={TINTS[index]}
          data-own={name === own ? "" : undefined}
        >
          <AnimalImage animal={name ?? null} size={64} />
        </div>
      ))}
    </div>
  );
}

function OwnAnimal({ animal }: Props) {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__center">
      <span className="ui-tour-ill__disc">
        <AnimalImage animal={animal} size={132} />
      </span>
      <span className="ui-tour-ill__chip">
        <Icon name="gear" size={18} />
        Profil
      </span>
    </div>
  );
}

function TodayList() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      <span className="ui-tour-ill__heading">Heute dran</span>
      <div className="ui-tour-ill__row" data-tint="green">
        <span className="ui-tour-ill__check" data-done="">
          <Icon name="check" size={16} />
        </span>
        LernBox · 12 Karten geschafft
      </div>
      <div className="ui-tour-ill__row" data-tint="gold">
        <span className="ui-tour-ill__check" />
        Wortspeicher · 5 Wörter
      </div>
      <div className="ui-tour-ill__row" data-tint="sand">
        <span className="ui-tour-ill__check" />
        Kopfrechnen · bis 100
      </div>
    </div>
  );
}

function PracticeGrid({ practice }: Props) {
  return (
    <div className="ui-tour-ill__tiles">
      {practice.map((entry) => (
        <div key={entry.name} className="ui-tour-ill__tile">
          <span className="ui-tour-ill__tile-title">{entry.name}</span>
          <span className="ui-tour-ill__muted">{entry.hint}</span>
        </div>
      ))}
    </div>
  );
}

function RoomCode() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__center">
      <span className="ui-tour-ill__muted">Raumcode</span>
      <div className="ui-tour-ill__digits">
        {["4", "8", "2", "1"].map((digit, index) => (
          <span key={digit} data-active={index === 3 ? "" : undefined}>
            {digit}
          </span>
        ))}
      </div>
      <span className="ui-tour-ill__chip">
        <Icon name="camera" size={18} />
        Code mit Kamera scannen
      </span>
    </div>
  );
}

function ReadAloud() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__center">
      <span className="ui-tour-ill__big-chip">
        <Icon name="speaker" size={28} />
        Vorlesen
      </span>
      <span className="ui-tour-ill__waves">
        <span />
        <span />
        <span />
      </span>
    </div>
  );
}

function TeacherNav() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__nav">
      <span className="ui-tour-ill__nav-brand">Lehrer</span>
      {(
        [
          ["home", "Start"],
          ["badge", "Klassen"],
          ["upload", "Freigabe an Schüler"],
          ["gear", "Einstellungen"],
        ] as const
      ).map(([icon, label], index) => (
        <span
          key={label}
          className="ui-tour-ill__nav-item"
          data-active={index === 0 ? "" : undefined}
        >
          <Icon name={icon} size={18} />
          {label}
        </span>
      ))}
    </div>
  );
}

function ClassList() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      <span className="ui-tour-ill__heading">Klassen</span>
      <div className="ui-tour-ill__row" data-tint="plain">
        <strong>4a</strong>
        <span className="ui-tour-ill__muted">Deutsch, Mathe</span>
      </div>
      <div className="ui-tour-ill__row" data-tint="plain">
        <strong>4b</strong>
        <span className="ui-tour-ill__muted">Deutsch</span>
      </div>
      <span className="ui-tour-ill__chip ui-tour-ill__chip--dashed">
        <Icon name="plus" size={18} />
        Klasse anlegen
      </span>
    </div>
  );
}

function Prepare() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      <div className="ui-tour-ill__sources">
        {(
          [
            ["text", "Text"],
            ["swap", "Vokabeln"],
            ["math", "Mathe"],
          ] as const
        ).map(([icon, label], index) => (
          <span
            key={label}
            className="ui-tour-ill__source"
            data-active={index === 2 ? "" : undefined}
          >
            <Icon name={icon} size={22} />
            {label}
          </span>
        ))}
      </div>
      <div className="ui-tour-ill__task">7 · 8 = ? 56 : 7 = ? 34 + 19 = ?</div>
      <span className="ui-tour-ill__muted">Einmaleins · Zahlen bis 100</span>
    </div>
  );
}

function LiveRoom() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__center">
      <span className="ui-tour-ill__badge">Raum läuft</span>
      <div className="ui-tour-ill__digits">
        {["4", "8", "2", "1"].map((digit) => (
          <span key={digit}>{digit}</span>
        ))}
      </div>
      <div className="ui-tour-ill__meter">
        <span />
      </div>
      <span className="ui-tour-ill__muted">18 von 24 Kindern sind dabei</span>
    </div>
  );
}

function SharePackage() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      <span className="ui-tour-ill__heading">Vokabelpaket</span>
      {(
        [
          ["apple", "der Apfel"],
          ["tree", "der Baum"],
          ["leaf", "das Blatt"],
        ] as const
      ).map(([en, de]) => (
        <div key={en} className="ui-tour-ill__pair">
          <span>{en}</span>
          <span className="ui-tour-ill__muted">{de}</span>
        </div>
      ))}
      <span className="ui-tour-ill__chip ui-tour-ill__chip--dark">
        <Icon name="qr" size={18} />
        Für Schüler freigeben
      </span>
    </div>
  );
}

function Boxes() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      <div className="ui-tour-ill__boxes">
        {[1, 3, 7, 14, 30].map((days, index) => (
          <span key={days} data-box={index + 1}>
            <strong>{index + 1}</strong>
            <small>
              {days} {days === 1 ? "Tag" : "Tage"}
            </small>
          </span>
        ))}
      </div>
      <div className="ui-tour-ill__row" data-tint="green">
        <Icon name="check" size={16} />
        Richtig: eine Box weiter
      </div>
      <div className="ui-tour-ill__row" data-tint="rose">
        <Icon name="refresh" size={16} />
        Falsch: zurück in Box 1
      </div>
    </div>
  );
}

function DataSafe() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      {(
        [
          [
            "shield",
            "Daten bleiben auf dem Gerät",
            "Lernstände liegen beim Kind",
          ],
          [
            "cloud",
            "Geräte abgleichen",
            "Verschlüsselt zwischen Ihren Geräten",
          ],
          ["download", "Als Datei sichern", "Exportieren und wieder laden"],
        ] as const
      ).map(([icon, title, hint]) => (
        <div key={title} className="ui-tour-ill__row" data-tint="plain">
          <span className="ui-tour-ill__icon">
            <Icon name={icon} size={18} />
          </span>
          <span className="ui-tour-ill__stack-tight">
            <strong>{title}</strong>
            <span className="ui-tour-ill__muted">{hint}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** Frage nach der Lernraum-Stimme: was sie ist, wo sie läuft, was sie lädt. */
function LocalVoice() {
  return (
    <div className="ui-tour-ill__panel ui-tour-ill__stack">
      {(
        [
          ["speaker", "KI-Stimme", "Klingt natürlicher als die Gerätestimme"],
          ["shield", "Nur auf diesem Gerät", "Texte verlassen das Gerät nicht"],
          ["download", "Einmal laden", "Etwa 70 MB, danach auch offline"],
        ] as const
      ).map(([icon, title, hint]) => (
        <div key={title} className="ui-tour-ill__row" data-tint="plain">
          <span className="ui-tour-ill__icon">
            <Icon name={icon} size={18} />
          </span>
          <span className="ui-tour-ill__stack-tight">
            <strong>{title}</strong>
            <span className="ui-tour-ill__muted">{hint}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

const ILLUSTRATIONS: Record<string, (props: Props) => ReactNode> = {
  "schueler:willkommen": AnimalGrid,
  "schueler:tier": OwnAnimal,
  "schueler:lernen": TodayList,
  "schueler:ueben": PracticeGrid,
  "schueler:raum": RoomCode,
  "schueler:vorlesen": ReadAloud,
  "schueler:stimme": LocalVoice,
  "lehrkraft:willkommen": TeacherNav,
  "lehrkraft:klassen": ClassList,
  "lehrkraft:vorbereiten": Prepare,
  "lehrkraft:raum": LiveRoom,
  "lehrkraft:freigabe": SharePackage,
  "lehrkraft:lernbox": Boxes,
  "lehrkraft:stimme": LocalVoice,
  "lehrkraft:daten": DataSafe,
};
