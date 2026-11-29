"use client";

import { QRCodeSVG } from "qrcode.react";
import { useId, useState, type ReactNode } from "react";
import { Button, EmptyState, Notice, PageHeader } from "../../ui/primitives";
import styles from "./practice-cards-screen.module.css";

/**
 * Übungskarten (L25-4): Die Lehrkraft stellt einen Bogen mit QR-Karten für
 * mitgelieferte Übungen zusammen und druckt ihn. Reine Ansicht: Karten,
 * Auswahl und Aktionen kommen als Props; nur die Wahl in den Feldern liegt hier.
 */

export type PracticeCardItem = {
  key: string;
  subject: string;
  title: string;
  detail?: string | undefined;
  /** Vollständige Adresse für den QR-Code; fehlt bis nach dem Laden. */
  url: string | undefined;
};

export type PracticeCardChoice = { id: string; label: string };

export type PracticeCardsScreenProps = {
  cards: readonly PracticeCardItem[];
  collections: readonly PracticeCardChoice[];
  stages: readonly PracticeCardChoice[];
  presets: readonly PracticeCardChoice[];
  texts: readonly PracticeCardChoice[];
  /** Bogen voll: keine weitere Karte. */
  full: boolean;
  limit: number;
  notice?: string | undefined;
  onAddWordBox: (collectionId: string, stage: string) => void;
  onAddMath: (presetId: string) => void;
  onAddText: (textId: string) => void;
  onRemove: (key: string) => void;
  onPrint: () => void;
};

function Picker({
  legend,
  hint,
  children,
  action,
  disabled,
  onAdd,
}: {
  legend: string;
  hint: string;
  children: ReactNode;
  action: string;
  disabled: boolean;
  onAdd: () => void;
}) {
  return (
    <fieldset className={styles.picker}>
      <legend className={styles.pickerTitle}>{legend}</legend>
      <p className="ui-tiny ui-muted">{hint}</p>
      <div className={styles.fields}>{children}</div>
      <Button variant="soft" size="sm" disabled={disabled} onClick={onAdd}>
        {action}
      </Button>
    </fieldset>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly PracticeCardChoice[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label className="ui-label" htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className="ui-input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Eine Karte: QR-Code und Klartext, zum Ausschneiden. */
export function PracticeCardTile({ card }: { card: PracticeCardItem }) {
  return (
    <article
      className={styles.card}
      aria-label={`${card.subject}: ${card.title}`}
    >
      <div className={styles.qr}>
        {card.url ? (
          <QRCodeSVG
            value={card.url}
            size={128}
            marginSize={0}
            role="img"
            aria-label={`QR-Code für ${card.title}`}
          />
        ) : null}
      </div>
      <div className={styles.cardText}>
        <p className={styles.subject}>{card.subject}</p>
        <p className={styles.title}>{card.title}</p>
        {card.detail ? <p className={styles.detail}>{card.detail}</p> : null}
        <p className={styles.footer}>Lernraum · Scannen und üben</p>
      </div>
    </article>
  );
}

export function PracticeCardsScreen({
  cards,
  collections,
  stages,
  presets,
  texts,
  full,
  limit,
  notice,
  onAddWordBox,
  onAddMath,
  onAddText,
  onRemove,
  onPrint,
}: PracticeCardsScreenProps) {
  const [collection, setCollection] = useState(collections[0]?.id ?? "");
  const [stage, setStage] = useState(stages[0]?.id ?? "");
  const [preset, setPreset] = useState(presets[0]?.id ?? "");
  const [text, setText] = useState(texts[0]?.id ?? "");

  return (
    <div className={styles.screen}>
      <div className={`ui-stack ${styles.noPrint}`}>
        <PageHeader eyebrow="Für die Kinder" title="Übungskarten">
          Drucke Karten mit QR-Code für mitgelieferte Übungen. Das Kind scannt
          die Karte und findet die Übung eingestellt vor; starten tut es selbst.
          Auf der Karte stehen nur Kennungen, keine Namen und keine eigenen
          Wörter. Du kannst die Karten jedes Jahr wieder nutzen.
        </PageHeader>

        <section className={styles.pickers} aria-label="Karte hinzufügen">
          <Picker
            legend="Rechtschreibung"
            hint="Eine Wortbox des Wortspeichers mit Stufe."
            action="Karte hinzufügen"
            disabled={full}
            onAdd={() => onAddWordBox(collection, stage)}
          >
            <Select
              label="Wortbox"
              value={collection}
              options={collections}
              onChange={setCollection}
            />
            <Select
              label="Stufe"
              value={stage}
              options={stages}
              onChange={setStage}
            />
          </Picker>
          <Picker
            legend="Kopfrechnen"
            hint="Eine feste Rechenvorgabe."
            action="Karte hinzufügen"
            disabled={full}
            onAdd={() => onAddMath(preset)}
          >
            <Select
              label="Vorgabe"
              value={preset}
              options={presets}
              onChange={setPreset}
            />
          </Picker>
          <Picker
            legend="Textbox"
            hint="Ein Text der Textbox."
            action="Karte hinzufügen"
            disabled={full}
            onAdd={() => onAddText(text)}
          >
            <Select
              label="Text"
              value={text}
              options={texts}
              onChange={setText}
            />
          </Picker>
        </section>

        {notice ? <Notice role="status">{notice}</Notice> : null}

        <div className="ui-between">
          <p className="ui-small ui-muted">
            {cards.length === 1
              ? "1 Karte auf dem Bogen"
              : `${cards.length} Karten auf dem Bogen`}{" "}
            · höchstens {limit}
          </p>
          <Button disabled={cards.length === 0} onClick={onPrint}>
            Bogen drucken
          </Button>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className={styles.noPrint}>
          <EmptyState title="Noch keine Karte auf dem Bogen">
            Wähle oben eine Übung und tippe auf „Karte hinzufügen“.
          </EmptyState>
        </div>
      ) : (
        <ul className={styles.sheet} aria-label="Bogen">
          {cards.map((card) => (
            <li key={card.key} className={styles.slot}>
              <PracticeCardTile card={card} />
              <Button
                variant="link"
                size="sm"
                className={styles.noPrint}
                aria-label={`${card.title} entfernen`}
                onClick={() => onRemove(card.key)}
              >
                Entfernen
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
