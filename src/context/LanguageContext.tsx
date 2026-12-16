"use client";

import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { id } from "@/locales/id";
import { en } from "@/locales/en";
import { ar } from "@/locales/ar";
import { zh } from "@/locales/zh";
import { isValidLanguage, type Language, type TranslationDictionary } from "@/locales/types";

const DICTIONARIES: Record<Language, TranslationDictionary> = {
  id,
  en,
  ar,
  zh,
};

export const LANGUAGE_STORAGE_KEY = "lasora_lang";
export const LANGUAGE_COOKIE_NAME = "lasora_lang";

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dict: TranslationDictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolveKey(dict: TranslationDictionary, key: string): string {
  const parts = key.split(".");
  let current: unknown = dict;
  for (const part of parts) {
    if (typeof current === "object" && current !== null && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === "string" ? current : key;
}

function persistLanguage(lang: Language) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
    document.documentElement.dir = "ltr";
    document.cookie = `${LANGUAGE_COOKIE_NAME}=${lang}; path=/; max-age=31536000; SameSite=Lax`;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {}
  }
}

export function LanguageProvider({
  children,
  initialLanguage = "id",
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
}) {
  const [language, setLanguageState] = useState<Language>(initialLanguage);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isValidLanguage(stored) && stored !== language) {
        setLanguageState(stored);
        persistLanguage(stored);
      } else {
        document.documentElement.lang = language;
        document.documentElement.dir = "ltr";
      }
    } catch {
      document.documentElement.lang = language;
      document.documentElement.dir = "ltr";
    }
    // Only sync on initial mount from localStorage if cookie differed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLanguage = useCallback((nextLang: Language) => {
    setLanguageState(nextLang);
    persistLanguage(nextLang);
  }, []);

  const dict = DICTIONARIES[language] ?? DICTIONARIES.id;

  const t = useCallback(
    (key: string): string => resolveKey(dict, key),
    [dict],
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dict }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
