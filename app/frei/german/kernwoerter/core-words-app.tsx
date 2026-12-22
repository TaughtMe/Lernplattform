"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { CoreWordsPackage } from "../../../../src/domain/content-package";
import {
  checkProofStep,
  contrastOptions,
  CORE_WORD_FORMAT_HINTS,
  CORE_WORD_FORMAT_LABELS,
  availableCoreWordFormats,
  pickCoreWordRound,
  strategyHint,
  wordWithArticle,
  wordWithGap,
  type CoreWordFormat,
  type CoreWordTask,
  type ProofStep,
} from "../../../../src/domain/core-word-practice";
import { STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES } from "../../../../src/domain/running-dictation-input";
import { advanceSentenceQueue } from "../../../../src/domain/sentence-practice";
import { createLearningWordProgressRepository } from "../../../../src/storage/personal-learning-events";
import { useSpeech } from "../../../components/use-speech";
import { useSpeechAhead } from "../../../ui/use-speech-ahead";
import { Icon } from "../../../ui/icons";
import {
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
} from "../../../ui/primitives";

type Feedback = { correct: boolean; hint: string; solution: string };

type Repository = Pick<
  ReturnType<typeof createLearningWordProgressRepository>,
  "recordAttempt"
>;

type Round = {
  id: string;
  pkg: CoreWordsPackage;
  format: CoreWordFormat;
  tasks: CoreWordTask[];
  queue: number[];
  missed: Set<number>;
  firstTry: number;
  /** Nur im Zweischritt: erst das Beweiswort, dann das Wort. */
  step: ProofStep;
  feedback: Feedback | null;
};

type Done = {
  pkg: CoreWordsPackage;
  format: CoreWordFormat;
  firstTry: number;
  total: number;
};

type Props = {
  packages: readonly CoreWordsPackage[];
  /** Für Tests: feste Reihenfolge statt Zufall. */
  random?: () => number;
  /** Für Tests: Lernstand der Wörter. */
  repository?: Repository | undefined;
};

const SAVE_ISSUE =
  "Deine Antwort konnte gerade nicht gespeichert werden. Du kannst trotzdem weitermachen.";

const EYEBROW = "Deutsch · Kernwörter üben";

function spokenFor(task: CoreWordTask, step: ProofStep) {
  return step === "proof" ? task.spot.proof! : task.entry.word;
}

/**
 * Kontrastrunde (R20-6) und „erst Beweiswort, dann Wort“ (R20-7) mit
 * geprüften Kernwörtern. Die Antworten zählen für den Lernstand der Wörter
 * (Entscheidung 102), als freies Üben mit Hilfe: Die Box steigt hier nie, ein
 * geübtes Wort kommt in die Wiederholung und ein Fehler macht es morgen fällig.
 */
