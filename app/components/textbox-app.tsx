"use client";

import { useSearchParams } from "next/navigation";
import {
  PRACTICE_CARD_PARAMS,
  parseTextParam,
} from "../../src/domain/practice-card";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildLearningWordsLink,
  parseCollectionParam,
  parseWordsParam,
  roundErrorWords,
} from "../../src/domain/practice-bridge";
import { layoutText } from "../../src/domain/text-compare";
import { rankTextsForWords } from "../../src/domain/textbox-progress";
import {
  buildBlankingPlan,
  finishMemorize,
  memorizeSeconds,
  nextRound,
  finalPercent,
  latestAttempt,
  repeatRound,
  runFromSession,
  sessionFromRun,
  startRun,
  submitRound,
  type TextboxRunState,
} from "../../src/domain/textbox-session";
import {
  PHENOMENON_TO_COLLECTION,
  TEXTBOX_DIFFICULTY_LABELS,
  TEXTBOX_PHENOMENON_LABELS,
  type TextboxPhenomenon,
  type TextboxText,
} from "../../src/domain/textbox-text";
import { useRelease } from "../release/release-context";
import { useMirrorReading } from "../ui/mirror-reading";
import { useFullscreenFrame } from "../ui/shell/fullscreen";
import { CompletionScreen } from "../views/textbox/completion-screen";
import { FreeWritingScreen } from "../views/textbox/free-writing-screen";
import { GapWritingScreen } from "../views/textbox/gap-writing-screen";
import {
  LibraryScreen,
  type LibraryEntry,
} from "../views/textbox/library-screen";
import { MemorizeScreen } from "../views/textbox/memorize-screen";
import { TextDetailScreen } from "../views/textbox/text-detail-screen";
import { ReviewScreen } from "../views/textbox/review-screen";
import { EmptyState, Notice } from "../ui/primitives";
import { useTextbox, type TextboxRepository } from "./use-textbox";
import { useTextboxLayout } from "./use-textbox-layout";

type Run = {
  text: TextboxText;
  state: TextboxRunState;
  startedAt: string;
  /** Beginn der aktuellen Merkphase (Millisekunden). */
  memorizeStartedAt: number;
  /** Bestwert vor dieser Einheit, für „Neuer Bestwert!“. */
  previousBest: number | undefined;
};

const SAVE_ISSUE =
  "Die Übung konnte auf diesem Gerät nicht gespeichert werden. Du kannst trotzdem weiterüben.";

/**
 * Steuert die Textbox: Bibliothek, vier Runden mit Merken, Schreiben und
 * Kontrolle sowie das Speichern. Die Ansichten bekommen nur Props.
 */
