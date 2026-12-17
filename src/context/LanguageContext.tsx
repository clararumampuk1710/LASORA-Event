"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { id } from "@/locales/id";
import { en } from "@/locales/en";
import type { Language, TranslationDictionary } from "@/locales/types";

const DICTIONARIES: Record<Language, TranslationDictionary> = {
  id,
  en,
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
    } catch (error) {
      console.warn("Could not save the selected language in local storage.", error);
    }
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
