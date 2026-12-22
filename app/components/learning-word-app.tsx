"use client";

import { currentStreak } from "../../src/domain/practice-streak";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ZodError } from "zod";
import { getLearningWordCollection } from "../../src/domain/german-learning-content";
import {
  LEARNING_WORD_STAGES,
  parseLearningWords,
  type LearningWordBlockSize,
  type LearningWordStage,
} from "../../src/domain/learning-word";
import { homophoneHint } from "../../src/domain/homophones";
import { rankTextsForWords } from "../../src/domain/textbox-progress";
import { TEXTBOX_DIFFICULTY_LABELS } from "../../src/domain/textbox-text";
import {
  isLearningArchiveWord,
  learningWordId,
  type LearningWordMode,
  type LearningWordProgress,
} from "../../src/domain/learning-word-progress";
import {
  buildTextboxLink,
  parseCollectionParam,
  parseHistoryParams,
  parseSourceParam,
  parseWordsParam,
} from "../../src/domain/practice-bridge";
import type { WordBoxView } from "../../src/domain/word-box";
import { missingVoiceMessage } from "../../src/speech/voices";
import {
  buildWordRoundSnapshot,
  wordRoundProgress,
  wordRoundSnapshotSchema,
} from "../../src/domain/word-round-snapshot";
import {
  advanceWordRound,
  applyHelp,
  continueAfterFeedback,
  currentBlock,
  finishMemorize,
  startWordRound,
  submitWordAnswer,
  wordRoundPercent,
  type WordRoundState,
} from "../../src/domain/word-round";
import {
  FEHLER_BOX_ID,
  boxCoverage,
  headlineForBox,
  recommendedStage,
  showsPracticedWordsOnly,
  summarizeWordBox,
  wordRoundComparison,
  wordsPracticedOnDay,
  type BoxCoverage,
  type WordRoundRecord,
} from "../../src/domain/word-store-progress";
import {
  PLAN_DONE_NOTICE,
  PLAN_FAILED_NOTICE,
  wantsDailyPlan,
} from "../lernen/plan-today";
import { useRelease } from "../release/release-context";
import { useRoundGuard } from "../ui/round-guard";
import { useRoundSnapshot } from "../ui/use-round-snapshot";
import { ResumeOffer } from "../views/shell/resume-offer";
import { ListenAnswer } from "../views/wortspeicher/listen-answer";
import { ButtonLink, EmptyState } from "../ui/primitives";
import { StudentPage } from "../ui/shell/student-page";
import { HistoryScreen } from "../views/wortspeicher/history-screen";
import { BoxEditorScreen } from "../views/wortspeicher/box-editor-screen";
import { CompletionScreen } from "../views/wortspeicher/completion-screen";
import {
  OverviewScreen,
  type WordBoxTile,
} from "../views/wortspeicher/overview-screen";
import { RoundScreen } from "../views/wortspeicher/round-screen";
import type { RoundSize } from "../views/wortspeicher/stage-copy";
import { useCardStage } from "./learning-word-card-stage";
import { StartSheet } from "../views/wortspeicher/start-sheet";
import {
  TEXTBOX_BOX_TITLE,
  TextboxWordsSheet,
} from "../views/wortspeicher/textbox-words-sheet";
import { WORD_STORE_WORKSHEET_PATH } from "./word-store-progress-section";
import { useHydrated } from "../ui/use-hydrated";
import { useSpeech } from "./use-speech";
import { useSpeechAhead } from "../ui/use-speech-ahead";
import { useWordStore, type WordStoreRepositories } from "./use-word-store";

const SAVE_ISSUE =
  "Dein Lernstand konnte gerade nicht vollständig gespeichert werden. Du kannst trotzdem weiterüben.";
const FALLIGE_ID = "faellig";
const TEXTBOX_ID = "textbox";
/** In der fälligen Wiederholung gibt es nur freien Abruf: Stufe 4 bis 6 (W-5). */
const FALLIGE_MIN_STAGE: LearningWordStage = 4;
const FALLIGE_STAGE_HINT =
  "In der Wiederholung schreibst du die Wörter aus dem Kopf.";
/** Wie lange „Richtig“ steht, bevor es automatisch weitergeht (Plan 3.3). */
const SUCCESS_MS = 650;

type Config = {
  stage: LearningWordStage;
  roundSize: RoundSize;
  blockSize: LearningWordBlockSize;
};

type Run = {
  state: WordRoundState;
  view: WordBoxView;
  config: Config;
  startedAt: string;
  /** Freie Runde mit genau den Fehlerwörtern der vorigen Runde. */
  retry?: true;
};