export function TextboxApp({ repository }: { repository?: TextboxRepository }) {
  const store = useTextbox(repository);
  const wordStorageVisible = useRelease()["wortspeicher"];
  const params = useSearchParams();
  const query = params.toString();
  // Wörter aus dem Wortspeicher (Plan 2.22): Adressparameter, Zod-geprüft.
  const bridge = useMemo(() => {
    const search = new URLSearchParams(query);
    const words = parseWordsParam(search.get("woerter"));
    const collectionId = parseCollectionParam(search.get("sammlung"));
    return words.length > 0 || collectionId
      ? { words, collectionId }
      : undefined;
  }, [query]);
  const suggestions = useMemo(
    () =>
      bridge && bridge.words.length > 0
        ? rankTextsForWords(
            bridge.words,
            [...store.texts],
            bridge.collectionId,
          ).slice(0, 3)
        : [],
    [bridge, store.texts],
  );
  const initialPhenomenon = (
    Object.entries(PHENOMENON_TO_COLLECTION) as [TextboxPhenomenon, string][]
  ).find(([, collection]) => collection === bridge?.collectionId)?.[0];
  const { refresh, saveRound, complete, discard } = store;
  const [run, setRunState] = useState<Run | null>(null);
  const runRef = useRef<Run | null>(null);
  const completing = useRef(false);
  const [pendingId, setPendingId] = useState<string>();
  const [pendingExtra, setPendingExtra] = useState<readonly string[]>();
  // `?text=` (Übungskarte, L25-4) öffnet die Beschreibung des Textes; das Kind startet selbst.
  const [detailId, setDetailId] = useState<string | undefined>(() =>
    parseTextParam(params.get(PRACTICE_CARD_PARAMS.text)),
  );
  const [notice, setNotice] = useState<string>();
  const [tick, setTick] = useState(0);
  const { active: mirrored } = useMirrorReading();

  function setRun(next: Run | null) {
    runRef.current = next;
    setRunState(next);
  }

  // Während einer Übung ist die Navigation mobil weg (9f); am Desktop bleibt
  // sie im Heft (9d) und fehlt im Vollbild (9e).
  const [layout, chooseLayout] = useTextboxLayout();
  useFullscreenFrame(run !== null, layout === "vollbild" ? "all" : "mobile");

  const textId = run?.text.id;
  const phase = run?.state.phase;
  const tokens = useMemo(
    () => (run ? layoutText(run.text.text) : []),
    [run?.text.id], // eslint-disable-line react-hooks/exhaustive-deps -- der Text ändert sich nur mit der Id
  );
  const plan = useMemo(
    () =>
      run
        ? buildBlankingPlan(run.text, run.state.seed, run.state.extraTargets)
        : undefined,
    [run?.text.id, run?.state.seed, run?.state.extraTargets], // eslint-disable-line react-hooks/exhaustive-deps -- nur diese Werte bestimmen den Plan
  );

  const totalSeconds = run ? memorizeSeconds(run.text.difficulty) : 0;

  function endMemorize(ms: number) {
    const current = runRef.current;
    if (!current || current.state.phase !== "memorize") return;
    setRun({ ...current, state: finishMemorize(current.state, ms) });
  }

  // Der Takt läuft nur in der Merkphase; nach Ablauf geht es von selbst weiter.
  useEffect(() => {
    if (phase !== "memorize") return;
    const timer = window.setInterval(() => {
      const current = runRef.current;
      if (!current || current.state.phase !== "memorize") return;
      const limit = memorizeSeconds(current.text.difficulty) * 1000;
      const elapsed = Date.now() - current.memorizeStartedAt;
      if (elapsed >= limit) endMemorize(limit);
      else setTick(Date.now());
    }, 250);
    return () => window.clearInterval(timer);
  }, [phase, textId, run?.state.round]); // eslint-disable-line react-hooks/exhaustive-deps -- endMemorize liest nur den Ref

  // Fokus auf die Überschrift, wenn sich die Ansicht ändert (außer beim Schreiben).
  useEffect(() => {
    if (phase === "write") return;
    document.getElementById("textbox-title")?.focus({ preventScroll: true });
  }, [phase, textId, run?.state.round, store.status]);

  function begin(
    text: TextboxText,
    resumeFrom?: Parameters<typeof runFromSession>[0],
    extraTargets?: readonly string[],
  ) {
    setPendingId(undefined);
    setPendingExtra(undefined);
    setNotice(undefined);
    completing.current = false;
    setRun({
      text,
      state: resumeFrom
        ? runFromSession(resumeFrom)
        : startRun(text, crypto.randomUUID(), extraTargets?.slice()),
      startedAt: resumeFrom?.startedAt ?? new Date().toISOString(),
      memorizeStartedAt: Date.now(),
      previousBest: store.summaries.get(text.id)?.bestPercent,
    });
  }

  function onStart(id: string, extraTargets?: readonly string[]) {
    const text = store.texts.find((entry) => entry.id === id);
    if (!text) return;
    if (store.open.has(id)) {
      setPendingId(id);
      setPendingExtra(extraTargets);
    } else begin(text, undefined, extraTargets);
  }

  function onResume(id: string) {
    const text = store.texts.find((entry) => entry.id === id);
    const open = store.open.get(id);
    if (text && open) begin(text, open);
  }

  async function onRestart(id: string) {
    const text = store.texts.find((entry) => entry.id === id);
    const open = store.open.get(id);
    if (!text) return;
    try {
      if (open) await discard(open.id);
      await refresh();
    } catch {
      setNotice(SAVE_ISSUE);
    }
    begin(text, undefined, pendingExtra);
  }

  async function afterRound(current: Run, next: TextboxRunState) {
    const updated = { ...current, state: next };
    setRun(updated);
    try {
      await saveRound(
        sessionFromRun(next, current.text, {
          startedAt: current.startedAt,
          now: new Date().toISOString(),
        }),
      );
    } catch {
      setNotice(SAVE_ISSUE);
    }
  }

  function onSubmitRound(inputs: string[] | string, writingMs: number) {
    const current = runRef.current;
    if (!current || current.state.phase !== "write") return;
    void afterRound(
      current,
      submitRound(
        current.state,
        current.text,
        inputs,
        writingMs,
        new Date().toISOString(),
      ),
    );
  }

  async function onNext() {
    const current = runRef.current;
    if (!current || current.state.phase !== "review" || completing.current) {
      return;
    }
    const next = nextRound(current.state);
    if (next.phase !== "complete") {
      setRun({ ...current, state: next, memorizeStartedAt: Date.now() });
      return;
    }
    completing.current = true;
    try {
      await complete(
        sessionFromRun(next, current.text, {
          startedAt: current.startedAt,
          now: new Date().toISOString(),
        }),
      );
      setRun({ ...current, state: next });
      await refresh();
    } catch {
      completing.current = false;
      setNotice(
        "Das Ergebnis konnte nicht gespeichert werden. Bitte versuche es noch einmal.",
      );
    }
  }

  /**
   * „Runde wiederholen“: zurück zur Merkphase, beliebig oft. Die bisherigen
   * Versuche bleiben gespeichert; der neue wird beim Abgeben angehängt und ist
   * dann das Ergebnis der Runde.
   */
  function onRepeat() {
    const current = runRef.current;
    if (!current || current.state.phase !== "review") return;
    setRun({
      ...current,
      state: repeatRound(current.state),
      memorizeStartedAt: Date.now(),
    });
  }

  function showDetails(id: string) {
    setRun(null);
    setPendingId(undefined);
    setDetailId(id);
  }

  function practiceFromDetails(id: string) {
    setDetailId(undefined);
    onStart(id);
  }

  function backToLibrary() {
    setRun(null);
    setDetailId(undefined);
    setNotice(undefined);
    void refresh();
  }

  if (!run) {
    if (store.status === "loading") {
      return <p role="status">Texte werden geladen …</p>;
    }
    if (store.status === "unavailable") {
      return (
        <EmptyState title="Die Textbox ist gerade nicht verfügbar">
          Dein Gerät lässt das Speichern nicht zu. Lade die Seite neu oder
          probiere einen anderen Browser.
        </EmptyState>
      );
    }
    const detailText = store.texts.find((entry) => entry.id === detailId);
    if (detailText) {
      return (
        <TextDetailScreen
          text={detailText}
          summary={store.summaries.get(detailText.id)}
          onPractice={() => practiceFromDetails(detailText.id)}
          onBack={backToLibrary}
        />
      );
    }
    const entries: LibraryEntry[] = store.texts.map((text) => ({
      text,
      summary: store.summaries.get(text.id),
      open: store.open.get(text.id),
    }));
    return (
      <LibraryScreen
        entries={entries}
        pending={entries.find((entry) => entry.text.id === pendingId)}
        notice={notice}
        onStart={onStart}
        onResume={onResume}
        onRestart={(id) => void onRestart(id)}
        onCancelPending={() => setPendingId(undefined)}
        onDetails={showDetails}
        bridge={
          bridge && bridge.words.length > 0
            ? {
                total: bridge.words.length,
                suggestions: suggestions.map(({ text, matches }) => ({
                  text,
                  matches,
                })),
              }
            : undefined
        }
        initialPhenomenon={initialPhenomenon}
        onStartSuggested={(id, matches) => onStart(id, matches)}
      />
    );
  }

  const { state, text } = run;
  const frame = {
    layout,
    onToggleLayout: () =>
      chooseLayout(layout === "vollbild" ? "heft" : "vollbild"),
    textTitle: text.title,
    textMeta: `${TEXTBOX_DIFFICULTY_LABELS[text.difficulty]} · ${
      TEXTBOX_PHENOMENON_LABELS[text.phenomena[0]!]
    }`,
    onBack: backToLibrary,
  };
  const banner = notice ? <Notice tone="bad">{notice}</Notice> : null;

  if (state.phase === "memorize") {
    const elapsed = Math.max(0, tick - run.memorizeStartedAt);
    return (
      <>
        {banner}
        <MemorizeScreen
          {...frame}
          round={state.round}
          tokens={tokens}
          markedWords={state.round === 1 ? plan![0] : new Set()}
          secondsLeft={Math.max(0, totalSeconds - elapsed / 1000)}
          totalSeconds={totalSeconds}
          mirrored={mirrored}
          onReady={() => endMemorize(Date.now() - run.memorizeStartedAt)}
        />
      </>
    );
  }

  if (state.phase === "write") {
    return (
      <>
        {banner}
        {state.round === 4 ? (
          <FreeWritingScreen
            key={`${state.trainingId}-4`}
            {...frame}
            onSubmit={onSubmitRound}
          />
        ) : (
          <GapWritingScreen
            key={`${state.trainingId}-${state.round}`}
            {...frame}
            round={state.round}
            tokens={tokens}
            blanked={[...plan![state.round - 1]!].sort((a, b) => a - b)}
            onSubmit={onSubmitRound}
          />
        )}
      </>
    );
  }

  if (state.phase === "review") {
    return (
      <>
        {banner}
        <ReviewScreen
          {...frame}
          tokens={tokens}
          result={state.rounds[state.rounds.length - 1]!}
          onNext={() => void onNext()}
          onRepeat={onRepeat}
        />
      </>
    );
  }

  return (
    <>
      {banner}
      <CompletionScreen
        title={text.title}
        rounds={state.rounds}
        finalPercent={finalPercent(state) ?? 0}
        previousBest={run.previousBest}
        onAgain={() => begin(text)}
        onLibrary={backToLibrary}
        onHistory={() => showDetails(text.id)}
        errorWordsHref={
          wordStorageVisible
            ? buildLearningWordsLink(
                roundErrorWords(
                  state.rounds[3] ? latestAttempt(state.rounds[3]).words : [],
                ),
              )
            : undefined
        }
      />
    </>
  );
}
