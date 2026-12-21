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

type SpellingRun = {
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

type MathRun = {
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
}: {
  repository?: Repository | undefined;
}) {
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
  const spellingNext = spelling
    ? startPointProgress(spelling.tasks, spelling.answers)
    : undefined;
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

  function start(id: StartPointChoice["id"]) {
    reset();
    const roundId = `startpunkt-${id}-${crypto.randomUUID()}`;
    if (id === "math") {
      setMath({
        subject: "math",
        roundId,
        tasks: buildMathStartPoint(),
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
        tasks: buildSpellingStartPoint(),
        answers: [],
      }),
    );
  }

  /** Speichert die Antwort; ein Fehler dabei bricht den Einstieg nicht ab. */
  async function save(write: () => Promise<unknown>) {
    setBusy(true);
    setSaveIssue(undefined);
    try {
      await write();
    } catch {
      setSaveIssue(SAVE_ISSUE);
    }
    setValue("");
    setBusy(false);
  }

  async function submitSpelling(
    run: SpellingRun,
    task: StartPointTask<SpellingTask>,
  ) {
    const { word } = task.payload;
    // Ob die Antwort stimmt, entscheidet die Domäne, nicht der Speicher.
    const { correct, caseSlip } = rateSpellingAnswer(word, value);
    await save(() =>
      store.recordSpelling({
        word,
        answer: value,
        stage: run.listening ? 6 : 3,
        roundId: run.roundId,
        attemptId: task.id,
      }),
    );
    setSpelling({
      ...run,
      covered: false,
      caseSlip: run.caseSlip || caseSlip,
      answers: [...run.answers, { taskId: task.id, correct }],
    });
  }

  async function submitMath(run: MathRun, task: StartPointTask<MathStartTask>) {
    const correct = isMathAnswerCorrect(task.payload.task, value);
    await save(() =>
      store.recordMath({
        task: task.payload.task,
        answer: value,
        roundId: run.roundId,
        attemptId: task.id,
      }),
    );
    setMath({
      ...run,
      answers: [...run.answers, { taskId: task.id, correct }],
    });
  }

  if (spelling) {
    const progress = startPointProgress(spelling.tasks, spelling.answers);
    if (progress.status === "finished") {
      const suggestion = spellingSuggestion(spelling.tasks, spelling.answers);
      return (
        <StartPointScreen
          phase="result"
          title={`Wortbox „${suggestion?.collectionTitle ?? ""}“`}
          detail={`${successLine(progress.correct)} ${
            suggestion
              ? `Wir stellen „${STAGE_COPY[suggestion.stage].title}“ für dich ein.`
              : ""
          } ${spelling.caseSlip ? CASE_HINT : ""}`.trim()}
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
          onRepeat={reset}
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
          onStop={reset}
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
        onStop={reset}
      />
    );
  }

  if (math) {
    const progress = startPointProgress(math.tasks, math.answers);
    if (progress.status === "finished") {
      const suggestion = mathSuggestion(math.tasks, math.answers);
      return (
        <StartPointScreen
          phase="result"
          title={suggestion?.label ?? "Kopfrechnen"}
          detail={`${successLine(progress.correct)} Wir stellen das beim Kopfrechnen für dich ein.`}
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
          onRepeat={reset}
        />
      );
    }
    return (
      <StartPointScreen
        phase="task"
        number={progress.answered + 1}
        instruction={MATH_INSTRUCTION}
        readAloud={`${MATH_INSTRUCTION} ${spokenMathTask(progress.next.payload.task.prompt)}`}
        prompt={
          <p className="ui-big-num">{progress.next.payload.task.prompt}</p>
        }
        value={value}
        speaking={false}
        busy={busy}
        saveIssue={saveIssue}
        onChange={setValue}
        onSubmit={() => void submitMath(math, progress.next)}
        onStop={reset}
      />
    );
  }

  return <StartPointScreen phase="choose" choices={CHOICES} onChoose={start} />;
}
