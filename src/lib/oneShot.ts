// A value that can be taken at most once.
//
// Used for one-off text inserts into the composer (dictation, and the Mentia
// handoff opener). Plain React state is not enough: under StrictMode an effect
// runs twice on mount, and a state setter does not update the value that the
// second run reads — which pasted the same text twice. A slot that empties
// itself on `take()` is immune to that.

export interface OneShot<T> {
  /** Replace the pending value. Passing null clears it. */
  set(value: T | null): void;
  /** Read without consuming. */
  peek(): T | null;
  /** Return the value and clear it; subsequent calls return null. */
  take(): T | null;
}

export function createOneShot<T>(): OneShot<T> {
  let current: T | null = null;
  return {
    set(value) {
      current = value;
    },
    peek() {
      return current;
    },
    take() {
      const value = current;
      current = null;
      return value;
    },
  };
}
