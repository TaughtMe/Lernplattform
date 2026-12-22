import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithTimeout, ROOM_REQUEST_TIMEOUT_MS } from "./live-room-client";

/** Antwortet nie, bricht aber wie der Browser beim Signal ab. */
const hangingFetch = (_input: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    const signal = init?.signal;
    if (signal?.aborted) reject(signal.reason);
    signal?.addEventListener("abort", () => reject(signal.reason));
  });

describe("fetchWithTimeout", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("beendet eine hängende Anfrage nach dem Zeitlimit", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(hangingFetch));
    const failed = vi.fn();
    void fetchWithTimeout("https://x.test").catch(failed);
    await vi.advanceTimersByTimeAsync(ROOM_REQUEST_TIMEOUT_MS - 1);
    expect(failed).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(failed).toHaveBeenCalledTimes(1);
  });

  it("achtet weiter auf das Signal des Aufrufers", async () => {
    vi.stubGlobal("fetch", vi.fn(hangingFetch));
    const outer = new AbortController();
    const running = fetchWithTimeout("https://x.test", {
      signal: outer.signal,
    });
    outer.abort(new Error("abgebrochen"));
    await expect(running).rejects.toThrow("abgebrochen");
    await expect(
      fetchWithTimeout("https://x.test", { signal: outer.signal }),
    ).rejects.toThrow("abgebrochen");
  });

  it("reicht eine Antwort durch", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("ok")));
    const response = await fetchWithTimeout("https://x.test");
    expect(await response.text()).toBe("ok");
  });
});