export function CoreWordsApp({
  packages,
  random = Math.random,
  repository,
}: Props) {
  const store = useMemo(
    () => repository ?? createLearningWordProgressRepository(),
    [repository],
  );
  const speech = useSpeech("de-DE");
  const [round, setRound] = useState<Round | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [answer, setAnswer] = useState("");
  const [speechProblem, setSpeechProblem] = useState("");
  const [saveIssue, setSaveIssue] = useState(false);
  /** Wörter dieser Runde, zu denen schon eine Antwort gespeichert wurde. */
  const answered = useRef(new Set<number>());
  const inputRef = useRef<HTMLInputElement>(null);
  const position = round?.queue[0];
  // Die nächsten Wörter vorab erzeugen: „Anhören“ spielt dann ohne Wartezeit.
  useSpeechAhead(
    round
      ? round.queue.slice(0, 3).flatMap((index) => {
          const task = round.tasks[index];
          if (!task) return [];
          return round.format === "proof" && task.spot.proof
            ? [task.spot.proof, task.entry.word]
            : [task.entry.word];
        })
      : [],
    "de-DE",
  );
  const step = round?.step;
  const feedbackShown = Boolean(round?.feedback);

  useEffect(() => {
    if (position === undefined) return;
    if (feedbackShown) document.getElementById("core-words-next")?.focus();
    else if (inputRef.current) inputRef.current.focus();
    // Kontrastrunde ohne Eingabefeld: Fokus auf die erste Wahl.
    else document.getElementById("core-words-option-0")?.focus();
  }, [position, step, feedbackShown]);

  const view = round ? "round" : done ? "done" : "list";
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    if (view === "round") return;
    const heading = document.getElementById("core-words-title");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [view]);

  async function start(pkg: CoreWordsPackage, format: CoreWordFormat) {
    setSpeechProblem("");
    const tasks = pickCoreWordRound(pkg, format, random);
    if (format === "proof") {
      // Im Klick vorbereiten (iOS verlangt eine Nutzergeste für Ton).
      const readiness = await speech.prepare();
      if (readiness !== "ready") {
        setSpeechProblem(
          "Dieses Gerät kann gerade nicht vorlesen. Wähle eine andere Übung.",
        );
        return;
      }
    }
    setDone(null);
    setAnswer("");
    setSaveIssue(false);
    answered.current = new Set();
    setRound({
      id: `kernwoerter-${crypto.randomUUID()}`,
      pkg,
      format,
      tasks,
      queue: tasks.map((_, index) => index),
      missed: new Set(),
      firstTry: 0,
      step: "proof",
      feedback: null,
    });
    if (format === "proof" && tasks[0]) void speech.say(tasks[0].spot.proof!);
  }

  function backToList() {
    speech.stop();
    setRound(null);
    setDone(null);
    setAnswer("");
  }

  /** Speichert die Antwort zum Wort; ein Fehler dabei hält die Runde nicht auf. */
  function save(current: Round, correct: boolean) {
    const index = current.queue[0]!;
    const contrast = current.format === "contrast";
    const firstAttempt = !answered.current.has(index);
    answered.current.add(index);
    store
      .recordAttempt({
        words: [current.tasks[index]!.entry.word],
        correct,
        usedHelp: false,
        selfCorrected: false,
        // Ein Teil des Wortbilds ist vorgegeben, wie in Merkstufe 2 und 3.
        stage: contrast ? 2 : 3,
        answerMode: contrast ? "choice" : "typed",
        mode: "free",
        firstAttempt,
        roundId: current.id,
        attemptId: crypto.randomUUID(),
      })
      .then(
        () => setSaveIssue(false),
        () => setSaveIssue(true),
      );
  }

  function settle(current: Round, correct: boolean, solution: string) {
    const index = current.queue[0]!;
    const task = current.tasks[index]!;
    const missed = new Set(current.missed);
    if (!correct) missed.add(index);
    setRound({
      ...current,
      missed,
      feedback: {
        correct,
        hint: strategyHint(task.spot, task.entry),
        solution,
      },
    });
  }

  function choose(option: string) {
    if (!round || round.feedback) return;
    const task = round.tasks[round.queue[0]!]!;
    const correct = option === task.spot.letters;
    save(round, correct);
    settle(round, correct, task.entry.word);
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (!round || round.feedback || !answer.trim()) return;
    const task = round.tasks[round.queue[0]!]!;
    const correct = checkProofStep(task, round.step, answer);
    if (correct && round.step === "proof") {
      // Beweiswort stimmt: gleich weiter zum Wort selbst.
      setAnswer("");
      setRound({ ...round, step: "word" });
      void speech.say(task.entry.word);
      return;
    }
    // Ein Fehler im Beweiswort sagt nichts über das Wort selbst.
    if (round.step === "word") save(round, correct);
    settle(round, correct, spokenFor(task, round.step));
  }

  function next() {
    if (!round?.feedback) return;
    const index = round.queue[0]!;
    const { correct } = round.feedback;
    const queue = advanceSentenceQueue(round.queue, correct);
    const firstTry =
      correct && !round.missed.has(index) ? round.firstTry + 1 : round.firstTry;
    setAnswer("");
    if (queue.length === 0) {
      setDone({
        pkg: round.pkg,
        format: round.format,
        firstTry,
        total: round.tasks.length,
      });
      setRound(null);
      return;
    }
    setRound({ ...round, queue, firstTry, step: "proof", feedback: null });
    if (round.format === "proof") {
      void speech.say(round.tasks[queue[0]!]!.spot.proof!);
    }
  }

  if (round) {
    const task = round.tasks[round.queue[0]!]!;
    const remaining = round.queue.length;
    const gap = wordWithGap(task.entry.word, task.spot);
    return (
      <section className="ui-page ui-stack" aria-labelledby="core-words-title">
        <PageHeader
          eyebrow={EYEBROW}
          title={`${round.pkg.title} · ${CORE_WORD_FORMAT_LABELS[round.format]}`}
          id="core-words-title"
        />
        <Card look="pop" className="ui-stack">
          <p className="ui-small ui-muted">
            Noch {remaining} {remaining === 1 ? "Wort" : "Wörter"}
          </p>
          <p className="ui-small ui-muted">
            {CORE_WORD_FORMAT_HINTS[round.format]}
          </p>
          {round.format === "contrast" ? (
            <>
              <p className="ui-h-section" lang="de">
                {task.entry.article ? `${task.entry.article} ` : ""}
                {gap.before}
                {round.feedback ? (
                  <strong>{task.spot.letters}</strong>
                ) : (
                  <>
                    <span aria-hidden="true">__</span>
                    <span className="ui-sr-only">Lücke</span>
                  </>
                )}
                {gap.after}
              </p>
              <div
                className="ui-grid2"
                role="group"
                aria-label="Was gehört in die Lücke?"
              >
                {contrastOptions(task.spot).map((option, index) => (
                  <Button
                    key={option}
                    id={`core-words-option-${index}`}
                    variant="ghost"
                    disabled={Boolean(round.feedback)}
                    onClick={() => choose(option)}
                  >
                    {option}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div>
                <Button
                  variant="gold"
                  onClick={() => void speech.say(spokenFor(task, round.step))}
                >
                  <Icon name="speaker" size={22} /> Anhören
                </Button>
                <p className="ui-sr-only" role="status">
                  {speech.speaking ? "Das Wort wird gesprochen." : ""}
                </p>
              </div>
              <form className="ui-stack" onSubmit={check} id="core-words-form">
                <label className="ui-h-section" htmlFor="core-words-answer">
                  {round.step === "proof"
                    ? "Schritt 1: das Beweiswort"
                    : "Schritt 2: das Wort"}
                </label>
                {round.step === "word" ? (
                  <p className="ui-small ui-muted">
                    Beweiswort: <strong>{task.spot.proof}</strong>
                  </p>
                ) : null}
                <input
                  id="core-words-answer"
                  ref={inputRef}
                  className="ui-input"
                  lang="de"
                  type="text"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  readOnly={Boolean(round.feedback)}
                  {...STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES}
                />
              </form>
            </>
          )}
          <div role="status">
            {round.feedback?.correct ? (
              <Notice tone="good" className="ui-stack">
                <span>Richtig! {wordWithArticle(task.entry)}.</span>
                <span>{round.feedback.hint}</span>
              </Notice>
            ) : round.feedback ? (
              <Notice tone="bad" className="ui-stack">
                <span>{round.feedback.hint}</span>
                <span>
                  Richtig ist: <strong>{round.feedback.solution}</strong>. Das
                  Wort kommt gleich noch einmal.
                </span>
              </Notice>
            ) : null}
          </div>
          {saveIssue ? (
            <Notice tone="bad" role="status">
              {SAVE_ISSUE}
            </Notice>
          ) : null}
          <div className="ui-grid2">
            {round.feedback ? (
              <Button id="core-words-next" onClick={next}>
                Weiter
              </Button>
            ) : round.format === "proof" ? (
              <Button
                type="submit"
                form="core-words-form"
                disabled={!answer.trim()}
              >
                Prüfen
              </Button>
            ) : null}
            <Button variant="ghost" onClick={backToList}>
              Beenden
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  if (done) {
    return (
      <section className="ui-page ui-stack" aria-labelledby="core-words-title">
        <PageHeader
          eyebrow={EYEBROW}
          title="Geschafft!"
          id="core-words-title"
        />
        <Card look="pop" className="ui-stack">
          <h2 className="ui-h-section">
            {done.pkg.title} · {CORE_WORD_FORMAT_LABELS[done.format]}
          </h2>
          <p>
            Beim ersten Mal richtig: {done.firstTry} von {done.total} Wörtern.
          </p>
          <div className="ui-grid2">
            <Button onClick={() => void start(done.pkg, done.format)}>
              Noch einmal
            </Button>
            <Button variant="ghost" onClick={backToList}>
              Zur Auswahl
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section className="ui-page ui-stack" aria-labelledby="core-words-title">
      <PageHeader
        eyebrow={EYEBROW}
        title="Kernwörter üben"
        id="core-words-title"
      >
        Übe die schwierige Stelle im Wort. Bei einem Fehler zeigt dir Lernraum,
        welche Strategie hilft. Geübte Wörter kommen später im Wortspeicher zur
        Wiederholung.
      </PageHeader>
      <div aria-live="polite">
        {speechProblem ? <Notice tone="bad">{speechProblem}</Notice> : null}
      </div>
      {packages.length === 0 ? (
        <EmptyState title="Noch keine Kernwörter">
          Die Kernwörter werden gerade geprüft. Bald kannst du hier üben.
        </EmptyState>
      ) : (
        <ul className="ui-stack" aria-label="Übungen">
          {packages.map((pkg) => (
            <li key={pkg.id}>
              <Card className="ui-stack">
                <h2 className="ui-h-section">{pkg.title}</h2>
                <div className="ui-grid2">
                  {availableCoreWordFormats(pkg).map((format) =>
                    format === "proof" && speech.hasVoice === false ? (
                      <p key={format} className="ui-small ui-muted">
                        „Erst Beweiswort, dann Wort“ braucht eine Stimme auf
                        diesem Gerät.
                      </p>
                    ) : (
                      <Button
                        key={format}
                        variant={format === "contrast" ? "primary" : "ghost"}
                        disabled={
                          format === "proof" && speech.hasVoice !== true
                        }
                        onClick={() => void start(pkg, format)}
                        aria-label={`${CORE_WORD_FORMAT_LABELS[format]}: ${pkg.title}`}
                      >
                        {CORE_WORD_FORMAT_LABELS[format]}
                      </Button>
                    ),
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
