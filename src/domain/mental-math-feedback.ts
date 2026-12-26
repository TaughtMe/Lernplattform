import {
  displayMathNumber,
  mathOperatorSymbol,
  parseMathAnswer,
  stripAnswerUnit,
  parseMentalMathExpression,
  type MathOperator,
  type MentalMathExpression,
  type MentalMathTask,
} from "./mental-math";
import { expressionSteps } from "./mental-math-expression-steps";
import {
  mathKindHint,
  mathKindSolutionSteps,
  parsePercentTask,
} from "./mental-math-kinds";
import {
  digitwiseSubtraction,
  hasHundredsBridge,
  mathTaskFeature,
} from "./mental-math-features";

/**
 * Hinweise und Lösungsweg bei falschen Kopfrechen-Antworten (Audit D-008).
 *
 * Die Fehlerart ist eine Vermutung aus Aufgabe und Antwort, keine Diagnose:
 * Zufallstreffer sind möglich (4 + 4 und 4 · 4 liegen nahe). Deshalb zeigt
 * die Oberfläche dem Kind nie die Fehlerart, nur die passende Strategie
 * (`mentalMathHint`). Die Fehlerart ist für Lehrkräfte gedacht und dort als
 * Vermutung zu kennzeichnen. Die Funktionen sind rein und verraten die Lösung
 * nicht; auch `mentalMathSolutionSteps` endet vor dem Ergebnis und fordert
 * das Kind zum Zu-Ende-Rechnen auf (Regeln M-1 und C4-3).
 */
export type MentalMathErrorKind =
  | "sign"
  | "digit-swap"
  | "place-value"
  | "decimal-point"
  | "operation-mix"
  | "tens-bridge"
  | "off-by-one"
  | "neighbor-fact"
  | "zero-rule"
  | "smaller-from-larger"
  | "hundreds-bridge"
  | "order-rule"
  | "percent-divisor"
  | "unknown";

/**
 * Bezeichnung der vermuteten Fehlerart für Lehrkräfte (CSV-Export, Spalte
 * „Fehlerart (Vermutung)“). Bei `unknown` gibt es keine Bezeichnung: Eine
 * leere Zelle ist ehrlicher als ein geratener Name. Kindern nie anzeigen.
 */
export const MENTAL_MATH_ERROR_LABELS: Readonly<
  Record<Exclude<MentalMathErrorKind, "unknown">, string>
> = {
  sign: "Vorzeichen",
  "digit-swap": "Zahlendreher",
  "place-value": "Stellenwert",
  "decimal-point": "Komma",
  "operation-mix": "Rechenart verwechselt",
  "tens-bridge": "Zehnerübergang",
  "off-by-one": "um eins daneben",
  "neighbor-fact": "Nachbaraufgabe",
  "zero-rule": "Null-Regel",
  "smaller-from-larger": "stellenweise kleiner von größer",
  "hundreds-bridge": "Übertrag bei Hundertern",
  "order-rule": "Rechenregeln nicht beachtet",
  "percent-divisor": "durch die Prozentzahl geteilt",
};

/** Toleranz für Vergleiche von Dezimalzahlen (Aufgaben rechnen mit 1e-9). */
const EPSILON = 1e-9;

function same(left: number, right: number) {
  return Math.abs(left - right) < EPSILON;
}

function isInteger(value: number) {
  return Number.isInteger(Math.round(value * 1e9) / 1e9);
}

/** Aufgabe mit allen drei Zahlen; bei Lückenaufgaben fehlt die gesuchte nur im Text. */
function partsOf(task: MentalMathTask): MentalMathExpression | null {
  if (task.operation === "mixed-expression") return null;
  return parseMentalMathExpression(task.source);
}

/** Die beiden sichtbaren Zahlen der Aufgabe (bei einer Lücke: die zwei anderen). */
function shownNumbers(task: MentalMathTask, parts: MentalMathExpression) {
  if (task.gap === "left") return [parts.right, parts.result] as const;
  if (task.gap === "right") return [parts.left, parts.result] as const;
  return [parts.left, parts.right] as const;
}

/** Ergebnisse aller Rechenarten mit den beiden sichtbaren Zahlen, in beide Richtungen. */
function otherResults(first: number, second: number) {
  const values = [
    first + second,
    first - second,
    second - first,
    first * second,
  ];
  if (second !== 0) values.push(first / second);
  if (first !== 0) values.push(second / first);
  return values;
}

