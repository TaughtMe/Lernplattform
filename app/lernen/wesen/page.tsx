import type { Metadata } from "next";
import { StudentPage } from "../../ui/shell/student-page";
import { CompanionApp } from "./companion-app";

export const metadata: Metadata = { title: "Dein Tintenwesen" };

export default function Page() {
  return (
    <StudentPage activePath="/lernen/einstellungen">
      <CompanionApp />
    </StudentPage>
  );
}