type Completion = {
  view: WordBoxView;
  config: Config;
  /** Die Runde war eine Wiederholung der Fehlerwörter; ihre Wörter bleiben fest. */
  retry?: true;
  stage: LearningWordStage;
  percent: number;
  results: WordRoundState["results"];
  /** Wörter der ganzen Wortbox; kleiner als die Runde heißt Stichprobe. */
  boxWordCount: number;
  /** Übungsmenge des lokalen Tages inklusive dieser Runde. */
  practicedToday: number;
  /** Box-Fortschritt inklusive dieser Runde; nur bei echten Wortboxen (W-10). */
  coverage?: BoxCoverage;
  /** Vergleich mit der letzten gleichen Runde, nur wenn sie besser war. */
  comparison?: string | undefined;
  notice?: string;
};

/** Nur echte Wortboxen zeigen den Box-Fortschritt, nicht „heute“, Textbox oder Fehlerwörter. */
function hasBoxCoverage(view: WordBoxView): boolean {
  return (
    view.kind === "fest" || view.kind === "eigen" || view.kind === "unterricht"
  );
}

/** Nur „Trainingswörter heute“ ist fällige Wiederholung, alles andere freies Üben. */
function modeOfBox(boxId: string): LearningWordMode {
  return boxId === FALLIGE_ID ? "due" : "free";
}

/** In „Trainingswörter heute“ sind die Stufen 1 bis 3 gesperrt. */
function lockedStage(boxId: string, stage: LearningWordStage) {
  return boxId === FALLIGE_ID && stage < FALLIGE_MIN_STAGE;
}

/** Nutzertaugliche Meldung; englische Validierungsfehler werden nicht gezeigt. */
function messageOf(error: unknown, fallback: string) {
  return error instanceof Error && !(error instanceof ZodError)
    ? error.message
    : fallback;
}

const VOICES_LOADING = "Stimmen werden geladen …";
const NO_VOICE = missingVoiceMessage("de-DE");
const VOICE_FAILED =
  "Die Stimme konnte nicht vorbereitet werden. Wähle eine andere Stufe oder versuche es noch einmal.";

/**
 * Steuert den Wortspeicher: Wortboxen, Startblatt, Runden und Ergebnis. Die
 * Ansichten bekommen nur Props; der Rundenverlauf liegt im Zustandsautomaten
 * `word-round`, die Speicherung in den Repositories.
 */
