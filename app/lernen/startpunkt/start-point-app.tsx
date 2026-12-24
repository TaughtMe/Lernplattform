"use client";

import { useMemo, useState } from "react";
import { useSpeech } from "../../components/use-speech";
import { useSpeechAhead } from "../../ui/use-speech-ahead";
import { exerciseCardHref } from "../../../src/domain/exercise-card";
import { buildLearningWordPattern } from "../../../src/domain/learning-word";
import { spokenMathTask } from "../../../src/domain/mental-math";
import {
  buildMathStartPoint,
  buildSpellingStartPoint,
  isMathAnswerCorrect,
  mathSuggestion,
  rateSpellingAnswer,
  spellingSuggestion,
  startPointProgress,
  type MathStartTask,
  type SpellingTask,
  type StartPointAnswer,
  type StartPointTask,
} from "../../../src/domain/start-point";
import {
  LEVEL_CLEAN_NEEDED,
  LEVEL_WINDOW,
  START_POINT_ROUND_PREFIX,
  levelPosition,
  levelPracticeHref,
  levelTitle,
  mathProbe,
  nextLevelId,
  probeResult,
  spellingProbe,
  type PracticeLevel,
} from "../../../src/domain/practice-level";
import type { PracticeLevelState } from "../../../src/storage/practice-level";
import { parseClockParam } from "../../../src/domain/practice-clock";
import { createStartPointRepository } from "../../../src/storage/start-point";
import { NO_SPEECH_MESSAGE } from "../../../src/speech/speaker";
import { missingVoiceMessage } from "../../../src/speech/voices";
import { Button } from "../../ui/primitives";
import { STAGE_COPY } from "../../views/wortspeicher/stage-copy";
import {
  StartPointScreen,
  type StartPointChoice,
} from "../../views/diagnostik/start-point-screen";
import {
  usePracticeLevels,
  type PracticeLevelStore,
} from "./use-practice-levels";

const CHOICES: readonly StartPointChoice[] = [
  {
    id: "spelling",
    title: "Rechtschreibung",
    detail:
      "Du schreibst ein paar Wörter auf. Wir sagen dir, welche Wortbox gut passt.",
  },
  {
    id: "math",
    title: "Kopfrechnen",
    detail: "Du rechnest ein paar Aufgaben. Wir sagen dir, wo du gut anfängst.",
  },
];

const SAVE_ISSUE =
  "Deine Antwort konnte gerade nicht gespeichert werden. Du kannst trotzdem weitermachen.";

const LOOK_FIRST = "Darum siehst du das Wort zuerst. Danach fehlen Buchstaben.";

const CASE_HINT = "Denke noch daran: Nomen schreibst du groß.";

const MATH_INSTRUCTION = "Rechne im Kopf und schreibe das Ergebnis auf.";

const PROBE_TITLE = "Zwei Aufgaben vom nächsten Schritt";

/** Zwei Probeaufgaben des nächsten Schritts (Entscheidung 106). */
type Probe = { from: PracticeLevel; to: string };

type RunExtras = {
  probe?: Probe | undefined;
  /** Nach dem Ende: der Schritt, der jetzt gemerkt ist. */
  saved?: PracticeLevel | undefined;
};

type SpellingRun = RunExtras & {
  subject: "spelling";
  roundId: string;
  /** Wort hören (Stufe 6); sonst als Lückenwort (Stufe 3). */
  listening: boolean;
  /** Warum nicht gehört wird (keine lokale Stimme); sonst leer. */
  voiceNotice?: string | undefined;
  /** Ohne Stimme: Das aktuelle Wort ist angesehen und verdeckt. */
  covered: boolean;
  /** Mindestens ein Wort war nur in der Groß- und Kleinschreibung anders. */
  caseSlip: boolean;
  tasks: StartPointTask<SpellingTask>[];
  answers: StartPointAnswer[];
};

type MathRun = RunExtras & {
  subject: "math";
  roundId: string;
  tasks: StartPointTask<MathStartTask>[];
  answers: StartPointAnswer[];
};

