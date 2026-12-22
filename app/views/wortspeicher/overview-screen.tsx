"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { LearningWordStage } from "../../../src/domain/learning-word";
import { CORE_WORDS_PATH } from "../../../src/domain/core-word-practice";
import { SENTENCES_PATH } from "../../../src/domain/sentence-practice";
import { WORD_BOX_LIMITS } from "../../../src/domain/word-box";
import { useAreaVisible } from "../../release/release-context";
import {
  practicedWordsLabel,
  type BoxCoverage,
} from "../../../src/domain/word-store-progress";
import { Icon } from "../../ui/icons";
import {
  Button,
  ButtonLink,
  IconButton,
  Notice,
  ProgressBar,
} from "../../ui/primitives";
import { Sheet } from "../../ui/sheet";
import styles from "./wortspeicher.module.css";

export type WordBoxTile = {
  id: string;
  title: string;
  kind: "fest" | "eigen" | "unterricht";
  examples: string[];
  total: number;
  secure: number;
  /** Große Wortbank: steht unter den Kernwörtern (Entscheidung 102). */
  bank?: true | undefined;
  /**
   * Stufe der zuletzt abgeschlossenen Runde mit dem Box-Fortschritt (W-10).
   * Ohne `coverage` steht „n Wörter geübt“ (Fehlerwörter, W-12).
   */
  headline?:
    | {
        stage: LearningWordStage;
        coverage?: BoxCoverage | undefined;
        practicedWords: number;
      }
    | undefined;
};

/** Zählt Wörter, nie den Rest der Box (Entscheidung 83, I31-4). */
function wordCount(count: number) {
  return `${count} ${count === 1 ? "Wort" : "Wörter"}`;
}

/**
 * „Stufe 3 · 1 Wort geschafft“ bzw. „Stufe 3 · 8 Wörter geübt“. Ohne
 * Gesamtzahl und ohne „% der Box“ (Entscheidung 83).
 */
function headlineText(headline: NonNullable<WordBoxTile["headline"]>) {
  const { coverage } = headline;
  if (coverage === undefined || coverage.mastered === 0) {
    return `Stufe ${headline.stage} · ${practicedWordsLabel(headline.practicedWords)}`;
  }
  return `Stufe ${headline.stage} · ${wordCount(coverage.mastered)} geschafft`;
}

