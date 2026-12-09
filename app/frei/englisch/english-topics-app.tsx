"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { WordPairsPackage } from "../../../src/domain/content-package";
import {
  advanceCoreRound,
  checkCoreAnswer,
  coreLearningBoxSource,
  corePackageToBundle,
} from "../../../src/domain/core-vocabulary";
import { STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES } from "../../../src/domain/running-dictation-input";
import { createLearningBoxRepository } from "../../../src/storage/personal-learning-events";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  Notice,
  PageHeader,
} from "../../ui/primitives";

type Round = {
  pkg: WordPairsPackage;
  queue: number[];
  /** Positionen, die schon einmal falsch waren. */
  missed: Set<number>;
  firstTry: number;
  feedback: null | { correct: boolean; answer: string };
};

type Props = { packages: readonly WordPairsPackage[] };

export function EnglishTopicsApp({ packages }: Props) {
  const repository = useMemo(() => createLearningBoxRepository(), []);
  const [round, setRound] = useState<Round | null>(null);
  const [donePkg, setDonePkg] = useState<null | {
    pkg: WordPairsPackage;
    firstTry: number;
  }>(null);
  const [answer, setAnswer] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const feedbackShown = Boolean(round?.feedback);
  const position = round?.queue[0];

  // Fokus: ins Feld bei jeder neuen Frage, auf „Weiter“ nach dem Prüfen.
  useEffect(() => {
    if (position === undefined) return;
    if (feedbackShown) document.getElementById("english-next")?.focus();
    else inputRef.current?.focus();
  }, [position, feedbackShown, round?.pkg.id]);

  // Fokus auf die Überschrift, wenn die Runde endet oder die Liste zurückkommt;
  // die Adresse bleibt gleich, deshalb greift `RouteFocus` hier nicht.
  const view = round ? "round" : donePkg ? "done" : "list";
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current === view) return;
    lastView.current = view;
    if (view === "round") return;
    const heading = document.getElementById("english-title");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [view]);

  function start(pkg: WordPairsPackage) {
    setNotice("");
    setError("");
    setDonePkg(null);
    setAnswer("");
    setRound({
      pkg,
      queue: pkg.entries.map((_, index) => index),
      missed: new Set(),
      firstTry: 0,
      feedback: null,
    });
  }

  function backToList() {
    setRound(null);
    setDonePkg(null);
    setNotice("");
    setError("");
  }

  function check(event: FormEvent) {
    event.preventDefault();
    if (!round || round.feedback || !answer.trim()) return;
    const position = round.queue[0]!;
    const entry = round.pkg.entries[position]!;
    const correct = checkCoreAnswer(round.pkg, entry, answer);
    const missed = new Set(round.missed);
    if (!correct) missed.add(position);
    setRound({
      ...round,
      missed,
      firstTry:
        correct && !round.missed.has(position)
          ? round.firstTry + 1
          : round.firstTry,
      feedback: { correct, answer: entry.answer },
    });
  }

  function next() {
    if (!round?.feedback) return;
    const queue = advanceCoreRound(round.queue, round.feedback.correct);
    setAnswer("");
    if (queue.length === 0) {
      setDonePkg({ pkg: round.pkg, firstTry: round.firstTry });
      setRound(null);
      return;
    }
    setRound({ ...round, queue, feedback: null });
  }

  async function toLearningBox(pkg: WordPairsPackage) {
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const result = await repository.ingestBundle({
        bundle: corePackageToBundle(pkg, new Date().toISOString()),
        title: pkg.title,
        source: coreLearningBoxSource(pkg),
      });
      // Vorhandene Karten behalten ihren Wiederholungstermin (Quelle „import“).
      const added =
        result.added > 0
          ? `${result.added} Vokabeln sind heute in deiner LernBox dran.`
          : "";
      const reused =
        result.reused > 0
          ? `${result.reused} Vokabeln waren schon in deiner LernBox.`
          : "";
      setNotice([added, reused].filter(Boolean).join(" "));
    } catch {
      setError("Das hat leider nicht geklappt. Versuche es bitte noch einmal.");
    } finally {
      setBusy(false);
    }
  }

  const status = (
    <div aria-live="polite">
      {notice ? (
        <Notice tone="good" className="ui-stack">
          <span>{notice}</span>
          <ButtonLink href="/lernbox">Zur LernBox</ButtonLink>
        </Notice>
      ) : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
    </div>
  );

  if (round) {
    const entry = round.pkg.entries[round.queue[0]!]!;
    const remaining = round.queue.length;
    return (
      <section className="ui-page ui-stack" aria-labelledby="english-title">
        <PageHeader
          eyebrow="Englisch · allein üben"
          title={round.pkg.title}
          id="english-title"
        />
        <Card look="pop" className="ui-stack">
          <p className="ui-small ui-muted">
            Noch {remaining} {remaining === 1 ? "Wort" : "Wörter"}
          </p>
          <form className="ui-stack" onSubmit={check}>
            <label className="ui-h-section" htmlFor="english-answer">
              {entry.prompt}
            </label>
            <p className="ui-small ui-muted">Wie heißt das auf Englisch?</p>
            <input
              id="english-answer"
              ref={inputRef}
              className="ui-input"
              lang="en"
              type="text"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              readOnly={Boolean(round.feedback)}
              {...STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES}
            />
            <div role="status">
              {round.feedback?.correct ? (
                <Notice tone="good">Richtig! Gut gemacht.</Notice>
              ) : round.feedback ? (
                <Notice tone="bad">
                  Nicht ganz. Richtig ist:{" "}
                  <strong lang="en">{round.feedback.answer}</strong>. Das kommt
                  gleich noch einmal.
                </Notice>
              ) : null}
            </div>
            <div className="ui-grid2">
              {round.feedback ? (
                <Button id="english-next" onClick={next}>
                  Weiter
                </Button>
              ) : (
                <Button type="submit" disabled={!answer.trim()}>
                  Prüfen
                </Button>
              )}
              <Button variant="ghost" onClick={backToList}>
                Beenden
              </Button>
            </div>
          </form>
        </Card>
      </section>
    );
  }

  if (donePkg) {
    return (
      <section className="ui-page ui-stack" aria-labelledby="english-title">
        <PageHeader
          eyebrow="Englisch · allein üben"
          title="Geschafft!"
          id="english-title"
        />
        <Card look="pop" className="ui-stack">
          <h2 className="ui-h-section">{donePkg.pkg.title}</h2>
          <p>
            Beim ersten Mal richtig: {donePkg.firstTry} von{" "}
            {donePkg.pkg.entries.length}.
          </p>
          {status}
          <div className="ui-grid2">
            <Button onClick={() => start(donePkg.pkg)}>Noch einmal</Button>
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => void toLearningBox(donePkg.pkg)}
            >
              In meine LernBox
            </Button>
            <Button variant="ghost" onClick={backToList}>
              Zur Themenliste
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section className="ui-page ui-stack" aria-labelledby="english-title">
      <PageHeader
        eyebrow="Englisch · allein üben"
        title="Englisch-Themen"
        id="english-title"
      >
        Such dir ein Thema aus und übe die Wörter. Beim Üben wird nichts
        gespeichert.
      </PageHeader>
      {status}
      {packages.length === 0 ? (
        <EmptyState title="Noch keine Themen">
          Die Englisch-Themen werden gerade geprüft. Bald kannst du hier üben.
        </EmptyState>
      ) : (
        <ul className="ui-stack" aria-label="Themen">
          {packages.map((pkg) => (
            <li key={pkg.id}>
              <Card className="ui-stack">
                <h2 className="ui-h-section">{pkg.title}</h2>
                <p className="ui-small ui-muted">{pkg.entries.length} Wörter</p>
                <div className="ui-grid2">
                  <Button
                    onClick={() => start(pkg)}
                    aria-label={`Üben: ${pkg.title}`}
                  >
                    Üben
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void toLearningBox(pkg)}
                    aria-label={`In meine LernBox: ${pkg.title}`}
                  >
                    In meine LernBox
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
