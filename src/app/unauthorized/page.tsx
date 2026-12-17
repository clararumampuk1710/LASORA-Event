"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useLanguage } from "@/context/LanguageContext";

export default function UnauthorizedPage() {
  const { t } = useLanguage();

  return (
    <div className="relative flex min-h-screen bg-[#FAF8F5] items-center justify-center flex-col text-center p-6">
      <div className="absolute top-6 right-6 md:top-8 md:right-10">
        <LanguageSwitcher />
      </div>
      <div className="flex items-center justify-center w-24 h-24 rounded-full bg-[#062863]/5 mb-6">
        <Lock className="w-12 h-12 text-[#062863]/40" />
      </div>
      <h1 className="text-2xl font-bold text-[#062863] font-display">
        {t("auth.unauthorizedTitle")}
      </h1>
      <p className="text-gray-400 text-sm mt-2 max-w-md leading-relaxed">
        {t("auth.unauthorizedDesc")}
      </p>
      <Link
        href="/login"
        className="mt-8 bg-[#062863] text-white px-6 py-3 rounded-full text-xs font-bold tracking-wider hover:bg-[#1B2D5B] transition-all shadow-md shadow-[#062863]/10"
      >
        {t("common.login").toUpperCase()}
      </Link>
    </div>
  );
}
