"use client";

import { useEffect } from "react";
import {
  installLanguage,
  languageStatus,
} from "../../src/speech/model/model-speaker";
import { useAreaVisible } from "../release/release-context";
import { useModelSpeech } from "../ui/use-model-speech";
import { useModelVoiceChoice } from "../ui/use-model-voice-choice";
import { useSpeechVoiceSettings } from "../ui/use-speech-voice-settings";
import { VoiceSettingsBody } from "../views/parts/voice-settings";
import { SettingsGroup } from "../views/lehrer/settings-screen";
import { manageStyles as m } from "../views/lehrer/manage-parts";

function useVoiceSettings() {
  const visible = useAreaVisible("sprachmodell");
  const settings = useSpeechVoiceSettings(visible);
  return { visible, settings };
}

function Body({
  settings,
}: {
  settings: ReturnType<typeof useSpeechVoiceSettings>;
}) {
  return (
    <VoiceSettingsBody
      enabled={settings.enabled}
      onToggle={settings.toggle}
      languages={settings.languages}
      onSelect={settings.select}
      onSample={(code) => void settings.sample(code)}
      onInstall={(code) => void settings.install(code)}
      onRemove={(code) => void settings.remove(code)}
    />
  );
}

/** Karte „Vorlesen“ in den Einstellungen der Schülerinnen und Schüler. */
export function StudentVoiceSettings() {
  const { visible, settings } = useVoiceSettings();
  if (!visible || settings.languages.length === 0) return null;
  return (
    <section
      className="ui-card ui-card--pad ui-stack"
      aria-labelledby="voice-settings-title"
    >
      <h2 id="voice-settings-title" className="ui-h-section">
        Vorlesen
      </h2>
      <Body settings={settings} />
    </section>
  );
}

/** Gruppe „Vorlesen“ in den Einstellungen der Lehrkraft. */
export function TeacherVoiceSettings() {
  const { visible, settings } = useVoiceSettings();
  if (!visible || settings.languages.length === 0) return null;
  return (
    <SettingsGroup
      title="Vorlesen"
      hint="Lernraum-Stimme an oder aus, Stimme je Sprache und Installation auf diesem Gerät."
    >
      <div className={m.card}>
        <Body settings={settings} />
      </div>
    </SettingsGroup>
  );
}

/** Nach dem Start der installierten App so lange warten, bevor geladen wird. */
const AUTO_INSTALL_DELAY_MS = 8000;

/**
 * Installiert Deutsch im Hintergrund, wenn der Lernraum-Stimme zugestimmt
 * wurde (Rundgang oder Einstellungen „Vorlesen“) und kein Datensparmodus an
 * ist, als App wie im Browser-Tab. So liest schon das erste Vorlesen mit ihr,
 * auch wenn ein früheres Laden abgebrochen war. Ohne Zustimmung lädt nichts.
 */
export function SpeechModelAutoInstall() {
  const visible = useModelSpeech();
  const { consent } = useModelVoiceChoice();
  useEffect(() => {
    if (!visible || consent !== "ja" || typeof window === "undefined") return;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    if (connection?.saveData) return;
    const timer = setTimeout(() => {
      void languageStatus("de").then((status) => {
        if (status === "missing") void installLanguage("de");
      });
    }, AUTO_INSTALL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [visible, consent]);
  return null;
}