/** Null-Regel: Mal oder Geteilt mit 0, die Antwort ist die andere Zahl (6 · 0 = 6). */
function isZeroRule(parts: MentalMathExpression, given: number) {
  const { left, operator, right } = parts;
  if (operator === "*")
    return (
      (right === 0 && left !== 0 && same(given, left)) ||
      (left === 0 && right !== 0 && same(given, right))
    );
  return operator === "/" && left === 0 && right !== 0 && same(given, right);
}

/** Ergebnis stur von links nach rechts, ohne Klammern und Punkt vor Strich. */
function leftToRight(source: string) {
  const [first = "", ...rest] = source.replace(/[()]/g, "").split(/\s+/);
  let value = Number(first);
  for (let index = 0; index + 1 < rest.length; index += 2) {
    const right = Number(rest[index + 1]);
    const sign = rest[index];
    if (sign === "+") value += right;
    else if (sign === "−") value -= right;
    else if (sign === "·") value *= right;
    else value /= right;
  }
  return value;
}

function swappedAdjacentDigits(expected: number, given: number) {
  if (!Number.isInteger(expected) || !Number.isInteger(given)) return false;
  if (expected < 0 !== given < 0) return false;
  const a = String(Math.abs(expected));
  const b = String(Math.abs(given));
  if (a.length !== b.length || a.length < 2 || a === b) return false;
  for (let index = 0; index < a.length - 1; index += 1) {
    const swapped =
      a.slice(0, index) + a[index + 1]! + a[index]! + a.slice(index + 2);
    if (swapped === b) return true;
  }
  return false;
}

/**
 * Vermutete Fehlerart einer falschen Antwort. Die Regeln laufen von der
 * spezifischsten zur häufigsten; die erste passende gewinnt:
 *
 * 0. `order-rule`: nur bei der Art „Rechenregeln“, stur von links nach rechts
 *    gerechnet (4 + 3 · 6 = 42 statt 22).
 *    `percent-divisor`: nur bei „Prozent“, durch die Prozentzahl geteilt
 *    (20 % von 60 = 3 statt 12).
 * 1. `sign`: richtige Zahl, falsches Vorzeichen.
 * 2. `digit-swap`: zwei benachbarte Ziffern vertauscht (54 statt 45).
 * 3. `place-value` / `decimal-point`: Faktor 10 oder 100 daneben, ohne bzw.
 *    mit Komma in der Aufgabe oder Antwort.
 * 4. `zero-rule` (Null-Regel): Mal oder Geteilt mit einer 0 in der Aufgabe,
 *    die Antwort ist die andere Zahl (6 · 0 = 6, 0 : 6 = 6); nicht bei
 *    Lücken vor dem Ergebnis. Steht vor `operation-mix`, weil 6 + 0 = 6 dort passt.
 * 5. `smaller-from-larger`: Minus mit Zehnerübergang, in jeder Stelle die
 *    kleinere Ziffer von der größeren abgezogen (53 − 27 = 34 statt 26); nicht
 *    bei Lücken vor dem Ergebnis.
 * 6. `operation-mix`: Ergebnis einer anderen Rechenart mit denselben Zahlen
 *    (Summe statt Differenz, Produkt statt Summe, Umkehrung bei Lücken); nur
 *    bei mehr als 1 Abstand zum richtigen Ergebnis.
 * 7. `tens-bridge`: bei Plus und Minus um genau 10 daneben, **nur wenn die
 *    Aufgabe einen echten Zehnerübergang hat** (Übertrag vergessen oder doppelt
 *    gezählt; 38 + 5 ja, 53 + 24 nein). Ohne Übergang bleibt es `unknown`.
 * 8. `hundreds-bridge`: bei Plus und Minus um genau 100 daneben, nur bei
 *    echtem Übertrag über die Hunderter (±100; 270 + 60 ja, 210 + 60 nein).
 * 9. `off-by-one`: um genau 1 daneben (typisch beim Zählen).
 * 10. `neighbor-fact`: beim Einmaleins das Ergebnis einer Nachbaraufgabe
 *    (7 · 8 statt 56 die 49 oder 63).
 * 11. sonst `unknown`; ebenso bei nicht lesbarer oder richtiger Antwort.
 */