export function LearningWordApp({
  repositories,
}: {
  repositories?: WordStoreRepositories;
}) {
  const searchParams = useSearchParams();
  // ?heute=1 (Startseite „Weiterlernen“): „Fällige“ zeigt nur die Wörter der Portion.
  const wantsToday = wantsDailyPlan(searchParams);
  const store = useWordStore(repositories, { dailyPlan: wantsToday });
  const textboxVisible = useRelease()["textbox"];
  const hydrated = useHydrated();
  const speech = useSpeech("de-DE");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string>();
  const ready = hydrated && store.status === "ready";

  // Vorbelegung aus der Adresse: `?woerter=` öffnet das Blatt „Wörter aus der
  // Textbox“, `?sammlung=` das Startblatt der Wortbox. Es wird nichts gespeichert.
  const [bridgeWords] = useState(() =>
    parseWordsParam(searchParams.get("woerter")),
  );
  const [bridgeSource] = useState(() =>
    parseSourceParam(searchParams.get("quelle")),
  );
  const [historyId, setHistoryId] = useState<string | undefined>(() =>
    parseHistoryParams(searchParams),
  );
  const [bridgeOpen, setBridgeOpen] = useState(bridgeWords.length > 0);
  const [bridgeSaved, setBridgeSaved] = useState<string>();
  const [bridgeError, setBridgeError] = useState<string>();
  const [sheetId, setSheetId] = useState<string | undefined>(() =>
    bridgeWords.length === 0
      ? parseCollectionParam(searchParams.get("sammlung"))
      : undefined,
  );
  const [config, setConfig] = useState<Config>({
    stage: 1,
    roundSize: 10,
    blockSize: 3,
  });
  const [editorId, setEditorId] = useState<string>();
  const [run, setRunState] = useState<Run | null>(null);
  const [completion, setCompletion] = useState<Completion>();
  const [suggestion, setSuggestion] = useState<{
    forRound: string;
    title: string;
    difficulty: string;
    matches: number;
    total: number;
    href: string | undefined;
  }>();
  const [notice, setNotice] = useState<string>();
  /** Wörter der Portion, sobald „Fällige“ für `?heute=1` geöffnet wurde. */
  const [todayEntries, setTodayEntries] = useState<LearningWordProgress[]>();
  const [todayDone, setTodayDone] = useState(false);
  const todayHandled = useRef(false);
  const [editorNotice, setEditorNotice] = useState<string>();
  const [newBoxError, setNewBoxError] = useState<string>();
  const runRef = useRef<Run | null>(null);
  const finished = useRef(new Set<string>());
  /** Alle laufenden Speichervorgänge der Runde; der Abschluss wartet darauf. */
  const pendingWrites = useRef<Promise<unknown>>(Promise.resolve());
  const roundsRef = useRef<WordRoundRecord[]>([]);
  /** Zwischenstand der unterbrochenen Runde (C-001): „Weitermachen“ in der Übersicht. */
  const roundSnapshot = useRoundSnapshot(
    "wortspeicher",
    wordRoundSnapshotSchema,
  );
  const saveSnapshot = roundSnapshot.save;

  useEffect(() => {
    roundsRef.current = store.rounds;
  }, [store.rounds]);

  // Nach jedem Schritt der Runde den Zwischenstand halten, aber erst, wenn die
  // Antworten bis dahin in der Datenbank stehen: Er behauptet nie mehr als sie.
  useEffect(() => {
    if (!run) return;
    const content = buildWordRoundSnapshot({
      state: run.state,
      view: run.view,
      config: run.config,
      startedAt: run.startedAt,
      retry: run.retry,
    });
    if (!content) return;
    const progress = wordRoundProgress(run.state);
    pendingWrites.current = pendingWrites.current.then(() =>
      saveSnapshot({
        roundId: run.state.roundId,
        startedAt: run.startedAt,
        ...progress,
        state: content,
      }),
    );
  }, [run, saveSnapshot]);

  function setRun(next: Run | null) {
    runRef.current = next;
    setRunState(next);
  }

  const tempId = bridgeSource === "fehler" ? FEHLER_BOX_ID : TEXTBOX_ID;

  /** Einheitliche Sicht auf alle Wortboxen, auch die vorübergehenden. */
  function findView(
    id: string,
    dueEntries: readonly LearningWordProgress[] = todayEntries ?? store.due,
  ): WordBoxView | undefined {
    if (id === FALLIGE_ID) {
      return {
        id,
        kind: "faellig",
        title: "Trainingswörter heute",
        words: dueEntries.map((entry) => entry.word),
        editable: false,
      };
    }
    if (id === tempId) {
      return {
        id,
        kind: "textbox",
        title: bridgeSource === "fehler" ? "Fehlerwörter" : TEXTBOX_BOX_TITLE,
        words: bridgeWords,
        editable: false,
      };
    }
    return store.views.find((view) => view.id === id);
  }

  const progressByWord = useMemo(
    () => new Map(store.progress.map((entry) => [entry.id, entry])),
    [store.progress],
  );

  function lastStageOf(boxId: string): LearningWordStage | undefined {
    return store.rounds
      .filter((round) => round.boxId === boxId)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0]?.stage;
  }

  function openStart(
    requested: string,
    dueEntries: readonly LearningWordProgress[] = todayEntries ?? store.due,
  ) {
    const id = requested === TEXTBOX_ID ? tempId : requested;
    const view = findView(id, dueEntries);
    if (!view) return;
    // Vorauswahl: Stufe der letzten Runde. „Trainingswörter heute“ beginnt bei
    // Stufe 4, denn die Stufen 1 bis 3 sind dort gesperrt.
    let stage = lastStageOf(id) ?? 1;
    if (lockedStage(id, stage)) stage = FALLIGE_MIN_STAGE;
    // Ohne deutsche Stimme ist Stufe 6 nicht wählbar.
    if (stage === 6 && speech.hasVoice !== true) {
      stage = id === FALLIGE_ID ? FALLIGE_MIN_STAGE : 5;
    }
    setConfig((current) => ({ ...current, stage }));
    setStartError(undefined);
    setNotice(undefined);
    setSheetId(id);
  }

  // ?heute=1: Sobald die Portion geladen ist, öffnet „Fällige“ mit ihren Wörtern
  // das Startblatt. Ist nichts mehr offen, erscheint ein Hinweis.
  const todayStatus = store.todayPlan.status;
  const todayWords = store.todayPlan.words;
  useEffect(() => {
    if (!wantsToday || !hydrated || todayHandled.current) return;
    if (todayStatus === "loading" || todayStatus === "off") return;
    todayHandled.current = true;
    if (todayStatus === "failed") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- einmaliger Einstieg aus der Adresse
      setNotice(PLAN_FAILED_NOTICE);
    } else if (todayWords.length === 0) {
      setTodayDone(true);
    } else {
      setTodayEntries(todayWords);
      openStart(FALLIGE_ID, todayWords);
    }
  }, [wantsToday, hydrated, todayStatus, todayWords]); // eslint-disable-line react-hooks/exhaustive-deps -- läuft einmal, sobald die Portion da ist

  function openHistory(id: string) {
    setSheetId(undefined);
    setEditorId(undefined);
    setHistoryId(id);
  }

  function begin(view: WordBoxView, requested: Config, retry = false) {
    if (view.words.length === 0) return;
    // Auch bei veralteter Auswahl nie eine gesperrte Stufe starten.
    const chosen = lockedStage(view.id, requested.stage)
      ? { ...requested, stage: FALLIGE_MIN_STAGE }
      : requested;
    finished.current = new Set();
    setCompletion(undefined);
    setNotice(undefined);
    setSheetId(undefined);
    setHistoryId(undefined);
    setRun({
      state: startWordRound({
        roundId: crypto.randomUUID(),
        boxId: view.id,
        stage: chosen.stage,
        blockSize: chosen.blockSize,
        roundSize: chosen.roundSize,
        words: view.words,
        random: Math.random,
      }),
      view,
      config: chosen,
      startedAt: new Date().toISOString(),
      ...(retry ? { retry: true as const } : {}),
    });
  }

  /**
   * „Diese Wörter jetzt noch einmal üben“: genau die Fehlerwörter der Runde in
   * einer freien Runde (eigene Kennung, nicht „Trainingswörter heute“). Freies
   * Üben ändert keine Box (Regel W-1); ein Fehler macht das Wort wie sonst
   * spätestens morgen wieder dran.
   */
  function retryMissed(done: Completion) {
    const words = done.results
      .filter((entry) => !entry.firstTry)
      .map((entry) => entry.word);
    if (words.length === 0) return;
    const view: WordBoxView = {
      id: FEHLER_BOX_ID,
      kind: "textbox",
      title: "Fehlerwörter",
      words,
      editable: false,
    };
    begin(view, { ...done.config, roundSize: "all" }, true);
  }

  function onStartRound() {
    const view = sheetId ? findView(sheetId) : undefined;
    if (!view) return;
    if (config.stage !== 6) {
      begin(view, config);
      return;
    }
    // Stufe 6: Die Stimme muss vor dem ersten Wort vollständig bereit sein. Der
    // Aufruf steht direkt im Klick (Nutzergeste, die iOS für Ton verlangt).
    setStartError(undefined);
    setStarting(true);
    void speech.prepare().then((readiness) => {
      setStarting(false);
      if (readiness === "ready") begin(view, config);
      else setStartError(readiness === "no-voice" ? NO_VOICE : VOICE_FAILED);
    });
  }

  function enqueue(write: () => Promise<unknown>) {
    pendingWrites.current = pendingWrites.current
      .then(write)
      .catch(() => setNotice(SAVE_ISSUE));
  }

  function onSubmit(answer: string) {
    const current = runRef.current;
    // Doppeltes Absenden: nach der ersten Antwort ist die Phase nicht mehr „recall“.
    if (!current || current.state.phase !== "recall") return;
    let result: ReturnType<typeof submitWordAnswer>;
    try {
      result = submitWordAnswer(current.state, answer);
    } catch {
      return;
    }
    setRun({ ...current, state: result.state });
    // Nur die Runde aus „Trainingswörter heute“ ist fällige Wiederholung (W-5).
    const mode = modeOfBox(current.view.id);
    for (const attempt of result.attempts) {
      enqueue(() =>
        store.recordAttempt({
          mode,
          firstAttempt: attempt.firstAttempt,
          words: attempt.words,
          correct: attempt.correct,
          usedHelp: attempt.usedHelp,
          selfCorrected: attempt.selfCorrected,
          stage: attempt.stage,
          attemptId: attempt.attemptId,
          roundId: result.state.roundId,
        }),
      );
    }
  }

  async function finish(done: Run) {
    const { state, view, config: chosen } = done;
    // Ein doppelter Abschluss darf keine zweite Runde speichern.
    if (finished.current.has(state.roundId)) return;
    finished.current.add(state.roundId);

    const percent = wordRoundPercent(state.results);
    const finishedAt = new Date();
    // Übungsmenge des lokalen Tages: frühere Runden von heute plus diese Runde.
    const earlier = roundsRef.current.filter(({ id }) => id !== state.roundId);
    const practicedToday =
      wordsPracticedOnDay(earlier, finishedAt) + state.results.length;
    const record: WordRoundRecord = {
      id: state.roundId,
      boxId: view.id,
      boxTitle: view.title.slice(0, 60),
      stage: state.stage,
      ...(state.stage === 5 ? { blockSize: state.blockSize } : {}),
      startedAt: done.startedAt,
      completedAt: finishedAt.toISOString(),
      words: state.results.map((entry) => ({
        ...entry,
        word: entry.word.slice(0, 60),
      })),
      percent,
    };
    // Box-Fortschritt aus den gespeicherten Runden plus der gerade beendeten.
    const coverage = hasBoxCoverage(view)
      ? boxCoverage(view.words, [...earlier, record], view.id, state.stage)
      : undefined;
    const base: Completion = {
      view,
      config: chosen,
      ...(done.retry ? { retry: true as const } : {}),
      stage: state.stage,
      percent,
      results: state.results,
      boxWordCount: view.words.length,
      practicedToday,
      ...(coverage ? { coverage } : {}),
      comparison:
        coverage && !done.retry
          ? wordRoundComparison(record, earlier)
          : undefined,
    };
    setCompletion(base);

    await pendingWrites.current;
    try {
      await store.saveRound(record);
    } catch {
      setCompletion({ ...base, notice: SAVE_ISSUE });
    } finally {
      // Die Runde ist abgeschlossen: Es gibt nichts mehr fortzusetzen.
      roundSnapshot.clear();
    }
  }

  function onAdvance() {
    const current = runRef.current;
    if (
      !current ||
      current.state.phase !== "feedback" ||
      current.state.lastFeedback?.correct !== true
    ) {
      return;
    }
    const next = advanceWordRound(current.state);
    setRun({ ...current, state: next });
    if (next.phase === "complete") void finish({ ...current, state: next });
  }

  // Nach „Richtig“ geht es von selbst weiter.
  const phase = run?.state.phase;
  const justRight = run?.state.lastFeedback?.correct === true;
  const attemptCount = run?.state.blockAttempts;
  const blockIndex = run?.state.index;
  useEffect(() => {
    if (phase !== "feedback" || !justRight) return;
    const timer = window.setTimeout(() => onAdvance(), SUCCESS_MS);
    return () => window.clearTimeout(timer);
  }, [phase, justRight, attemptCount, blockIndex]); // eslint-disable-line react-hooks/exhaustive-deps -- onAdvance liest nur den Ref

  // Stufe 6: Jedes Wort wird beim Erscheinen einmal gesprochen, nach einem
  // Fehler beim erneuten Schreiben wieder.
  const runStage = run?.state.stage;
  const listenWord =
    run && phase === "recall" && runStage === 6
      ? (currentBlock(run.state)[0] ?? "")
      : "";
  const roundKey = run?.state.roundId;
  // Das aktuelle und die nächsten zwei Wörter vorab erzeugen.
  const aheadWords =
    run && runStage === 6
      ? run.state.blocks
          .slice(run.state.index, run.state.index + 3)
          .map((block) => block[0] ?? "")
      : [];
  useSpeechAhead(aheadWords, "de-DE");
  const { say, stop } = speech;
  useEffect(() => {
    if (listenWord) void say(listenWord);
  }, [listenWord, roundKey, blockIndex, attemptCount, say]);

  async function leaveRound() {
    stop();
    setRun(null);
    setCompletion(undefined);
    await pendingWrites.current;
    await store.refresh();
  }

  // Logo, Leiste und Zurück-Geste fragen nach; „Beenden“ lässt den Zwischenstand stehen.
  const requestLeave = useRoundGuard({
    active: run !== null && run.state.phase !== "complete",
    onLeave: () => void leaveRound(),
  });

  /** „Weitermachen“: die unterbrochene Runde dort aufnehmen, wo sie stand. */
  function resumeRound() {
    const saved = roundSnapshot.snapshot?.state;
    if (!saved) return;
    const resume = () => {
      finished.current = new Set();
      setCompletion(undefined);
      setNotice(undefined);
      setSheetId(undefined);
      setHistoryId(undefined);
      setRun({
        state: saved.state,
        view: saved.view,
        config: saved.config,
        startedAt: saved.startedAt,
        ...(saved.retry ? { retry: true as const } : {}),
      });
    };
    if (saved.state.stage !== 6) return resume();
    // Wie beim Start: Die Stimme muss vor dem ersten Wort bereit sein.
    setStarting(true);
    void speech.prepare().then((readiness) => {
      setStarting(false);
      if (readiness === "ready") resume();
      else setNotice(readiness === "no-voice" ? NO_VOICE : VOICE_FAILED);
    });
  }

  // ---- Wortlisten ----
  async function guard(action: () => Promise<unknown>, fallback: string) {
    setEditorNotice(undefined);
    try {
      await action();
    } catch (error) {
      setEditorNotice(messageOf(error, fallback));
    }
  }

  async function createBox(title: string) {
    setNewBoxError(undefined);
    try {
      const box = await store.createBox(title);
      setEditorNotice(undefined);
      setEditorId(box.id);
    } catch (error) {
      setNewBoxError(
        messageOf(error, "Die Wortbox konnte nicht angelegt werden."),
      );
    }
  }

  async function addWords(id: string, text: string) {
    await guard(async () => {
      const words = parseLearningWords(text);
      const result = await store.addWords(id, words);
      if (result.skipped.length > 0) {
        setEditorNotice(
          `${result.skipped.length} ${result.skipped.length === 1 ? "Eintrag konnte" : "Einträge konnten"} nicht hinzugefügt werden (zu lang oder die Wortbox ist voll).`,
        );
      } else if (result.added.length === 0) {
        setEditorNotice("Diese Wörter stehen schon in der Wortbox.");
      }
    }, "Das Wort konnte nicht hinzugefügt werden.");
  }

  async function copyCollection(id: string) {
    await guard(async () => {
      const box = await store.copyCollection(id);
      setEditorId(box.id);
      setEditorNotice(
        `Die Kopie ‚${box.title}‘ ist jetzt eine eigene Wortbox.`,
      );
    }, "Die Wortbox konnte nicht kopiert werden.");
  }

  async function removeBox(id: string) {
    await guard(async () => {
      await store.removeBox(id);
      setEditorId(undefined);
    }, "Die Wortbox konnte nicht gelöscht werden.");
  }

  async function saveBridgeWords(target: { boxId?: string; title: string }) {
    setBridgeError(undefined);
    setBridgeSaved(undefined);
    try {
      if (target.boxId) {
        const result = await store.addWordsFrom(
          target.boxId,
          bridgeWords,
          "textbox",
        );
        if (result.skipped.length > 0) {
          setBridgeError(
            "Nicht alle Wörter passten in die Wortbox. Sie ist voll oder ein Wort ist zu lang.",
          );
        }
      } else {
        await store.createBox(target.title, bridgeWords, "textbox");
      }
      setBridgeSaved(target.title);
    } catch (error) {
      setBridgeError(
        messageOf(error, "Die Wörter konnten nicht gespeichert werden."),
      );
    }
  }

  // Textvorschlag nach der Runde: Die Textbibliothek wird erst jetzt geladen,
  // damit die Übersicht klein bleibt.
  const completedRound = completion?.view.id;
  const completedWords = completion?.results;
  const completionRef = completion;
  useEffect(() => {
    if (!textboxVisible || !completionRef) return;
    let active = true;
    const words = completionRef.results.map((entry) => entry.word);
    const key = completionRef.results.map((entry) => entry.word).join("|");
    void import("../../src/domain/textbox-library").then(
      ({ TEXTBOX_TEXTS }) => {
        if (!active) return;
        const collectionId =
          completionRef.view.kind === "fest"
            ? completionRef.view.id
            : undefined;
        const best = rankTextsForWords(
          words,
          [...TEXTBOX_TEXTS],
          collectionId,
        )[0];
        setSuggestion(
          best
            ? {
                forRound: key,
                title: best.text.title,
                difficulty: TEXTBOX_DIFFICULTY_LABELS[best.text.difficulty],
                matches: best.matches.length,
                total: words.length,
                href: buildTextboxLink(words, collectionId),
              }
            : {
                forRound: key,
                title: "",
                difficulty: "",
                matches: 0,
                total: 0,
                href: undefined,
              },
        );
      },
    );
    return () => {
      active = false;
    };
  }, [textboxVisible, completedRound, completedWords]); // eslint-disable-line react-hooks/exhaustive-deps -- nur der Abschluss löst den Vorschlag aus

  // Fokus auf die Überschrift, wenn sich die Ansicht ändert.
  const screenKey = run
    ? "round"
    : completion
      ? "done"
      : (editorId ?? "overview");
  useEffect(() => {
    if (screenKey === "round") return;
    document
      .getElementById("wortspeicher-title")
      ?.focus({ preventScroll: true });
  }, [screenKey, store.status]);

  // ---- Darstellung ----
  /** Letzte Runde der Wortbox; bei Fehlerwörtern ohne Prozentwert (W-10, W-12). */
  function headlineOf(view: WordBoxView): WordBoxTile["headline"] {
    const headline = headlineForBox(summarizeWordBox(view.id, store.rounds));
    if (!headline) return undefined;
    const { stage, practicedWords } = headline;
    if (showsPracticedWordsOnly(view.id) || !hasBoxCoverage(view)) {
      return { stage, practicedWords };
    }
    return {
      stage,
      practicedWords,
      coverage: boxCoverage(view.words, store.rounds, view.id, stage),
    };
  }

  const tiles: WordBoxTile[] = store.views.map((view) => {
    const secure = view.words.filter(
      (word) => (progressByWord.get(learningWordId(word))?.box ?? 0) >= 3,
    ).length;
    return {
      id: view.id,
      title: view.title,
      kind:
        view.kind === "eigen" || view.kind === "unterricht"
          ? view.kind
          : "fest",
      examples: view.words.slice(0, 3),
      total: view.words.length,
      secure,
      bank: view.bank,
      headline: headlineOf(view),
    };
  });

  // Die vorübergehende Wortbox heißt „textbox“ bzw. „fehler“, je nach Herkunft.
  const sheetView = sheetId ? findView(sheetId) : undefined;
  const sheetSummary = sheetView
    ? summarizeWordBox(sheetView.id, store.rounds)
    : undefined;
  const recommended = sheetView
    ? recommendedStage(sheetView.words, store.progress)
    : undefined;
  const collection = sheetView
    ? getLearningWordCollection(sheetView.id)
    : undefined;

  function stageHint(boxId: string, stage: LearningWordStage) {
    if (lockedStage(boxId, stage)) return FALLIGE_STAGE_HINT;
    if (stage !== 6 || speech.hasVoice === true) return undefined;
    return speech.hasVoice === undefined ? VOICES_LOADING : NO_VOICE;
  }
  const cardStage = useCardStage({
    search: searchParams,
    sheetId: sheetView?.id,
    blocked: (stage) => stageHint(sheetView?.id ?? "", stage),
    waiting: (stage) => stage === 6 && speech.hasVoice === undefined,
    onStage: (stage) => setConfig((current) => ({ ...current, stage })),
  });

  let body;
  if (store.status === "unavailable") {
    body = (
      <EmptyState title="Der Wortspeicher ist gerade nicht verfügbar">
        Dein Gerät lässt das Speichern nicht zu. Lade die Seite neu oder
        probiere einen anderen Browser.
      </EmptyState>
    );
  } else if (run && run.state.phase !== "complete") {
    const { state, view } = run;
    const roundPhase = state.phase === "complete" ? "recall" : state.phase;
    body = (
      <RoundScreen
        key={`${state.roundId}:${state.index}:${state.blockAttempts}`}
        title={view.title}
        stage={state.stage}
        index={state.index}
        total={state.blocks.length}
        phase={roundPhase}
        block={currentBlock(state)}
        usedHelp={state.usedHelp}
        streak={currentStreak(state.results.map((entry) => entry.firstTry))}
        feedback={state.lastFeedback}
        listen={
          state.stage === 6 ? (
            <ListenAnswer
              speaking={speech.speaking}
              meaning={homophoneHint(currentBlock(state)[0] ?? "")}
              onListen={() => void speech.say(currentBlock(state)[0] ?? "")}
            />
          ) : undefined
        }
        onBack={requestLeave}
        onFinishMemorize={() => {
          const current = runRef.current;
          if (current?.state.phase === "memorize") {
            setRun({ ...current, state: finishMemorize(current.state) });
          }
        }}
        onHelp={() => {
          const current = runRef.current;
          if (current?.state.phase === "recall") {
            setRun({ ...current, state: applyHelp(current.state) });
          }
        }}
        onSubmit={onSubmit}
        onRetry={() => {
          const current = runRef.current;
          if (
            current?.state.phase === "feedback" &&
            current.state.lastFeedback?.correct === false
          ) {
            setRun({ ...current, state: continueAfterFeedback(current.state) });
          }
        }}
      />
    );
  } else if (completion) {
    const words = completion.results.map((entry) => entry.word);
    const key = words.join("|");
    const best =
      suggestion && suggestion.forRound === key && suggestion.href
        ? suggestion
        : undefined;
    body = (
      <CompletionScreen
        title={completion.view.title}
        stage={completion.stage}
        percent={completion.percent}
        results={completion.results}
        boxWordCount={completion.boxWordCount}
        practicedToday={completion.practicedToday}
        mode={modeOfBox(completion.view.id)}
        percentless={showsPracticedWordsOnly(completion.view.id)}
        coverage={completion.coverage}
        comparison={completion.comparison}
        notice={completion.notice ?? notice}
        textSuggestion={
          best ? (
            <section
              className="ui-card ui-card--pad ui-stack"
              aria-label="Passender Text"
            >
              <p className="ui-eyebrow">Passender Text in der Textbox</p>
              <p className="ui-h-section">{best.title}</p>
              <p className="ui-small ui-muted">
                {best.difficulty} · enthält {best.matches} deiner {best.total}{" "}
                Wörter
              </p>
              <ButtonLink variant="gold" href={best.href!}>
                Text üben
              </ButtonLink>
            </section>
          ) : undefined
        }
        textboxHref={
          !best && textboxVisible && words.length > 0
            ? buildTextboxLink(
                words,
                completion.view.kind === "fest"
                  ? completion.view.id
                  : undefined,
              )
            : undefined
        }
        onAgain={() => {
          // Eine Wiederholung der Fehlerwörter behält ihre Wörter.
          const view = completion.retry
            ? completion.view
            : (findView(completion.view.id) ?? completion.view);
          begin(view, completion.config, completion.retry === true);
        }}
        onRetryMissed={() => retryMissed(completion)}
        onHistory={() => {
          const id = completion.view.id;
          setRun(null);
          setCompletion(undefined);
          void store.refresh();
          openHistory(id);
        }}
        onOtherStage={() => {
          const id = completion.view.id;
          setConfig(completion.config);
          setRun(null);
          setCompletion(undefined);
          void store.refresh();
          setSheetId(id);
        }}
      />
    );
  } else if (historyId && findView(historyId)) {
    const view = findView(historyId)!;
    const boxRounds = store.rounds.filter((round) => round.boxId === view.id);
    body = (
      <HistoryScreen
        key={view.id}
        title={view.title}
        summary={summarizeWordBox(view.id, store.rounds)}
        rounds={boxRounds}
        initialStage={lastStageOf(view.id) ?? 1}
        percentless={showsPracticedWordsOnly(view.id)}
        worksheetHref={WORD_STORE_WORKSHEET_PATH}
        onPractice={(stage) => {
          setHistoryId(undefined);
          openStart(view.id);
          setConfig((current) => ({
            ...current,
            stage: lockedStage(view.id, stage) ? FALLIGE_MIN_STAGE : stage,
          }));
        }}
        onBack={() => setHistoryId(undefined)}
      />
    );
  } else if (editorId && findView(editorId)) {
    const view = findView(editorId)!;
    const kind =
      view.kind === "eigen" || view.kind === "unterricht" ? view.kind : "fest";
    body = (
      <BoxEditorScreen
        key={view.id}
        title={view.title}
        kind={kind}
        words={view.words}
        notice={editorNotice}
        ready={ready}
        onBack={() => {
          setEditorId(undefined);
          setEditorNotice(undefined);
        }}
        onRenameBox={(title) =>
          void guard(
            () => store.renameBox(view.id, title),
            "Der Titel konnte nicht geändert werden.",
          )
        }
        onAddWords={(text) => void addWords(view.id, text)}
        onRenameWord={(from, to) =>
          void guard(
            () => store.renameWord(view.id, from, to),
            "Das Wort konnte nicht geändert werden.",
          )
        }
        onRemoveWord={(word) =>
          void guard(
            () => store.removeWord(view.id, word),
            "Das Wort konnte nicht gelöscht werden.",
          )
        }
        onRemoveBox={() => void removeBox(view.id)}
        onCopy={() => void copyCollection(view.id)}
      />
    );
  } else {
    body = (
      <OverviewScreen
        tiles={tiles}
        dueCount={store.due.length}
        notice={notice ?? (todayDone ? PLAN_DONE_NOTICE : undefined)}
        noticeTone={notice || !todayDone ? "bad" : "good"}
        ready={ready}
        newBoxError={newBoxError}
        onStart={openStart}
        onMenu={(id) => {
          setEditorNotice(undefined);
          setEditorId(id);
        }}
        onCreate={createBox}
        onMixed={() => openStart(FALLIGE_ID)}
        worksheetHref={WORD_STORE_WORKSHEET_PATH}
        resumeOffer={
          roundSnapshot.snapshot ? (
            <ResumeOffer
              detail={`${roundSnapshot.snapshot.state.view.title} · Stufe ${roundSnapshot.snapshot.state.state.stage}`}
              done={roundSnapshot.snapshot.done}
              total={roundSnapshot.snapshot.total}
              busy={starting}
              onResume={resumeRound}
              onDiscard={roundSnapshot.clear}
            />
          ) : undefined
        }
      />
    );
  }

  return (
    <StudentPage activePath="/frei/german/lernwoerter">
      {body}
      {sheetView && !run ? (
        <StartSheet
          title={sheetView.title}
          strategy={sheetView.strategy ?? collection?.strategy}
          detail={collection?.detail}
          wordCount={sheetView.words.length}
          archiveWords={
            sheetView.id === FALLIGE_ID
              ? (todayEntries ?? store.due)
                  .filter(isLearningArchiveWord)
                  .map((entry) => entry.word)
              : undefined
          }
          stages={LEARNING_WORD_STAGES.map((stage) => {
            const locked = lockedStage(sheetView.id, stage);
            const last = sheetSummary?.[stage];
            return {
              stage,
              last:
                last?.lastPercent === undefined
                  ? undefined
                  : showsPracticedWordsOnly(sheetView.id)
                    ? { words: last.lastWords ?? 0 }
                    : hasBoxCoverage(sheetView)
                      ? {
                          mastered: boxCoverage(
                            sheetView.words,
                            store.rounds,
                            sheetView.id,
                            stage,
                          ).mastered,
                        }
                      : { percent: last.lastPercent },
              recommended: recommended === stage && !locked,
              disabledHint: stageHint(sheetView.id, stage),
            };
          })}
          starting={starting}
          error={startError}
          hint={cardStage.hint}
          onHistory={() => openHistory(sheetView.id)}
          stage={config.stage}
          roundSize={config.roundSize}
          blockSize={config.blockSize}
          onStage={(stage) => setConfig((current) => ({ ...current, stage }))}
          onRoundSize={(roundSize) =>
            setConfig((current) => ({ ...current, roundSize }))
          }
          onBlockSize={(blockSize) =>
            setConfig((current) => ({ ...current, blockSize }))
          }
          onStart={onStartRound}
          onClose={() => setSheetId(undefined)}
        />
      ) : null}
      {bridgeOpen && !run && !sheetView ? (
        <TextboxWordsSheet
          words={bridgeWords}
          source={bridgeSource}
          ownBoxes={store.ownBoxes
            .filter((box) => box.kind === "eigen")
            .map((box) => ({ id: box.id, title: box.title }))}
          error={bridgeError}
          saved={bridgeSaved}
          onPractice={() => {
            setBridgeOpen(false);
            openStart(TEXTBOX_ID);
          }}
          onSave={(target) => void saveBridgeWords(target)}
          onClose={() => setBridgeOpen(false)}
        />
      ) : null}
    </StudentPage>
  );
}
