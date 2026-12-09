"use client";

import { QRCodeSVG } from "qrcode.react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  exerciseCardHref,
  exerciseCardTitle,
} from "../../src/domain/exercise-card";
import {
  acceptStudentAssignment,
  type StudentAssignment,
} from "../../src/domain/student-assignment";
import {
  createStudentPerformanceCode,
  TEACHER_SUBJECT_LABELS,
} from "../../src/domain/teacher-workspace";
import { createAssignmentProgressRepository } from "../../src/storage/assignment-progress";
import {
  createStudentAssignmentRepository,
  createStudentClassesRepository,
} from "../../src/storage/student-classes";
import { Button, ButtonLink, EmptyState, Pill } from "../ui/primitives";
import { QrCodeScanner } from "../ui/qr-scanner";
import { ReadAloudButton } from "../ui/read-aloud-button";

const SUBJECT_ROUTES: Record<StudentAssignment["subject"], string> = {
  german: "/lernen/faecher/deutsch",
  vocabulary: "/lernen/faecher/vokabeln",
  mathematics: "/lernen/faecher/mathematik",
  typing: "/lernen/faecher/tastschreiben",
  custom: "/lernen",
};

export function StudentAssignments() {
  const assignmentRepository = useMemo(
    () => createStudentAssignmentRepository(),
    [],
  );
  const classRepository = useMemo(() => createStudentClassesRepository(), []);
  const [assignments, setAssignments] = useState<StudentAssignment[]>([]);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [performanceCode, setPerformanceCode] = useState("");
  const [performanceTitle, setPerformanceTitle] = useState("");
  const [rounds, setRounds] = useState<Record<string, number>>({});
  const progressRepository = useMemo(
    () => createAssignmentProgressRepository(),
    [],
  );
  /** Aufträge, die gerade oder schon automatisch abgeschlossen wurden. */
  const autoCompleting = useRef(new Set<string>());
  /** Lauffolge: ein späterer Lauf macht einen früheren, noch laufenden ungültig. */
  const runId = useRef(0);

  const completeAssignment = useCallback(
    async (assignment: StudentAssignment, automatic = false) => {
      const memberships = await classRepository.list();
      const membership = memberships.find(
        ({ membershipId }) => membershipId === assignment.membershipId,
      );
      if (!membership) {
        setMessage(
          "Die zugehörige Klasseneinschreibung fehlt auf diesem Gerät.",
        );
        return;
      }
      const completedAt = new Date().toISOString();
      const sequence = assignment.sequence + 1;
      const completed: StudentAssignment = {
        ...assignment,
        status: "completed",
        completedAt,
        sequence,
      };
      await assignmentRepository.put(completed);
      const resultCode = await createStudentPerformanceCode(
        {
          version: 1,
          assignmentId: assignment.id,
          classId: assignment.classId,
          membershipId: assignment.membershipId,
          sequence,
          completedAt,
          result: "completed",
        },
        membership.enrollmentToken,
      );
      setPerformanceCode(resultCode);
      setPerformanceTitle(assignment.title);
      setAssignments(await assignmentRepository.list());
      setMessage(
        automatic
          ? "Geschafft! Alle Runden sind gespielt. Zeige den Leistungs-QR deiner Lehrkraft."
          : "Aufgabe abgeschlossen. Zeige den Leistungs-QR deiner Lehrkraft.",
      );
    },
    [assignmentRepository, classRepository],
  );

  const refresh = useCallback(async () => {
    const run = ++runId.current;
    const list = await assignmentRepository.list();
    setAssignments(list);
    const counted: Record<string, number> = {};
    for (const assignment of list) {
      if (!assignment.exercise || assignment.status === "completed") continue;
      counted[assignment.id] = await progressRepository.countRounds(
        assignment.exercise,
        assignment.issuedAt,
      );
    }
    if (run !== runId.current) return;
    setRounds(counted);
    for (const assignment of list) {
      const { exercise, targetRounds } = assignment;
      if (!exercise || !targetRounds || assignment.status === "completed") {
        continue;
      }
      if ((counted[assignment.id] ?? 0) < targetRounds) continue;
      if (autoCompleting.current.has(assignment.id)) continue;
      autoCompleting.current.add(assignment.id);
      try {
        // Frisch lesen: ein zweiter Tab kann den Auftrag schon abgeschlossen haben.
        const current = await assignmentRepository.get(assignment.id);
        if (current && current.status !== "completed") {
          await completeAssignment(current, true);
        }
      } catch {
        autoCompleting.current.delete(assignment.id);
      }
    }
  }, [assignmentRepository, progressRepository, completeAssignment]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void refresh(), 0);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    return () => {
      window.clearTimeout(initialLoad);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
    };
  }, [refresh]);

  const importCode = useCallback(
    async (value: string) => {
      setMessage("");
      try {
        const memberships = await classRepository.list();
        const incoming = acceptStudentAssignment(value, memberships);
        const existing = await assignmentRepository.get(incoming.id);
        await assignmentRepository.put(
          existing
            ? {
                ...incoming,
                status: existing.status,
                completedAt: existing.completedAt,
                sequence: existing.sequence,
              }
            : incoming,
        );
        await refresh();
        setCode("");
        setMessage(
          existing
            ? `„${incoming.title}“ wurde ohne doppelten Eintrag aktualisiert.`
            : `„${incoming.title}“ wurde in deinen Lernraum übernommen.`,
        );
      } catch (cause) {
        setMessage(
          cause instanceof Error
            ? cause.message
            : "Der Aufgabencode ist ungültig.",
        );
      }
    },
    [assignmentRepository, classRepository, refresh],
  );

  async function submitCode(event: FormEvent) {
    event.preventDefault();
    await importCode(code);
  }

  return (
    <div className="ui-stack">
      <div className="ui-cols ui-cols--wide-left">
        <section className="ui-stack" aria-label="Meine Aufgaben">
          {assignments.length === 0 ? (
            <EmptyState title="Noch keine Aufgabe übernommen." />
          ) : (
            <ul className="ui-list">
              {assignments.map((assignment) => (
                <li key={assignment.id} className="ui-item">
                  <div
                    className="ui-stack ui-grow"
                    style={{ ["--gap" as string]: "4px" }}
                  >
                    <Pill tone="accent">
                      {TEACHER_SUBJECT_LABELS[assignment.subject]}
                    </Pill>
                    <h3 className="ui-h-section">{assignment.title}</h3>
                    <p className="ui-small">{assignment.instructions}</p>
                    {/* Aufgabenstellung der Lehrkraft (Entscheidung 58). */}
                    <div>
                      <ReadAloudButton
                        text={`${assignment.title}. ${assignment.instructions}`}
                        label={`Aufgabe „${assignment.title}“ vorlesen`}
                      />
                    </div>
                    {assignment.exercise && assignment.targetRounds ? (
                      <p className="ui-small">
                        <strong>
                          {exerciseCardTitle(assignment.exercise)}
                        </strong>
                        {" · "}
                        {assignment.status === "completed"
                          ? `${assignment.targetRounds} von ${assignment.targetRounds} Runden geschafft`
                          : `${Math.min(rounds[assignment.id] ?? 0, assignment.targetRounds)} von ${assignment.targetRounds} Runden`}
                      </p>
                    ) : null}
                    <p className="ui-tiny ui-muted">
                      {assignment.dueDate
                        ? `Abgabe bis ${new Intl.DateTimeFormat("de-DE").format(new Date(`${assignment.dueDate}T12:00:00`))}`
                        : "Ohne Frist"}
                    </p>
                  </div>
                  <div className="ui-item__actions">
                    {assignment.exercise ? (
                      <ButtonLink
                        size="sm"
                        href={exerciseCardHref(assignment.exercise)}
                      >
                        Übung öffnen
                      </ButtonLink>
                    ) : (
                      <ButtonLink
                        variant="ghost"
                        size="sm"
                        href={SUBJECT_ROUTES[assignment.subject]}
                      >
                        Fach öffnen
                      </ButtonLink>
                    )}
                    {!assignment.exercise ||
                    assignment.status === "completed" ? (
                      <Button
                        size="sm"
                        onClick={() => void completeAssignment(assignment)}
                      >
                        {assignment.status === "completed"
                          ? "Leistungs-QR neu erzeugen"
                          : "Als erledigt markieren"}
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form
          className="ui-card ui-card--soft ui-card--pad ui-stack"
          aria-labelledby="assignment-import-title"
          onSubmit={submitCode}
        >
          <div>
            <p className="ui-eyebrow">Von deiner Lehrkraft</p>
            <h2 id="assignment-import-title" className="ui-h-section">
              Aufgabe übernehmen
            </h2>
            <p className="ui-small ui-muted">
              Scanne den Aufgaben-QR oder füge den Code manuell ein.
            </p>
          </div>
          <label className="ui-labeled">
            Aufgabencode
            <textarea
              className="ui-textarea"
              required
              rows={4}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Code hier einfügen"
            />
          </label>
          <div className="ui-row">
            <QrCodeScanner onResult={(value) => void importCode(value)} />
            <Button type="submit">Aufgabe übernehmen</Button>
          </div>
        </form>
      </div>

      {message ? (
        <p className="ui-notice" role="status">
          {message}
        </p>
      ) : null}

      {performanceCode ? (
        <section
          className="ui-card ui-card--dark ui-card--pad ui-on-dark ui-transfer__result"
          aria-labelledby="performance-qr-title"
        >
          <div className="ui-qr-box">
            <QRCodeSVG value={performanceCode} size={220} level="M" />
          </div>
          <div className="ui-stack">
            <p className="ui-eyebrow">Abgabe ohne Konto</p>
            <h2 id="performance-qr-title" className="ui-h-section">
              Leistungs-QR für {performanceTitle}
            </h2>
            <p className="ui-small ui-muted">
              Enthält nur Aufgabe, Klassen- und Mitgliedschafts-ID,
              Abschlusszeit und Signatur – keine Antworten oder Klarnamen.
            </p>
          </div>
        </section>
      ) : null}
    </div>
  );
}
