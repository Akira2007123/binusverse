"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, type MouseEvent } from "react";
import { useLandingText } from "@/components/landing/LandingText";
import { useLang } from "@/hooks/useLang";
import { chooseLang, restoreReading, wasPressedAt } from "@/lib/langSwitch";
import { HOME, type Lang } from "@/lib/locale";

/** Emoji bendera tidak tampil di Windows, jadi benderanya digambar di sini. */
function Indonesia() {
  return (
    <>
      <path fill="#fff" d="M0 0h45v30H0z" />
      <path fill="#e70011" d="M0 0h45v15H0z" />
    </>
  );
}
function UnitedKingdom() {
  return (
    <g transform="translate(-7.5)">
      <path fill="#012169" d="M0 0h60v30H0z" />
      <path stroke="#fff" strokeWidth="6" d="m0 0 60 30M60 0 0 30" />
      <path
        fill="#c8102e"
        d="m0 0 30 15h-4.47L0 2.24zm60 30L30 15h4.47L60 27.76zM0 30l30-15v2.24L4.47 30zM60 0 30 15v-2.24L55.53 0z"
      />
      <path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" />
      <path stroke="#c8102e" strokeWidth="6" d="M30 0v30M0 15h60" />
    </g>
  );
}

/** Namanya selalu dalam bahasanya sendiri, supaya dikenali siapa pun yang mencarinya. */
const LANGUAGES: { lang: Lang; name: string; Flag: () => React.JSX.Element }[] = [
  { lang: "id", name: "Bahasa Indonesia", Flag: Indonesia },
  { lang: "en", name: "English", Flag: UnitedKingdom },
];

/** Dengan Ctrl, Cmd, atau Shift, halamannya terbuka di tab atau jendela lain. */
const staysInTab = (event: MouseEvent) =>
  !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);

/**
 * Pilihan bahasa landing: dua bendera, sekali klik langsung pindah ke halaman bahasa itu tanpa
 * kehilangan bagian yang sedang dibaca. Pilihannya diingat untuk kunjungan berikutnya.
 */
export function LanguageSwitch(props: {
  place: "header" | "hero" | "menu";
  className?: string;
  onNavigate?: () => void;
}) {
  const { place, className = "", onNavigate } = props;
  const current = useLang();
  const { languages } = useLandingText();
  const group = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => restoreReading(place), [place]);
  useEffect(() => {
    if (!wasPressedAt(place)) return;
    // Menunya tertutup di halaman yang baru, jadi fokusnya ke tombol pembukanya.
    const target =
      place === "menu"
        ? document.querySelector<HTMLElement>("[aria-controls='menu-hp']")
        : group.current?.querySelector<HTMLElement>("[aria-current]");
    target?.focus({ preventScroll: true });
  }, [place]);

  return (
    <div
      ref={group}
      role="group"
      aria-label={languages}
      className={`h-10 items-center gap-0.5 rounded-full px-1 ring-1 ring-white/25 ${className}`}
    >
      {LANGUAGES.map(({ lang, name, Flag }) => {
        const on = lang === current;
        return (
          <Link
            key={lang}
            href={HOME[lang]}
            hrefLang={lang}
            lang={lang}
            aria-label={name}
            title={name}
            aria-current={on ? "true" : undefined}
            replace
            scroll={false}
            prefetch
            onClick={(event) => {
              chooseLang(!on && staysInTab(event) ? place : null, lang);
              onNavigate?.();
            }}
            className={`flex h-8 w-9 items-center justify-center rounded-full transition active:scale-95 ${
              on ? "bg-white/20 ring-1 ring-white/50" : "hover:bg-white/10"
            }`}
          >
            <svg
              aria-hidden
              viewBox="0 0 45 30"
              className="h-4 w-6 rounded-[3px] ring-1 ring-black/25"
            >
              <Flag />
            </svg>
          </Link>
        );
      })}
    </div>
  );
}
