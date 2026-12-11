/**
 * UI settings of the signed-in user (column choices, sidebar order), kept in
 * this browser. Swap the storage for an API here if one becomes available: the
 * hooks and components only know `get`, `set` and `subscribe`.
 */

type Preferences = Record<string, unknown>;

const PREFIX = 'cms-ui-preferences';
const EMPTY: Preferences = {};

const listeners = new Set<() => void>();
const cache = new Map<string, Preferences>();

const storageKey = (userId: string) => `${PREFIX}:${userId}`;

function read(userId: string): Preferences {
  const cached = cache.get(userId);
  if (cached) return cached;
  let values = EMPTY;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) values = parsed as Preferences;
  } catch {
    // Unavailable or corrupt: start from the defaults.
  }
  cache.set(userId, values);
  return values;
}

export const preferencesStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  get: (userId: string, key: string): unknown => read(userId)[key],

  /** `undefined` removes the setting. */
  set(userId: string, key: string, value: unknown) {
    const next = { ...read(userId) };
    if (value === undefined) delete next[key];
    else next[key] = value;
    cache.set(userId, next);
    try {
      localStorage.setItem(storageKey(userId), JSON.stringify(next));
    } catch {
      // Storage unavailable: kept in memory only.
    }
    listeners.forEach((listener) => listener());
  },
};

// Another tab changed a setting.
window.addEventListener('storage', (event) => {
  if (!event.key?.startsWith(`${PREFIX}:`)) return;
  cache.delete(event.key.slice(PREFIX.length + 1));
  listeners.forEach((listener) => listener());
});
