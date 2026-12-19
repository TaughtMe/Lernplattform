"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  SentenceEntry,
  SentencesPackage,
} from "../../../../src/domain/content-package";
import { STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES } from "../../../../src/domain/running-dictation-input";
import {
  advanceSentenceQueue,
  checkDictation,
  checkWord,
  choiceOptions,
  dictationHint,
  entriesForFormat,
  gapHint,
  pickRoundEntries,
  primaryFocus,
  SENTENCE_FORMAT_HINTS,
  SENTENCE_FORMAT_LABELS,
  SENTENCE_FORMATS,
  SENTENCE_PROBES,
  sentenceSegments,
  type SentenceFormat,
} from "../../../../src/domain/sentence-practice";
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

type Feedback = { correct: boolean; hint: string };

type Round = {
  pkg: SentencesPackage;
  format: SentenceFormat;
  entries: SentenceEntry[];
  queue: number[];
  missed: Set<number>;
  firstTry: number;
  feedback: Feedback | null;
};

type Done = {
  pkg: SentencesPackage;
  format: SentenceFormat;
  firstTry: number;
  total: number;
};

type Props = {
  packages: readonly SentencesPackage[];
  /** Für Tests: feste Reihenfolge statt Zufall. */
  random?: () => number;
};

const EYEBROW = "Deutsch · Sätze üben";

/**
 * Satzformate für das/dass und Großschreibung (Entscheidung 91). Freies
 * Üben ohne Speichern: Das Ergebnis steht am Ende der Runde und verschwindet
 * danach. Das Kind wählt Paket und Format selbst (Entscheidung 86).
 */
