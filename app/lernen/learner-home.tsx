"use client";

import { FirstVisitOnboarding } from "../components/onboarding-tour";
import {
  RestoreBackupCloud,
  StorageProtectionNotice,
} from "../components/storage-protection";
import {
  hasLearnedNothing,
  homeMainAction,
} from "../../src/domain/first-contact";
import { todayTasks } from "../../src/domain/today-tasks";
import { useAreaVisible, useRelease } from "../release/release-context";
import { useThemeToggle } from "../ui/theme";
import { useOwnCompanion } from "../ui/use-own-companion";
import { HomeScreen } from "../views/lernen/home-screen";
import { planModuleHref, weekStates } from "./dashboard-data";
import { useLearnerDashboard } from "./use-learner-dashboard";
import { PRACTICE_CLOCK_MINUTES } from "../../src/domain/practice-clock";

/** Lernen-Startseite (Design 3a/3b): verbindet Lernstand und Ansicht. */
/** „Üben mit Uhr“ (L25-1): Fach wählen, Startpunkt stellt ein, dann 10 Minuten. */
const CLOCK_LINK = {
  href: `/lernen/startpunkt?uhr=${PRACTICE_CLOCK_MINUTES}`,
  label: "Üben mit Uhr",
  icon: "clock",
} as const;

export function LearnerHome() {
  const snapshot = useLearnerDashboard();
  const own = useOwnCompanion();
  const { theme, toggleTheme } = useThemeToggle();
  // Serie, Abzeichen und Duell nur mit Freigabe (Entscheidung 47).
  const motivation = useAreaVisible("motivation");
  const duel = useAreaVisible("duell");
  const diagnostics = useAreaVisible("diagnostik");
  const visibility = useRelease();

  // „Weiterlernen“ führt in das Modul des ersten offenen Portionselements (bei
  // Klassenaufgaben direkt zu deren Übungsseite); ist die Portion erledigt oder
  // leer, bleibt die erste Empfehlung.
  const { plan } = snapshot;
  // Erstkontakt: ein Kind ohne Lernstand wird begrüßt, „Loslegen“ führt nach
  // „Üben“ (Befund C-003). Bereichskarten gibt es nur für Aufgaben von heute.
  const firstContact =
    snapshot.loaded &&
    hasLearnedNothing({
      hasLearningState: snapshot.hasLearningState,
      planTotal: plan.total,
      className: snapshot.className,
    });
  const tasks = todayTasks({
    items: plan.items,
    openKeys: plan.openKeys,
    visibility,
    moduleHref: planModuleHref,
  });
  const nextRoute =
    plan.firstOpenRoute ??
    (plan.firstOpenModule
      ? planModuleHref(plan.firstOpenModule)
      : snapshot.recommendations[0]?.route);
  const continueHref = firstContact ? "/ueben" : (nextRoute ?? "/ueben");
  // Bis der Lernstand geladen ist, steht die neutrale Beschriftung da.
  const mainLabel = snapshot.loaded
    ? homeMainAction({
        firstContact,
        hasNextStep: nextRoute !== undefined,
        planTotal: plan.total,
      })
    : "Loslegen";

  return (
    <>
      <FirstVisitOnboarding audience="schueler" />
      <HomeScreen
        title={
          snapshot.className
            ? `Klasse ${snapshot.className.replace(/^Klasse\s+/i, "")}`
            : "Lernraum"
        }
        avatar={own?.avatar ?? null}
        theme={theme}
        onToggleTheme={toggleTheme}
        // Tagesziel und „Heute dran“ zählen dieselben Portionselemente; freies
        // Üben und Rückstand ändern das Ziel nicht.
        done={plan.done}
        target={plan.total}
        continueHref={continueHref}
        mainLabel={mainLabel}
        firstContact={firstContact}
        todayTasks={tasks}
        week={weekStates(snapshot.activeDays)}
        due={{ done: plan.done, total: plan.total }}
        difficult={snapshot.difficult}
        practiceHref={snapshot.difficult[0]?.route ?? null}
        streakDays={
          motivation && snapshot.streak > 0 ? snapshot.streak : undefined
        }
        duelHref={duel ? "/duell" : undefined}
        // Startpunkt, Training und „Mein Stand“ (Entscheidung 59, Vision
        // Nachtrag 1, Nr. 3). Beim Erstkontakt hilft nur der Startpunkt; bis der
        // Lernstand geladen ist, steht noch kein Weg da.
        links={
          diagnostics && snapshot.loaded
            ? firstContact
              ? [
                  {
                    href: "/lernen/startpunkt",
                    label: "Startpunkt",
                    icon: "pin",
                  },
                  CLOCK_LINK,
                ]
              : [
                  { href: "/lernen/training", label: "Training", icon: "run" },
                  CLOCK_LINK,
                  {
                    href: "/lernen/profil",
                    label: "Mein Stand",
                    icon: "chart",
                  },
                  {
                    href: "/lernen/wesen",
                    label: "Mein Wesen",
                    icon: "star",
                  },
                ]
            : undefined
        }
        notice={
          <StorageProtectionNotice
            hasLearningState={snapshot.hasLearningState}
          />
        }
        headAction={
          <RestoreBackupCloud hasLearningState={snapshot.hasLearningState} />
        }
      />
    </>
  );
}
