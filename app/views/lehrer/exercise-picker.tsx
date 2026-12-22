"use client";

import { useState } from "react";
import {
  MATH_CARD_OPERATIONS,
  MATH_CARD_RANGES,
  type ExerciseCard,
} from "../../../src/domain/exercise-card";
import { LEARNING_WORD_COLLECTIONS } from "../../../src/domain/german-learning-content";
import { LEARNING_WORD_STAGES } from "../../../src/domain/learning-word";
import type { MentalMathOperation } from "../../../src/domain/mental-math";
import {
  MATH_KIND_LABELS,
  MATH_KINDS,
  type MathKindId,
} from "../../../src/domain/mental-math-kinds";
import styles from "./exercise-cards-screen.module.css";
import { manageStyles as m } from "./manage-parts";

const OPERATION_LABEL: Record<MentalMathOperation, string> = {
  add: "Plus",
  subtract: "Minus",
  multiply: "Mal",
  divide: "Geteilt",
};

/** Kernwörter zuerst, die großen Wortbanken danach (Entscheidung 102). */
const COLLECTION_GROUPS = [
  {
    label: "Kernwörter",
    collections: LEARNING_WORD_COLLECTIONS.filter(({ core }) => core),
  },
  {
    label: "Große Wortboxen",
    collections: LEARNING_WORD_COLLECTIONS.filter(({ core }) => !core),
  },
];

function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

export type ExercisePickerLabels = {
  wordbox: string;
  math: string;
  kinds: string;
};

export const CARD_PICKER_LABELS: ExercisePickerLabels = {
  wordbox: "Wortbox-Karte hinzufügen",
  math: "Rechenkarte hinzufügen",
  kinds: "Karte mit Aufgabenarten hinzufügen",
};

/**
 * Übungswahl der Lehrkraft (L25-4/L25-5): Wortbox + Stufe, Kopfrechnen mit
 * Rechenarten + Zahlenraum oder Mittelschul-Aufgabenarten. Nichts ist
 * vorgewählt (Entscheidung 86); gemeldet wird genau eine Übung je Klick.
 */
export function ExercisePicker({
  onAdd,
  disabled = false,
  labels = CARD_PICKER_LABELS,
}: {
  onAdd: (card: ExerciseCard) => void;
  disabled?: boolean;
  labels?: ExercisePickerLabels;
}) {
  const [collectionId, setCollectionId] = useState("");
  const [stage, setStage] = useState("");
  const [operations, setOperations] = useState<MentalMathOperation[]>([]);
  const [range, setRange] = useState("");
  const [kinds, setKinds] = useState<MathKindId[]>([]);
  const full = disabled;

  const stageValue = LEARNING_WORD_STAGES.find(
    (item) => String(item) === stage,
  );
  const rangeValue = MATH_CARD_RANGES.find((item) => String(item) === range);

  return (
    <>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>Wortbox</legend>
        <div className={styles.row}>
          <label className={m.field}>
            Wortbox
            <select
              className={m.select}
              value={collectionId}
              onChange={(event) => setCollectionId(event.target.value)}
            >
              <option value="">Wortbox wählen</option>
              {COLLECTION_GROUPS.map(({ label, collections }) => (
                <optgroup key={label} label={label}>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className={m.field}>
            Stufe
            <select
              className={m.select}
              value={stage}
              onChange={(event) => setStage(event.target.value)}
            >
              <option value="">Stufe wählen</option>
              {LEARNING_WORD_STAGES.map((item) => (
                <option key={item} value={item}>
                  Stufe {item}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={m.soft}
            disabled={full || !collectionId || stageValue === undefined}
            onClick={() => {
              if (!collectionId || stageValue === undefined) return;
              onAdd({ kind: "wortbox", collectionId, stage: stageValue });
            }}
          >
            {labels.wordbox}
          </button>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Kopfrechnen: Rechenarten</legend>
        <div className={styles.row}>
          {MATH_CARD_OPERATIONS.map((operation) => (
            <label key={operation} className={styles.check}>
              <input
                type="checkbox"
                checked={operations.includes(operation)}
                onChange={() =>
                  setOperations((list) => toggle(list, operation))
                }
              />
              {OPERATION_LABEL[operation]}
            </label>
          ))}
        </div>
        <div className={styles.row}>
          <label className={m.field}>
            Zahlenraum
            <select
              className={m.select}
              value={range}
              onChange={(event) => setRange(event.target.value)}
            >
              <option value="">Zahlenraum wählen</option>
              {MATH_CARD_RANGES.map((max) => (
                <option key={max} value={max}>
                  bis {max}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={m.soft}
            disabled={full || operations.length === 0 || !rangeValue}
            onClick={() => {
              if (rangeValue === undefined || operations.length === 0) return;
              onAdd({ kind: "kopfrechnen", operations, max: rangeValue });
            }}
          >
            {labels.math}
          </button>
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>Kopfrechnen: Mittelschule</legend>
        <div className={styles.row}>
          {MATH_KINDS.map((kind) => (
            <label key={kind} className={styles.check}>
              <input
                type="checkbox"
                checked={kinds.includes(kind)}
                onChange={() => setKinds((list) => toggle(list, kind))}
              />
              {MATH_KIND_LABELS[kind]}
            </label>
          ))}
        </div>
        <div className={styles.row}>
          <button
            type="button"
            className={m.soft}
            disabled={full || kinds.length === 0}
            onClick={() => {
              if (kinds.length === 0) return;
              onAdd({ kind: "kopfrechnen", mathKinds: kinds });
            }}
          >
            {labels.kinds}
          </button>
        </div>
      </fieldset>
    </>
  );
}
