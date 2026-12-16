import type { Metadata } from "next";
import { TeacherOnboardingSettings } from "../../components/onboarding-tour";
import { CloudSyncSetup } from "../../components/cloud-sync-setup";
import { TeacherVoiceSettings } from "../../components/speech-voice-settings";
import { TeacherDeviceSettings } from "../../components/teacher-device-settings";
import { TeacherGuideLinks } from "../../components/teacher-guide-links";
import {
  TeacherDataPanel,
  TeacherProfilePanel,
} from "../../components/teacher-workspace-manager";
import { ManagePage } from "../../views/lehrer/manage-parts";
import { SettingsGroups } from "../../views/lehrer/settings-screen";

export const metadata: Metadata = { title: "Einstellungen" };

/** Einstellungen nach Lehrerbereich v2 (17a): Profil, Gerät, Abgleich, Daten. */
export default function Page() {
  return (
    <ManagePage
      title="Einstellungen"
      lead="Alles bleibt auf diesem Gerät, solange kein Abgleich eingerichtet ist."
    >
      <SettingsGroups>
        <TeacherProfilePanel />
        <TeacherDeviceSettings />
        <TeacherVoiceSettings />
        <CloudSyncSetup />
        <TeacherDataPanel />
        <TeacherOnboardingSettings />
        <TeacherGuideLinks />
      </SettingsGroups>
    </ManagePage>
  );
}