export function classifyMentalMathError(
  task: MentalMathTask,
  givenAnswer: string,
): MentalMathErrorKind {
  const given = parseMathAnswer(stripAnswerUnit(task, givenAnswer));
  const expected = task.answer;
  if (given === null || same(given, expected)) return "unknown";
  const parts = partsOf(task);
  const difference = given - expected;

  if (task.kind === "order" && same(given, leftToRight(task.source)))
    return "order-rule";
  const percent = task.kind === "percent" ? parsePercentTask(task) : null;
  if (percent && same(given, percent.base / percent.rate))
    return "percent-divisor";

  if (expected !== 0 && same(given, -expected)) return "sign";
  if (swappedAdjacentDigits(expected, given)) return "digit-swap";

  if (expected !== 0) {
    for (const factor of [10, 100, 0.1, 0.01])
      if (same(given, expected * factor)) {
        const decimals = [
          expected,
          given,
          ...(parts ? [parts.left, parts.right] : []),
        ].some((value) => !isInteger(value));
        return decimals ? "decimal-point" : "place-value";
      }
  }

  if (parts && (!task.gap || task.gap === "result")) {
    if (isZeroRule(parts, given)) return "zero-rule";
    if (
      parts.operator === "-" &&
      digitwiseSubtraction(parts.left, parts.right) === given
    )
      return "smaller-from-larger";
  }

  if (
    parts &&
    Math.abs(difference) > 1 + EPSILON &&
    otherResults(...shownNumbers(task, parts)).some(
      (value) => same(value, given) && !same(value, expected),
    )
  )
    return "operation-mix";

  const additive = task.operation === "add" || task.operation === "subtract";
  if (
    additive &&
    parts &&
    same(Math.abs(difference), 10) &&
    mathTaskFeature(parts.left, parts.operator, parts.right)?.bridge
  )
    return "tens-bridge";
  if (
    additive &&
    parts &&
    same(Math.abs(difference), 100) &&
    hasHundredsBridge(parts.left, parts.operator, parts.right)
  )
    return "hundreds-bridge";
  if (same(Math.abs(difference), 1)) return "off-by-one";

  if (parts && task.operation === "multiply" && !task.gap) {
    const { left, right } = parts;
    const integers = isInteger(left) && isInteger(right);
    if (
      integers &&
      left >= 2 &&
      right >= 2 &&
      [left, right].some((step) => same(Math.abs(difference), step))
    )
      return "neighbor-fact";
  }
  return "unknown";
}

const MIXED_STRATEGY =
  "Rechne Schritt für Schritt: Klammern zuerst, dann Punkt vor Strich.";

function show(value: number) {
  return displayMathNumber(value);
}

function operatorWord(operator: MathOperator) {
  return operator === "+"
    ? "Plus"
    : operator === "-"
      ? "Minus"
      : operator === "*"
        ? "Mal"
        : "Geteilt";
}

function expressionText(left: number, operator: MathOperator, right: number) {
  return `${show(left)} ${mathOperatorSymbol(operator)} ${show(right)}`;
}

function bridgeHint(parts: MentalMathExpression): string | null {
  const { left, operator, right } = parts;
  if (!isInteger(left) || !isInteger(right) || left < 0 || right < 0)
    return null;
  if (right > 0 && right % 10 === 0) return wholeTensHint(parts);
  const ones = left % 10;
  if (ones === 0) return null;
  const step = operator === "+" ? 10 - ones : ones;
  if (right <= step) return null;
  const sign = mathOperatorSymbol(operator);
  return `Zerlege am Zehner: ${show(left)} ${sign} ${show(right)} = ${show(left)} ${sign} ${step} ${sign} ${right - step}.`;
}

/**
 * Plus oder Minus ganze Zehner: Es gibt keinen Zehnerübergang, also auch
 * nichts „am Zehner zu zerlegen“. Gerechnet wird nur mit den Zehnern, die
 * Einer bleiben gleich. Wird das Ergebnis negativ, stimmt das nicht mehr.
 */
