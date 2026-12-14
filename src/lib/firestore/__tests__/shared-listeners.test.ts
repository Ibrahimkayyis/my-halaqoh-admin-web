import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  subscribeShared,
  clearAllSharedListeners,
  getActiveSharedListenerCount,
} from "../shared-listeners";

describe("Shared Firestore Listener Registry", () => {
  beforeEach(() => {
    clearAllSharedListeners();
  });

  it("deduplicates concurrent subscribers on the same key and replays cached data to late joiners", () => {
    const unsubscribeUnderlying = vi.fn();
    let emitData: ((data: string[]) => void) | undefined;

    const createSubscription = vi.fn((onData: (data: string[]) => void) => {
      emitData = onData;
      return unsubscribeUnderlying;
    });

    const listenerA = vi.fn();
    const listenerB = vi.fn();

    const unsubA = subscribeShared("absensi:2026-12-13", createSubscription, listenerA);
    expect(createSubscription).toHaveBeenCalledTimes(1);
    expect(getActiveSharedListenerCount()).toBe(1);

    emitData?.(["doc-1", "doc-2"]);
    expect(listenerA).toHaveBeenCalledWith(["doc-1", "doc-2"]);

    // Second subscriber shares the exact same underlying listener and immediately receives cached data
    const unsubB = subscribeShared("absensi:2026-12-13", createSubscription, listenerB);
    expect(createSubscription).toHaveBeenCalledTimes(1);
    expect(listenerB).toHaveBeenCalledWith(["doc-1", "doc-2"]);
    expect(getActiveSharedListenerCount()).toBe(1);

    // Unsubscribing first consumer keeps underlying listener alive
    unsubA();
    expect(unsubscribeUnderlying).not.toHaveBeenCalled();
    expect(getActiveSharedListenerCount()).toBe(1);

    // Unsubscribing last consumer tears down underlying listener
    unsubB();
    expect(unsubscribeUnderlying).toHaveBeenCalledTimes(1);
    expect(getActiveSharedListenerCount()).toBe(0);
  });

  it("propagates errors to all active subscribers", () => {
    let emitError: ((err: Error) => void) | undefined;
    const createSubscription = vi.fn(
      (_onData: (data: number) => void, onError: (err: Error) => void) => {
        emitError = onError;
        return vi.fn();
      }
    );

    const onErrorA = vi.fn();
    const onErrorB = vi.fn();

    subscribeShared("sertifikasi:all", createSubscription, vi.fn(), onErrorA);
    subscribeShared("sertifikasi:all", createSubscription, vi.fn(), onErrorB);

    const boom = new Error("permission-denied");
    emitError?.(boom);

    expect(onErrorA).toHaveBeenCalledWith(boom);
    expect(onErrorB).toHaveBeenCalledWith(boom);
  });

  it("clearAllSharedListeners unsubscribes every active listener safely", () => {
    const unsub1 = vi.fn();
    const unsub2 = vi.fn();

    subscribeShared("key-1", () => unsub1, vi.fn());
    subscribeShared("key-2", () => unsub2, vi.fn());
    expect(getActiveSharedListenerCount()).toBe(2);

    clearAllSharedListeners();
    expect(unsub1).toHaveBeenCalledTimes(1);
    expect(unsub2).toHaveBeenCalledTimes(1);
    expect(getActiveSharedListenerCount()).toBe(0);
  });
});
