import { createContext, useContext, useEffect } from 'react'
import { useSiteModules } from '@/lib/siteModules'

export const ContentLanguageContext = createContext<string>('')

export function useContentLanguage() {
  return useContext(ContentLanguageContext)
}

export function useDefaultContentLanguage() {
  const fromContext = useContentLanguage()
  const { selectedSite } = useSiteModules()
  return fromContext || selectedSite?.defaultLanguageCode || ''
}

export function usePrefillLanguage<T extends { languageCode?: string }>(
  languageCode: string | undefined,
  setFormData: (updater: (prev: T) => T) => void,
) {
  const defaultLanguage = useDefaultContentLanguage()
  useEffect(() => {
    if (!languageCode && defaultLanguage) {
      setFormData((prev) => (prev.languageCode ? prev : { ...prev, languageCode: defaultLanguage }))
    }
  }, [languageCode, defaultLanguage, setFormData])
}

export function languageLabel(
  language: { code: string; name?: string; nativeName?: string },
  t: (key: string) => string,
) {
  if (language.code === 'en') return t('lang.english')
  if (language.code === 'es') return t('lang.spanish')
  return language.nativeName || language.name || language.code
}
