"use client";

import { useSyncExternalStore } from "react";
import { useLandingText } from "@/components/landing/LandingText";
import { THEME_KEY } from "@/lib/theme";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const isLight = () => document.documentElement.classList.contains("light");

/** Tombol mode terang/gelap. Pilihan disimpan; awalnya ikut pengaturan sistem. */
export function ThemeToggle() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  const t = useLandingText().theme;

  const toggle = () => {
    const next = !isLight();
    document.documentElement.classList.toggle("light", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "light" : "dark");
    } catch {
      /* penyimpanan diblokir: tetap ganti untuk sesi ini */
    }
    listeners.forEach((cb) => cb());
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? t.toDark : t.toLight}
      title={light ? t.toDark : t.toLight}
      className="flex h-10 w-10 items-center justify-center rounded-full ring-1 ring-white/25 transition hover:bg-white/10 active:scale-95"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {light ? (
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  );
}
