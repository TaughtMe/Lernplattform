import type { Metadata } from "next";
import { deliveredCorePackages } from "../../../../src/domain/core-content";
import { isCoreWordsPackage } from "../../../../src/domain/core-word-practice";
import { StudentPage } from "../../../ui/shell/student-page";
import { CoreWordsApp } from "./core-words-app";

export const metadata: Metadata = { title: "Deutsch · Kernwörter üben" };

export default function CoreWordsPage() {
  return (
    <StudentPage activePath="/frei/german/lernwoerter">
      <CoreWordsApp
        packages={deliveredCorePackages().filter(isCoreWordsPackage)}
      />
    </StudentPage>
  );
}