function wholeTensHint({ left, operator, right }: MentalMathExpression) {
  if (operator === "-" && right > left) return null;
  const sign = mathOperatorSymbol(operator);
  const ones = left % 10 === 0 ? "" : " Die Einer bleiben gleich.";
  return `Rechne nur mit den Zehnern: ${show(left)} ${sign} ${show(right)} heißt ${Math.floor(left / 10)} Zehner ${sign} ${right / 10} Zehner.${ones}`;
}

/**
 * Kurzer Strategiehinweis für das Kind. Er nennt die Strategie, nie die
 * Fehlerart und nie das Ergebnis; Zahlen aus der Aufgabe dürfen vorkommen.
 * Bei unbekannter Fehlerart gibt es keinen Hinweis (`null`, Entscheidung
 * 27.10.2026): Ein geratener Tipp ohne Bezug zum Fehler würde mehr verwirren
 * als helfen. Der Lösungsweg bleibt davon unberührt.
 */
export function mentalMathHint(
  task: MentalMathTask,
  errorKind: MentalMathErrorKind,
): string | null {
  if (errorKind === "unknown") return null;
  const parts = partsOf(task);
  if (!parts)
    return (
      mathKindHint(task) ??
      "Rechne Schritt für Schritt: Klammern zuerst, Punkt vor Strich."
    );
  // Bei negativen Zahlen passen die Tipps zu Zehnern und Reihen nicht.
  if (task.kind === "negative" && errorKind !== "digit-swap")
    return mathKindHint(task);
  if (task.gap && errorKind !== "digit-swap")
    return "Setze deine Zahl in die Lücke und rechne zur Probe nach.";
  switch (errorKind) {
    case "digit-swap":
      return "Schau auf die Reihenfolge der Ziffern: Zehner zuerst, dann Einer.";
    case "sign":
      return "Überlege zuerst: Liegt das Ergebnis über oder unter null?";
    case "place-value":
      return "Achte auf die Stellen: Schätze zuerst, ob das Ergebnis eher klein oder groß ist.";
    case "decimal-point":
      return "Schau auf das Komma: Rechne zuerst ohne Komma und setze es dann wieder ein.";
    case "operation-mix":
      return `Schau auf das Rechenzeichen: Hier steht ${mathOperatorSymbol(parts.operator)}, das heißt ${operatorWord(parts.operator)}.`;
    case "tens-bridge":
      return (
        bridgeHint(parts) ?? "Rechne in zwei Schritten über den vollen Zehner."
      );
    case "off-by-one":
      return "Mach die Probe mit der Umkehraufgabe: Rechne rückwärts und schau, ob du wieder bei der ersten Zahl landest.";
    case "neighbor-fact":
      return neighborHint(parts);
    case "zero-rule":
      return parts.operator === "/"
        ? "Denke an die Null: Was bekommt jeder, wenn nichts da ist, das du verteilen kannst?"
        : "Denke an die Null: Was bleibt übrig, wenn du etwas null Mal nimmst?";
    case "smaller-from-larger":
      return `Du darfst in jeder Stelle nicht einfach die kleinere Zahl von der größeren abziehen. ${bridgeHint(parts) ?? "Rechne in Schritten über den vollen Zehner."}`;
    case "order-rule":
      return MIXED_STRATEGY;
    case "percent-divisor":
      return mathKindHint(task);
    case "hundreds-bridge":
      return "Achte auf den Übertrag bei den Hundertern: Rechne zuerst bis zum vollen Hunderter und dann den Rest.";
  }
}

function neighborHint(parts: MentalMathExpression) {
  const { left, right } = parts;
  if (!isInteger(left) || !isInteger(right) || left < 2 || right < 2)
    return "Nutze eine Aufgabe, die du sicher kannst, und rechne von dort weiter.";
  return `Nutze die Nachbaraufgabe: ${show(left)} · ${show(right)} = ${show(left)} · ${right - 1} + ${show(left)}.`;
}

/**
 * Allgemeine Strategie zu einer Aufgabe mit zwei Zahlen. Nicht als Tipp nach
 * einem Fehler (dort gibt es bei unbekannter Fehlerart keinen), sondern als
 * Rückfall im Lösungsweg, wenn kein Teilschritt ohne Ergebnis möglich ist.
 */
