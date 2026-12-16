"use client";

import React, { useState, useRef, useEffect } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { Language } from "@/locales/types";

interface LanguageOption {
  code: Language;
  shortLabel: string;
  label: string;
}

const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: "id", shortLabel: "ID", label: "Indonesia" },
  { code: "en", shortLabel: "EN", label: "English" },
  { code: "ar", shortLabel: "AR", label: "العربية" },
  { code: "zh", shortLabel: "ZH", label: "中文" },
];

interface LanguageSwitcherProps {
  align?: "left" | "right";
  className?: string;
}

export default function LanguageSwitcher({
  align = "right",
  className = "",
}: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative inline-block shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select Language"
        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F2C74] hover:bg-[#172554] text-white px-3 py-2 text-xs font-bold shadow-sm transition-all cursor-pointer whitespace-nowrap"
      >
        <Globe className="w-3.5 h-3.5 shrink-0" />
        <span>{activeOption.shortLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Language options"
          className={`absolute top-full mt-2 w-44 rounded-2xl bg-white border border-gray-200 shadow-lg p-1.5 z-50 ${
            align === "left" ? "left-0" : "right-0"
          }`}
        >
          {LANGUAGE_OPTIONS.map((opt) => {
            const isActive = opt.code === language;
            return (
              <button
                key={opt.code}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  setLanguage(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#0F2C74] text-white shadow-sm"
                    : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className={`font-extrabold tracking-wide ${
                      isActive ? "text-white" : "text-[#0F2C74]"
                    }`}
                  >
                    {opt.shortLabel}
                  </span>
                  <span className={isActive ? "text-white/70" : "text-gray-300"}>•</span>
                  <span className="truncate">{opt.label}</span>
                </span>
                {isActive && <Check className="w-3.5 h-3.5 shrink-0 text-white" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
