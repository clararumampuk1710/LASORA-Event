"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface LanguageSwitcherProps {
  className?: string;
}

export default function LanguageSwitcher({ className = "" }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("languageSwitcher.selectLanguage")}
      className={`inline-flex shrink-0 items-center rounded-full border border-[#0F2C74]/15 bg-white p-1 shadow-sm ${className}`}
    >
      <Globe aria-hidden="true" className="mx-1.5 h-4 w-4 text-[#0F2C74]" />
      {(["id", "en"] as const).map((code) => {
        const active = language === code;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => setLanguage(code)}
            className={`min-w-10 rounded-full px-2.5 py-1.5 text-sm font-bold transition-colors ${
              active
                ? "bg-[#0F2C74] text-white hover:bg-[#172554]"
                : "text-[#0F2C74] hover:bg-slate-100"
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