/** Übersicht der Wortboxen (Design 4d und 4f). */
export function OverviewScreen({
  tiles,
  dueCount,
  notice,
  noticeTone = "bad",
  ready,
  newBoxError,
  onStart,
  onMenu,
  onCreate,
  onMixed,
  worksheetHref,
  resumeOffer,
}: {
  tiles: readonly WordBoxTile[];
  dueCount: number;
  notice?: string | undefined;
  /** „good“ für Hinweise ohne Fehler, z. B. „Dein Teil für heute ist geschafft“. */
  noticeTone?: "bad" | "good";
  /** Erst nach dem Laden der Seite sind die Knöpfe bedienbar. */
  ready: boolean;
  newBoxError?: string | undefined;
  onStart: (id: string) => void;
  onMenu: (id: string) => void;
  onCreate: (title: string) => void | Promise<void>;
  onMixed: () => void;
  worksheetHref?: string | undefined;
  /** „Weitermachen“ für eine unterbrochene Runde (C-001). */
  resumeOffer?: ReactNode;
}) {
  // Satzformate das/dass und Großschreibung (Entscheidung 91), nur mit Freigabe.
  const sentencesVisible = useAreaVisible("saetze");
  // Kernwörter: Kontrastrunde und Beweiswort (R20-6/7), nur mit Freigabe.
  const coreWordsVisible = useAreaVisible("kernwoerter");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || pending) return;
    setPending(true);
    try {
      await onCreate(title.trim());
    } finally {
      setPending(false);
    }
  }

  const banks = tiles.filter((tile) => tile.bank);

  function renderTile(tile: WordBoxTile) {
    return (
      <li key={tile.id} className={styles.tile}>
        <button
          type="button"
          className={styles.tileMain}
          disabled={!ready}
          onClick={() => onStart(tile.id)}
        >
          <span className={styles.tileTitle}>{tile.title}</span>
          <span className={styles.tileExamples}>
            {tile.examples.length > 0
              ? tile.examples.join(", ")
              : "Noch keine Wörter"}
          </span>
          <span className={styles.tileProgress}>
            <ProgressBar
              value={tile.secure}
              max={Math.max(1, tile.total)}
              label={`${tile.title}: ${wordCount(tile.secure)} sicher`}
              tone="green"
            />
            <span className={styles.tileCount}>
              {wordCount(tile.secure)} sicher
            </span>
          </span>
          <span className={styles.tileBest}>
            {tile.headline ? headlineText(tile.headline) : "Noch nicht geübt"}
          </span>
        </button>
        <IconButton
          className={styles.tileMenu}
          label={`Wortliste von ${tile.title}`}
          disabled={!ready}
          onClick={() => onMenu(tile.id)}
        >
          <Icon name="list" size={18} />
        </IconButton>
      </li>
    );
  }

  return (
    <section className={styles.screen} aria-labelledby="wortspeicher-title">
      <header className={styles.head}>
        <h1 id="wortspeicher-title" className={styles.title} tabIndex={-1}>
          Wortspeicher
        </h1>
        {sentencesVisible ? (
          <ButtonLink variant="ghost" href={SENTENCES_PATH}>
            Sätze üben
          </ButtonLink>
        ) : null}
        {coreWordsVisible ? (
          <ButtonLink variant="ghost" href={CORE_WORDS_PATH}>
            Kernwörter üben
          </ButtonLink>
        ) : null}
        {worksheetHref ? (
          <ButtonLink variant="ghost" href={worksheetHref}>
            Laufzettel
          </ButtonLink>
        ) : null}
      </header>

      {resumeOffer}

      <div className="ui-card ui-card--dark ui-ws__hero">
        <div className="ui-grow">
          <p>
            <span className="ui-ws__hero-count">{dueCount}</span>{" "}
            <span className="ui-ws__hero-label">
              {dueCount === 1 ? "Trainingswort heute" : "Trainingswörter heute"}
            </span>
          </p>
          <p className="ui-small ui-muted">
            {dueCount > 0
              ? "Diese Wörter sind heute dran, quer durch alle Wortboxen."
              : "Heute ist noch nichts geplant. Wähle eine Wortbox und starte eine Runde."}
          </p>
        </div>
        <Button
          variant="gold"
          disabled={!ready || dueCount === 0}
          onClick={onMixed}
        >
          Gemischt trainieren
        </Button>
      </div>

      {notice ? (
        <Notice tone={noticeTone} role="status">
          {notice}
        </Notice>
      ) : null}

      <div className={styles.sectionHead}>
        <h2 id="wortboxen-title" className="ui-label">
          Wortboxen · antippen öffnet die Übung
        </h2>
      </div>
      <ul className={styles.tiles} aria-labelledby="wortboxen-title">
        {tiles.filter((tile) => !tile.bank).map(renderTile)}
        <li className={`${styles.tile} ${styles.tileNew}`}>
          <button
            type="button"
            className={styles.tileMain}
            disabled={!ready}
            onClick={() => {
              setTitle("");
              setCreating(true);
            }}
          >
            <Icon name="plus" size={22} />
            <span className={styles.tileTitle}>Neue Wortbox</span>
          </button>
        </li>
      </ul>

      {banks.length > 0 ? (
        <>
          <div className={styles.sectionHead}>
            <h2 id="wortbanken-title" className="ui-label">
              Große Wortboxen · noch mehr Wörter zum Weiterüben
            </h2>
          </div>
          <ul className={styles.tiles} aria-labelledby="wortbanken-title">
            {banks.map(renderTile)}
          </ul>
        </>
      ) : null}

      <Sheet
        open={creating}
        title="Neue Wortbox"
        onClose={() => setCreating(false)}
      >
        <form className="ui-stack" onSubmit={submit}>
          <label className="ui-stack" style={{ ["--gap" as string]: "6px" }}>
            <span className="ui-small ui-muted">Name der Wortbox</span>
            <input
              className="ui-field"
              value={title}
              maxLength={WORD_BOX_LIMITS.titleMax}
              onChange={(event) => setTitle(event.target.value)}
              autoComplete="off"
            />
          </label>
          {newBoxError ? (
            <Notice tone="bad" role="alert">
              {newBoxError}
            </Notice>
          ) : null}
          <div className={styles.actions}>
            <Button type="submit" disabled={!title.trim() || pending}>
              Wortbox anlegen
            </Button>
            <Button variant="ghost" onClick={() => setCreating(false)}>
              Abbrechen
            </Button>
          </div>
        </form>
      </Sheet>
    </section>
  );
}
