import type * as z from "zod";

/** Ein geprüfter Eintrag im `localStorage` samt Meldung bei Änderungen. */
export function localEntry<T>(
  key: string,
  changeEvent: string,
  schema: z.ZodType<T>,
) {
  return {
    /** Gespeicherter Text; `null` ohne Eintrag oder bei gesperrtem Speicher. */
    snapshot(): string | null {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    /** `null` auch bei Unlesbarem; der Eintrag bleibt dabei stehen. */
    read(text: string | null): T | null {
      try {
        return schema.safeParse(JSON.parse(text ?? "null")).data ?? null;
      } catch {
        return null;
      }
    },
    /** Wirft, wenn der Speicher gesperrt oder voll ist. */
    save(value: T) {
      window.localStorage.setItem(key, JSON.stringify(schema.parse(value)));
      window.dispatchEvent(new Event(changeEvent));
    },
    subscribe(listener: () => void) {
      window.addEventListener("storage", listener);
      window.addEventListener(changeEvent, listener);
      return () => {
        window.removeEventListener("storage", listener);
        window.removeEventListener(changeEvent, listener);
      };
    },
  };
}
