"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { profileAvatar } from "../../src/domain/learner-profile";
import {
  onboardingPracticeAreas,
  onboardingSpeech,
  onboardingSteps,
  type OnboardingRole,
} from "../../src/domain/onboarding";
import { useRelease } from "../release/release-context";
import { Icon } from "../ui/icons";
import { Button } from "../ui/primitives";
import { ReadAloudButton } from "../ui/read-aloud-button";
import { useHydrated } from "../ui/use-hydrated";
import { useLearnerProfile } from "../ui/use-learner-profile";
import { useModelVoiceChoice } from "../ui/use-model-voice-choice";
import {
  useOnboardingSeen,
  useOnboardingSeenVersion,
} from "../ui/use-onboarding";
import { manageStyles as m } from "../views/lehrer/manage-parts";
import { SettingsGroup } from "../views/lehrer/settings-screen";
import { TourIllustration } from "./onboarding-illustrations";

/**
 * Rundgang durch die Schüler- bzw. Lehreransicht nach dem Entwurf
 * „Onboarding Lernplattform“: links ein Bild der Ansicht, rechts kurzer Text,
 * unten Punkte und Weiter. Jederzeit überspringbar, für Kinder vorlesbar.
 * Natives <dialog>: Fokusfalle, Escape und Hintergrund-Sperre kommen vom
 * Browser. Der Schritt „stimme“ fragt nach der Lernraum-Stimme (KittenTTS):
 * Statt „Weiter“ stehen dort „Ja“ und „Nein“.
 */
