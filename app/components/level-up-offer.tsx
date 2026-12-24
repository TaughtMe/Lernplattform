"use client";

import { useEffect, useState } from "react";
import {
  LEVEL_WINDOW,
  levelTitle,
  nextLevelId,
} from "../../src/domain/practice-level";
import type { StartPointSubject } from "../../src/domain/start-point";
import {
  createPracticeLevelRepository,
  type PracticeLevelRepository,
} from "../../src/storage/practice-level";
import { useAreaVisible } from "../release/release-context";
import { ButtonLink } from "../ui/primitives";

/**
 * Nach einer gespeicherten Runde: Ist das Kind bei seinem gemerkten Startpunkt
 * sicher genug, führt ein Knopf zu den zwei Probeaufgaben (Entscheidung 106).
 * Sonst steht hier nichts, auch kein Hinweis auf Fehlendes.
 */
export function LevelUpOffer({
  subject,
  repository,
}: {
  subject: StartPointSubject;
  /** Für Tests. */
  repository?: Pick<PracticeLevelRepository, "load"> | undefined;
}) {
  const visible = useAreaVisible("diagnostik");
  const [offer, setOffer] = useState<{ clean: number; title: string }>();
  useEffect(() => {
    if (!visible) return;
    let active = true;
    (repository ?? createPracticeLevelRepository()).load(subject).then(
      (state) => {
        const next = state?.progress.ready && nextLevelId(state.level);
        if (active && state && next) {
          setOffer({
            clean: state.progress.clean,
            title: levelTitle(subject, next),
          });
        }
      },
      () => undefined, // Ohne Lernstand bleibt der Abschluss vollständig.
    );
    return () => {
      active = false;
    };
  }, [visible, subject, repository]);
  if (!offer) return null;
  return (
    <section
      className="ui-card ui-card--pad ui-stack"
      aria-label="Nächster Schritt"
    >
      <p className="ui-h-section">Du bist bereit für mehr</p>
      <p className="ui-small">
        {offer.clean} von deinen letzten {LEVEL_WINDOW} Aufgaben waren auf
        Anhieb richtig. Als Nächstes kommt „{offer.title}“.
      </p>
      <ButtonLink variant="gold" href="/lernen/startpunkt">
        Nächsten Schritt probieren
      </ButtonLink>
    </section>
  );
}
