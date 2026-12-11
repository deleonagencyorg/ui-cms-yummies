/**
 * The signed-in user's UI settings (theme, table columns, sidebar order): saved
 * in the API so they follow the user, and copied to this browser so pages open
 * without waiting for them.
 *
 * A change is applied at once, marked as unsent, and sent shortly after. It
 * stays marked until the API confirms it, so a change made offline or just
 * before closing the tab is sent on the next visit.
 *
 * This is a plain store rather than a query because React Query notifies a tick
 * late, and a row dropped after a drag would flash back to its old place.
 */

export type Preferences = Record<string, unknown>;

/** How to reach the API. Passed in, since shared code knows no endpoints. */
export interface PreferencesRemote {
  getAll: () => Promise<Preferences>;
  set: (key: string, value: unknown) => Promise<void>;
  remove: (key: string) => Promise<void>;
  /** Whether requests now go out as this user. */
  isSignedInAs: (userId: string) => boolean;
  /** Whether the API refused the value itself, so sending it again cannot work. */
  isRefused: (error: unknown) => boolean;
}

interface LocalCopy {
  values: Preferences;
  /** Keys changed here that the API has not confirmed. */
  unsent: string[];
}

const PREFIX = 'cms-ui-preferences:';
/** Dragging saves many times in a row; only the last one needs sending. */
const SEND_DELAY_MS = 600;
/** Coming back to the window asks for changes from other devices this often. */
const REFRESH_AFTER_MS = 30_000;

const listeners = new Set<() => void>();
const memory = new Map<string, LocalCopy>();

interface State {
  userId: string | null;
  values: Preferences;
  /** There is something to show, from this browser or the API. */
  ready: boolean;
  /** The API has answered, so a setting missing here is missing everywhere. */
  synced: boolean;
}

let state: State = { userId: null, values: {}, ready: false, synced: false };
let remote: PreferencesRemote | null = null;
let loadedAt = 0;
let sendTimer: number | undefined;
let sending = false;
/** Per load on its way, the keys changed here that its answer is too old to know. */
const loads = new Set<Set<string>>();

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function readCopy(userId: string): LocalCopy | null {
  // Storage first: another tab may have written since.
  try {
    const raw = localStorage.getItem(PREFIX + userId);
    const copy: unknown = raw ? JSON.parse(raw) : null;
    if (isObject(copy)) {
      if (isObject(copy.values) && Array.isArray(copy.unsent)) return copy as unknown as LocalCopy;
      // Saved before settings went to the API: only the values, and none sent.
      return { values: copy, unsent: Object.keys(copy) };
    }
  } catch {
    // Unavailable or corrupt: fall through to this tab's memory.
  }
  return memory.get(userId) ?? null;
}

function writeCopy(userId: string, copy: LocalCopy) {
  memory.set(userId, copy);
  try {
    localStorage.setItem(PREFIX + userId, JSON.stringify(copy));
  } catch {
    // Storage unavailable: kept in memory only.
  }
}

function setState(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function withValue(values: Preferences, key: string, value: unknown): Preferences {
  const next = { ...values };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next;
}

async function sendUnsent(userId: string) {
  if (sending || !remote) return;
  sending = true;
  try {
    for (;;) {
      const copy = readCopy(userId);
      const key = copy?.unsent[0];
      // Signing out and in as someone else must not send one user's changes as the other.
      if (!copy || key === undefined || !remote.isSignedInAs(userId)) return;

      const value = copy.values[key];
      try {
        if (value === undefined) await remote.remove(key);
        else await remote.set(key, value);
      } catch (error) {
        // Anything but a refusal is retried with the next change or visit.
        if (!remote.isRefused(error)) return;
      }

      const after = readCopy(userId);
      // Changed again while it was being sent: still unsent.
      if (after && JSON.stringify(after.values[key]) === JSON.stringify(value)) {
        writeCopy(userId, { ...after, unsent: after.unsent.filter((k) => k !== key) });
      }
    }
  } finally {
    sending = false;
  }
}

async function load(userId: string) {
  if (!remote) return;
  const keepLocal = new Set(readCopy(userId)?.unsent);
  loads.add(keepLocal);
  loadedAt = Date.now();

  let values: Preferences | null = null;
  try {
    values = await remote.getAll();
  } catch {
    // Offline, or an API without this endpoint: the local copy still works.
  } finally {
    loads.delete(keepLocal);
  }
  if (state.userId !== userId) return;

  const copy = readCopy(userId) ?? { values: {}, unsent: [] };
  if (values) {
    for (const key of [...keepLocal, ...copy.unsent]) values = withValue(values, key, copy.values[key]);
    writeCopy(userId, { ...copy, values });
  }
  const next = values ?? copy.values;
  const synced = state.synced || !!values;
  const same = state.ready && state.synced === synced && JSON.stringify(next) === JSON.stringify(state.values);
  if (!same) setState({ userId, values: next, ready: true, synced });
  void sendUnsent(userId);
}

export const preferencesStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot: () => state,

  /** Shows this user's settings and keeps them fresh until the returned stop. */
  start(userId: string, api: PreferencesRemote) {
    remote = api;
    const copy = readCopy(userId);
    setState({ userId, values: copy?.values ?? {}, ready: copy !== null, synced: false });
    void load(userId);

    const refresh = () => {
      if (document.visibilityState === 'visible' && Date.now() - loadedAt > REFRESH_AFTER_MS) void load(userId);
    };
    // Another tab of this browser changed a setting.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== PREFIX + userId || state.userId !== userId) return;
      const values = readCopy(userId)?.values ?? {};
      if (JSON.stringify(values) !== JSON.stringify(state.values)) setState({ ...state, values });
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', refresh);
    };
  },

  /** `undefined` goes back to the default. */
  set(key: string, value: unknown) {
    const { userId } = state;
    if (userId) {
      const copy = readCopy(userId) ?? { values: {}, unsent: [] };
      writeCopy(userId, {
        values: withValue(copy.values, key, value),
        unsent: copy.unsent.includes(key) ? copy.unsent : [...copy.unsent, key],
      });
      loads.forEach((keepLocal) => keepLocal.add(key));
      window.clearTimeout(sendTimer);
      sendTimer = window.setTimeout(() => void sendUnsent(userId), SEND_DELAY_MS);
    }
    // With nobody signed in, such as in /__ui, it lasts until the page reloads.
    setState({ ...state, values: withValue(state.values, key, value) });
  },
};
