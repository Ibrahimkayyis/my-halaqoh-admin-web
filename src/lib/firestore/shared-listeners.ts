/**
 * Ref-counted registry for deduplicating Firestore `onSnapshot` listeners
 * across sibling/mounted components sharing the same subscription key.
 *
 * Benefits:
 * - Prevents duplicate concurrent Firestore `onSnapshot` streams (e.g. Reguler + Takhassus sections on the same date)
 * - Eliminates the anti-pattern of running `getDocs` + `onSnapshot` simultaneously
 * - Replays the latest snapshot immediately to late-joining subscribers without an extra server read
 * - Tears down the underlying Firestore listener cleanly when the final subscriber unmounts
 */

type DataCallback<T> = (data: T) => void;
type ErrorCallback = (error: Error) => void;

interface SharedListenerEntry<T> {
  unsubscribe: () => void;
  listeners: Set<{
    onData: DataCallback<T>;
    onError?: ErrorCallback;
  }>;
  hasData: boolean;
  lastData?: T;
}

const registry = new Map<string, SharedListenerEntry<unknown>>();

export function subscribeShared<T>(
  key: string,
  createSubscription: (
    onData: DataCallback<T>,
    onError: ErrorCallback
  ) => () => void,
  onData: DataCallback<T>,
  onError?: ErrorCallback
): () => void {
  const subscriber = { onData, onError };
  let entry = registry.get(key) as SharedListenerEntry<T> | undefined;

  if (!entry) {
    const newEntry: SharedListenerEntry<T> = {
      unsubscribe: () => {},
      listeners: new Set([subscriber]),
      hasData: false,
    };

    registry.set(key, newEntry as SharedListenerEntry<unknown>);

    newEntry.unsubscribe = createSubscription(
      (data) => {
        newEntry.hasData = true;
        newEntry.lastData = data;
        newEntry.listeners.forEach((sub) => sub.onData(data));
      },
      (err) => {
        newEntry.listeners.forEach((sub) => sub.onError?.(err));
      }
    );

    entry = newEntry;
  } else {
    entry.listeners.add(subscriber);
    if (entry.hasData) {
      onData(entry.lastData as T);
    }
  }

  let unsubscribed = false;

  return () => {
    if (unsubscribed) return;
    unsubscribed = true;

    const current = registry.get(key) as SharedListenerEntry<T> | undefined;
    if (!current) return;

    current.listeners.delete(subscriber);
    if (current.listeners.size === 0) {
      registry.delete(key);
      try {
        current.unsubscribe();
      } catch (err) {
        console.warn(`Error unsubscribing shared listener "${key}":`, err);
      }
    }
  };
}

/**
 * Tears down all active shared Firestore listeners (e.g. on logout or test teardown).
 */
export function clearAllSharedListeners(): void {
  for (const [key, entry] of registry.entries()) {
    try {
      entry.unsubscribe();
    } catch (err) {
      console.warn(`Error clearing shared listener "${key}":`, err);
    }
  }
  registry.clear();
}

export function getActiveSharedListenerCount(): number {
  return registry.size;
}
