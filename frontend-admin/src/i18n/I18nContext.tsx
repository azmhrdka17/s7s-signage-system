'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import idDict from './id.json';
import enDict from './en.json';

export type Locale = 'id' | 'en';

const DICTIONARIES: Record<Locale, Record<string, any>> = {
  id: idDict,
  en: enDict,
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const DEFAULT_LOCALE: Locale =
  process.env.NEXT_PUBLIC_DEFAULT_LOCALE === 'en' ? 'en' : 'id';

function resolvePath(obj: Record<string, any>, path: string): string | undefined {
  const parts = path.split('.');
  let cur: any = obj;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('s7s_locale') : null;
    if (saved === 'id' || saved === 'en') {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('s7s_locale', next);
    }
  };

  const value = useMemo<I18nContextValue>(() => {
    const dict = DICTIONARIES[locale] || DICTIONARIES.id;
    const t = (key: string, params?: Record<string, string | number>) => {
      let text = resolvePath(dict, key) ?? resolvePath(DICTIONARIES.id, key) ?? key;
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replace(new RegExp(`{{\\s*${k}\\s*}}`, 'g'), String(v));
        });
      }
      return text;
    };
    return { locale, setLocale, t };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
