import { useLayoutEffect, useSyncExternalStore } from 'react';
import { preferencesStore, type PreferencesRemote } from '@/shared/lib/preferences_store';

/**
 * Loads the user's settings. `ready` once there is something to show: only the
 * first visit on a device waits, later ones start from the local copy. `synced`
 * once the API has answered.
 */
export function usePreferencesSync(userId: string | undefined, remote: PreferencesRemote) {
  const state = useSyncExternalStore(preferencesStore.subscribe, preferencesStore.getSnapshot);
  // Before paint, so a device with a local copy never shows the loader.
  useLayoutEffect(() => (userId ? preferencesStore.start(userId, remote) : undefined), [userId, remote]);
  const current = state.userId === userId;
  return { ready: current && state.ready, synced: current && state.synced };
}

/** A setting that follows the user across devices. Saving `null` resets it. */
export function useUserPreference<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): [T, (next: T | null) => void] {
  const stored = useSyncExternalStore(
    preferencesStore.subscribe,
    () => preferencesStore.getSnapshot().values[key],
  );
  return [isValid(stored) ? stored : fallback, (next) => preferencesStore.set(key, next ?? undefined)];
}
