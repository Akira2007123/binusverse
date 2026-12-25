"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { Icon } from "@/components/landing/Icon";
import { useLandingText } from "@/components/landing/LandingText";

/**
 * Tombol bulat di pojok kanan bawah untuk kembali ke atas halaman. Muncul
 * setelah pengguna menggulir lebih dari 600px dan sembunyi lagi di ujung
 * halaman; tanpa animasi gulir bila sistem memakai prefers-reduced-motion.
 */
export function BackToTop() {
  const [shown, setShown] = useState(false);
  const { backToTop } = useLandingText().footer;

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        // Di ujung halaman footer sudah punya tautan "Kembali ke atas".
        const atEnd = y + window.innerHeight > document.documentElement.scrollHeight - 80;
        setShown(y > 600 && !atEnd);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const toTop = (e: MouseEvent<HTMLButtonElement>) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
    // Tombol ini langsung tersembunyi di atas halaman. Kalau fokus tertinggal di
    // sini, Tab berikutnya melompat lagi ke bawah (footer). Pindahkan fokus ke
    // tautan pertama di header (logo), seperti saat halaman baru dibuka.
    if (document.activeElement === e.currentTarget) {
      document.querySelector<HTMLElement>("header a[href]")?.focus({ preventScroll: true });
    }
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label={backToTop}
      title={backToTop}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      className={`fixed right-4 bottom-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-orange-500 text-[#00203f] shadow-[0_8px_20px_-6px_rgba(0,10,30,0.5)] transition duration-300 ease-out hover:bg-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 motion-reduce:transition-none lp-sm:right-6 lp-sm:bottom-6 ${
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <Icon name="up" className="h-5 w-5" />
    </button>
  );
}