function strategyHint(parts: MentalMathExpression) {
  const { left, operator, right } = parts;
  if (operator === "+" || operator === "-")
    return (
      bridgeHint(parts) ??
      "Rechne in kleinen Schritten: Zerlege die zweite Zahl in Zehner und Einer."
    );
  if (operator === "*") {
    return isInteger(left) && isInteger(right) && Math.min(left, right) >= 2
      ? neighborHint(parts)
      : "Rechne zuerst ohne Komma oder Null und setze sie danach wieder ein.";
  }
  return right !== 0 && isInteger(left) && isInteger(right)
    ? `Umkehraufgabe: ${show(left)} : ${show(right)} = ?, weil ? · ${show(right)} = ${show(left)}.`
    : "Nutze die Umkehraufgabe: Mal und Geteilt gehören zusammen.";
}

function digitParts(value: number) {
  const digits = String(value);
  return [...digits]
    .map((digit, index) => Number(digit) * 10 ** (digits.length - 1 - index))
    .filter((part) => part > 0);
}

function decimalPlaces(value: number) {
  const text = String(Math.round(value * 1e9) / 1e9);
  return text.includes(".") ? text.split(".")[1]!.length : 0;
}

/** Schlusszeile jedes Lösungswegs: Das Ergebnis rechnet das Kind selbst. */
const FINISH = "Jetzt rechnest du zu Ende.";

/** Schlusszeile mit dem, was noch zu rechnen bleibt (ohne Ergebnis). */
function finish(rest?: string) {
  return rest ? `Jetzt rechnest du zu Ende: ${rest}.` : FINISH;
}

function gapSteps(task: MentalMathTask, parts: MentalMathExpression) {
  const { left, operator, right, result } = parts;
  const gap = task.gap!;
  const other = gap === "left" ? right : left;
  let inverse: string;
  if (operator === "+") inverse = expressionText(result, "-", other);
  else if (operator === "-")
    inverse =
      gap === "left"
        ? expressionText(result, "+", right)
        : expressionText(left, "-", result);
  else if (operator === "*") inverse = expressionText(result, "/", other);
  else
    inverse =
      gap === "left"
        ? expressionText(result, "*", right)
        : expressionText(left, "/", result);
  return [`Drehe die Aufgabe um und rechne ${inverse}.`, FINISH];
}

function addSubtractSteps(parts: MentalMathExpression) {
  const { left, operator, right } = parts;
  const sign = mathOperatorSymbol(operator);
  const integers = isInteger(left) && isInteger(right);
  if (!integers) return decimalSteps(parts);
  if (left < 0 || right < 0) return [];
  if (operator === "-" && left < right)
    return [
      `Rechne andersherum: ${show(right)} − ${show(left)}.`,
      "Du nimmst mehr weg, als da ist. Darum kommt ein Minus davor.",
      FINISH,
    ];
  const ones = left % 10;
  const step = operator === "+" ? 10 - ones : ones;
  if (right < 10 && ones !== 0 && right > step) {
    const zehner = operator === "+" ? left + step : left - step;
    return [
      `${show(left)} ${sign} ${step} = ${zehner} (bis zum vollen Zehner).`,
      `Von der ${right} bleiben ${right - step} übrig.`,
      finish(`${zehner} ${sign} ${right - step}`),
    ];
  }
  const rightParts = digitParts(right);
  if (rightParts.length >= 2 && rightParts.length <= 3) {
    // Alle Teilschritte bis auf den letzten; er bleibt dem Kind.
    const steps: string[] = [];
    let running = left;
    for (const part of rightParts.slice(0, -1)) {
      const next = operator === "+" ? running + part : running - part;
      steps.push(`${running} ${sign} ${part} = ${next}.`);
      running = next;
    }
    return [...steps, finish(`${running} ${sign} ${rightParts.at(-1)}`)];
  }
  return [];
}

/** Ohne Komma rechnen und das Komma wieder setzen (Plus, Minus, Mal). */
function decimalSteps(parts: MentalMathExpression) {
  const { left, operator, right } = parts;
  if (operator === "/") return [];
  const places =
    operator === "*"
      ? [decimalPlaces(left), decimalPlaces(right)]
      : Array<number>(2).fill(
          Math.max(decimalPlaces(left), decimalPlaces(right)),
        );
  const scaledLeft = Math.round(left * 10 ** places[0]!);
  const scaledRight = Math.round(right * 10 ** places[1]!);
  return [
    `Rechne ohne Komma: ${scaledLeft} ${mathOperatorSymbol(operator)} ${scaledRight}.`,
    "Setze das Komma wieder: Es hat so viele Stellen wie in der Aufgabe.",
    FINISH,
  ];
}