type Repository = Pick<
  ReturnType<typeof createStartPointRepository>,
  "recordSpelling" | "recordMath"
>;

/** Hängt `?uhr=` (Üben mit Uhr, L25-1) an die Adresse der Übung. */
function withClock(href: string, minutes: number | undefined) {
  if (minutes === undefined) return href;
  return `${href}${href.includes("?") ? "&" : "?"}uhr=${minutes}`;
}

/** Stand auf der Auswahlseite: wie weit es bis zum nächsten Schritt ist. */
function levelStatus({ level, progress }: PracticeLevelState) {
  if (!nextLevelId(level)) return "Das ist der letzte Schritt. Stark!";
  if (progress.ready) {
    return `${progress.clean} von deinen letzten ${LEVEL_WINDOW} Aufgaben waren auf Anhieb richtig. Zwei Aufgaben zeigen, ob der nächste Schritt passt.`;
  }
  const goal =
    level.id === "spelling"
      ? `Schreibe hier ${LEVEL_WINDOW} verschiedene Wörter aus dem Kopf oder nach dem Hören.`
      : `Rechne hier ${LEVEL_WINDOW} Aufgaben.`;
  const now =
    progress.counted > 0
      ? ` Bisher auf Anhieb richtig: ${progress.clean} von ${progress.counted}.`
      : "";
  return `${goal} Sind ${LEVEL_CLEAN_NEEDED} auf Anhieb richtig, geht es weiter.${now}`;
}

/** Stand der Aufgabenfolge: Startpunkt nach seiner Regel, Probe der Reihe nach. */
function runProgress<Payload>(run: {
  tasks: StartPointTask<Payload>[];
  answers: StartPointAnswer[];
  probe?: Probe | undefined;
}) {
  if (!run.probe) return startPointProgress(run.tasks, run.answers);
  const answered = run.answers.length;
  const correct = run.answers.filter((answer) => answer.correct).length;
  const next = run.tasks[answered];
  return next && probeResult(run.answers, run.tasks.length) === "running"
    ? ({ status: "running", answered, correct, next } as const)
    : ({ status: "finished", answered, correct } as const);
}

/** Was gelang, zuerst (I31-8). */
function successLine(correct: number) {
  if (correct === 0) return "Gut, dass du es probiert hast.";
  return correct === 1
    ? "Eine Aufgabe hast du richtig gelöst."
    : `${correct} Aufgaben hast du richtig gelöst.`;
}

/** Das Lückenwort, vorlesbar: aus „H_nd“ wird „H, Lücke, n, d“. */
function spokenPattern(pattern: string) {
  return Array.from(pattern)
    .map((letter) => (letter === "_" ? "Lücke" : letter))
    .join(", ");
}

/**
 * Container für „Wir suchen deinen Startpunkt“: baut die Aufgabenfolge, nimmt
 * die Antworten an, speichert sie als gewöhnliche Lernereignisse und zeigt am
 * Ende den Vorschlag. „Los geht's“ öffnet die Übung schon eingestellt
 * (L25-2); das Kind startet die Runde dort selbst.
 */
