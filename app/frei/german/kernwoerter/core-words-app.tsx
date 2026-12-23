"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { CoreWordsPackage } from "../../../../src/domain/content-package";
import {
  checkHeardWord,
  checkProofStep,
  contrastOptions,
  CORE_WORD_FORMAT_HINTS,
  CORE_WORD_FORMAT_LABELS,
  availableCoreWordFormats,
  heardWordHint,
  pickCoreWordRound,
  sentenceWithGap,
  strategyHint,
  wordWithArticle,
  wordWithGap,
  type CoreWordFormat,
  type CoreWordTask,
  type ProofStep,
} from "../../../../src/domain/core-word-practice";
import { eventRoundComparison } from "../../../../src/domain/practice-streak";
import { STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES } from "../../../../src/domain/running-dictation-input";
import { advanceSentenceQueue } from "../../../../src/domain/sentence-practice";
import { createLearningWordProgressRepository } from "../../../../src/storage/personal-learning-events";
import { useSpeech } from "../../../components/use-speech";
import { useSpeechAhead } from "../../../ui/use-speech-ahead";
import { Streak } from "../../../ui/streak";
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
  "recordAttempt" | "roundEvents"
>;

type Round = {
  id: string;
  pkg: CoreWordsPackage;
  format: CoreWordFormat;
  tasks: CoreWordTask[];
  queue: number[];
  missed: Set<number>;
  /** Wörter, die zuletzt ohne Unterbrechung auf Anhieb richtig waren. */
  streak: number;
  firstTry: number;
  /** Nur im Zweischritt: erst das Beweiswort, dann das Wort. */
  step: ProofStep;
  feedback: Feedback | null;
};

