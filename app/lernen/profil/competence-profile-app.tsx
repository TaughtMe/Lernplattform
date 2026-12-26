"use client";

import { useEffect, useMemo, useState } from "react";
import type { CompetenceProfile } from "../../../src/domain/competence-profile";
import { createCompetenceProfileRepository } from "../../../src/storage/competence-profile";
import {
  profileGroups,
  profileSteps,
} from "../../views/diagnostik/profile-copy";
import { ProfileScreen } from "../../views/diagnostik/profile-screen";
import {
  usePracticeLevels,
  type PracticeLevelStore,
} from "../startpunkt/use-practice-levels";

type Load = () => Promise<CompetenceProfile>;

/**
 * Container für „Mein Stand“: lädt den Lernstand einmal und zeigt das
 * Profil, dazu den gemerkten Schritt je Bereich. Gespeichert und übertragen
 * wird nichts. `load` und `levelStore` sind für Tests einspeisbar.
 */
export function CompetenceProfileApp({
  load,
  levelStore,
}: {
  load?: Load | undefined;
  levelStore?: PracticeLevelStore | undefined;
}) {
  const { levels } = usePracticeLevels(levelStore);
  const loadProfile = useMemo<Load>(
    () => load ?? (() => createCompetenceProfileRepository().load()),
    [load],
  );
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "error" }
    | { status: "ready"; profile: CompetenceProfile }
  >({ status: "loading" });

  useEffect(() => {
    let active = true;
    loadProfile()
      .then((profile) => {
        if (active) setState({ status: "ready", profile });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [loadProfile]);

  return (
    <ProfileScreen
      status={state.status}
      groups={
        state.status === "ready" ? profileGroups(state.profile.entries) : []
      }
      steps={profileSteps([levels.spelling, levels.math])}
    />
  );
}