export function OnboardingTour({
  audience,
  open,
  onClose,
  seenVersion = 0,
}: {
  audience: OnboardingRole;
  open: boolean;
  onClose: () => void;
  /** Zuletzt gesehene Version: Dann kommen nur die neuen Schritte. */
  seenVersion?: number;
}) {
  const visibility = useRelease();
  const profile = useLearnerProfile();
  const voice = useModelVoiceChoice();
  const steps = useMemo(
    () =>
      onboardingSteps(audience, visibility, seenVersion).filter(
        (entry) => entry.choice !== "lernraum-stimme" || voice.available,
      ),
    [audience, visibility, seenVersion, voice.available],
  );
  const practice = useMemo(
    () => onboardingPracticeAreas(visibility),
    [visibility],
  );
  const [index, setIndex] = useState(0);
  const current = Math.min(index, steps.length - 1);
  const step = steps[current];
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      if (typeof element.showModal === "function") element.showModal();
      else element.setAttribute("open", "");
    }
    if (!open && element.open) {
      if (typeof element.close === "function") element.close();
      else element.removeAttribute("open");
    }
  }, [open, step]);

  if (!step) return null;
  const last = current === steps.length - 1;
  const child = audience === "schueler";
  // Jeder neue Rundgang beginnt wieder vorne.
  const close = () => {
    setIndex(0);
    onClose();
  };
  const next = () => (last ? close() : setIndex(current + 1));
  const chooseVoice = (yes: boolean) => {
    voice.choose(yes);
    next();
  };

  return (
    <dialog
      ref={dialog}
      className={`ui ui-tour${child ? " ui-tour--child" : ""}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="ui-tour__top">
        <span className="ui-tour__badge">
          {child ? "Für dich" : "Überblick"} · Schritt {current + 1} von{" "}
          {steps.length}
        </span>
        <button
          type="button"
          className="ui-icon-btn"
          aria-label="Rundgang schließen"
          onClick={close}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      {/* Der Fokus bleibt auf „Weiter“; so hören Screenreader den neuen Schritt. */}
      <p className="ui-sr-only" aria-live="polite">
        {open
          ? `Schritt ${current + 1} von ${steps.length}: ${onboardingSpeech(step)}`
          : ""}
      </p>
      <div className="ui-tour__stage">
        <TourIllustration
          audience={audience}
          stepId={step.id}
          animal={profileAvatar(profile)}
          practice={practice}
        />
        <div className="ui-tour__copy">
          <h2 id={titleId} className="ui-tour__title">
            {step.title}
          </h2>
          {step.text.map((line, position) => (
            <p
              key={line}
              className={position === 0 ? "ui-tour__lead" : "ui-tour__note"}
            >
              {line}
            </p>
          ))}
          {/* Geschlossen: Der Knopf verschwindet und beendet so ein laufendes Vorlesen. */}
          {child && open ? (
            <div>
              <ReadAloudButton
                // Ein neuer Schritt beendet ein laufendes Vorlesen.
                key={step.id}
                text={onboardingSpeech(step)}
                label="Schritt vorlesen"
              />
            </div>
          ) : null}
        </div>
      </div>
      <div className="ui-tour__bottom">
        <div className="ui-tour__dots">
          {steps.map((entry, position) => (
            <button
              key={entry.id}
              type="button"
              aria-label={`Schritt ${position + 1}: ${entry.title}`}
              aria-current={position === current ? "step" : undefined}
              onClick={() => setIndex(position)}
            >
              <span />
            </button>
          ))}
        </div>
        <div className="ui-tour__actions">
          {current > 0 ? (
            <Button variant="ghost" onClick={() => setIndex(current - 1)}>
              Zurück
            </Button>
          ) : step.choice ? null : (
            // Bei der Frage reicht „Nein“ (oder das Schließen-Kreuz).
            <Button variant="ghost" onClick={close}>
              Überspringen
            </Button>
          )}
          {step.choice === "lernraum-stimme" ? (
            <>
              <Button
                variant="soft"
                aria-pressed={voice.consent === "nein"}
                onClick={() => chooseVoice(false)}
              >
                Nein
              </Button>
              <Button
                variant="green"
                aria-pressed={voice.consent === "ja"}
                onClick={() => chooseVoice(true)}
              >
                {child ? "Ja, laden" : "Zustimmen"}
              </Button>
            </>
          ) : last ? (
            <Button variant="green" onClick={close}>
              {child ? "Los geht’s" : "Fertig"}
            </Button>
          ) : (
            <Button variant="dark" onClick={() => setIndex(current + 1)}>
              Weiter
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}

/** Öffnet den Rundgang beim ersten Betreten der Ansicht; Schließen merkt ihn. */
export function FirstVisitOnboarding({
  audience,
}: {
  audience: OnboardingRole;
}) {
  const hydrated = useHydrated();
  const [seen, markSeen] = useOnboardingSeen(audience);
  const seenVersion = useOnboardingSeenVersion(audience);
  // Schlägt das Merken fehl (Speicher voll), schließt der Rundgang trotzdem.
  const [dismissed, setDismissed] = useState(false);
  const open = hydrated && !seen && !dismissed;
  return (
    <OnboardingTour
      audience={audience}
      open={open}
      // Geschlossen bleibt der Dialog im Dokument, auch wenn nichts Neues kommt.
      seenVersion={open ? seenVersion : 0}
      onClose={() => {
        setDismissed(true);
        markSeen();
      }}
    />
  );
}

/** Knopf „Rundgang ansehen“ für die Einstellungen. */
export function OnboardingReplayButton({
  audience,
}: {
  audience: OnboardingRole;
}) {
  const [open, setOpen] = useState(false);
  const [, markSeen] = useOnboardingSeen(audience);
  return (
    <>
      <Button variant="soft" onClick={() => setOpen(true)}>
        <Icon name="play" size={16} />
        Rundgang ansehen
      </Button>
      <OnboardingTour
        audience={audience}
        open={open}
        onClose={() => {
          setOpen(false);
          markSeen();
        }}
      />
    </>
  );
}

/** Karte „Rundgang“ in den Einstellungen der Schülerinnen und Schüler. */
export function StudentOnboardingCard() {
  return (
    <section
      className="ui-card ui-card--pad ui-stack"
      aria-labelledby="tour-title"
    >
      <h2 id="tour-title" className="ui-h-section">
        Rundgang
      </h2>
      <p className="ui-small ui-muted">
        Hier siehst du noch einmal, wie der Lernraum funktioniert.
      </p>
      <div>
        <OnboardingReplayButton audience="schueler" />
      </div>
    </section>
  );
}

/** Gruppe „Rundgang“ in den Einstellungen der Lehrkraft. */
export function TeacherOnboardingSettings() {
  return (
    <SettingsGroup
      title="Rundgang"
      hint="Der kurze Überblick über den Lehrerbereich, den Sie beim ersten Besuch gesehen haben."
    >
      <div className={m.card}>
        <OnboardingReplayButton audience="lehrkraft" />
      </div>
    </SettingsGroup>
  );
}
