import type { Metadata } from "next";
import { deliveredCorePackages } from "../../../../src/domain/core-content";
import { isSentencesPackage } from "../../../../src/domain/sentence-practice";
import { StudentPage } from "../../../ui/shell/student-page";
import { SentencesApp } from "./sentences-app";

export const metadata: Metadata = { title: "Deutsch · Sätze üben" };

export default function SentencesPage() {
  return (
    <StudentPage activePath="/frei/german/lernwoerter">
      <SentencesApp
        packages={deliveredCorePackages().filter(isSentencesPackage)}
      />
    </StudentPage>
  );
}
