// Optimistic updates for a local-first app: state changes instantly in the UI,
// persistence confirms in the background, and failure rolls back visibly.
// Pure helpers so the behaviour is unit-testable without a browser.

export interface OptimisticState<T> {
  value: T;
  pending: boolean;
  error: string | null;
}

/** Apply `next` immediately; `persist` confirms. On throw, roll back to `prev`
 *  and surface the error instead of silently pretending the save worked. */
export function applyOptimistic<T>(
  prev: T,
  next: T,
  persist: (value: T) => void,
): { state: OptimisticState<T>; rollback: () => OptimisticState<T> } {
  try {
    persist(next);
    return {
      state: { value: next, pending: false, error: null },
      rollback: () => ({ value: prev, pending: false, error: null }),
    };
  } catch {
    return {
      state: { value: prev, pending: false, error: 'That change could not be saved on this device.' },
      rollback: () => ({ value: prev, pending: false, error: null }),
    };
  }
}

/** Persist via storage.save, which currently swallows errors. Returns false
 *  when the write did not land (blocked storage / quota), so callers can roll back. */
export function saveReport(key: string, value: unknown, storageSave: (k: string, v: unknown) => boolean): boolean {
  try {
    return storageSave(key, value);
  } catch {
    return false;
  }
}
