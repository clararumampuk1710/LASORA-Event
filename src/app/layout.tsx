import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import NotificationPermissionPrompt from "@/components/NotificationPermissionPrompt";
import { LanguageProvider, LANGUAGE_COOKIE_NAME } from "@/context/LanguageContext";
import { isValidLanguage, type Language } from "@/locales/types";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "UINova - Pusat Informasi Seminar & Kegiatan Akademik UIN Jakarta",
  description: "Platform katalog seminar terpusat khusus untuk lingkungan UIN Syarif Hidayatullah Jakarta.",
};

const LANGUAGE_INIT_SCRIPT = `(function(){try{var l=localStorage.getItem('lasora_lang');if(!l){var m=document.cookie.match(/(?:^|;\\s*)lasora_lang=([^;]+)/);if(m)l=decodeURIComponent(m[1]);}if(l==='id'||l==='en'||l==='ar'||l==='zh'){document.documentElement.lang=l;document.documentElement.dir='ltr';}}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieLang = cookieStore.get(LANGUAGE_COOKIE_NAME)?.value;
  const initialLanguage: Language = isValidLanguage(cookieLang) ? cookieLang : "id";

  return (
    <html
      lang={initialLanguage}
      dir="ltr"
      suppressHydrationWarning
      className={`${outfit.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-[#FAF8F5] text-[#0A2540]">
        <script dangerouslySetInnerHTML={{ __html: LANGUAGE_INIT_SCRIPT }} />
        <LanguageProvider initialLanguage={initialLanguage}>
          {children}
          <NotificationPermissionPrompt />
        </LanguageProvider>
      </body>
    </html>
  );
}
