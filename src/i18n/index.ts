import { useCallback } from 'react';

import { useStudyState } from '@/context';
import {
  TRANSLATIONS,
  type AppLanguage,
  type TranslationKey,
} from './translations';

export { TRANSLATIONS, type AppLanguage, type TranslationKey };

export function useI18n() {
  const { settings } = useStudyState();
  const lang: AppLanguage = settings.appLanguage === 'vi' ? 'vi' : 'en';

  const t = useCallback(
    (key: TranslationKey): string => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key],
    [lang]
  );

  return { lang, t };
}