export function StartPointApp({
  repository,
  levelRepository,
}: {
  repository?: Repository | undefined;
  /** Für Tests: gemerkter Startpunkt. */
  levelRepository?: PracticeLevelStore | undefined;
}) {
  const {
    levels,
    refresh,
    store: levelStore,
  } = usePracticeLevels(levelRepository);
  const store = useMemo(
    () => repository ?? createStartPointRepository(),
    [repository],
  );
  const speech = useSpeech("de-DE");
  // Üben mit Uhr: Die Uhr startet erst in der eingestellten Übung.
  const [clockMinutes] = useState(() =>
    typeof window === "undefined"
      ? undefined
      : parseClockParam(new URLSearchParams(window.location.search).get("uhr")),
  );
  const [spelling, setSpelling] = useState<SpellingRun>();
  const [math, setMath] = useState<MathRun>();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [saveIssue, setSaveIssue] = useState<string>();
  // Das aktuelle Wort vorab erzeugen: „Anhören“ spielt dann ohne Wartezeit.
  const spellingNext = spelling ? runProgress(spelling) : undefined;
  useSpeechAhead(
    spellingNext?.status === "running" && spelling?.listening
      ? [spellingNext.next.payload.word]
      : [],
    "de-DE",
  );

  function reset() {
    setSpelling(undefined);
    setMath(undefined);
    setValue("");
    setSaveIssue(undefined);
  }

  function backToChoice() {
    reset();
    void refresh();
  }

  function startProbe(id: StartPointChoice["id"]) {
    const from = levels[id]?.level;
    const to = from && nextLevelId(from);
    if (from && to) start(id, { from, to });
  }

  function start(id: StartPointChoice["id"], probe?: Probe) {
    reset();
    const roundId = `${START_POINT_ROUND_PREFIX}${probe ? "probe-" : ""}${id}-${crypto.randomUUID()}`;
    if (id === "math") {
      setMath({
        subject: "math",
        roundId,
        probe,
        tasks: probe
          ? mathProbe(probe.to).map((task, index) => ({
              id: `probe:${index}`,
              level: 0,
              payload: { task, levelId: probe.to },
            }))
          : buildMathStartPoint(),
        answers: [],
      });
      return;
    }
    // Das Vorbereiten der Stimme gehört in den Klick.
    void speech.prepare().then((readiness) =>
      setSpelling({
        subject: "spelling",
        roundId,
        listening: readiness === "ready",
        // Ohne lokale Stimme wird es ein Lückenwort, aber nicht still (B-012).
        voiceNotice:
          readiness === "ready"
            ? undefined
            : readiness === "no-voice"
              ? `${missingVoiceMessage("de-DE")} ${LOOK_FIRST}`
              : `${NO_SPEECH_MESSAGE} ${LOOK_FIRST}`,
        covered: false,
        caseSlip: false,
        probe,
        tasks: probe
          ? spellingProbe(probe.to).map((word, index) => ({
              id: `probe:${index}`,
              level: 0,
              payload: { word, collectionId: probe.to },
            }))
          : buildSpellingStartPoint(),
        answers: [],
      }),
    );
  }

  /**
   * Speichert die Antwort und nach der letzten Aufgabe den Schritt; ein Fehler
   * dabei bricht den Einstieg nicht ab.
   */
  async function save(
    write: () => Promise<unknown>,
    settle: () => Promise<PracticeLevel | undefined>,
  ) {
    setBusy(true);
    setSaveIssue(undefined);
    let saved: PracticeLevel | undefined;
    try {
      await write();
    } catch {
      setSaveIssue(SAVE_ISSUE);
    }
    try {
      saved = await settle();
    } catch {
      setSaveIssue(SAVE_ISSUE);
    }
    setValue("");
    setBusy(false);
    return saved;
  }

  /** Merkt nach der letzten Antwort den Startpunkt oder das Ergebnis der Probe. */
  async function settleRun(run: SpellingRun | MathRun) {
    if (run.probe) {
      const result = probeResult(run.answers, run.tasks.length);
      if (result === "running") return undefined;
      return levelStore.saveProbe({
        from: run.probe.from,
        passed: result === "passed",
      });
    }
    if (run.subject === "math") {
      const found = mathSuggestion(run.tasks, run.answers);
      return found
        ? levelStore.saveStartPoint({ id: "math", levelId: found.levelId })
        : undefined;
    }
    const found = spellingSuggestion(run.tasks, run.answers);
    return found
      ? levelStore.saveStartPoint({
          id: "spelling",
          levelId: found.collectionId,
          stage: found.stage,
        })
      : undefined;
  }

  /** Ergebnis der Probe: aufrücken oder ohne Tadel weiterüben. */
  function probeScreen(run: SpellingRun | MathRun, probe: Probe) {
    const solved = probeResult(run.answers, run.tasks.length) === "passed";
    // Gemerkt gilt, was der Speicher liefert; sonst das Ergebnis selbst.
    const level: PracticeLevel =
      run.saved ??
      (solved
        ? { ...probe.from, levelId: probe.to, stage: undefined }
        : probe.from);
    const passed = levelPosition(level) > levelPosition(probe.from);
    return (
      <StartPointScreen
        phase="result"
        eyebrow={passed ? "Nächster Schritt geschafft" : "Gut probiert"}
        title={levelTitle(run.subject, level.levelId)}
        detail={
          passed
            ? "Beide Aufgaben waren richtig. Ab jetzt übst du hier weiter."
            : `„${levelTitle(run.subject, probe.to)}“ kommt später. Übe hier noch ein bisschen, dann probierst du es wieder.`
        }
        hint="Du entscheidest, womit du übst. Was noch nicht geklappt hat, kommt bald noch einmal."
        saveIssue={saveIssue}
        startHref={withClock(levelPracticeHref(level), clockMinutes)}
        startLabel="Los geht's"
        otherHref={withClock(
          run.subject === "spelling"
            ? "/frei/german/lernwoerter"
            : "/frei/mathematics",
          clockMinutes,
        )}
        repeatLabel="Zur Übersicht"
        onRepeat={backToChoice}
      />
    );
  }

  /** Ein schwächerer neuer Startpunkt stuft nicht zurück; das steht dann da. */
  function keptLine(saved: PracticeLevel | undefined, foundId?: string) {
    if (!saved || !foundId) return "";
    return levelPosition(saved) >
      levelPosition({ id: saved.id, levelId: foundId })
      ? `Gemerkt bleibt „${levelTitle(saved.id, saved.levelId)}“, das hast du schon geschafft.`
      : "";
  }

  async function submitSpelling(
    run: SpellingRun,
    task: StartPointTask<SpellingTask>,
  ) {
    const { word } = task.payload;
    // Ob die Antwort stimmt, entscheidet die Domäne, nicht der Speicher.
    const { correct, caseSlip } = rateSpellingAnswer(word, value);
    const next: SpellingRun = {
      ...run,
      covered: false,
      caseSlip: run.caseSlip || caseSlip,
      answers: [...run.answers, { taskId: task.id, correct }],
    };
    const saved = await save(
      () =>
        store.recordSpelling({
          word,
          answer: value,
          stage: run.listening ? 6 : 3,
          roundId: run.roundId,
          attemptId: task.id,
        }),
      () => settleRun(next),
    );
    setSpelling({ ...next, saved });
  }

  async function submitMath(run: MathRun, task: StartPointTask<MathStartTask>) {
    const correct = isMathAnswerCorrect(task.payload.task, value);
    const next: MathRun = {
      ...run,
      answers: [...run.answers, { taskId: task.id, correct }],
    };
    const saved = await save(
      () =>
        store.recordMath({
          task: task.payload.task,
          answer: value,
          roundId: run.roundId,
          attemptId: task.id,
        }),
      () => settleRun(next),
    );
    setMath({ ...next, saved });
  }

  if (spelling) {
    const progress = runProgress(spelling);
    if (progress.status === "finished") {
      if (spelling.probe) return probeScreen(spelling, spelling.probe);
      const suggestion = spellingSuggestion(spelling.tasks, spelling.answers);
      return (
        <StartPointScreen
          phase="result"
          title={`Wortbox „${suggestion?.collectionTitle ?? ""}“`}
          detail={`${successLine(progress.correct)} ${
            suggestion
              ? `Wir stellen „${STAGE_COPY[suggestion.stage].title}“ für dich ein.`
              : ""
          } ${spelling.caseSlip ? CASE_HINT : ""} ${keptLine(spelling.saved, suggestion?.collectionId)}`.trim()}
          saveIssue={saveIssue}
          startHref={withClock(
            suggestion
              ? exerciseCardHref(
                  {
                    kind: "wortbox",
                    collectionId: suggestion.collectionId,
                    stage: suggestion.stage,
                  },
                  "startpunkt",
                )
              : "/frei/german/lernwoerter",
            clockMinutes,
          )}
          startLabel="Los geht's"
          otherHref={withClock("/frei/german/lernwoerter", clockMinutes)}
          onRepeat={backToChoice}
        />
      );
    }
    const { word } = progress.next.payload;
    if (!spelling.listening && !spelling.covered) {
      return (
        <StartPointScreen
          phase="memorize"
          number={progress.answered + 1}
          word={word}
          voiceNotice={spelling.voiceNotice}
          onCover={() => setSpelling({ ...spelling, covered: true })}
          onStop={backToChoice}
          title={spelling.probe && PROBE_TITLE}
        />
      );
    }
    const pattern = buildLearningWordPattern(word, 3);
    const listen = () => void speech.say(word);
    const instruction = spelling.listening
      ? "Höre das Wort und schreibe es auf."
      : "Fülle die Lücken und schreibe das ganze Wort.";
    return (
      <StartPointScreen
        phase="task"
        title={spelling.probe && PROBE_TITLE}
        number={progress.answered + 1}
        instruction={instruction}
        // Nur die Anleitung, nie das Wort oder sein Lückenmuster.
        readAloud={instruction}
        prompt={
          spelling.listening ? (
            <Button variant="gold" size="lg" onClick={listen}>
              Anhören
            </Button>
          ) : (
            <p className="ui-big-num" aria-label={spokenPattern(pattern)}>
              {pattern}
            </p>
          )
        }
        focusInput={!spelling.listening}
        value={value}
        speaking={speech.speaking}
        onListen={spelling.listening ? listen : undefined}
        busy={busy}
        saveIssue={saveIssue}
        onChange={setValue}
        onSubmit={() => void submitSpelling(spelling, progress.next)}
        onStop={backToChoice}
      />
    );
  }

  if (math) {
    const progress = runProgress(math);
    if (progress.status === "finished") {
      if (math.probe) return probeScreen(math, math.probe);
      const suggestion = mathSuggestion(math.tasks, math.answers);
      return (
        <StartPointScreen
          phase="result"
          title={suggestion?.label ?? "Kopfrechnen"}
          detail={`${successLine(progress.correct)} Wir stellen das beim Kopfrechnen für dich ein. ${keptLine(math.saved, suggestion?.levelId)}`.trim()}
          saveIssue={saveIssue}
          startHref={withClock(
            suggestion
              ? exerciseCardHref(
                  { kind: "kopfrechnen", ...suggestion.practice },
                  "startpunkt",
                )
              : "/frei/mathematics",
            clockMinutes,
          )}
          startLabel="Los geht's"
          otherHref={withClock("/frei/mathematics", clockMinutes)}
          onRepeat={backToChoice}
        />
      );
    }
    return (
      <StartPointScreen
        phase="task"
        title={math.probe && PROBE_TITLE}
        number={progress.answered + 1}
        instruction={MATH_INSTRUCTION}
        readAloud={`${MATH_INSTRUCTION} ${spokenMathTask(progress.next.payload.task.prompt)}`}
        prompt={
          <p className="ui-big-num">{progress.next.payload.task.prompt}</p>
        }
        signButton={progress.next.payload.task.kind === "negative"}
        value={value}
        speaking={false}
        busy={busy}
        saveIssue={saveIssue}
        onChange={setValue}
        onSubmit={() => void submitMath(math, progress.next)}
        onStop={backToChoice}
      />
    );
  }

  const choices = CHOICES.map((choice) => {
    const state = levels[choice.id];
    if (!state) return choice;
    const { level, progress, reachedStage } = state;
    const next = progress.ready ? nextLevelId(level) : undefined;
    return {
      ...choice,
      current: {
        title: levelTitle(choice.id, level.levelId),
        status: levelStatus(state),
        href: withClock(levelPracticeHref(level, reachedStage), clockMinutes),
        next: next && levelTitle(choice.id, next),
      },
    };
  });
  return (
    <StartPointScreen
      phase="choose"
      choices={choices}
      onChoose={(id) => start(id)}
      onProbe={startProbe}
    />
  );
}
