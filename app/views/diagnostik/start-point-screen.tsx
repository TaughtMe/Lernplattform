"use client";

import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { Button, ButtonLink, Card, PageHeader } from "../../ui/primitives";
import { ReadAloudButton } from "../../ui/read-aloud-button";
import { SignButton } from "../../ui/sign-button";

export type StartPointChoice = {
  id: "spelling" | "math";
  title: string;
  detail: string;
  /** Gemerkter Startpunkt, der beim Üben mitsteigt (Entscheidung 106). */
  current?:
    | {
        title: string;
        status: string;
        href: string;
        /** Name des nächsten Schritts, sobald das Kind bereit dafür ist. */
        next?: string | undefined;
      }
    | undefined;
};

export type StartPointScreenProps =
  | {
      phase: "choose";
      choices: readonly StartPointChoice[];
      onChoose: (id: StartPointChoice["id"]) => void;
      /** Zwei Probeaufgaben des nächsten Schritts. */
      onProbe?: ((id: StartPointChoice["id"]) => void) | undefined;
    }
  | {
      phase: "task";
      /** Nummer der Aufgabe, ab 1. Eine Gesamtzahl gibt es bewusst nicht. */
      number: number;
      /** Überschrift; ohne Angabe die des Startpunkts. */
      title?: string | undefined;
      instruction: string;
      /**
       * Text für „Vorlesen“ (Entscheidung 58). Bei Rechtschreibung nur die
       * Anleitung, nie das Wort; bei Rechenaufgaben auch die Aufgabe.
       */
      readAloud?: string | undefined;
      /** Das Gezeigte: Lückenwort, Rechenaufgabe oder der Knopf zum Anhören. */
      prompt: ReactNode;
      /** Eingabe gleich aktivieren: nach dem Verdecken geht es ohne Tippen weiter. */
      focusInput?: boolean | undefined;
      /** Taste „+/−“ für Aufgaben mit negativen Zahlen. */
      signButton?: boolean | undefined;
      value: string;
      speaking: boolean;
      /** Nur bei „Hören und schreiben“. */
      onListen?: (() => void) | undefined;
      busy: boolean;
      saveIssue?: string | undefined;
      onChange: (value: string) => void;
      onSubmit: () => void;
      onStop: () => void;
    }
  | {
      /** Ohne Stimme: erst das Wort ansehen, dann als Lückenwort schreiben. */
      phase: "memorize";
      number: number;
      title?: string | undefined;
      word: string;
      /** Hinweis, warum das Wort nicht gesprochen wird (keine lokale Stimme). */
      voiceNotice?: string | undefined;
      onCover: () => void;
      onStop: () => void;
    }
  | {
      phase: "result";
      /** Ohne Angabe „Dein Startvorschlag“. */
      eyebrow?: string | undefined;
      title: string;
      detail: string;
      /** Ersetzt den Hinweis, dass alles nur ein Vorschlag ist. */
      hint?: string | undefined;
      saveIssue?: string | undefined;
      startHref: string;
      startLabel: string;
      otherHref: string;
      onRepeat: () => void;
      repeatLabel?: string | undefined;
    };

/**
 * „Wir suchen deinen Startpunkt“ (D2-1): kein Test, keine Zahl, kein Etikett.
 * Die Ansicht zeigt nur, was sie bekommt; Aufgaben, Antworten und Speicher
 * liegen im Container.
 */
