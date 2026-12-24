"use client";

import { useState, type ReactNode } from "react";
import {
  TASK_FORMS,
  type Task,
} from "../../../src/domain/companion/dungeon/tasks";
import { STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES } from "../../../src/domain/running-dictation-input";
import { Button, Notice } from "../../ui/primitives";
import styles from "./dungeon.module.css";

export type TaskPanelProps = {
  task: Task;
  /** Das Wort ist verdeckt, jetzt wird geschrieben. */
  hidden: boolean;
  result: { answer: string; correct: boolean } | null;
  heading: string;
  /** Was die richtige Aufgabe gebracht hat, z. B. „1 Tinte dazu.“ */
  reward?: string;
  /** Was ein altes Fehlerwort hier bringt. */
  mistakeBonus?: string;
  /** Beschriftung nach der Rückmeldung. */
  next?: string;
  aside?: ReactNode;
  onHide: () => void;
  onAnswer: (answer: string) => void;
  onNext: () => void;
};

/** Der Satz mit dem Wort: hervorgehoben oder als Lücke. */
function Sentence({ task, gap = false }: { task: Task; gap?: boolean }) {
  const start = task.sentence.indexOf(task.word);
  return (
    <p className={styles.sentence}>
      {task.sentence.slice(0, start)}
      {gap ? (
        <u className={styles.blank}>
          <span className="ui-sr-only">Lücke</span>
        </u>
      ) : (
        <u>{task.word}</u>
      )}
      {task.sentence.slice(start + task.word.length)}
    </p>
  );
}

/** Das Wort mit seiner schwierigen Stelle: markiert oder als Lücke. */
function Word({ task, gap = false }: { task: Task; gap?: boolean }) {
  const { index, letters } = task.spot;
  return (
    <p className={styles.word}>
      {task.word.slice(0, index)}
      <u>{gap ? <span className="ui-sr-only">Lücke</span> : letters}</u>
      {task.word.slice(index + letters.length)}
    </p>
  );
}

function AnswerForm({ onAnswer }: Pick<TaskPanelProps, "onAnswer">) {
  const [answer, setAnswer] = useState("");
  return (
    <form
      className={styles.answer}
      onSubmit={(event) => {
        event.preventDefault();
        if (answer.trim()) onAnswer(answer);
      }}
    >
      <label htmlFor="dungeon-answer">Schreib das Wort</label>
      <input
        {...STRICT_RUNNING_DICTATION_INPUT_ATTRIBUTES}
        id="dungeon-answer"
        className="ui-input"
        value={answer}
        data-focus=""
        onChange={(event) => setAnswer(event.target.value)}
      />
      <Button type="submit" variant="dark">
        Prüfen
      </Button>
    </form>
  );
}

function Question(props: TaskPanelProps) {
  const { task, hidden, onHide, onAnswer } = props;
  const sentence = task.form === "sentence";
  if (task.options.length > 0) {
    const gap = task.form === "gap";
    return (
      <>
        <p>
          {gap
            ? "Was gehört in die Lücke?"
            : "Welcher Trick hilft bei der markierten Stelle?"}
        </p>
        <Word task={task} gap={gap} />
        <div className={gap ? styles.letters : styles.options}>
          {task.options.map((option) => (
            <Button
              key={option}
              variant="soft"
              onClick={() => onAnswer(option)}
            >
              {option}
            </Button>
          ))}
        </div>
      </>
    );
  }
  if (!hidden) {
    return (
      <>
        <p>
          {sentence
            ? "Lies den Satz und präge dir das markierte Wort ein."
            : "Präge dir das Wort ein. Danach schreibst du es auswendig."}
        </p>
        {sentence ? (
          <Sentence task={task} />
        ) : (
          <p className={styles.word}>{task.word}</p>
        )}
        <Button variant="dark" onClick={onHide} data-focus="">
          Verdecken und schreiben
        </Button>
      </>
    );
  }
  return (
    <>
      {sentence ? <Sentence task={task} gap /> : null}
      <AnswerForm onAnswer={onAnswer} />
    </>
  );
}

function Feedback({ task, result, reward, next, onNext }: TaskPanelProps) {
  const { answer, correct } = result!;
  const wrote = TASK_FORMS[task.form].written
    ? `Du hast „${answer}“ geschrieben. `
    : "";
  return (
    <>
      {task.form === "sentence" ? (
        <Sentence task={task} />
      ) : (
        <Word task={task} />
      )}
      <Notice tone={correct ? "good" : "bad"} role="status">
        {correct ? `Stimmt. ${reward ?? ""}` : `${wrote}${task.hint}`}
      </Notice>
      <Button variant="dark" onClick={onNext} data-focus="">
        {next ?? "Weiter"}
      </Button>
    </>
  );
}

/** Eine kleine Aufgabe: im Raum oder als Einsatz für eine Karte. */
export function TaskPanel(props: TaskPanelProps) {
  const { task, result, heading, mistakeBonus = "", aside } = props;
  return (
    <div className={styles.task}>
      <div className="ui-between ui-wrap">
        <h2 className={styles.heading} tabIndex={-1} data-heading="">
          {heading}
        </h2>
        {aside}
      </div>
      {task.mistake && !result ? <p>Altes Fehlerwort{mistakeBonus}</p> : null}
      {result ? <Feedback {...props} /> : <Question {...props} />}
    </div>
  );
}
