"use client";

import { useMemo, useState } from "react";
import {
  onboardingSpeech,
  onboardingSteps,
  type OnboardingRole,
} from "../../src/domain/onboarding";
import { useRelease } from "../release/release-context";
import { Icon } from "../ui/icons";
import { Button } from "../ui/primitives";
import { ReadAloudButton } from "../ui/read-aloud-button";
import { Sheet } from "../ui/sheet";
import { useHydrated } from "../ui/use-hydrated";
import { useOnboardingSeen } from "../ui/use-onboarding";
import { manageStyles as m } from "../views/lehrer/manage-parts";
import { SettingsGroup } from "../views/lehrer/settings-screen";

/**
 * Rundgang durch die Schüler- bzw. Lehreransicht: wenige kurze Schritte in
 * einem Dialog, jederzeit überspringbar, für Kinder vorlesbar.
 */
export function OnboardingTour({
  audience,
  open,
  onClose,
}: {
  audience: OnboardingRole;
  open: boolean;
  onClose: () => void;
}) {
  const visibility = useRelease();
  const steps = useMemo(
    () => onboardingSteps(audience, visibility),
    [audience, visibility],
  );
  const [index, setIndex] = useState(0);
  const current = Math.min(index, steps.length - 1);
  const step = steps[current];

  // Jeder neue Rundgang beginnt wieder vorne.
  const close = () => {
    setIndex(0);
    onClose();
  };

  if (!step) return null;
  const last = current === steps.length - 1;
  const child = audience === "schueler";

  return (
    <Sheet open={open} title={step.title} onClose={close}>
      <div className={`ui-stack ui-tour${child ? " ui-tour--child" : ""}`}>
        <div className="ui-between">
          <p className="ui-eyebrow">
            Schritt {current + 1} von {steps.length}
          </p>
          <div className="ui-tour__dots" aria-hidden="true">
            {steps.map((entry, position) => (
              <span
                key={entry.id}
                data-active={position === current ? "" : undefined}
              />
            ))}
          </div>
        </div>
        {/* Der Fokus bleibt auf „Weiter“; so hören Screenreader den neuen Schritt. */}
        <p className="ui-sr-only" aria-live="polite">
          {open
            ? `Schritt ${current + 1} von ${steps.length}: ${onboardingSpeech(step)}`
            : ""}
        </p>
        <div className="ui-tour__body">
          <span className="ui-tour__symbol" aria-hidden="true">
            <Icon name={step.symbol} size={26} />
          </span>
          <div className="ui-tour__text">
            {step.text.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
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
        <div className="ui-tour__actions">
          {current > 0 ? (
            <Button variant="ghost" onClick={() => setIndex(current - 1)}>
              Zurück
            </Button>
          ) : (
            <Button variant="ghost" onClick={close}>
              Überspringen
            </Button>
          )}
          {last ? (
            <Button onClick={close}>{child ? "Los geht’s" : "Fertig"}</Button>
          ) : (
            <Button onClick={() => setIndex(current + 1)}>Weiter</Button>
          )}
        </div>
      </div>
    </Sheet>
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
  // Schlägt das Merken fehl (Speicher voll), schließt der Rundgang trotzdem.
  const [dismissed, setDismissed] = useState(false);
  return (
    <OnboardingTour
      audience={audience}
      open={hydrated && !seen && !dismissed}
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