export function StartPointScreen(props: StartPointScreenProps) {
  const cover = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { phase } = props;
  const focusInput = props.phase === "task" && props.focusInput === true;
  // Wort und Eingabe wechseln sich ab; ohne das ginge der Tastaturfokus verloren.
  useEffect(() => {
    if (phase === "memorize") cover.current?.focus();
    if (focusInput) input.current?.focus();
  }, [phase, focusInput]);

  if (props.phase === "choose") {
    return (
      <div className="ui-page">
        <PageHeader eyebrow="Zum Einstieg" title="Wir suchen deinen Startpunkt">
          Das ist kein Test und es gibt keine Note. Du machst ein paar Aufgaben,
          dann sagen wir dir, womit du gut anfangen kannst.
        </PageHeader>
        <div className="ui-stack">
          {props.choices.map((choice) => (
            <Card key={choice.id} className="ui-stack">
              <h2 className="ui-h-section">{choice.title}</h2>
              {choice.current ? (
                <>
                  <p>
                    Du bist bei <strong>„{choice.current.title}“</strong>.
                  </p>
                  <p className="ui-small ui-muted">{choice.current.status}</p>
                </>
              ) : (
                <p className="ui-small ui-muted">{choice.detail}</p>
              )}
              <div className="ui-row ui-wrap">
                {choice.current?.next && props.onProbe ? (
                  <Button
                    variant="gold"
                    onClick={() => props.onProbe?.(choice.id)}
                    aria-label={`Nächsten Schritt probieren: ${choice.current.next}`}
                  >
                    Nächsten Schritt probieren
                  </Button>
                ) : null}
                {choice.current ? (
                  <ButtonLink
                    href={choice.current.href}
                    aria-label={`Weiter üben: ${choice.current.title}`}
                  >
                    Weiter üben
                  </ButtonLink>
                ) : null}
                <Button
                  variant={choice.current ? "ghost" : "primary"}
                  onClick={() => props.onChoose(choice.id)}
                >
                  Startpunkt suchen
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (props.phase === "memorize") {
    return (
      <div className="ui-page">
        <PageHeader
          eyebrow={`Aufgabe ${props.number}`}
          title={props.title ?? "Wir suchen deinen Startpunkt"}
        />
        <Card look="pop" className="ui-stack">
          <p className="ui-label">Präge dir das Wort ein.</p>
          {props.voiceNotice ? (
            <p className="ui-notice">{props.voiceNotice}</p>
          ) : null}
          <p className="ui-big-num ui-center">{props.word}</p>
          <div className="ui-row ui-wrap">
            <button
              ref={cover}
              type="button"
              className="ui-btn ui-btn--primary"
              onClick={props.onCover}
            >
              Wort verdecken
            </button>
            <Button variant="ghost" onClick={props.onStop}>
              Aufhören
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (props.phase === "task") {
    const submit = (event: FormEvent) => {
      event.preventDefault();
      if (!props.busy && props.value.trim() !== "") props.onSubmit();
    };
    return (
      <div className="ui-page">
        <PageHeader
          eyebrow={`Aufgabe ${props.number}`}
          title={props.title ?? "Wir suchen deinen Startpunkt"}
        />
        <Card look="pop" className="ui-stack">
          <form className="ui-stack" onSubmit={submit}>
            <div className="ui-row ui-wrap">
              <label className="ui-label ui-grow" htmlFor="startpunkt-antwort">
                {props.instruction}
              </label>
              {props.readAloud ? (
                <ReadAloudButton
                  text={props.readAloud}
                  label="Aufgabe vorlesen"
                />
              ) : null}
            </div>
            <div className="ui-center">{props.prompt}</div>
            {props.onListen ? (
              <p className="ui-sr-only" role="status">
                {props.speaking ? "Das Wort wird gesprochen." : ""}
              </p>
            ) : null}
            <input
              id="startpunkt-antwort"
              ref={input}
              className="ui-field"
              value={props.value}
              onChange={(event) => props.onChange(event.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              disabled={props.busy}
            />
            {props.saveIssue ? (
              <p className="ui-notice ui-notice--bad" role="status">
                {props.saveIssue}
              </p>
            ) : null}
            <div className="ui-row ui-wrap">
              {props.signButton ? (
                <SignButton
                  value={props.value}
                  disabled={props.busy}
                  onChange={(next) => {
                    props.onChange(next);
                    input.current?.focus();
                  }}
                />
              ) : null}
              <Button
                type="submit"
                disabled={props.busy || props.value.trim() === ""}
              >
                Weiter
              </Button>
              <Button variant="ghost" onClick={props.onStop}>
                Aufhören
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="ui-page">
      <PageHeader
        eyebrow={props.eyebrow ?? "Dein Startvorschlag"}
        title={props.title}
      >
        {props.detail}
      </PageHeader>
      <Card look="pop" className="ui-stack">
        <p className="ui-small ui-muted">
          {props.hint ??
            "Das ist nur ein Vorschlag. Du entscheidest, womit du anfängst. Was noch nicht geklappt hat, üben wir bald noch einmal."}
        </p>
        {props.saveIssue ? (
          <p className="ui-notice ui-notice--bad" role="status">
            {props.saveIssue}
          </p>
        ) : null}
        <div className="ui-row ui-wrap">
          <ButtonLink href={props.startHref}>{props.startLabel}</ButtonLink>
          <Button variant="soft" onClick={props.onRepeat}>
            {props.repeatLabel ?? "Noch einmal suchen"}
          </Button>
          <ButtonLink variant="ghost" href={props.otherHref}>
            Selbst wählen
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}
