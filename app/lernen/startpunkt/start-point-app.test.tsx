import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  levelAfterProbe,
  levelAfterStartPoint,
  type PracticeLevel,
} from "../../../src/domain/practice-level";
import { StartPointApp } from "./start-point-app";

function repository() {
  return {
    recordSpelling: vi.fn().mockResolvedValue(false),
    recordMath: vi.fn().mockResolvedValue(false),
  };
}

/** Gemerkter Startpunkt im Arbeitsspeicher, mit den Regeln der Domäne. */
function levelRepository(initial?: PracticeLevel, ready = false) {
  let level = initial;
  const now = "2026-12-23T12:00:00.000Z";
  return {
    current: () => level,
    load: vi.fn(async (subject: string) =>
      level?.id === subject
        ? {
            level,
            progress: { counted: 10, clean: ready ? 9 : 6, ready },
          }
        : undefined,
    ),
    saveStartPoint: vi.fn(
      async (found: Pick<PracticeLevel, "id" | "levelId" | "stage">) =>
        (level = levelAfterStartPoint(level, found, now)),
    ),
    saveProbe: vi.fn(
      async (input: { passed: boolean }) =>
        (level = levelAfterProbe(level!, input.passed, now)),
    ),
  };
}

const MATH_LEVEL: PracticeLevel = {
  id: "math",
  levelId: "bis-20",
  since: "2026-12-23T08:00:00.000Z",
};

/** Rechnet die gezeigte Aufgabe („47 + 8 = _“) aus. */
function solveShown() {
  const [, left, sign, right] = document
    .querySelector(".ui-big-num")!
    .textContent!.match(/(\d+)\s*([+−-])\s*(\d+)/)!;
  return String(
    sign === "+" ? Number(left) + Number(right) : Number(left) - Number(right),
  );
}

const FORBIDDEN = [
  /fällig/i,
  /leitner/i,
  /durchgang/i,
  /merkstufe/i,
  /prozent/i,
  /%/,
];

async function answer(user: ReturnType<typeof userEvent.setup>, text: string) {
  await user.type(
    await screen.findByLabelText(/./, { selector: "input" }),
    text,
  );
  await user.click(screen.getByRole("button", { name: "Weiter" }));
}

/** Ohne Stimme: Wort ansehen, verdecken, dann schreiben. */
async function coverAndAnswer(
  user: ReturnType<typeof userEvent.setup>,
  text: string,
) {
  await user.click(
    await screen.findByRole("button", { name: "Wort verdecken" }),
  );
  await answer(user, text);
}

