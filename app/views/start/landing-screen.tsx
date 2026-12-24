"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { avatarLabel } from "../../../src/domain/companion/avatar";
import { BrandLogo } from "../../ui/brand";
import { Icon } from "../../ui/icons";
import { CreatureImage } from "../../ui/creature-image";
import styles from "./landing-screen.module.css";

export type LandingScreenProps = {
  /** Bild des eigenen Wesens; vor dem Laden null. */
  avatar: string | null;
  /** Raumcode aus bis zu vier Zeichen. */
  code: string;
  /** Ziel des Links „Lehrerbereich“; ohne Angabe (null) fehlt der Link, z. B. im Gastmodus. */
  teacherHref: string | null;
  /** Ziel beim Tippen auf das Wesen (eigener Lernraum). */
  enterHref: string;
  onCodeChange?: (code: string) => void;
  /** Kamera-Knopf; erhält die Klasse aus dem Entwurf. Ohne Angabe ein schlichter Knopf. */
  renderScan?: (className: string) => ReactNode;
  /** Knopf „Als App installieren“ unter dem Code; erhält die Klasse aus dem Entwurf. */
  renderInstall?: (className: string) => ReactNode;
  /** Zusätzliche Hinweise unter dem Code, z. B. Verbindungsstatus. */
  notice?: ReactNode;
  /** Rechtliche Links unter dem Hinweis (nur auf der echten Startseite). */
  showLegal?: boolean;
};

const CODE_LENGTH = 4;

/** Startseite nach Design 2a: ein Tier, ein Code, sonst nichts. */
export function LandingScreen({
  avatar,
  code,
  teacherHref,
  enterHref,
  onCodeChange,
  renderScan,
  renderInstall,
  notice,
  showLegal = false,
}: LandingScreenProps) {
  const fields = useRef<Array<HTMLInputElement | null>>([]);
  const chars = Array.from(
    { length: CODE_LENGTH },
    (_, index) => code[index] ?? "",
  );

  function type(index: number, raw: string) {
    const char = raw
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(-1);
    const next = [...chars];
    next[index] = char;
    onCodeChange?.(next.join(""));
    if (char) fields.current[index + 1]?.focus();
  }

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <span className={styles.brand}>
          <BrandLogo height={28} onDark label="Lernraum" />
        </span>
        {teacherHref ? (
          <Link href={teacherHref} className={styles.teacher}>
            Lehrerbereich
          </Link>
        ) : null}
      </header>

      <section className={styles.stage} aria-labelledby="landing-greeting">
        <Link
          href={enterHref}
          className={styles.disc}
          aria-labelledby="landing-greeting"
        >
          {avatar ? (
            <CreatureImage
              avatar={avatar}
              size={224}
              fluid
              className={styles.animal}
            />
          ) : null}
        </Link>
        <div className={styles.greeting}>
          <h1 id="landing-greeting" className={styles.greetingTitle}>
            {avatar ? `Weiter als ${avatarLabel(avatar)}` : "Dein Lernraum"}
          </h1>
          <p className={styles.greetingHint}>Tippen öffnet deinen Lernraum</p>
        </div>
      </section>

      <div className={styles.code} role="group" aria-labelledby="landing-code">
        <div className={styles.codeHead}>
          <span id="landing-code" className={styles.codeLabel}>
            Raumcode
          </span>
          <span className={styles.codeSource}>von der Tafel oder per QR</span>
        </div>
        <div className={styles.codeFields}>
          {chars.map((char, index) => (
            <input
              key={index}
              ref={(element) => {
                fields.current[index] = element;
              }}
              className={styles.codeField}
              value={char}
              onChange={(event) => type(index, event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Backspace" && !char && index > 0) {
                  fields.current[index - 1]?.focus();
                }
              }}
              maxLength={2}
              autoComplete="off"
              autoCapitalize="characters"
              aria-label={`Raumcode Zeichen ${index + 1}`}
            />
          ))}
          {renderScan ? (
            renderScan(styles.scan)
          ) : (
            <button
              type="button"
              className={styles.scan}
              aria-label="Code mit Kamera scannen"
            >
              <Icon
                name="camera"
                size={30}
                strokeWidth={1.8}
                strokeLinejoin="miter"
              />
            </button>
          )}
        </div>
        {notice}
        {renderInstall?.(styles.install)}
        <p className={styles.note}>
          Ohne Konto · Dein Wesen gestaltest du im Profil
        </p>
        {showLegal ? (
          <nav className={styles.legal} aria-label="Rechtliches">
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
          </nav>
        ) : null}
      </div>
    </main>
  );
}
