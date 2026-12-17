"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clockText,
  parseClockParam,
  readClock,
  remainingMinutes,
  shouldStartClock,
  startClock,
  type PracticeClock,
} from "../../src/domain/practice-clock";

/** Nur im Tab: endet mit dem Schließen, wie der Raumhinweis (room-activity). */
const KEY = "lernraum-uebungsuhr";

function load(): PracticeClock | null {
  try {
    return readClock(JSON.parse(sessionStorage.getItem(KEY) ?? "null"));
  } catch {
    return null;
  }
}

function save(clock: PracticeClock) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(clock));
  } catch {
    // Ohne Speicher läuft die Uhr nur bis zum nächsten Neuladen.
  }
}

/**
 * Übungsuhr im Schülerbereich (L25-1). Eine Adresse mit `?uhr=10` startet sie,
 * sobald die eingestellte Übung offen ist (nicht schon im Startpunkt). Sie
 * bleibt beim Seitenwechsel stehen und unterbricht keine Runde.
 */
export function PracticeClockBand() {
  const pathname = usePathname();
  const [clock, setClock] = useState<PracticeClock | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const current = Date.now();
    let next = load();
    const wanted = parseClockParam(
      new URLSearchParams(window.location.search).get("uhr"),
    );
    const source = `${window.location.pathname}${window.location.search}`;
    if (
      wanted !== undefined &&
      !pathname.startsWith("/lernen/startpunkt") &&
      shouldStartClock(next, source, current)
    ) {
      next = startClock(wanted, current, source);
      save(next);
    }
    // Abgleich mit dem Tab-Speicher nach jedem Seitenwechsel.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Tab-Speicher erst nach dem Mounten lesen, damit Server und Browser gleich rendern
    setClock(next);
    setNow(current);
  }, [pathname]);

  useEffect(() => {
    if (!clock) return;
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, [clock]);

  if (!clock || clock.stopped || now === 0) return null;
  const done = remainingMinutes(clock, now) === 0;
  const text = clockText(clock, now);
  // Abgeschaltet bleibt gemerkt, damit Neuladen dieselbe Uhr nicht neu startet.
  const stop = () => {
    const stopped = { ...clock, stopped: true };
    save(stopped);
    setClock(stopped);
  };
  return (
    <div className="ui ui-clock" role="group" aria-label="Übungsuhr">
      {done ? (
        <p className="ui-clock__text" role="status">
          {text}
        </p>
      ) : (
        <p className="ui-clock__text">{text}</p>
      )}
      <button type="button" className="ui-clock__end" onClick={stop}>
        {done ? "Fertig" : "Uhr beenden"}
      </button>
    </div>
  );
}
