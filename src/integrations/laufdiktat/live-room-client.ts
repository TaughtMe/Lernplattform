import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export type LiveRoomConfig = {
  url: string;
  publishableKey: string;
};

/** Danach gilt eine Anfrage als gescheitert und darf wiederholt werden. */
export const ROOM_REQUEST_TIMEOUT_MS = 15_000;

/**
 * `fetch` mit Zeitlimit: Ohne Limit hält eine einzige hängende Anfrage im
 * Schul-WLAN alle weiteren Abfragen des Raums auf, ohne Hinweis.
 */
export function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const controller = new AbortController();
  const outer = init.signal;
  if (outer?.aborted) controller.abort(outer.reason);
  outer?.addEventListener("abort", () => controller.abort(outer.reason), {
    once: true,
  });
  // Läuft bewusst nach den Kopfzeilen weiter: Auch der Inhalt kann hängen.
  // Nach einer vollständigen Antwort bleibt der Abbruch wirkungslos.
  setTimeout(
    () => controller.abort(new Error("Zeitüberschreitung")),
    ROOM_REQUEST_TIMEOUT_MS,
  );
  return fetch(input, { ...init, signal: controller.signal });
}

export function getLiveRoomClient(config: LiveRoomConfig): SupabaseClient {
  if (client) return client;

  client = createClient(config.url, config.publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: { fetch: fetchWithTimeout },
    realtime: {
      heartbeatIntervalMs: 15_000,
      worker:
        typeof window !== "undefined" && typeof window.Worker !== "undefined",
    },
  });
  return client;
}
