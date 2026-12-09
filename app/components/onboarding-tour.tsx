"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { profileAvatar } from "../../src/domain/learner-profile";
import {
  onboardingSpeech,
  onboardingSteps,
  type OnboardingRole,
} from "../../src/domain/onboarding";
import { useRelease } from "../release/release-context";
import { AnimalImage } from "../ui/animal";
import { Icon } from "../ui/icons";
import { Button } from "../ui/primitives";
import { ReadAloudButton } from "../ui/read-aloud-button";
import {
  placeTourCard,
  spotlightBox,
  tourCardWidth,
  type Box,
  type Size,
} from "../ui/tour-placement";
import { useHydrated } from "../ui/use-hydrated";
import { useLearnerProfile } from "../ui/use-learner-profile";
import { useOnboardingSeen } from "../ui/use-onboarding";
import { manageStyles as m } from "../views/lehrer/manage-parts";
import { SettingsGroup } from "../views/lehrer/settings-screen";

/** Erster sichtbarer Treffer der Selektoren, als Box im Bild. */
function findTarget(selectors: readonly string[]): Box | null {
  for (const selector of selectors) {
    for (const element of document.querySelectorAll(selector)) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0)
        return {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        };
    }
  }
  return null;
}

type Layout = { viewport: Size; hole: Box | null };

/**
 * Misst das hervorgehobene Element und das Fenster, solange der Rundgang offen
 * ist, und folgt Größenänderungen und Scrollen.
 */
function useSpotlight(open: boolean, selectors: readonly string[]) {
  const [layout, setLayout] = useState<Layout | null>(null);
  const key = selectors.join("|");
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const viewport = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
        const target = key ? findTarget(key.split("|")) : null;
        setLayout({
          viewport,
          hole: target ? spotlightBox(target, viewport) : null,
        });
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, key]);
  return layout;
}

/** Höhe der Karte, damit sie neben den Lichtkegel passt. */
function useHeight<T extends HTMLElement>() {
  const [height, setHeight] = useState(0);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((element: T | null) => {
    observer.current?.disconnect();
    if (!element) return;
    setHeight(element.offsetHeight);
    if (typeof ResizeObserver === "undefined") return;
    observer.current = new ResizeObserver(() =>
      setHeight(element.offsetHeight),
    );
    observer.current.observe(element);
  }, []);
  return [ref, height] as const;
}

/**
 * Rundgang durch die Schüler- bzw. Lehreransicht: wenige kurze Schritte, ein
 * Lichtkegel auf dem gemeinten Knopf und eine Karte daneben. Jederzeit
 * überspringbar, für Kinder vorlesbar. Natives <dialog>: Fokusfalle, Escape
 * und Hintergrund-Sperre kommen vom Browser.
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
  const profile = useLearnerProfile();
  const steps = useMemo(
    () => onboardingSteps(audience, visibility),
    [audience, visibility],
  );
  const [index, setIndex] = useState(0);
  const current = Math.min(index, steps.length - 1);
  const step = steps[current];
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const layout = useSpotlight(open, step?.spotlight ?? []);
  const [cardRef, cardHeight] = useHeight<HTMLDivElement>();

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
  }, [open]);

  if (!step) return null;
  const last = current === steps.length - 1;
  const child = audience === "schueler";
  // Jeder neue Rundgang beginnt wieder vorne.
  const close = () => {
    setIndex(0);
    onClose();
  };

  const hole = layout?.hole ?? null;
  let cardStyle: CSSProperties | undefined;
  if (layout) {
    const width = tourCardWidth(layout.viewport);
    const place = placeTourCard(hole, layout.viewport, {
      width,
      height: cardHeight,
    });
    cardStyle = { top: place.top, left: place.left, width };
  }

  return (
    <dialog
      ref={dialog}
      className={`ui ui-tour${hole ? " ui-tour--spot" : ""}${child ? " ui-tour--child" : ""}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      {hole ? (
        <div
          className="ui-tour__hole"
          aria-hidden="true"
          style={{
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
          }}
        />
      ) : null}
      <div
        ref={cardRef}
        className="ui-tour__card ui-stack"
        style={cardStyle}
        data-placed={layout ? "" : undefined}
      >
        <div className="ui-between">
          <div className="ui-tour__dots" aria-hidden="true">
            {steps.map((entry, position) => (
              <span
                key={entry.id}
                data-active={position === current ? "" : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            className="ui-icon-btn"
            aria-label="Schließen"
            onClick={close}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="ui-tour__head">
          <span className="ui-tour__symbol" aria-hidden="true">
            {child && step.id === "tier" ? (
              <AnimalImage animal={profileAvatar(profile)} size={44} />
            ) : (
              <Icon name={step.symbol} size={26} />
            )}
          </span>
          <div>
            <p className="ui-eyebrow">
              Schritt {current + 1} von {steps.length}
            </p>
            <h2 id={titleId} className="ui-h-section">
              {step.title}
            </h2>
          </div>
        </div>
        {/* Der Fokus bleibt auf „Weiter“; so hören Screenreader den neuen Schritt. */}
        <p className="ui-sr-only" aria-live="polite">
          {open
            ? `Schritt ${current + 1} von ${steps.length}: ${onboardingSpeech(step)}`
            : ""}
        </p>
        <div className="ui-tour__text">
          {step.text.map((line) => (
            <p key={line}>{line}</p>
          ))}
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