function multiplySteps(parts: MentalMathExpression) {
  const { left, right } = parts;
  if (!isInteger(left) || !isInteger(right)) return decimalSteps(parts);
  const [small, big] = left <= right ? [left, right] : [right, left];
  if (small < 0) return [];
  if (small === 0) return ["Was passiert, wenn du mit null malnimmst?"];
  if (small === 1) return ["Was passiert, wenn du mit eins malnimmst?"];
  if (big === 10 || big === 100)
    return [
      `Mal ${big} heißt: ${big === 10 ? "eine Null" : "zwei Nullen"} anhängen.`,
      FINISH,
    ];
  if (big === 9)
    return [
      `Rechne mit 10: 10 · ${small} = ${10 * small}.`,
      `Ein ${small}er ist zu viel.`,
      finish(`${10 * small} − ${small}`),
    ];
  if (big >= 6 && big < 10)
    return [
      `Kernaufgabe: 5 · ${small} = ${5 * small}.`,
      `Dazu kommt: ${big - 5} · ${small} = ${(big - 5) * small}.`,
      finish(`${5 * small} + ${(big - 5) * small}`),
    ];
  if (big <= 5)
    return [
      `Zähle in ${big}er-Schritten, ${small} Mal: ${Array.from({ length: small - 1 }, (_, index) => big * (index + 1)).join(", ")}, …`,
      FINISH,
    ];
  const bigParts = digitParts(big);
  if (big < 100 && bigParts.length === 2)
    return [
      `Zerlege ${big} in ${bigParts[0]} und ${bigParts[1]}.`,
      `${bigParts[0]} · ${small} = ${bigParts[0]! * small} und ${bigParts[1]} · ${small} = ${bigParts[1]! * small}.`,
      finish(`${bigParts[0]! * small} + ${bigParts[1]! * small}`),
    ];
  return [];
}

function divideSteps(parts: MentalMathExpression) {
  const { left, right, result } = parts;
  const reverse = `Umkehraufgabe: ${show(left)} : ${show(right)} = ?, weil ? · ${show(right)} = ${show(left)}.`;
  if (!isInteger(left) || !isInteger(right) || !isInteger(result))
    return [reverse, FINISH];
  if (right > 1 && right <= 10)
    return [
      reverse,
      `Geh in der ${right}er-Reihe weiter, bis du bei ${show(left)} bist.`,
      FINISH,
    ];
  return [
    reverse,
    `Mach zur Probe: Dein Ergebnis · ${show(right)} muss ${show(left)} ergeben.`,
    FINISH,
  ];
}

/**
 * Lösungsweg in 2 bis 4 kurzen Schritten. Er zeigt den Weg und Zwischenergebnisse, aber nie das Endergebnis; die letzte Zeile fordert das Kind auf,
 * selbst zu Ende zu rechnen (Regel C4-3). Passend zur Aufgabe: Zerlegen am
 * Zehner und Stellenwert bei Plus und Minus, Kernaufgabe beim Einmaleins,
 * Umkehraufgabe bei Division und Lückenaufgaben, bei gemischten Ausdrücken
 * (Klammern, mehrere Rechenzeichen, Brüche) die ersten Rechenschritte nach den
 * Rechenregeln. Gibt es keinen sinnvollen Teilschritt, bleibt nur die
 * Strategie. Text in `$…$` ist LaTeX (`MathText`).
 */
export function mentalMathSolutionSteps(task: MentalMathTask): string[] {
  const kindSteps = mathKindSolutionSteps(task, finish);
  if (kindSteps) return kindSteps;
  const parts = partsOf(task);
  if (!parts) {
    const { steps, rest } = expressionSteps(task.source, task.answer);
    return steps.length
      ? [...steps, finish(rest ?? undefined)]
      : [MIXED_STRATEGY];
  }
  if (task.gap && task.gap !== "result") return gapSteps(task, parts);
  const steps =
    parts.operator === "+" || parts.operator === "-"
      ? addSubtractSteps(parts)
      : parts.operator === "*"
        ? multiplySteps(parts)
        : divideSteps(parts);
  return steps.length ? steps : [strategyHint(parts)];
}
