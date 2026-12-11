import { createContext, useContext, useSyncExternalStore } from 'react';
import { preferencesStore } from '@/shared/lib/preferences_store';

/** Whose settings to read. Provided by the app shell. */
export const PreferencesUserContext = createContext('anonymous');

/** A setting of the current user, saved in this browser. Saving `null` resets it. */
export function useUserPreference<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): [T, (next: T | null) => void] {
  const userId = useContext(PreferencesUserContext);
  const stored = useSyncExternalStore(preferencesStore.subscribe, () => preferencesStore.get(userId, key));
  return [
    isValid(stored) ? stored : fallback,
    (next) => preferencesStore.set(userId, key, next ?? undefined),
  ];
}
