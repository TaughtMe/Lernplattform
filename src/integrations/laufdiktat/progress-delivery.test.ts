import { describe, expect, it, vi } from "vitest";
import {
  createProgressDelivery,
  PROGRESS_RETRY_DELAYS_MS,
} from "./progress-delivery";
import type { LiveProgress } from "./room-api";

const progress: LiveProgress = {
  currentIndex: 0,
  peeks: 0,
  attempts: 1,
  errors: 0,
  finished: false,
};
describe("ordered progress delivery", () => {
  it("waits for earlier writes before saving completion", async () => {
    let finish!: () => void;
    const save = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            finish = resolve;
          }),
      )
      .mockResolvedValue(undefined);
    const changed = vi.fn();
    const delivery = createProgressDelivery(save, changed);
    delivery.send(progress);
    delivery.send({ ...progress, finished: true });
    expect(save).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenLastCalledWith("saving");
    finish();
    await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith("saved"));
    expect(save).toHaveBeenLastCalledWith({ ...progress, finished: true });
  });
  it("kopiert die ersten falschen Antworten, damit spätere Änderungen nicht durchschlagen", async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    const delivery = createProgressDelivery(save, vi.fn());
    const answers = { "7 · 8 = _": "54" };
    delivery.send({ ...progress, firstWrongAnswers: answers });
    answers["7 · 8 = _"] = "geändert";
    await vi.waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![0].firstWrongAnswers).toEqual({
      "7 · 8 = _": "54",
    });
  });
  it("retains a failed write for retry without claiming success", async () => {
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);
    const changed = vi.fn();
    const delivery = createProgressDelivery(save, changed);
    delivery.send({ ...progress, finished: true });
    await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith("error"));
    expect(changed).not.toHaveBeenCalledWith("saved");
    delivery.retry();
    await vi.waitFor(() => expect(changed).toHaveBeenLastCalledWith("saved"));
    expect(save.mock.calls[0]).toEqual(save.mock.calls[1]);
  });
  it("stops queued writes and callbacks when leaving a session", async () => {
    let finish!: () => void;
    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const changed = vi.fn();
    const delivery = createProgressDelivery(save, changed);
    delivery.retry();
    delivery.send(progress);
    delivery.send({ ...progress, finished: true });
    delivery.dispose();
    finish();
    await Promise.resolve();
    expect(save).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenLastCalledWith("saving");
  });

  it("sends a failed result again on its own without hiding the notice", async () => {
    vi.useFakeTimers();
    try {
      const save = vi
        .fn()
        .mockRejectedValueOnce(new Error("offline"))
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValue(undefined);
      const changed = vi.fn();
      const delivery = createProgressDelivery(save, changed);
      delivery.send({ ...progress, finished: true });
      await vi.advanceTimersByTimeAsync(PROGRESS_RETRY_DELAYS_MS[0]);
      expect(save).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(PROGRESS_RETRY_DELAYS_MS[1]);
      expect(save).toHaveBeenCalledTimes(3);
      expect(changed.mock.calls.flat()).toEqual([
        "saving",
        "error",
        "error",
        "saved",
      ]);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(save).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops retrying once the round is left", async () => {
    vi.useFakeTimers();
    try {
      const save = vi.fn().mockRejectedValue(new Error("offline"));
      const delivery = createProgressDelivery(save, vi.fn());
      delivery.send(progress);
      await vi.advanceTimersByTimeAsync(0);
      delivery.dispose();
      await vi.advanceTimersByTimeAsync(60_000);
      expect(save).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
