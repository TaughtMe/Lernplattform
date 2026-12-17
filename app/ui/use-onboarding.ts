"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  isOnboardingSeen,
  onboardingSeenVersion,
  ONBOARDING_VERSION,
  type OnboardingRole,
} from "../../src/domain/onboarding";

/**
 * „Rundgang gesehen“ je Rolle, nur auf diesem Gerät; nie in Cloud-Abgleich,
 * Sicherung oder Lehrkraftansicht. Der Wert ist die Version des Rundgangs.
 */
export const ONBOARDING_KEYS: Readonly<Record<OnboardingRole, string>> = {
  schueler: "lernraum-rundgang-schueler",
  lehrkraft: "lernraum-rundgang-lehrkraft",
};
const CHANGE_EVENT = "lernraum-rundgang-change";

/** Gemerkter Stand; bei gesperrtem Speicher gilt er als gesehen (kein Dauer-Popup). */
export function readOnboardingSeen(role: OnboardingRole): boolean {
  try {
    return isOnboardingSeen(window.localStorage.getItem(ONBOARDING_KEYS[role]));
  } catch {
    return true;
  }
}

/** Zuletzt gesehene Rundgang-Version (0: nie); bei gesperrtem Speicher die aktuelle. */
export function readOnboardingSeenVersion(role: OnboardingRole): number {
  try {
    return onboardingSeenVersion(
      window.localStorage.getItem(ONBOARDING_KEYS[role]),
    );
  } catch {
    return ONBOARDING_VERSION;
  }
}

function writeOnboardingSeen(role: OnboardingRole) {
  try {
    window.localStorage.setItem(
      ONBOARDING_KEYS[role],
      String(ONBOARDING_VERSION),
    );
  } catch {
    // Ohne Speicher erscheint der Rundgang beim nächsten Laden nicht erneut,
    // weil `readOnboardingSeen` dann ohnehin „gesehen“ meldet.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/**
 * Ob der Rundgang dieser Rolle schon gesehen wurde. Auf dem Server und vor dem
 * Hydrieren gilt „gesehen“, damit nichts aufblitzt und beide dasselbe zeigen.
 */
export function useOnboardingSeen(role: OnboardingRole) {
  const seen = useSyncExternalStore(
    subscribe,
    () => readOnboardingSeen(role),
    () => true,
  );
  const markSeen = useCallback(() => writeOnboardingSeen(role), [role]);
  return [seen, markSeen] as const;
}

/** Zuletzt gesehene Version; vor dem Hydrieren die aktuelle (nichts blitzt auf). */
export function useOnboardingSeenVersion(role: OnboardingRole): number {
  return useSyncExternalStore(
    subscribe,
    () => readOnboardingSeenVersion(role),
    () => ONBOARDING_VERSION,
  );
}
