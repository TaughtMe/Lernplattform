import { toggleAnswerSign } from "../../src/domain/mental-math";
import { Button } from "./primitives";

/**
 * Vorzeichen der Antwort wechseln. Die Zahlentastatur auf iPhone und iPad hat
 * kein Minus; ohne die Taste ließe sich −7 dort nicht eingeben.
 */
export function SignButton({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Button
      variant="soft"
      size="lg"
      className="ui-math__sign"
      disabled={disabled}
      aria-label="Vorzeichen wechseln"
      onClick={() => onChange(toggleAnswerSign(value))}
    >
      +/−
    </Button>
  );
}
