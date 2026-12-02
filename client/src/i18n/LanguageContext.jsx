import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translations } from './translations.js';

const STORAGE_KEY = 'campus_hub_lang';

const LanguageContext = createContext(null);

function getInitialLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = translations[lang]['app.pageTitle'];
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in private browsing modes
    }
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'tr' ? 'en' : 'tr'));
  }, []);

  const t = useCallback(
    (key, vars) => {
      const template =
        translations[lang]?.[key] ?? translations.en?.[key] ?? key;
      if (!vars) {
        return template;
      }
      return template.replace(/\{(\w+)\}/g, (_, name) =>
        vars[name] !== undefined ? String(vars[name]) : ''
      );
    },
    [lang]
  );

  const locale = lang === 'tr' ? 'tr-TR' : 'en-US';

  return (
    <LanguageContext.Provider
      value={{ lang, locale, setLang, toggleLang, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