type Done = {
  id: string;
  comparison?: string | undefined;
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

/** So zählt eine Antwort: wie die Merkstufe mit derselben Anforderung. */
const SAVED_AS = {
  // Hören und schreiben, nichts ist vorgegeben.
  listen: { stage: 6, answerMode: "typed" },
  // Ein Teil des Wortbilds ist vorgegeben, wie in Merkstufe 2 und 3.
  contrast: { stage: 2, answerMode: "choice" },
  proof: { stage: 3, answerMode: "typed" },
} as const;

const EYEBROW = "Deutsch · Kernwörter üben";

/** Runden derselben Übung beginnen gleich; so findet der Vergleich sie. */
function roundPrefix(pkg: CoreWordsPackage, format: CoreWordFormat) {
  return `kernwoerter-${pkg.id}-${format}-`;
}

function spokenFor(
  task: CoreWordTask,
  format: CoreWordFormat,
  step: ProofStep,
) {
  return format === "proof" && step === "proof"
    ? task.spot.proof!
    : task.entry.word;
}

/**
 * Hören und schreiben (Entscheidung 105), Kontrastrunde (R20-6) und „erst
 * Beweiswort, dann Wort“ (R20-7) mit geprüften Kernwörtern. Die Antworten zählen für den Lernstand der Wörter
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
  /** Laufende Speichervorgänge; der Vergleich am Ende wartet darauf. */
  const pendingSaves = useRef<Promise<unknown>>(Promise.resolve());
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
    if (format !== "contrast") {
      // Im Klick vorbereiten (iOS verlangt eine Nutzergeste für Ton).
      const readiness = await speech.prepare();
      if (readiness !== "ready") {
        setSpeechProblem(
          "Dieses Gerät kann gerade nicht vorlesen. Nimm so lange „Entscheide im Wort“.",
        );
        return;
      }
    }
    setDone(null);
    setAnswer("");
    setSaveIssue(false);
    answered.current = new Set();
    setRound({
      id: `${roundPrefix(pkg, format)}${crypto.randomUUID()}`,
      pkg,
      format,
      tasks,
      queue: tasks.map((_, index) => index),
      missed: new Set(),
      streak: 0,
      firstTry: 0,
      step: "proof",
      feedback: null,
    });
    if (format !== "contrast" && tasks[0]) {
      void speech.say(spokenFor(tasks[0], format, "proof"));
    }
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
    const firstAttempt = !answered.current.has(index);
    answered.current.add(index);
    const saving = store
      .recordAttempt({
        words: [current.tasks[index]!.entry.word],
        correct,
        usedHelp: false,
        selfCorrected: false,
        ...SAVED_AS[current.format],
        mode: "free",
        firstAttempt,
        roundId: current.id,
        attemptId: crypto.randomUUID(),
      })
      .then(
        () => setSaveIssue(false),
        () => setSaveIssue(true),
      );
    pendingSaves.current = Promise.all([pendingSaves.current, saving]);
  }

  function settle(
    current: Round,
    correct: boolean,
    solution: string,
    hint?: string,
  ) {
    const index = current.queue[0]!;
    const task = current.tasks[index]!;
    const missed = new Set(current.missed);
    if (!correct) missed.add(index);
    // Der zweite Anlauf an einem Wort verlängert die Serie nicht.
    const counts = correct && !current.missed.has(index);
    setRound({
      ...current,
      missed,
      streak: correct ? current.streak + (counts ? 1 : 0) : 0,
      feedback: {
        correct,
        hint: hint ?? strategyHint(task.spot, task.entry),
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
    if (round.format === "listen") {
      const correct = checkHeardWord(task, answer);
      save(round, correct);
      settle(round, correct, task.entry.word, heardWordHint(task, answer));
      return;
    }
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
    settle(round, correct, spokenFor(task, round.format, round.step));
  }

  /**
   * „2 Fehler weniger als letztes Mal“ (M24-5), nicht im Zweischritt: Dort
   * werden Fehler im Beweiswort nicht gespeichert.
   */
  async function compare(finished: Round) {
    if (finished.format === "proof") return;
    const exercise = roundPrefix(finished.pkg, finished.format);
    try {
      await pendingSaves.current;
      const comparison = eventRoundComparison(
        await store.roundEvents(exercise),
        finished.id,
        () => exercise,
      );
      setDone((current) =>
        current?.id === finished.id ? { ...current, comparison } : current,
      );
    } catch {
      // Ohne Vergleich bleibt der Abschluss vollständig.
    }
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
        id: round.id,
        pkg: round.pkg,
        format: round.format,
        firstTry,
        total: round.tasks.length,
      });
      void compare(round);
      setRound(null);
      return;
    }
    setRound({ ...round, queue, firstTry, step: "proof", feedback: null });
    if (round.format !== "contrast") {
      void speech.say(
        spokenFor(round.tasks[queue[0]!]!, round.format, "proof"),
      );
    }
  }

  if (round) {
    const task = round.tasks[round.queue[0]!]!;
    const remaining = round.queue.length;
    const sentence =
      round.format === "listen" ? sentenceWithGap(task.entry) : undefined;
    const gap = wordWithGap(task.entry.word, task.spot);
    return (
      <section className="ui-page ui-stack" aria-labelledby="core-words-title">
        <PageHeader
          eyebrow={EYEBROW}
          title={`${round.pkg.title} · ${CORE_WORD_FORMAT_LABELS[round.format]}`}
          id="core-words-title"
        />
        <Card look="pop" className="ui-stack">
          <div className="ui-row ui-wrap">
            <p className="ui-small ui-muted ui-grow">
              Noch {remaining} {remaining === 1 ? "Wort" : "Wörter"}
            </p>
            <Streak count={round.streak} />
          </div>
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
                  onClick={() =>
                    void speech.say(spokenFor(task, round.format, round.step))
                  }
                >
                  <Icon name="speaker" size={22} /> Anhören
                </Button>
                <p className="ui-sr-only" role="status">
                  {speech.speaking ? "Das Wort wird gesprochen." : ""}
                </p>
              </div>
              <form className="ui-stack" onSubmit={check} id="core-words-form">
                <label className="ui-h-section" htmlFor="core-words-answer">
                  {round.format === "listen"
                    ? "Das Wort"
                    : round.step === "proof"
                      ? "Schritt 1: das Beweiswort"
                      : "Schritt 2: das Wort"}
                </label>
                {sentence ? (
                  <p lang="de">
                    {sentence.before}
                    <span aria-hidden="true">_____</span>
                    <span className="ui-sr-only">Lücke</span>
                    {sentence.after}
                  </p>
                ) : null}
                {round.format === "proof" && round.step === "word" ? (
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
                <span>Richtig! {wordWithArticle(task.entry)}.</span>{" "}
                <span>{round.feedback.hint}</span>
              </Notice>
            ) : round.feedback ? (
              <Notice tone="bad" className="ui-stack">
                <span>{round.feedback.hint}</span>{" "}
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
            ) : round.format !== "contrast" ? (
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
          {done.comparison ? (
            <p role="status">
              <strong>{done.comparison}</strong>
            </p>
          ) : null}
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
        {packages.length > 0 && speech.hasVoice === false ? (
          <Notice>
            Die Übungen zum Hören brauchen eine Stimme auf diesem Gerät. Hier
            übst du mit der Lücke im Wort.
          </Notice>
        ) : null}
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
                  {availableCoreWordFormats(pkg)
                    .filter(
                      (format) =>
                        format === "contrast" || speech.hasVoice !== false,
                    )
                    .map((format) => (
                      <Button
                        key={format}
                        variant={
                          format === "listen" || speech.hasVoice === false
                            ? "primary"
                            : "ghost"
                        }
                        disabled={
                          format !== "contrast" && speech.hasVoice !== true
                        }
                        onClick={() => void start(pkg, format)}
                        aria-label={`${CORE_WORD_FORMAT_LABELS[format]}: ${pkg.title}`}
                      >
                        {CORE_WORD_FORMAT_LABELS[format]}
                      </Button>
                    ))}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
