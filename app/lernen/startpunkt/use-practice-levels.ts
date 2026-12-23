"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { StartPointSubject } from "../../../src/domain/start-point";
import {
  createPracticeLevelRepository,
  type PracticeLevelRepository,
  type PracticeLevelState,
} from "../../../src/storage/practice-level";

export type PracticeLevelStore = Pick<
  PracticeLevelRepository,
  "load" | "saveStartPoint" | "saveProbe"
>;

type Levels = Partial<Record<StartPointSubject, PracticeLevelState>>;

/**
 * Gemerkter Startpunkt beider Bereiche (Entscheidung 106). Lässt er sich nicht
 * lesen, steht die Seite da wie ohne Startpunkt.
 */
export function usePracticeLevels(injected?: PracticeLevelStore | undefined) {
  const store = useMemo<PracticeLevelStore>(
    () => injected ?? createPracticeLevelRepository(),
    [injected],
  );
  const [levels, setLevels] = useState<Levels>({});
  const refresh = useCallback(async () => {
    const [spelling, math] = await Promise.all(
      (["spelling", "math"] as const).map((subject) =>
        store.load(subject).catch(() => undefined),
      ),
    );
    setLevels({ ...(spelling && { spelling }), ...(math && { math }) });
  }, [store]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Daten aus IndexedDB laden
    void refresh();
  }, [refresh]);
  return { levels, refresh, store };
}
