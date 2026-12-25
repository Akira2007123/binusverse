"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useLayoutEffect, type ReactNode } from "react";
import type { LandingText } from "@/content/landing";
import { LangContext } from "@/hooks/useLang";
import { HOME, savedLang, type Lang } from "@/lib/locale";

/** Bagian teks yang dipakai komponen interaktif, dikirim server dalam satu bahasa saja. */
export type ClientText = Pick<
  LandingText,
  | "nav"
  | "home"
  | "languages"
  | "cta"
  | "ctaNotice"
  | "ctaNoticeClose"
  | "majors"
  | "theme"
  | "footer"
  | "unsupported"
>;

const TextContext = createContext<ClientText | null>(null);

export function useLandingText(): ClientText {
  const text = use(TextContext);
  if (!text) throw new Error("useLandingText hanya untuk komponen di dalam LandingPage");
  return text;
}

/** Bahasa landing untuk semua komponen di dalamnya, termasuk panel Ariya. */
export function LandingTextProvider(props: { lang: Lang; text: ClientText; children: ReactNode }) {
  const { lang, text, children } = props;
  const router = useRouter();
  // LANG_SCRIPT di layout hanya jalan saat halaman dimuat penuh, bukan saat datang dari tautan
  // di halaman lain situs ini. Sebelum digambar, supaya teks Indonesianya tidak sempat tampil.
  useLayoutEffect(() => {
    if (lang === "id" && savedLang() === "en") {
      document.body.style.visibility = "hidden";
      router.replace(HOME.en + window.location.search + window.location.hash);
      return () => {
        document.body.style.visibility = "";
      };
    }
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = "id";
    };
  }, [lang, router]);
  return (
    <LangContext value={lang}>
      <TextContext value={text}>{children}</TextContext>
    </LangContext>
  );
}
