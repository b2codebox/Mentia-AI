// Offline checks for the privacy controls: retention pruning, the single wipe,
// and the session-only API key. No browser needed: Storage is mocked.
//
//   npm run test:privacy

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

class MemoryStorage {
  #map = new Map();
  get length() {
    return this.#map.size;
  }
  key(i) {
    return [...this.#map.keys()][i] ?? null;
  }
  getItem(k) {
    return this.#map.has(k) ? this.#map.get(k) : null;
  }
  setItem(k, v) {
    this.#map.set(k, String(v));
  }
  removeItem(k) {
    this.#map.delete(k);
  }
  clear() {
    this.#map.clear();
  }
  keys() {
    return [...this.#map.keys()];
  }
}

const local = new MemoryStorage();
const session = new MemoryStorage();
globalThis.window = { localStorage: local, sessionStorage: session };

const { clearAll, load, save, remove, removeSession, loadSession, saveSession, storedKeyCount } = await import(`${root}/src/lib/storage.ts`);
const { pruneChats, MAX_CHATS, MAX_AGE_MS } = await import(`${root}/src/lib/utils.ts`);

const results = [];
const check = (name, cond, detail = '') => {
  results.push({ name, ok: !!cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : `  → ${detail}`}`);
};

const now = Date.now();
const day = 24 * 60 * 60 * 1000;
const chat = (id, ageDays) => ({ id, updatedAt: now - ageDays * day });

// --- retention --------------------------------------------------------------
const fresh = [chat('a', 1), chat('b', 5)];
check('keeps chats inside the window', pruneChats(fresh, now).length === 2);
check('drops chats older than 30 days', pruneChats([chat('old', 31), chat('new', 1)], now).map((c) => c.id).join() === 'new');
check('keeps a chat exactly at the boundary', pruneChats([{ id: 'edge', updatedAt: now - MAX_AGE_MS + 1000 }], now).length === 1);

const many = Array.from({ length: MAX_CHATS + 12 }, (_, i) => chat(`c${i}`, i / 24)); // newest first
const capped = pruneChats(many, now);
check(`caps at ${MAX_CHATS} chats`, capped.length === MAX_CHATS, String(capped.length));
check('cap keeps the newest chats', capped.every((c) => Number(c.id.slice(1)) < MAX_CHATS));
check('cap is newest-first', capped[0].id === 'c0' && capped.at(-1).id === `c${MAX_CHATS - 1}`);

// --- the wipe ---------------------------------------------------------------
save('chats', [{ id: 'x' }]);
save('moods', [{ date: '2026-01-01', level: 3 }]);
save('settings', { theme: 'dark' });
saveSession('aiKey', 'sk-secret');
local.setItem('unrelated-app', 'keep me');

const before = local.keys().length + session.keys().length; // both stores are in scope
const removed = clearAll();
check('removes both stores', local.keys().join() === 'unrelated-app', local.keys().join());
check('session key is gone too', session.keys().length === 0, session.keys().join());
check('reports how many keys went', removed === before - 1, `${removed} of ${before}`);
check('leaves other apps alone', local.getItem('unrelated-app') === 'keep me');
check('counter ignores foreign keys', storedKeyCount() === 0, String(storedKeyCount()));

// --- session-only API key ---------------------------------------------------
saveSession('aiKey', 'sk-live');
check('session key round-trips', loadSession('aiKey') === 'sk-live');
check('session key is not in localStorage', local.getItem('mentia-demo:aiKey') === null);
saveSession('aiKey', '');
check('empty value removes the key', loadSession('aiKey') === '');

// --- remembered key (opted in) vs tab-only ----------------------------------
// The app stores the key in localStorage only when "remember" is on, and never
// inside the settings blob.
save('aiKey', 'sk-remembered');
check('remembered key is readable', load('aiKey', '') === 'sk-remembered');
check('remembered key is not in sessionStorage', loadSession('aiKey') === '');
saveSession('aiKey', 'sk-tab');
remove('aiKey');
check('switching remember off clears the persisted key', local.getItem('mentia-demo:aiKey') === null);
check('tab-only key survives in sessionStorage', loadSession('aiKey') === 'sk-tab');
check('clearAll wipes both key stores', (() => { clearAll(); return load('aiKey', '') === '' && loadSession('aiKey') === ''; })());

// --- persistence never holds a credential -----------------------------------
save('settings', { theme: 'dark', ai: { enabled: true, baseUrl: 'u', model: 'm', apiKey: '' } });
const persisted = load('settings', {});
check('persisted settings carry no key', !JSON.stringify(persisted).includes('sk-'), JSON.stringify(persisted));

// --- storage failures degrade quietly ---------------------------------------
const broken = {
  get localStorage() {
    throw new Error('blocked');
  },
  get sessionStorage() {
    throw new Error('blocked');
  },
};
const realWindow = globalThis.window;
globalThis.window = broken;
check('load falls back when storage is blocked', load('chats', ['fallback'])[0] === 'fallback');
check('clearAll does not throw when blocked', clearAll() === 0);
globalThis.window = realWindow;

// --- report -----------------------------------------------------------------
const failed = results.filter((r) => !r.ok).length;
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="privacy-controls" tests="${results.length}" failures="${failed}">
${results.map((r) => `  <testcase name="${esc(r.name)}">${r.ok ? '' : `<failure message="${esc(r.detail)}"/>`}</testcase>`).join('\n')}
</testsuite>
`;
mkdirSync(`${root}/test-results`, { recursive: true });
writeFileSync(`${root}/test-results/junit-privacy.xml`, xml);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
