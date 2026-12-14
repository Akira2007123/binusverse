"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/landing/Icon";
import { LANDING } from "@/content/landing";

/**
 * Tombol bulat di pojok kanan bawah untuk kembali ke atas halaman. Muncul
 * setelah pengguna menggulir lebih dari 600px dan sembunyi lagi di ujung
 * halaman; tanpa animasi gulir bila sistem memakai prefers-reduced-motion.
 */
export function BackToTop() {
  const [shown, setShown] = useState(false);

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

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={toTop}
      aria-label={LANDING.footer.backToTop}
      title={LANDING.footer.backToTop}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      className={`fixed right-4 bottom-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-orange-600 text-white shadow-[0_8px_20px_rgba(249,115,22,0.35)] ring-1 ring-white/30 transition duration-300 ease-out hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 motion-reduce:transition-none lp-sm:right-6 lp-sm:bottom-6 ${
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <Icon name="up" className="h-5 w-5" />
    </button>
  );
}
