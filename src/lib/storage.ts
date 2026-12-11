// Storage helpers. Every access is wrapped so the app still renders when storage
// is unavailable (private mode, blocked site data, sandboxed previews).
//
// Two stores, deliberately:
//   localStorage   -> chats, moods, settings (survives a reload, deletable in the UI)
//   sessionStorage -> the live-model API key (dies with the tab, never written to disk)

const PREFIX = 'mentia-demo:';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    /* storage unavailable: caller decides whether to roll back */
    return false;
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/** The API key lives only for the life of the tab. */
export function loadSession(key: string): string {
  try {
    return window.sessionStorage.getItem(PREFIX + key) ?? '';
  } catch {
    return '';
  }
}

export function saveSession(key: string, value: string): void {
  try {
    if (value) window.sessionStorage.setItem(PREFIX + key, value);
    else window.sessionStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

export function removeSession(key: string): void {
  try {
    window.sessionStorage.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

/** Removes every key this app owns, in both stores. Returns how many were removed. */
export function clearAll(): number {
  let removed = 0;
  const purge = (store: Storage) => {
    try {
      const keys: string[] = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (k && k.startsWith(PREFIX)) keys.push(k);
      }
      keys.forEach((k) => {
        store.removeItem(k);
        removed++;
      });
    } catch {
      /* ignore */
    }
  };
  try {
    purge(window.localStorage);
  } catch {
    /* ignore */
  }
  try {
    purge(window.sessionStorage);
  } catch {
    /* ignore */
  }
  return removed;
}

/** How many keys this app currently holds in localStorage (for the UI counter). */
export function storedKeyCount(): number {
  try {
    let n = 0;
    for (let i = 0; i < window.localStorage.length; i++) {
      if (window.localStorage.key(i)?.startsWith(PREFIX)) n++;
    }
    return n;
  } catch {
    return 0;
  }
}