export function SentencesApp({ packages, random = Math.random }: Props) {
  const speech = useSpeech("de-DE");
  const [round, setRound] = useState<Round | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [answer, setAnswer] = useState("");
  const [speechProblem, setSpeechProblem] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const position = round?.queue[0];
  // Die nächsten Sätze vorab erzeugen: „Anhören“ spielt dann ohne Wartezeit.
  useSpeechAhead(
    round
      ? round.queue.slice(0, 2).map((index) => round.entries[index]?.text ?? "")
      : [],
    "de-DE",
  );
  const feedbackShown = Boolean(round?.feedback);

  useEffect(() => {
    if (position === undefined) return;
    if (feedbackShown) document.getElementById("sentences-next")?.focus();
    else if (inputRef.current) inputRef.current.focus();
  }, [position, feedbackShown]);

  const view = round ? "round" : done ? "done" : "list";
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    if (view === "round") return;
    const heading = document.getElementById("sentences-title");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [view]);

  async function start(pkg: SentencesPackage, format: SentenceFormat) {
    setSpeechProblem("");
    const entries = pickRoundEntries(entriesForFormat(pkg, format), random);
    if (format === "dictation") {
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
    setRound({
      pkg,
      format,
      entries,
      queue: entries.map((_, index) => index),
      missed: new Set(),
      firstTry: 0,
      feedback: null,
    });
    if (format === "dictation" && entries[0]) void speech.say(entries[0].text);
  }

  function backToList() {
    speech.stop();
    setRound(null);
    setDone(null);
    setAnswer("");
  }

  function settle(current: Round, correct: boolean, hint: string) {
    const index = current.queue[0]!;
    const missed = new Set(current.missed);
    if (!correct) missed.add(index);
    setRound({
      ...current,
      missed,
      firstTry:
        correct && !current.missed.has(index)
          ? current.firstTry + 1
          : current.firstTry,
      feedback: { correct, hint },
    });
  }

  function choose(option: string) {
    if (!round || round.feedback) return;
    const entry = round.entries[round.queue[0]!]!;
    const { correct } = choiceOptions(entry);
    settle(
      round,
      option === correct,
      SENTENCE_PROBES[primaryFocus(entry).skill],
    );
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (!round || round.feedback || !answer.trim()) return;
    const entry = round.entries[round.queue[0]!]!;
    if (round.format === "gap") {
      const focus = primaryFocus(entry);
      const expected = sentenceSegments(entry.text, focus.index).find(
        (segment) => segment.gap,
      )!.text;
      settle(
        round,
        checkWord(expected, answer) === "richtig",
        SENTENCE_PROBES[focus.skill],
      );
      return;
    }
    const result = checkDictation(entry.text, answer);
    settle(round, result.correct, dictationHint(entry, result.mistakes));
  }

  function next() {
    if (!round?.feedback) return;
    const queue = advanceSentenceQueue(round.queue, round.feedback.correct);
    setAnswer("");
    if (queue.length === 0) {
      setDone({
        pkg: round.pkg,
        format: round.format,
        firstTry: round.firstTry,
        total: round.entries.length,
      });
      setRound(null);
      return;
    }
    setRound({ ...round, queue, feedback: null });
    if (round.format === "dictation") {
      void speech.say(round.entries[queue[0]!]!.text);
    }
  }

  if (round) {
    const entry = round.entries[round.queue[0]!]!;
    const remaining = round.queue.length;
    const focus = primaryFocus(entry);
    const showGap = round.format !== "dictation" && !round.feedback;
    return (
      <section className="ui-page ui-stack" aria-labelledby="sentences-title">
        <PageHeader
          eyebrow={EYEBROW}
          title={`${round.pkg.title} · ${SENTENCE_FORMAT_LABELS[round.format]}`}
          id="sentences-title"
        />
        <Card look="pop" className="ui-stack">
          <p className="ui-small ui-muted">
            Noch {remaining} {remaining === 1 ? "Satz" : "Sätze"}
          </p>
          <p className="ui-small ui-muted">
            {SENTENCE_FORMAT_HINTS[round.format]}
          </p>
          {round.format === "dictation" ? (
            <div>
              <Button
                variant="gold"
                onClick={() => void speech.say(entry.text)}
              >
                <Icon name="speaker" size={22} /> Anhören
              </Button>
              <p className="ui-sr-only" role="status">
                {speech.speaking ? "Der Satz wird gesprochen." : ""}
              </p>
            </div>
          ) : (
            <SentenceLine
              text={entry.text}
              gapIndex={showGap ? focus.index : undefined}
            />
          )}
          {round.format === "choose" ? (
            <div
              className="ui-grid2"
              role="group"
              aria-label="Welches Wort passt in die Lücke?"
            >
              {choiceOptions(entry).options.map((option) => (
                <Button
                  key={option}
                  variant="ghost"
                  disabled={Boolean(round.feedback)}
                  onClick={() => choose(option)}
                >
                  {option}
                </Button>
              ))}
            </div>
          ) : (
            <form className="ui-stack" onSubmit={check} id="sentences-form">
              <label className="ui-h-section" htmlFor="sentences-answer">
                {round.format === "gap" ? "Fehlendes Wort" : "Dein Satz"}
              </label>
              {round.format === "gap" && gapHint(entry) ? (
                <p className="ui-small ui-muted">
                  Setze ein: <strong>{gapHint(entry)}</strong>. Groß oder klein?
                </p>
              ) : null}
              <input
                id="sentences-answer"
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
          )}
          <div role="status">
            {round.feedback?.correct ? (
              <Notice tone="good">Richtig! Gut gemacht.</Notice>
            ) : round.feedback ? (
              <Notice tone="bad" className="ui-stack">
                <span>{round.feedback.hint}</span>
                <span>
                  Richtig ist: <strong>{entry.text}</strong> Der Satz kommt
                  gleich noch einmal.
                </span>
              </Notice>
            ) : null}
          </div>
          <div className="ui-grid2">
            {round.feedback ? (
              <Button id="sentences-next" onClick={next}>
                Weiter
              </Button>
            ) : round.format !== "choose" ? (
              <Button
                type="submit"
                form="sentences-form"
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
      <section className="ui-page ui-stack" aria-labelledby="sentences-title">
        <PageHeader eyebrow={EYEBROW} title="Geschafft!" id="sentences-title" />
        <Card look="pop" className="ui-stack">
          <h2 className="ui-h-section">
            {done.pkg.title} · {SENTENCE_FORMAT_LABELS[done.format]}
          </h2>
          <p>
            Beim ersten Mal richtig: {done.firstTry} von {done.total} Sätzen.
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
    <section className="ui-page ui-stack" aria-labelledby="sentences-title">
      <PageHeader eyebrow={EYEBROW} title="Sätze üben" id="sentences-title">
        Übe im ganzen Satz. Bei einem Fehler zeigt dir Lernraum, welche Probe
        hilft. Beim Üben wird nichts gespeichert.
      </PageHeader>
      <div aria-live="polite">
        {speechProblem ? <Notice tone="bad">{speechProblem}</Notice> : null}
      </div>
      {packages.length === 0 ? (
        <EmptyState title="Noch keine Sätze">
          Die Sätze werden gerade geprüft. Bald kannst du hier üben.
        </EmptyState>
      ) : (
        <ul className="ui-stack" aria-label="Übungen">
          {packages.map((pkg) => (
            <li key={pkg.id}>
              <Card className="ui-stack">
                <h2 className="ui-h-section">{pkg.title}</h2>
                <div className="ui-grid2">
                  {SENTENCE_FORMATS.map((format) =>
                    format === "dictation" && speech.hasVoice === false ? (
                      <p key={format} className="ui-small ui-muted">
                        „Hören und schreiben“ braucht eine Stimme auf diesem
                        Gerät.
                      </p>
                    ) : (
                      <Button
                        key={format}
                        variant={format === "choose" ? "primary" : "ghost"}
                        disabled={
                          format === "dictation" && speech.hasVoice !== true
                        }
                        onClick={() => void start(pkg, format)}
                        aria-label={`${SENTENCE_FORMAT_LABELS[format]}: ${pkg.title}`}
                      >
                        {SENTENCE_FORMAT_LABELS[format]}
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

/** Der Satz mit Lücke; die Lücke hat eine feste Breite und verrät nichts. */
function SentenceLine({
  text,
  gapIndex,
}: {
  text: string;
  gapIndex?: number | undefined;
}) {
  return (
    <p className="ui-h-section" lang="de">
      {sentenceSegments(text, gapIndex).map((segment, index) => (
        <span key={index}>
          {segment.spaceBefore && index > 0 ? " " : ""}
          {segment.gap ? (
            <>
              <span aria-hidden="true">________</span>
              <span className="ui-sr-only">Lücke</span>
            </>
          ) : (
            segment.text
          )}
        </span>
      ))}
    </p>
  );
}
