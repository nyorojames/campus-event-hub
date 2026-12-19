import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translations } from './translations.js';

// The chosen language is remembered in localStorage under this key
const STORAGE_KEY = 'campus_hub_lang';

// Shares the language with every component, without passing props
const LanguageContext = createContext(null);

// Turkish unless the user picked English before
function getInitialLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
}

// Wraps the whole app (see main.jsx)
export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(getInitialLanguage);

  useEffect(() => {
    // When the language changes: update <html lang>, the tab title, and localStorage
    document.documentElement.lang = lang;
    document.title = translations[lang]['app.pageTitle'];
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Private browsing may block localStorage: ignore it
    }
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'tr' ? 'en' : 'tr'));
  }, []);

  // t('nav.events') → the text in the current language.
  // t('key', { count: 3 }) fills {count} in the text.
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

  // For number and date formatting
  const locale = lang === 'tr' ? 'tr-TR' : 'en-US';

  return (
    <LanguageContext.Provider
      value={{ lang, locale, setLang, toggleLang, t }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

// Any component: const { t, lang } = useLanguage();
export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
