"use client";

import { useMemo, useState } from "react";
import { LEARNING_WORD_STAGES } from "../../../src/domain/learning-word";
import {
  MATH_CARD_PRESETS,
  PRACTICE_CARD_COLLECTIONS,
  PRACTICE_CARD_SHEET_LIMIT,
  isPracticeCardValid,
  parseStageParam,
  practiceCardKey,
  practiceCardText,
  practiceCardUrl,
  type PracticeCard,
} from "../../../src/domain/practice-card";
import { TEXTBOX_TEXTS } from "../../../src/domain/textbox-library";
import { TEXTBOX_DIFFICULTY_LABELS } from "../../../src/domain/textbox-text";
import { useHydrated } from "../../ui/use-hydrated";
import {
  PracticeCardsScreen,
  type PracticeCardItem,
} from "../../views/lehrer/practice-cards-screen";
import { STAGE_COPY } from "../../views/wortspeicher/stage-copy";

const stageTitle = (stage: keyof typeof STAGE_COPY) => STAGE_COPY[stage].title;

const COLLECTIONS = PRACTICE_CARD_COLLECTIONS.map((collection) => ({
  id: collection.id,
  label: collection.title,
}));
const STAGES = LEARNING_WORD_STAGES.map((stage) => ({
  id: String(stage),
  label: `Stufe ${stage} · ${stageTitle(stage)}`,
}));
const PRESETS = MATH_CARD_PRESETS.map((preset) => ({
  id: preset.id,
  label: preset.label,
}));
const TEXTS = TEXTBOX_TEXTS.map((text) => ({
  id: text.id,
  label: `${text.title} (${TEXTBOX_DIFFICULTY_LABELS[text.difficulty]})`,
}));

/**
 * Bogen mit Übungskarten (L25-4). Der Bogen lebt nur auf dieser Seite: Es
 * wird nichts gespeichert und nichts übertragen. Die QR-Codes zeigen auf die
 * Adresse, unter der die Lehrkraft die Seite geöffnet hat.
 */
export function PracticeCardsApp({
  print = () => window.print(),
}: {
  print?: () => void;
}) {
  const hydrated = useHydrated();
  const [cards, setCards] = useState<PracticeCard[]>([]);
  const [notice, setNotice] = useState<string>();
  const origin = hydrated ? window.location.origin : undefined;

  const items: PracticeCardItem[] = useMemo(
    () =>
      cards.map((card) => ({
        key: practiceCardKey(card),
        ...practiceCardText(card, stageTitle),
        url: origin ? practiceCardUrl(card, origin) : undefined,
      })),
    [cards, origin],
  );

  function add(card: PracticeCard) {
    if (!isPracticeCardValid(card)) return;
    const key = practiceCardKey(card);
    if (cards.some((entry) => practiceCardKey(entry) === key)) {
      setNotice("Diese Karte ist schon auf dem Bogen.");
      return;
    }
    if (cards.length >= PRACTICE_CARD_SHEET_LIMIT) return;
    setNotice(undefined);
    setCards([...cards, card]);
  }

  return (
    <PracticeCardsScreen
      cards={items}
      collections={COLLECTIONS}
      stages={STAGES}
      presets={PRESETS}
      texts={TEXTS}
      full={cards.length >= PRACTICE_CARD_SHEET_LIMIT}
      limit={PRACTICE_CARD_SHEET_LIMIT}
      notice={notice}
      onAddWordBox={(collectionId, stage) => {
        const parsed = parseStageParam(stage);
        if (parsed) add({ kind: "wortbox", collectionId, stage: parsed });
      }}
      onAddMath={(presetId) => add({ kind: "kopfrechnen", presetId })}
      onAddText={(textId) => add({ kind: "text", textId })}
      onRemove={(key) => {
        setNotice(undefined);
        setCards(cards.filter((card) => practiceCardKey(card) !== key));
      }}
      onPrint={print}
    />
  );
}
