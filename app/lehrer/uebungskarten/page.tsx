import type { Metadata } from "next";
import { PracticeCardsApp } from "./practice-cards-app";

export const metadata: Metadata = { title: "Übungskarten" };

export default function Page() {
  return (
    <div className="ui-page">
      <PracticeCardsApp />
    </div>
  );
}
