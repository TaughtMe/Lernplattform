"use client";

import { QRCodeSVG } from "qrcode.react";
import {
  exerciseCardHref,
  exerciseCardTitle,
  type ExerciseCard,
} from "../../../src/domain/exercise-card";
import { cx } from "../parts/parts";
import styles from "./exercise-cards-screen.module.css";
import { ExercisePicker } from "./exercise-picker";
import { manageStyles as m } from "./manage-parts";

/** Obergrenze: zwölf Karten sind vier A4-Seiten à 2 × 3. */
export const MAX_EXERCISE_CARDS = 12;

/**
 * Übungskarten (L25-4, Lehrerseite): Wortbox- und Kopfrechenkarten wählen und
 * als Bogen mit QR-Codes drucken. Nichts ist vorgewählt (Entscheidung 86).
 * Reine Ansicht: Karten, Adresse und Aktionen kommen als Props.
 */
export function ExerciseCardsScreen({
  cards,
  origin,
  onAdd,
  onRemove,
  onPrint,
}: {
  cards: readonly ExerciseCard[];
  /** `window.location.origin`; leer, solange er noch nicht bekannt ist. */
  origin: string;
  onAdd: (card: ExerciseCard) => void;
  onRemove: (index: number) => void;
  onPrint: () => void;
}) {
  const full = cards.length >= MAX_EXERCISE_CARDS;

  return (
    <div className={styles.layout}>
      <div className={cx(m.card, styles.panel, styles.screenOnly)}>
        <ExercisePicker onAdd={onAdd} disabled={full} />
      </div>

      <div className={cx(m.card, styles.panel, styles.screenOnly)}>
        <div className={styles.row}>
          <h2 className={styles.legend}>Auf dem Bogen</h2>
          <span className={m.count}>
            {cards.length} von {MAX_EXERCISE_CARDS}
          </span>
        </div>
        {cards.length === 0 ? (
          <p className={m.hint}>
            Noch keine Karte. Wähle oben eine Übung und füge sie hinzu.
          </p>
        ) : (
          <ul className={styles.list}>
            {cards.map((card, index) => (
              <li key={exerciseCardHref(card)} className={styles.item}>
                <span>{exerciseCardTitle(card)}</span>
                <button
                  type="button"
                  className={m.soft}
                  aria-label={`${exerciseCardTitle(card)} entfernen`}
                  onClick={() => onRemove(index)}
                >
                  Entfernen
                </button>
              </li>
            ))}
          </ul>
        )}
        {full ? (
          <p className={m.hint}>
            Der Bogen ist voll. Entferne eine Karte, um eine andere
            hinzuzufügen.
          </p>
        ) : null}
        <div className={m.actions}>
          <button
            type="button"
            className={m.green}
            disabled={cards.length === 0 || !origin}
            onClick={onPrint}
          >
            Bogen drucken
          </button>
        </div>
      </div>

      {cards.length > 0 && origin ? (
        <ul className={styles.sheet} aria-label="Bogen mit Übungskarten">
          {cards.map((card) => (
            <li key={exerciseCardHref(card)} className={styles.card}>
              <p className={styles.cardTitle}>{exerciseCardTitle(card)}</p>
              <span className={styles.qr}>
                <QRCodeSVG
                  value={`${origin}${exerciseCardHref(card)}`}
                  size={256}
                  level="M"
                  role="img"
                  aria-label={`QR-Code: ${exerciseCardTitle(card)}`}
                />
              </span>
              <p className={styles.scan}>Mit dem Tablet scannen</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