describe("Startpunkt: Container", () => {
  it("fragt zuerst nach dem Bereich und verspricht keinen Test", () => {
    render(<StartPointApp repository={repository()} />);
    expect(
      screen.getByRole("heading", { name: "Wir suchen deinen Startpunkt" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/kein Test/)).toBeInTheDocument();
    expect(screen.getByText("Rechtschreibung")).toBeInTheDocument();
    expect(screen.getByText("Kopfrechnen")).toBeInTheDocument();
  });

  it("beginnt beim Kopfrechnen mit einer Aufwärmaufgabe, geht bei Fehlern abwärts und stellt die Übung ein", async () => {
    const user = userEvent.setup();
    const store = repository();
    render(<StartPointApp repository={store} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );

    // Aufwärmaufgabe, dann die Mitte (Geteilt), Mal, Plus und Minus bis 100.
    expect(screen.getByText("5 + 4")).toBeInTheDocument();
    await answer(user, "9");
    expect(screen.getByText("42 : 6")).toBeInTheDocument();
    await answer(user, "9999");
    expect(screen.getByText("6 · 7")).toBeInTheDocument();
    await answer(user, "9999");
    await answer(user, "55");
    await answer(user, "36");

    expect(
      await screen.findByRole("heading", { name: "Mal-Aufgaben (Einmaleins)" }),
    ).toBeInTheDocument();
    // Was gelang, steht zuerst (I31-8).
    expect(
      screen.getByText(
        "3 Aufgaben hast du richtig gelöst. Wir stellen das beim Kopfrechnen für dich ein.",
      ),
    ).toBeInTheDocument();
    expect(store.recordMath).toHaveBeenCalledTimes(5);
    expect(store.recordMath.mock.calls[0]![0]).toMatchObject({
      answer: "9",
      attemptId: "math:warm-up",
    });
    for (const word of FORBIDDEN) {
      expect(document.body).not.toHaveTextContent(word);
    }
    expect(screen.getByRole("link", { name: "Los geht's" })).toHaveAttribute(
      "href",
      "/frei/mathematics?rechnen=mal&bis=100&von=startpunkt",
    );
  });

  it("stellt bei Rechtschreibung die Wortbox und Stufe ein, an der es hakte", async () => {
    const user = userEvent.setup();
    const store = repository();
    render(<StartPointApp repository={store} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[0]!,
    );

    // Ohne Stimme (Test) erscheint das Lückenwort.
    expect(await screen.findByText("Aufgabe 1")).toBeInTheDocument();
    for (const text of ["Tier", "Jake", "Sonne", "Mutter"]) {
      await coverAndAnswer(user, text);
    }

    expect(
      await screen.findByRole("heading", { name: "Wortbox „ck oder k“" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "3 Aufgaben hast du richtig gelöst. Wir stellen „Wenige Lücken“ für dich ein.",
      ),
    ).toBeInTheDocument();
    expect(store.recordSpelling).toHaveBeenCalledTimes(4);
    expect(store.recordSpelling.mock.calls[1]![0]).toMatchObject({
      word: "Jacke",
      answer: "Jake",
      stage: 3,
      attemptId: "spelling:3:0",
    });
    expect(screen.getByRole("link", { name: "Los geht's" })).toHaveAttribute(
      "href",
      "/frei/german/lernwoerter?sammlung=kern-ck&stufe=2&von=startpunkt",
    );
    expect(
      screen.getByRole("link", { name: "Selbst wählen" }),
    ).toBeInTheDocument();
    for (const word of FORBIDDEN) {
      expect(document.body).not.toHaveTextContent(word);
    }
  });

  it("wertet Kleinschreibung nicht als Rechtschreibfehler, weist aber darauf hin", async () => {
    const user = userEvent.setup();
    const store = repository();
    render(<StartPointApp repository={store} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[0]!,
    );
    const words =
      "tier jacke zucker katze mütze hund berg bäume hände straße fluss";
    for (const text of words.split(" ")) await coverAndAnswer(user, text);

    expect(
      await screen.findByRole("heading", { name: "Wortbox „ss, ß oder s“" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Denke noch daran: Nomen schreibst du groß\./),
    ).toBeInTheDocument();
    expect(store.recordSpelling).toHaveBeenCalledTimes(11);
  });

  it("liest das Lückenwort für Screenreader vor", async () => {
    const user = userEvent.setup();
    render(<StartPointApp repository={repository()} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[0]!,
    );
    // Zuerst das Wort allein, dann nur noch das Lückenmuster (nie beides).
    expect(await screen.findByText("Tier")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Wort verdecken" }));
    expect(screen.queryByText("Tier")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveFocus();
    const pattern = await screen.findByLabelText(/Lücke/, { selector: "p" });
    expect(pattern).toHaveTextContent("_");
  });

  it("sagt ohne Sprachausgabe, warum das Wort zu sehen statt zu hören ist", async () => {
    const user = userEvent.setup();
    render(<StartPointApp repository={repository()} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[0]!,
    );
    expect(
      await screen.findByText(
        "Dieses Gerät kann nicht vorlesen. Darum siehst du das Wort zuerst. Danach fehlen Buchstaben.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Anhören" }),
    ).not.toBeInTheDocument();
  });

  it("lässt sich wiederholen und beginnt dann wieder bei der Auswahl", async () => {
    const user = userEvent.setup();
    render(<StartPointApp repository={repository()} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );
    for (let index = 0; index < 6; index += 1) await answer(user, "9999");
    await user.click(
      await screen.findByRole("button", { name: "Noch einmal suchen" }),
    );
    expect(screen.getByText("Rechtschreibung")).toBeInTheDocument();
  });

  it("geht mit „Aufhören“ zurück zur Auswahl", async () => {
    const user = userEvent.setup();
    render(<StartPointApp repository={repository()} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );
    await user.click(screen.getByRole("button", { name: "Aufhören" }));
    expect(screen.getByText("Rechtschreibung")).toBeInTheDocument();
  });

  it("macht trotz Speicherfehler weiter und sagt es kurz", async () => {
    const user = userEvent.setup();
    const store = repository();
    store.recordMath.mockRejectedValue(new Error("voll"));
    render(<StartPointApp repository={store} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );
    await answer(user, "1");
    await waitFor(() =>
      expect(screen.getByText(/nicht gespeichert/)).toBeInTheDocument(),
    );
    expect(screen.getByText("Aufgabe 2")).toBeInTheDocument();
  });

  it("verlangt eine Eingabe, bevor es weitergeht", async () => {
    const user = userEvent.setup();
    render(<StartPointApp repository={repository()} />);
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );
    expect(screen.getByRole("button", { name: "Weiter" })).toBeDisabled();
  });
});

describe("Startpunkt steigt beim Üben mit", () => {
  it("merkt den gefundenen Startpunkt und zeigt ihn in der Auswahl", async () => {
    const user = userEvent.setup();
    const levels = levelRepository();
    render(
      <StartPointApp repository={repository()} levelRepository={levels} />,
    );
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );
    for (let index = 0; index < 6; index += 1) await answer(user, "9999");
    await user.click(
      await screen.findByRole("button", { name: "Noch einmal suchen" }),
    );
    expect(levels.current()).toMatchObject({ id: "math", levelId: "bis-10" });
    expect(
      await screen.findByText("„Plus und Minus bis 10“"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Bisher auf Anhieb richtig: 6 von 10/),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Weiter üben: Plus und Minus bis 10" }),
    ).toHaveAttribute(
      "href",
      "/frei/mathematics?rechnen=plus,minus&bis=10&von=startpunkt",
    );
    expect(
      screen.queryByRole("button", { name: /Nächsten Schritt/ }),
    ).not.toBeInTheDocument();
  });

  it("stuft bei einem schwächeren neuen Startpunkt nicht zurück", async () => {
    const user = userEvent.setup();
    const levels = levelRepository(MATH_LEVEL);
    render(
      <StartPointApp repository={repository()} levelRepository={levels} />,
    );
    await user.click(
      screen.getAllByRole("button", { name: "Startpunkt suchen" })[1]!,
    );
    for (let index = 0; index < 6; index += 1) await answer(user, "9999");
    expect(
      await screen.findByText(/Gemerkt bleibt „Plus und Minus bis 20“/),
    ).toBeInTheDocument();
    expect(levels.current()).toEqual(MATH_LEVEL);
  });

  it("rückt nach zwei richtigen Probeaufgaben auf", async () => {
    const user = userEvent.setup();
    const store = repository();
    const levels = levelRepository(MATH_LEVEL, true);
    render(<StartPointApp repository={store} levelRepository={levels} />);
    await user.click(
      await screen.findByRole("button", {
        name: "Nächsten Schritt probieren: Plus und Minus bis 100",
      }),
    );
    await answer(user, solveShown());
    expect(levels.saveProbe).not.toHaveBeenCalled();
    await answer(user, solveShown());
    expect(
      await screen.findByRole("heading", { name: "Plus und Minus bis 100" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Los geht's" })).toHaveAttribute(
      "href",
      "/frei/mathematics?rechnen=plus,minus&bis=100&von=startpunkt",
    );
    expect(levels.current()?.levelId).toBe("bis-100");
    expect(store.recordMath).toHaveBeenCalledTimes(2);
  });

  it("endet beim ersten Fehler der Probe ohne Tadel und bleibt beim Schritt", async () => {
    const user = userEvent.setup();
    const levels = levelRepository(
      {
        id: "spelling",
        levelId: "kern-ck",
        stage: 2,
        since: "2026-12-23T08:00:00.000Z",
      },
      true,
    );
    render(
      <StartPointApp repository={repository()} levelRepository={levels} />,
    );
    await user.click(
      await screen.findByRole("button", {
        name: "Nächsten Schritt probieren: tz oder z",
      }),
    );
    await coverAndAnswer(user, "falsch");
    expect(
      await screen.findByRole("heading", { name: "ck oder k" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/„tz oder z“ kommt später/)).toBeInTheDocument();
    expect(levels.current()?.levelId).toBe("kern-ck");
    for (const word of FORBIDDEN) {
      expect(document.body).not.toHaveTextContent(word);
    }
  });
});
