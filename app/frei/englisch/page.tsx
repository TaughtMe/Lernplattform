import type { Metadata } from "next";
import { deliveredCorePackages } from "../../../src/domain/core-content";
import { isWordPairsPackage } from "../../../src/domain/core-vocabulary";
import { StudentPage } from "../../ui/shell/student-page";
import { EnglishTopicsApp } from "./english-topics-app";

export const metadata: Metadata = { title: "Englisch-Themen" };

export default function EnglishTopicsPage() {
  return (
    <StudentPage activePath="/frei/englisch">
      <EnglishTopicsApp
        packages={deliveredCorePackages().filter(isWordPairsPackage)}
      />
    </StudentPage>
  );
}
