import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/contexts/ThemeContext';
import { useUserPreference } from '@/shared/hooks';

export type Theme = 'light' | 'dark';
export type Language = 'es' | 'en';

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';
const isLanguage = (value: unknown): value is Language => value === 'es' || value === 'en';
const isSavedTheme = (value: unknown): value is Theme | null => value === null || isTheme(value);
const isSavedLanguage = (value: unknown): value is Language | null => value === null || isLanguage(value);

/**
 * The theme and the interface language, with setters. A change applies on this
 * device at once, where the login page also uses it, and follows the user to
 * every other device.
 */
export function useDisplayPreferences() {
  const { i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [, saveTheme] = useUserPreference<Theme | null>('ui.theme', null, isSavedTheme);
  const [, saveLanguage] = useUserPreference<Language | null>('ui.language', null, isSavedLanguage);

  return {
    theme,
    setTheme: (next: Theme) => {
      setTheme(next);
      saveTheme(next);
    },
    language: isLanguage(i18n.language) ? i18n.language : 'es',
    setLanguage: (next: Language) => {
      void i18n.changeLanguage(next);
      saveLanguage(next);
    },
  };
}

/**
 * The user's saved theme and language win over this device's. Once the API has
 * answered, a user with none saved keeps the current ones and saves them. Not
 * before: the answer may hold a choice made on another device.
 */
export function useDisplayPreferencesSync(synced: boolean) {
  const { i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const [savedTheme, saveTheme] = useUserPreference<Theme | null>('ui.theme', null, isSavedTheme);
  const [savedLanguage, saveLanguage] = useUserPreference<Language | null>('ui.language', null, isSavedLanguage);
  const seeded = useRef(false);

  useEffect(() => {
    if (savedTheme && savedTheme !== theme) setTheme(savedTheme);
    if (savedLanguage && savedLanguage !== i18n.language) void i18n.changeLanguage(savedLanguage);
    if (!synced || seeded.current) return;
    seeded.current = true;
    if (!savedTheme) saveTheme(theme);
    if (!savedLanguage) saveLanguage(isLanguage(i18n.language) ? i18n.language : 'es');
  }, [synced, savedTheme, savedLanguage, theme, setTheme, i18n, saveTheme, saveLanguage]);
}
