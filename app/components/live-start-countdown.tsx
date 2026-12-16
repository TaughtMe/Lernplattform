"use client";

import { useEffect, useState, type ReactNode } from "react";
import { countdownLeft } from "../../src/domain/live-countdown";
import { RoomFrame } from "../ui/room-frame";

/**
 * Countdown „3, 2, 1“ auf dem Schülergerät, bevor die Runde beginnt (M24-1).
 * Erst danach erscheint das Spiel, damit Zeit und Eingabe für alle zugleich
 * starten. Die Zahlen werden nicht vorgelesen; Screenreader hören nur
 * „Gleich geht es los.“
 */
export function LiveStartCountdown({
  startedAt,
  code,
  animal,
  subtitle,
  children,
}: {
  startedAt: number | undefined;
  code: string;
  animal: string | null;
  subtitle?: string | null;
  children: ReactNode;
}) {
  const [left, setLeft] = useState<number>(() =>
    countdownLeft(startedAt, Date.now()),
  );
  useEffect(() => {
    if (startedAt === undefined) return;
    const tick = () => setLeft(countdownLeft(startedAt, Date.now()));
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  if (left <= 0) return children;
  return (
    <RoomFrame code={code} animal={animal} subtitle={subtitle ?? null}>
      <section className="ui-room__countdown" data-testid="countdown">
        <p className="ui-sr-only" role="status">
          Gleich geht es los.
        </p>
        <span
          key={left}
          className="ui-room__countdown-number"
          aria-hidden="true"
        >
          {left}
        </span>
      </section>
    </RoomFrame>
  );
}
