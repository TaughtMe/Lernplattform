"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  installLanguage,
  isModelSpeechSupported,
} from "../../src/speech/model/model-speaker";
import {
  modelSpeechConsent,
  setModelSpeechEnabled,
  subscribeVoicePreferences,
  type ModelSpeechConsent,
} from "../../src/speech/model/voice-preferences";
import { useAreaVisible } from "../release/release-context";

/**
 * Frage nach der Lernraum-Stimme im Rundgang: Ist sie hier möglich (Freigabe
 * `sprachmodell`, Browser kann sie ausführen), was wurde gewählt, und die
 * Wahl selbst. „Ja“ lädt Deutsch sofort im Hintergrund, damit schon das
 * erste Vorlesen mit der Lernraum-Stimme klingt.
 */
export function useModelVoiceChoice(): {
  available: boolean;
  consent: ModelSpeechConsent;
  choose: (yes: boolean) => void;
} {
  const released = useAreaVisible("sprachmodell");
  const supported = useSyncExternalStore(
    noSubscribe,
    isModelSpeechSupported,
    () => false,
  );
  const consent = useSyncExternalStore(
    subscribeVoicePreferences,
    modelSpeechConsent,
    () => null,
  );
  const choose = useCallback((yes: boolean) => {
    setModelSpeechEnabled(yes);
    if (yes) void installLanguage("de");
  }, []);
  return { available: released && supported, consent, choose };
}

function noSubscribe() {
  return () => {};
}
